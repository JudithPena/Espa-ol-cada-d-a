"""Сценарии уроков сайта (content/site): новые блоки, проверки порядка и заданий, совместимость прогресса."""

import json
from pathlib import Path

import pytest
import yaml

from espanol.course import SITE_ONLY_BLOCKS, ContentError, load_course, parse_block, parse_lesson
from espanol.lexicon import Lexicon
from espanol.scenario import _block_issues, channel_issues, check
from espanol.site import site_data
from espanol.site_audio import _spoken, audio_texts
from espanol.wordcards import load_cards

CONTENT = Path(__file__).resolve().parent.parent / "content"
SITE = CONTENT / "site"


@pytest.fixture(scope="module")
def site():
    return load_course(SITE)


def _course(tmp_path, lessons, unit_extra=None):
    """Маленький курс сайта во временной папке: тема 0 (известные слова) и тема 1 с уроками из теста."""
    (tmp_path / "units").mkdir()
    (tmp_path / "course.yaml").write_text(yaml.safe_dump({"title": "t", "names": {"female": ["Ana"], "male": ["Pablo"]}}, allow_unicode=True), encoding="utf-8")
    base = {"id": "base", "number": 0, "level": "A0", "title": "База", "lessons": [
        {"id": "w", "kind": "vocab", "vocab": ["el café — кофе", "sí — да", "no — нет", "gracias — спасибо"]}]}
    later = {"id": "later", "number": 2, "level": "A0", "title": "Позже", "lessons": [
        {"id": "w", "kind": "vocab", "vocab": ["la cerveza — пиво"]}]}
    unit = {"id": "u", "number": 1, "level": "A0", "title": "Тема", "lessons": lessons, **(unit_extra or {})}
    for name, data in (("00_base.yaml", base), ("01_u.yaml", unit), ("02_later.yaml", later)):
        (tmp_path / "units" / name).write_text(yaml.safe_dump(data, allow_unicode=True), encoding="utf-8")
    return load_course(tmp_path)


def _messages(course):
    lexicon = Lexicon(course)
    return [i.message for i in lexicon.check() + check(course, lexicon)]


def test_parse_scenario_blocks():
    b = parse_block({"learn": ["el café", "la casa"]}, "t")
    assert b.type == "learn" and b.data == ["el café", "la casa"]
    b = parse_block({"choose": {"title": "T", "items": [{"q": "¿?", "options": "a | b | c", "explain": "e",
                                                          "lines": ["Ana: ¡Hola! | Привет!"], "say": "hola"}]}}, "t")
    it = b.data["items"][0]
    assert it["options"] == ["a", "b", "c"] and it["lines"] == [("Ana", "¡Hola!", "Привет!")] and it["say"] == "hola"
    b = parse_block({"write": {"format": "артикль", "items": ["___ libro => el", {"q": "x", "a": ["la casa", "una casa"]}]}}, "t")
    assert b.data["items"][0]["answers"] == ["el"] and b.data["items"][1]["answers"] == ["la casa", "una casa"]
    assert b.data["format"] == "артикль" and b.data["accents"] == "soft"
    b = parse_block({"match": ["sí — да", "no — нет"]}, "t")
    assert b.data["pairs"] == [("sí", "да"), ("no", "нет")]
    b = parse_block({"sort": {"el": ["libro"], "la": ["mesa", "casa"]}}, "t")
    assert b.data["groups"] == [("el", ["libro"]), ("la", ["mesa", "casa"])]
    b = parse_block({"build": ["Sí, gracias. — Да, спасибо.", {"es": "a b c", "ru": "x", "alt": "c b a", "extra": ["d"]}]}, "t")
    assert b.data["items"][0] == {"es": "Sí, gracias.", "ru": "Да, спасибо.", "alt": [], "extra": [], "meta": {}}
    assert b.data["items"][1]["alt"] == ["c b a"] and b.data["items"][1]["extra"] == ["d"]
    assert parse_block({"mission": {"title": "M", "text": "t"}}, "t").data == {"title": "M", "text": "t"}
    assert parse_block({"more": "текст"}, "t").data["title"] == "Подробнее"
    with pytest.raises(ContentError):
        parse_block({"choose": {"items": [{"q": "без вариантов"}]}}, "t")
    with pytest.raises(ContentError):
        parse_block({"write": {"accents": "maybe", "items": ["a => b"]}}, "t")


