"""Командная строка: python -m espanol <команда>.

    validate            проверить курс (словарь, лимиты Telegram, разметку)
    stats               статистика по темам и словам
    preview N|id        показать урок так, как он уйдёт в Telegram
    export [-o file]    HTML-превью всего курса для вычитки
    lookup слово        в каком уроке слово (форма) впервые появляется
    status              прогресс публикации
    check               проверить токен бота и доступ к каналу
    publish             опубликовать следующий урок (для cron / GitHub Actions)
    send N|id           отправить конкретный урок (например, себе для проверки)
                        --rich — постом-статьёй, --chat auto — в личку тому, кто последним написал боту
    preview/send video:N  то же для разбора видео №N (рубрика вне курса, content/videos/)
    palabras [слово]    «Мои слова» — личная колода автора в боте: сколько слов, карточка слова
    carta [слово]       карточка слова курса для /repaso; без слова — сколько слов уже с разбором
    run --at 09:00      постоянный режим с расписанием
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
from pathlib import Path

from .config import load_settings
from .course import load_course
from .lexicon import Lexicon
from .markup import check_html, visible_len
from .render import PollMessage, Renderer, TextMessage, poll_problems
from .srs import Schedule


def build(settings):
    course = load_course(settings.content_dir)
    lexicon = Lexicon(course)
    renderer = Renderer(course, lexicon, Schedule(course, lexicon))
    return course, lexicon, renderer


def make_publisher(settings, course, renderer, need_api: bool = True):
    from .bonus_compact import ExtraLessons
    from .publisher import Publisher

    api = None
    if need_api:
        from .telegram import TelegramAPI

        api = TelegramAPI(settings.token)
    return Publisher(
        course, renderer, api, settings.chat_id, settings.state_file, tz=settings.timezone,
        posts_per_day=settings.posts_per_day, audio=settings.audio, tts_rate=settings.tts_rate,
        voices=settings.voices, delay=settings.delay, recordings=settings.content_dir / "audio",
        extra=ExtraLessons(course),
    )


def load_video(settings, course, ref):
    from .videos import find_video, load_videos

    return find_video(load_videos(settings.content_dir, course), ref)


def render_video(video, lexicon, renderer):
    from .videos import VideoRenderer

    return VideoRenderer(renderer, lexicon).render_video(video)


def render_especial(settings, course, lexicon, renderer, ref):
    from .especiales import EspecialRenderer, load_especial

    return EspecialRenderer(renderer).render_especial(load_especial(settings.content_dir, course, ref))


def validate(course, lexicon, renderer, content_dir=None, *, scopes: set[str] | None = None) -> list[str]:
    run_channel = scopes is None or "channel" in scopes
    run_videos = scopes is None or "videos" in scopes
    run_decks = scopes is None or "decks" in scopes
    problems: list[str] = []
    if run_channel:
        problems += [str(issue) for issue in lexicon.check()]
        for lesson in course.lessons:
            for message in renderer.render(lesson):
                where = f"Урок {lesson.number} ({lesson.id})"
                if isinstance(message, TextMessage):
                    if visible_len(message.html) > 4096:
                        problems.append(f"{where}: сообщение длиннее 4096 символов")
                    problems += [f"{where}: {p}" for p in check_html(message.html)]
                elif isinstance(message, PollMessage):
                    problems += [f"{where}: {p}" for p in poll_problems(message)]
            if course.is_rich(lesson):
                from .rich import RichRenderer, rich_problems

                article = RichRenderer(renderer).render(lesson)[0]
                problems += [f"Урок {lesson.number} ({lesson.id}), статья: {p}" for p in rich_problems(article)]
        rich = course.settings.get("rich_posts") or []
        if isinstance(rich, list):
            ids = {lesson.id for lesson in course.lessons}
            problems += [f"rich_posts: нет урока «{r}»" for r in rich if r not in ids]
    if content_dir is not None:
        if run_videos:
            from .videos import load_videos, video_problems

            problems += video_problems(load_videos(content_dir, course), lexicon, renderer)
        if run_decks:
            from .mywords import GALYA_FOLDER, PAPA_FOLDER, deck_problems, load_deck
            from .wordcards import card_problems, load_cards

            problems += deck_problems(load_deck(content_dir))
            problems += deck_problems(load_deck(content_dir, GALYA_FOLDER))
            problems += deck_problems(load_deck(content_dir, PAPA_FOLDER))
            problems += card_problems(course, lexicon, load_cards(content_dir))
    return problems


def site_course(settings):
    """Уроки сайта (content/site): самостоятельная копия уроков канала. Нет папки — берём уроки канала."""
    site_dir = Path(settings.site_dir)
    return load_course(site_dir) if (site_dir / "course.yaml").exists() else load_course(settings.content_dir)


def _selected_scopes(args) -> set[str] | None:
    scopes: set[str] = set(getattr(args, "only", None) or [])
    for name in ("site", "channel", "decks", "videos"):
        if getattr(args, name, False):
            scopes.add(name)
    return scopes or None


def cmd_validate(args, settings) -> int:
    scopes = _selected_scopes(args)
    run_site = scopes is None or "site" in scopes
    run_channel = scopes is None or "channel" in scopes
    need_channel_course = scopes is None or bool(scopes & {"channel", "decks", "videos"})

    problems: list[str] = []
    course = None
    if need_channel_course:
        course, lexicon, renderer = build(settings)
        problems += validate(course, lexicon, renderer, settings.content_dir, scopes=scopes)
        if run_channel:
            from .scenario import channel_issues
            from .bonus_compact import ExtraLessons, problems as extra_problems
            problems += [str(issue) for issue in channel_issues(course)]
            extra = ExtraLessons(course)
            problems += extra_problems(extra, course)
            print(f"Уроков после курса (дополнение A0–A1, A2 и B1): {len(extra.lessons)}")

    if run_site:
        from .site_template import TEMPLATE_PATH, assemble_site_template, ensure_site_template
        ensure_site_template()
        if TEMPLATE_PATH.read_text(encoding="utf-8") != assemble_site_template():
            problems.append(
                "Сайт: espanol/site_template.html отличается от модулей в espanol/site_src/. "
                "Вносите правки в espanol/site_src/ и запускайте python -m espanol build-template"
            )
        # Сайт: то же правило «только пройденные слова», но по своим урокам.
        site = site_course(settings)
        site_lexicon = Lexicon(site)
        problems += [f"Сайт: {issue}" for issue in site_lexicon.check()]
        # Сценарии уроков сайта: порции слов, задания не раньше карточек (espanol/scenario.py).
        from .scenario import check as check_scenarios, screen_warnings
        problems += [f"Сайт: {issue}" for issue in check_scenarios(site, site_lexicon)]
        for w in screen_warnings(site):
            print("⚠️ Сайт:", w)
        # Содержание заданий (аудит MYTHOS, этап 4): цитата evidence — ошибка; остальное — предупреждения, известные
        # у прежних уроков записаны в content/site/lint_baseline.json и снимаются по мере правок.
        from .content_lint import BASELINE, baseline, evidence_issues, warnings as content_warnings
        from .lexicon import Issue
        problems += [f"Сайт: {Issue(lesson, msg)}" for lesson in site.lessons for msg in evidence_issues(lesson)]
        known, found = baseline(), content_warnings(site, site_lexicon)
        for key, issue in found:
            if key not in known:
                print("⚠️ Сайт:", issue)
        left = sum(1 for key, _ in found if key in known)
        if left:
            print(f"ℹ️ Известных предупреждений о содержании заданий: {left} ({BASELINE.relative_to(Path.cwd()) if BASELINE.is_relative_to(Path.cwd()) else BASELINE})")

    for p in problems:
        print("❌", p)
    summary_course = course if course is not None else site
    words = len(summary_course.items)
    print(f"\nУроков: {len(summary_course.lessons)}, тем: {len(summary_course.units)}, слов и выражений: {words}")
    print("✅ Ошибок нет" if not problems else f"Найдено проблем: {len(problems)}")
    return 1 if problems else 0


def cmd_stats(args, settings) -> int:
    course, lexicon, _ = build(settings)
    total = 0
    print(f"{'№':>3}  {'тема':<38} {'ур.':>4} {'слов':>5} {'всего':>6}")
    for unit in course.units:
        words = sum(len(lesson.vocab) for lesson in unit.lessons)
        total += words
        print(f"{unit.number:>3}  {unit.title[:38]:<38} {len(unit.lessons):>4} {words:>5} {total:>6}")
    kinds: dict[str, int] = {}
    for lesson in course.lessons:
        kinds[lesson.kind_label] = kinds.get(lesson.kind_label, 0) + 1
    print("\nТипы постов: " + ", ".join(f"{k} — {v}" for k, v in kinds.items()))
    print(f"Словоформ, известных к концу курса: {len(lexicon.known_at[-1])}")
    return 0


def cmd_preview(args, settings) -> int:
    from .especiales import is_especial_ref
    from .publisher import describe
    from .videos import is_video_ref

    course, lexicon, renderer = build(settings)
    if is_video_ref(args.ref):
        messages = render_video(load_video(settings, course, args.ref), lexicon, renderer)
    elif is_especial_ref(args.ref):
        messages = render_especial(settings, course, lexicon, renderer, args.ref)
    else:
        publisher = make_publisher(settings, course, renderer, need_api=False)
        messages = publisher.render(publisher.lesson(args.ref), rich=args.rich)
    for i, message in enumerate(messages, 1):
        body = message.html if args.html and hasattr(message, "html") else describe(message)
        print(f"\n——— сообщение {i} ———\n{body}")
    return 0


def cmd_export(args, settings) -> int:
    from .export import export_html

    course, _, renderer = build(settings)
    path = export_html(course, renderer, args.out, fragment=args.fragment)
    print(f"Превью сохранено: {path}")
    return 0


def cmd_site(args, settings) -> int:
    from .site import build_site, parse_units
    from .videos import load_videos
    from .wordcards import load_cards

    course = site_course(settings)   # уроки сайта — своя копия (content/site), канал не трогаем
    cards = load_cards(settings.content_dir)
    videos = None
    if args.fragment:
        channel, _, _ = build(settings)
        videos = load_videos(settings.content_dir, channel)
    path = build_site(course, cards, args.out, units=parse_units(args.units), fragment=args.fragment, videos=videos,
                      preview=args.preview, audio_cache=args.audio_cache, recordings=settings.content_dir / "audio")
    print(f"Сайт сохранён: {path}")
    return 0


def cmd_lookup(args, settings) -> int:
    course, lexicon, _ = build(settings)
    for word in args.words:
        lesson = lexicon.first_seen.get(word.lower())
        if lesson:
            print(f"«{word}»: впервые в уроке {lesson.number} ({lesson.id}) — {lesson.title}")
        else:
            print(f"«{word}»: в курсе не вводится")
    return 0


def cmd_status(args, settings) -> int:
    course, _, renderer = build(settings)
    publisher = make_publisher(settings, course, renderer, need_api=False)
    state = publisher.state()
    lesson, sent = publisher.next_lesson(state)
    done = len(state.published_ids() & {lesson.id for lesson in publisher.lessons})
    print(f"Опубликовано: {done} из {len(publisher.lessons)}")
    if state.published:
        print(f"Последний: {state.published[-1]['id']} ({state.published[-1]['at']})")
    if lesson:
        extra = f", продолжить с сообщения {sent + 1}" if sent else ""
        print(f"Следующий: урок {lesson.number} — {lesson.kind_label} · {lesson.title}{extra}")
    else:
        print("Курс опубликован полностью 🎓")
    return 0


def cmd_check(args, settings) -> int:
    from .telegram import TelegramAPI

    api = TelegramAPI(settings.token)
    me = api.get_me()
    print(f"Бот: @{me.get('username')} ({me.get('first_name')})")
    if not settings.chat_id:
        print("❌ TELEGRAM_CHAT_ID не задан")
        return 1
    chat = api.call("getChat", {"chat_id": settings.chat_id})
    print(f"Чат: {chat.get('title') or chat.get('username')} (id {chat.get('id')}, {chat.get('type')})")
    member = api.call("getChatMember", {"chat_id": settings.chat_id, "user_id": me["id"]})
    status = member.get("status")
    can_post = status == "creator" or member.get("can_post_messages", status == "administrator")
    print(f"Статус бота в чате: {status}" + ("" if can_post else " — ❌ нет права публиковать"))
    return 0 if can_post or chat.get("type") != "channel" else 1


def cmd_publish(args, settings) -> int:
    course, _, renderer = build(settings)
    publisher = make_publisher(settings, course, renderer, need_api=not args.dry_run)
    if not args.dry_run and not settings.chat_id:
        print("❌ Не задан TELEGRAM_CHAT_ID", file=sys.stderr)
        return 1
    print(publisher.publish_next(force=args.force, dry_run=args.dry_run))
    return 0


def cmd_send(args, settings) -> int:
    if args.ref.startswith("bonus:"):
        from .bonus import send
        try:
            return send(args, settings)
        except Exception as exc:
            print("Bonus review stopped:", type(exc).__name__, flush=True)
            return 1
    from .especiales import is_especial_ref
    from .telegram import TelegramError
    from .videos import is_video_ref

    course, lexicon, renderer = build(settings)
    publisher = make_publisher(settings, course, renderer)
    chat = args.chat or settings.chat_id
    where = chat
    if chat == "auto":  # id не попадает в публичный лог GitHub Actions
        review = os.environ.get("TELEGRAM_REVIEW_CHAT_ID", "").strip()
        if review:  # бот на Cloudflare сам получает сообщения, getUpdates тогда не работает
            chat, where = review, "личный чат автора (TELEGRAM_REVIEW_CHAT_ID)"
        else:
            try:
                found = publisher.api.latest_private_chat()
            except TelegramError as exc:
                if "webhook" not in str(exc).lower() and "409" not in str(exc):
                    raise
                print("Бот работает на Cloudflare, поэтому личный чат так не найти. Напишите боту /id "
                      "и впишите число из ответа в GitHub Secrets как TELEGRAM_REVIEW_CHAT_ID.")
                return 1
            if not found:
                print("Не нашёл личного чата: напишите боту любое сообщение (например, /start) и повторите.")
                return 1
            chat, where = str(found["id"]), "личный чат того, кто последним написал боту"
    if is_video_ref(args.ref):  # разбор видео: прогресс курса не меняется
        video = load_video(settings, course, args.ref)
        publisher.send(render_video(video, lexicon, renderer), chat)
        print(f"Отправлен {video.label} ({video.id}) в {where}")
        return 0
    if is_especial_ref(args.ref):  # праздничный пост: прогресс курса не меняется
        if args.edit:
            print("Праздничный пост так не исправить: --edit работает только для уроков")
            return 1
        publisher.send(render_especial(settings, course, lexicon, renderer, args.ref), chat)
        print(f"Отправлен праздничный пост {args.ref} в {where}")
        return 0
    lesson = publisher.lesson(args.ref)
    if args.edit:
        publisher.edit_rich(chat, args.edit, lesson)
        print(f"Пост {args.edit} переписан: урок {lesson.number} ({lesson.id}) в {where}")
        return 0
    publisher.send(publisher.render(lesson, rich=args.rich), chat, lesson=lesson)
    print(f"Отправлен урок {lesson.number} ({lesson.id}) в {where}")
    return 0


def cmd_bot_data(args, settings) -> int:
    from .botdata import export
    from .mywords import GALYA_FOLDER, PAPA_FOLDER, load_deck
    from .videos import load_videos
    from .wordcards import load_cards

    course, _, _ = build(settings)
    result = export(course, Path(args.out), audio=not args.no_audio,
                    cache=Path(args.audio_cache) if args.audio_cache else None,
                    deck=load_deck(settings.content_dir), galya=load_deck(settings.content_dir, GALYA_FOLDER), papa=load_deck(settings.content_dir, PAPA_FOLDER), cards=load_cards(settings.content_dir),
                    videos=load_videos(settings.content_dir, course))
    print(f"Слов для бота: {result['words']}, «Моих слов»: {result['deck']}, слов Гали: {result['galya']}, слов папы: {result['papa']}, с озвучкой: {result['audio']}, "
          f"разборов по расписанию: {result['videos']} → {args.out}/data/")
    return 0


def cmd_palabras(args, settings) -> int:
    from .markup import strip_tags
    from .mywords import FOLDER, GALYA_FOLDER, PAPA_FOLDER, find_word, load_deck, render_card

    folder = GALYA_FOLDER if args.galya else PAPA_FOLDER if args.papa else FOLDER
    words = load_deck(settings.content_dir, folder)
    if args.word:
        word = find_word(words, args.word)
        card = render_card(word)
        print(f"{word.source} · id {word.id}\n")
        print(card if args.html else strip_tags(card))
        return 0
    by_file: dict[str, int] = {}
    for w in words:
        name = w.source.split(",")[0]
        by_file[name] = by_file.get(name, 0) + 1
    for name, count in by_file.items():
        print(f"{name}: {count}")
    print(f"В колоде «Мои слова»: {len(words)} (content/{folder}/)")
    return 0


def cmd_carta(args, settings) -> int:
    from .botdata import bot_words
    from .markup import strip_tags
    from .wordcards import load_cards, render_card

    course, _, _ = build(settings)
    cards = load_cards(settings.content_dir)
    items = bot_words(course)
    if not args.word:  # сколько слов уже с разбором — по темам
        for unit in course.units:
            keys = [i.key for i in items if i.lesson.unit is unit]
            done = sum(k in cards for k in keys)
            print(f"{unit.number:>3}  {unit.title[:38]:<38} {done:>3}/{len(keys)}")
        print(f"\nС разбором: {sum(i.key in cards for i in items)} из {len(items)} (content/repaso/)")
        return 0
    item = next((i for i in items if i.key == args.word.lower() or i.key.strip("¡!¿?") == args.word.lower()), None)
    if not item:
        print(f"«{args.word}»: такого слова в уроках нет")
        return 1
    card = render_card(item, cards.get(item.key))
    print(f"Урок {item.lesson.number} ({item.lesson.id}){'' if item.key in cards else ' · разбора ещё нет'}\n")
    print(card if args.html else strip_tags(card))
    return 0


def cmd_grammar_lint(args, settings) -> int:
    """Schema errors block the build; pedagogical diagnostics never block by default."""
    import json
    from pathlib import Path
    from .grammar_quality import inspect_directory, summarize, markdown_report, count_content, breaking_findings

    directory = Path(args.directory) if args.directory else None
    options = {int(args.unit)} if args.unit else None
    findings = inspect_directory(directory, options) if directory else inspect_directory(only=options)
    numbers, questions = count_content(directory, options) if directory else count_content(only=options)
    if numbers == 0 and not findings:
        print("ERROR: В указанном каталоге или для выбранного номера нет грамматических юнитов.")
        return 2
    summary = summarize(findings)
    print(f"Грамматика: {numbers} юнитов · {questions} вопросов · "
          f"ERROR {summary['totals']['ERROR']} / WARNING {summary['totals']['WARNING']} / INFO {summary['totals']['INFO']}")
    print(f"Блокирующих новых ошибок: {summary['newErrors']}; документированных старых: {summary['baselineErrors']}")
    for rule, quantity in list(summary['byRule'].items())[:12]:
        print(f"  {rule}: {quantity}")
    for issue in breaking_findings(findings)[:20]:
        print(f"ERROR {issue.file} {issue.group or '-'} #{issue.question or '-'}: {issue.message} — {issue.recommendation}")
    if args.json_out:
        target=Path(args.json_out)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps({'summary':summary,'findings':[f.to_dict() for f in findings]},
                                     ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    if args.report:
        target=Path(args.report)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(markdown_report(findings,numbers,questions),encoding='utf-8')
    return 1 if breaking_findings(findings) or args.strict_warnings and any(f.severity=='WARNING' and not f.baseline for f in findings) else 0


def cmd_build_template(args, settings) -> int:
    from .site_template import ensure_site_template

    path = ensure_site_template(force=True)
    print(f"Шаблон собран из модулей espanol/site_src/: {path}")
    return 0


def cmd_run(args, settings) -> int:
    from .scheduler import parse_times, run_forever

    course, _, renderer = build(settings)
    publisher = make_publisher(settings, course, renderer)
    times = parse_times(args.at or ["09:00"])
    run_forever(publisher.publish_next, times, settings.timezone)
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m espanol", description="Español cada día — бот курса испанского")
    parser.add_argument("-v", "--verbose", action="store_true")
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("validate", help="проверить курс (без флагов — всё сразу)")
    p.add_argument("--only", action="append", choices=["site", "channel", "decks", "videos"],
                   help="проверить только выбранную подсистему (site, channel, decks, videos)")
    p.add_argument("--site", action="store_true", help="проверить только уроки и сценарии сайта (content/site)")
    p.add_argument("--channel", action="store_true", help="проверить только уроки и статьи канала (content/units)")
    p.add_argument("--decks", action="store_true", help="проверить только колоды слов (mis_palabras и repaso)")
    p.add_argument("--videos", action="store_true", help="проверить только разборы видео (content/videos)")
    sub.add_parser("stats", help="статистика курса")
    sub.add_parser("build-template", help="собрать espanol/site_template.html из модулей espanol/site_src/")
    p = sub.add_parser("grammar-lint", help="проверить структуру и методическое качество грамматических юнитов")
    p.add_argument("unit", nargs="?", help="номер одного юнита (по умолчанию все)")
    p.add_argument("--directory", help="каталог грамматических JSON для независимой проверки")
    p.add_argument("--json-out", metavar="FILE", help="машинный JSON со всеми находками")
    p.add_argument("--report", metavar="FILE", help="краткая сводка Markdown")
    p.add_argument("--strict-warnings", action="store_true", help="для автора нового юнита: считать необоснованные WARNING причиной ненулевого кода")

    p = sub.add_parser("preview", help="показать урок")
    p.add_argument("ref", help="номер урока (вводный — 0), id или video:N — разбор видео")
    p.add_argument("--html", action="store_true", help="показать HTML вместо текста")
    p.add_argument("--rich", action="store_true", help="в виде поста-статьи (Rich Messages)")
    p = sub.add_parser("export", help="HTML-превью курса")
    p.add_argument("-o", "--out", default="preview/index.html")
    p.add_argument("--fragment", action="store_true", help="без <html>/<head>, только содержимое страницы")
    p = sub.add_parser("site", help="сайт курса: уроки по порядку, упражнения и прогресс")
    p.add_argument("-o", "--out", default="site/index.html")
    p.add_argument("--units", help="только эти темы: 0-5 или 0,2,4 (по умолчанию весь курс)")
    p.add_argument("--fragment", action="store_true", help="без <html>/<head>, только содержимое страницы")
    p.add_argument("--preview", action="store_true", help="тестовая версия: в шапке метка «тест»")
    p.add_argument("--audio-cache", metavar="DIR",
                   help="записать озвучку слов и фраз нейроголосами (папка-кэш записей, например .cache/site-audio)")
    p = sub.add_parser("lookup", help="где впервые встречается слово")
    p.add_argument("words", nargs="+")
    sub.add_parser("status", help="прогресс публикации")
    sub.add_parser("check", help="проверить бота и канал")
    p = sub.add_parser("publish", help="опубликовать следующий урок")
    p.add_argument("--dry-run", action="store_true", help="только показать, ничего не отправлять")
    p.add_argument("--force", action="store_true", help="игнорировать лимит постов в день")
    p = sub.add_parser("send", help="отправить урок в указанный чат")
    p.add_argument("ref", help="номер урока (вводный — 0), id или video:N — разбор видео")
    p.add_argument("--chat", help="chat_id (по умолчанию TELEGRAM_CHAT_ID); auto — личный чат, "
                                  "из которого боту последним написали")
    p.add_argument("--rich", action="store_true", help="отправить постом-статьёй (Rich Messages)")
    p.add_argument("--edit", type=int, help="не отправлять, а переписать вышедший пост-статью с этим номером "
                                            "(номер — в ссылке на пост: t.me/espanol_cada_dia/160)")
    p = sub.add_parser("bot-data", help="слова курса для бота на Cloudflare (bot/)")
    p.add_argument("--out", default="bot", help="папка бота")
    p.add_argument("--audio-cache", help="папка с готовой озвучкой (кеш между запусками)")
    p.add_argument("--no-audio", action="store_true", help="без озвучки")
    p = sub.add_parser("palabras", help="«Мои слова»: личная колода автора в боте")
    p.add_argument("word", nargs="?", help="слово или id — показать его карточку")
    p.add_argument("--html", action="store_true", help="показать HTML вместо текста")
    p.add_argument("--galya", action="store_true", help="колода Гали вместо колоды автора")
    p.add_argument("--papa", action="store_true", help="колода папы вместо колоды автора")
    p = sub.add_parser("carta", help="карточка слова курса для повторения в боте (/repaso)")
    p.add_argument("word", nargs="?", help="слово ровно как в уроке; без слова — сколько уже с разбором")
    p.add_argument("--html", action="store_true", help="показать HTML вместо текста")
    p = sub.add_parser("run", help="постоянный режим")
    p.add_argument("--at", action="append", help="время публикации ЧЧ:ММ (можно несколько)")

    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                        format="%(asctime)s %(levelname)s %(message)s")
    settings = load_settings()
    handler = globals()[f"cmd_{args.command.replace('-', '_')}"]
    return handler(args, settings)


if __name__ == "__main__":
    sys.exit(main())