def test_scripted_lessons(tmp_path):
    course = _course(tmp_path, [
        {"id": "old", "kind": "vocab", "vocab": ["la casa — дом"], "blocks": ["Текст.", {"exercise": ["casa => дом"]}]},
        {"id": "new", "kind": "vocab", "goal": "называть дом", "vocab": ["el perro — собака"],
         "blocks": [{"learn": ["el perro"]}, {"choose": {"items": [{"q": "Собака", "options": "el perro | el café"}]}}]},
    ])
    old, new = course.lesson("u/old"), course.lesson("u/new")
    assert not old.scripted and new.scripted and new.goal == "называть дом"
    assert _messages(course) == []


def test_task_before_its_card_is_an_error(tmp_path):
    course = _course(tmp_path, [{"id": "l", "kind": "vocab", "vocab": ["el perro — собака", "la casa — дом"], "blocks": [
        {"learn": ["el perro"]},
        {"choose": {"items": [{"q": "Дом", "options": "la casa | el perro"}]}},   # casa ещё не показана
        {"learn": ["la casa"]},
    ]}])
    assert any("раньше карточки слова «la casa»" in m for m in _messages(course))


def test_learn_portions_cover_all_words_once(tmp_path):
    course = _course(tmp_path, [{"id": "l", "kind": "vocab", "vocab": ["el perro — собака", "la casa — дом", "el gato — кот"],
                                 "blocks": [{"learn": ["el perro", "el perro", "la mesa"]}, {"write": ["Собака => el perro"]}]}])
    msgs = _messages(course)
    assert any("стоит в двух порциях" in m for m in msgs)
    assert any("«la mesa» нет среди слов урока" in m for m in msgs)
    assert any("«la casa» не стоит ни в одной порции" in m for m in msgs)


def test_task_structure_checks(tmp_path):
    course = _course(tmp_path, [{"id": "l", "kind": "practice", "blocks": [
        {"choose": {"items": [{"q": "a", "options": "sí"}, {"q": "b", "options": "sí | sí"}]}},
        {"match": ["sí — да", "sí — нет"]},
        {"sort": {"a": ["sí"], "b": []}},
        {"build": [{"es": "sí no", "ru": "x", "alt": ["no café"]}]},
        {"mission": "Ситуация без заданий после неё."},
    ]}])
    msgs = _messages(course)
    for part in ("нужно от 2 до", "одинаковые варианты", "стороны пар повторяются", "непустых групп",
                 "из тех же плиток", "после миссии нужно"):
        assert any(part in m for m in msgs), part


def test_vocabulary_of_tasks_is_checked(tmp_path):
    course = _course(tmp_path, [{"id": "l", "kind": "practice", "blocks": [
        {"write": [{"q": "Пиво", "a": "la cerveza"}]},                                      # слово темы 2
        {"choose": {"items": [{"q": "Кофе", "options": "el café | la cerveza | el cafés"}]}},  # позже + нарочно неверное
    ]}])
    msgs = _messages(course)
    assert any("незнакомое слово «cerveza»" in m for m in msgs)
    assert any("«cerveza» вводится позже" in m and "неверный вариант" in m for m in msgs)
    assert not any("cafés" in m for m in msgs)   # нарочно неверная форма — не ошибка


def test_site_content_is_valid(site):
    lexicon = Lexicon(site)
    assert [str(i) for i in check(site, lexicon)] == []
    assert [str(i) for i in lexicon.check()] == []


def test_channel_has_no_site_blocks(course, tmp_path):
    assert channel_issues(course) == []
    bad = _course(tmp_path, [{"id": "l", "kind": "practice", "blocks": [{"write": ["Кофе => el café"]}]}])
    assert channel_issues(bad) and SITE_ONLY_BLOCKS >= {"learn", "choose", "write", "match", "sort", "build", "mission", "more", "compare"}


def test_lesson_ids_and_order_unchanged(site):
    """Прогресс учеников хранится по id уроков: перестройка их не меняет и не переставляет."""
    ids = json.loads((Path(__file__).parent / "data" / "site_lesson_ids.json").read_text(encoding="utf-8"))
    assert [lesson.id for lesson in site.lessons] == ids
    assert len(site.units) == len({i.split('/')[0] for i in ids})   # темы A2 дописываются в конец списка
    # Уроки, вставленные внутрь темы при ремонте A0–A1 (аудит MYTHOS), не сдвигают прежние id: их порядок прежний.
    inserted = {"numeros/decenas", "en_clase/alfabeto", "casa/ficha", "comida/frutas", "experiencias/hecho_visto"}
    assert inserted <= set(ids)


def test_site_data_of_scenario(site):
    data = site_data(site, load_cards(CONTENT), units={1})
    lessons = {x["id"]: x for x in data["lessons"]}
    first = lessons["saludos/vocab1"]
    assert first["scripted"] and first["goal"]
    kinds = [b["t"] for b in first["blocks"]]
    assert kinds.index("learn") < kinds.index("choose") < len(kinds) - 1
    learn = [b for b in first["blocks"] if b["t"] == "learn"]
    assert [w for b in learn for w in b["words"]] == [w["es"] for w in first["words"]]
    choose = next(b for b in first["blocks"] if b["t"] == "choose")
    assert choose["items"][0]["o"][0][1] == "¡Buenos días!"   # первый вариант — верный, страница перемешивает
    write = next(b for b in first["blocks"] if b["t"] == "write")
    assert write["items"][0]["a"][0] == "Buenos días" and write["items"][0]["format"]
    # Все 24 темы собираются, уроки идут по порядку без пропусков.
    full = site_data(site, load_cards(CONTENT))
    assert [x["n"] for x in full["lessons"]] == list(range(1, len(site.lessons)))
    json.dumps(full, ensure_ascii=False)


def test_scenario_audio(site):
    """Каждая фраза, которую страница проиграет в задании сценария, есть в записи — по тому же ключу, по которому
    её ищет страница: вопрос на слух, верный вариант, любой допустимый ответ ввода, реплика-контекст голосом
    персонажа («@голос|текст»), стороны пар и карточки групп, фраза и каждое её слово в любом допустимом порядке."""
    import re as _re

    data = site_data(site, load_cards(CONTENT))
    texts = audio_texts(data)
    clean = lambda t: " ".join(str(t).split())
    spanish = lambda t: bool(_re.search("[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]", t)) and not _re.search("[А-Яа-яЁё]", t)
    want = set()
    for lesson in data["lessons"]:
        for b in lesson["blocks"]:
            t = b["t"]
            if t == "choose":
                for it in b["items"]:
                    want |= {clean(it["say"])} - {""}
                    if spanish(it["o"][0][1]):
                        want.add(clean(it["o"][0][1]))
                    want |= {f"@{it['cast'][line[0]]['v']}|{clean(line[3])}" for line in it["lines"]}
            elif t == "write":
                for it in b["items"]:
                    want |= {clean(it["say"])} - {""}
                    want |= {clean(a) for a in _spoken(it["a"]) if spanish(a)}   # длинный шаблон — первые варианты
            elif t == "match":
                want |= {clean(x) for p in b["pairs"] for x in p[2:] if x}
            elif t == "sort":
                want |= {clean(say) for _, items in b["groups"] for _, say in items if say}
            elif t == "recap" and b.get("phrase"):
                want.add(clean(b["phrase"]))
            elif t == "build":
                for it in b["items"]:
                    for es in [it["es"], *it["alt"]]:
                        want.add(clean(es))
                        want |= {tok for tok in es.split(" ") if spanish(tok)}
    assert not [k for k in texts if not _re.search("[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]", k.rpartition("|")[2])]   # русское не записываем
    missing = sorted(want - set(texts))
    assert not missing, missing[:10]
    assert "@" in next(k for k in texts if k.startswith("@"))   # реплики-контекст — голосом персонажа
    assert not any("доброе утро" in k for k in texts)        # русская сторона пары не озвучивается


def test_context_tasks_are_bound_to_their_source(site):
    """Вопросы к диалогу, тексту и миссии не уходят в повторение и в конец урока. У перестроенного урока
    (version 2) привязка только явная: src — номер блока-источника выше по уроку или free; у прежних — метка ctx."""
    data = site_data(site, load_cards(CONTENT))
    for lesson in data["lessons"]:
        blocks, seen = lesson["blocks"], False
        if lesson["version"] >= 2:
            for k, b in enumerate(blocks):
                seen = seen or b["t"] in ("dialogue", "reading", "mission")
                if b["t"] in ("choose", "write") and seen:
                    for it in b["items"]:
                        assert "src" in it or it.get("free"), (lesson["id"], b.get("title"), it.get("q"))
                        if "src" in it:
                            assert it["src"] < k and blocks[it["src"]]["t"] in ("dialogue", "reading", "mission"), (lesson["id"], it.get("q"))
                assert "ctx" not in b, lesson["id"]
            continue
        ctx = mission = False
        for b in blocks:
            if b["t"] == "mission":
                mission = True
            if b["t"] in ("dialogue", "reading", "mission"):
                ctx = True
            elif b["t"] in ("learn", "rule", "compare", "table", "header", "examples", "conjugation", "list"):
                ctx = mission
            if b["t"] in ("choose", "write"):
                assert bool(b.get("ctx")) == ctx, (lesson["id"], b["t"], b.get("title"))


def test_rebuilt_course_standard(site):
    """Стандарт перестройки A0–A1 (docs/site_lessons_guide.md): короткие порции слов, микроцель у каждого
    урока-сценария, ни одного упражнения с автодистракторами и задания-самопроверки, верный вариант не выдаёт себя длиной."""
    from espanol.markup import plain

    for lesson in site.lessons:
        types = {b.type for b in lesson.blocks}
        assert not types & {"exercise", "task"}, f"{lesson.id}: старые блоки exercise/task"
        if lesson.scripted:
            assert lesson.goal or lesson.supplemental, f"{lesson.id}: нет goal"
            assert all(len(b.data) <= 6 for b in lesson.blocks if b.type == "learn"), lesson.id
        elif lesson.kind not in ("intro", "quiz", "final"):
            raise AssertionError(f"{lesson.id}: урок не переписан сценарием")
    for unit in site.units:
        items = [it for L in unit.lessons for b in L.blocks if b.type == "choose" for it in b.data["items"]]
        if len(items) < 5:
            continue
        longest = sum(1 for it in items if (lens := [len(plain(o)) for o in it["options"]])[0] == max(lens) and lens.count(max(lens)) == 1)
        assert longest / len(items) <= 0.6, f"тема {unit.number}: верный вариант самый длинный в {longest} из {len(items)}"


def test_no_new_content_warnings(site):
    """Аудит MYTHOS, этап 4: новых предупреждений о содержании заданий нет (их исправляют в уроке), а снятые
    удалены из content/site/lint_baseline.json (python tools/lint_baseline.py)."""
    from espanol.content_lint import baseline, warnings

    found = {key for key, _ in warnings(site, Lexicon(site))}
    known = baseline()
    assert not sorted(found - known), "новые предупреждения: исправьте урок"
    assert not sorted(known - found), "предупреждение снято — обновите список: python tools/lint_baseline.py"


def test_content_lint_catches_audit_errors(tmp_path):
    """Проверки ловят ошибки из реестра аудита: настоящая форма другого времени в неверном варианте (comimos),
    транскрипция без согласной ([бальо́н]), цитата evidence, которой нет в источнике, перегруженный урок."""
    from espanol.content_lint import _pron_issue, evidence_issues, warnings

    assert _pron_issue("el balcón", "бальо́н") == "к"
    assert _pron_issue("el balcón", "балько́н") is None
    assert _pron_issue("el invierno", "имбьэ́рно") is None
    assert _pron_issue("la Nochevieja", "ночэбье́ха") is None
    assert _pron_issue("celebrar", "θэлэбра́р") is None
    words = ["comer — есть", "el restaurante — ресторан", "nosotros — мы", "en — в", "la casa — дом", "ellos — они",
             "el pan — хлеб", "el agua — вода", "la mesa — стол"]
    unit = {"id": "u", "number": 0, "level": "A1", "title": "t", "lessons": [
        {"id": "w", "kind": "vocab", "version": 2, "vocab": words, "blocks": [{"learn": [w.split(" — ")[0] for w in words]}]},
        {"id": "q", "kind": "quiz", "version": 2, "check": "soft", "blocks": [
            {"dialogue": {"id": "d", "lines": ["Ana: Comemos en un restaurante. | Мы едим в ресторане."]}},
            {"choose": {"source": "d", "items": [{"q": "¿Dónde comen?", "options": "En un restaurante. | En casa.",
                                                   "evidence": "Comemos en casa."}]}}],
         "quiz": [{"q": "Nosotros ___ en un restaurante.", "options": "comemos | comimos | comen"}]}]}
    (tmp_path / "units").mkdir()
    (tmp_path / "course.yaml").write_text(yaml.safe_dump({"title": "t", "names": {"female": ["Ana"]}}, allow_unicode=True), encoding="utf-8")
    (tmp_path / "skills.yaml").write_text("{}", encoding="utf-8")
    (tmp_path / "units" / "00_u.yaml").write_text(yaml.safe_dump(unit, allow_unicode=True), encoding="utf-8")
    course = load_course(tmp_path)
    issues = evidence_issues(course.lessons[1])
    assert issues and "нет в источнике" in issues[0]
    keys = [k for k, _ in warnings(course)]
    assert "u/q|tense|comimos" in keys
    assert "u/w|words" in keys


def test_exam_variants_expand_with_one_group_and_keep_shape():
    """Аудит MYTHOS, этап 5: variants у задания итога — равноценные замены для пересдачи. Разворачиваются в задания
    блока с общей группой vg и навыком задания; вариант другой формы (на слух / без звука, с репликой / без),
    со своим навыком или без альтернативы noaudio — ошибка содержания."""
    b = parse_block({"choose": {"items": [{"q": "A", "options": "sí | no", "skill": "greet",
                                          "variants": [{"q": "B", "options": "no | sí"}, {"q": "C", "options": "sí | no"}]},
                                         {"q": "D", "options": "sí | no"}]}}, "t")
    items = b.data["items"]
    assert [(it["q"], it.get("vg")) for it in items] == [("A", 0), ("B", 0), ("C", 0), ("D", None)]
    assert all(it["meta"]["skill"] == ["greet"] for it in items[:3])
    w = parse_block({"write": {"items": [{"q": "x", "a": "1", "answer": "number", "variants": [{"q": "y", "a": "2"}]}]}}, "t")
    assert [it.get("answer") for it in w.data["items"]] == ["number", "number"]   # тип ответа наследуется
    na = {"q": "¿?", "options": "sí | no"}
    bad = [{"q": "B", "options": "no | sí", "skill": "other"},          # свой навык
           {"say": "Hola", "options": "sí | no", "noaudio": na},          # на слух, а задание — нет
           {"q": "B", "options": "no | sí", "source": "d"}]               # свой источник
    for v in bad:
        with pytest.raises(ContentError):
            parse_block({"choose": {"items": [{"q": "A", "options": "sí | no", "variants": [v]}]}}, "t")
    with pytest.raises(ContentError, match="noaudio"):
        parse_block({"choose": {"items": [{"say": "Hola", "options": "sí | no", "noaudio": na,
                                           "variants": [{"say": "Adiós", "options": "sí | no"}]}]}}, "t")


def test_review_bank_blocks_need_skill_and_no_source():
    """ENG-09 / SYS-11: bank: true — банк повторения навыков; задания самостоятельные (free) и с навыком."""
    b = parse_block({"choose": {"bank": True, "skill": "greet", "items": [{"q": "¿?", "options": "sí | no"}]}}, "t")
    assert b.meta["bank"] and b.meta["free"]
    with pytest.raises(ContentError, match="навык"):
        parse_block({"write": {"bank": True, "items": [{"q": "x", "a": "sí"}]}}, "t")
    with pytest.raises(ContentError, match="источник"):
        parse_block({"choose": {"bank": True, "skill": "greet", "source": "d", "items": [{"q": "¿?", "options": "sí | no"}]}}, "t")
    with pytest.raises(ContentError, match="bank"):
        parse_block({"match": {"bank": True, "skill": "greet", "pairs": ["sí — да", "no — нет"]}}, "t")


def test_build_marks_are_not_tiles():
    """Тире между репликами — не слово: в пределе 2–10 слов и в другом порядке (alt) его не считаем."""
    ten = "¿Uno dos tres cuatro cinco? — Seis siete ocho nueve diez."
    lesson = type("L", (), {"version": 2})()
    ok = parse_block({"build": [{"es": ten, "ru": "x"}, {"es": "Sí. — Vale, Ana.", "ru": "x", "alt": ["Vale, Ana, sí."]}]}, "t")
    assert not _block_issues(lesson, ok)
    bad = parse_block({"build": [{"es": "Sí. — Vale, Ana.", "ru": "x", "alt": ["Vale — Ana."]}]}, "t")
    assert any("из тех же плиток" in x for x in _block_issues(lesson, bad))
    joined = parse_block({"build": [{"es": "Sí, Ana.", "ru": "x", "extra": ["no | bien"]}]}, "t")
    assert any("списком" in x for x in _block_issues(lesson, joined))


# Просьба автора 27–28 декабря 2026: «Hola, soy Ana, ¿y tú?» верно и без yo.
def test_build_alt_may_drop_only_subject_pronoun():
    def issues(es, alt):
        return _block_issues(None, parse_block({"build": [{"es": es, "ru": "x", "alt": [alt]}]}, "t"))

    assert issues("Hola, yo soy Ana, ¿y tú?", "Hola, soy Ana, ¿y tú?") == []
    assert issues("¿Quién es él? — Él es Diego.", "¿Quién es? — Es Diego.") == []
    assert issues("A mí me interesa el cine.", "Me interesa el cine.") == []
    for es, alt in [("Yo no soy Ana.", "Soy Ana."), ("Yo soy Ana.", "Tú soy Ana."), ("El café es bueno.", "Es bueno."),
                    ("Voy a mí casa a pie.", "Voy mí casa a pie."), ("Soy Ana.", "Yo soy Ana.")]:
        assert any("тех же плиток" in x for x in issues(es, alt)), (es, alt)
