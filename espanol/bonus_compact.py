"""Уроки канала после финала A1: дополнение A0–A1 (151–181), уровни A2 (182–400) и B1 (с 401).

Содержание — в bonus_compact.json, bonus_a2.json и bonus_b1.json рядом с этим файлом (посты B1 удобно
писать и проверять через tools/channel_draft.py). Уроки выходят в канал по общему
расписанию сразу после последнего урока из content/units (см. publisher.py) и не участвуют в курсе:
словарь, интервальные повторения, колоды бота и сайт о них не знают. Номера идут подряд за курсом канала.

id урока («mas/b01_01», «a2/01_01», «b1/01_01») хранится в state/state.json: после публикации его не меняем.
"""

from __future__ import annotations

import json
import re
from copy import copy
from dataclasses import dataclass
from html import escape
from pathlib import Path

from . import cards
from .course import Course, Lesson, Unit, parse_lesson
from .render import KIND_ES, LABELS, Renderer
from .rich import RichMedia, RichMessage, RichRenderer, details


@dataclass(frozen=True)
class Series:
    key: str      # первая часть id урока
    file: str
    lesson: int   # номер последнего урока перед серией
    unit: int     # номер последней темы перед серией
    pending: str = ""  # урок, чьи новые слова не идут в очередь повторения
    carry: bool = False  # первые уроки повторяют слова прошлой серии


SERIES = (Series("mas", "bonus_compact.json", 150, 23, "Б11.03"),
          Series("a2", "bonus_a2.json", 181, 34),
          Series("b1", "bonus_b1.json", 400, 53, carry=True))


def load(series: Series) -> list[dict]:
    return json.loads(Path(__file__).with_name(series.file).read_text(encoding="utf-8"))


def lesson_id(series: Series, code: str) -> str:
    return f"{series.key}/{code.lower().replace('б', 'b').replace('.', '_')}"


class _Labels:
    """Подписи для RichRenderer без словаря курса: по-русски в A0, по-испански с A1."""
    _voice = Renderer._voice

    def __init__(self, course: Course):
        self.course = course

    def _label(self, key: str, lesson: Lesson) -> str:
        return LABELS[key][int(lesson.level != "A0")].replace("🇷🇺", "🌐")


def _render_series(series: Series, course: Course, pending: list, old: list) -> list[tuple[Lesson, RichMessage]]:
    """Статьи серии. pending — слова, которые ещё не повторяли, old — все пройденные, давно не встречавшиеся
    первыми: оба списка пополняются."""
    rich = RichRenderer(_Labels(course), images=True)
    out, number = [], series.lesson
    for module in load(series):
        unit = Unit(f"{series.key}{module['n']}", series.unit + module["n"], module["level"],
                    module["name"], [module["goal"]])
        for position, post in enumerate(module["posts"]):
            lesson = parse_lesson(post, unit, post["id"])
            number += 1
            lesson.id, lesson.index = lesson_id(series, post["id"]), number
            unit.lessons.append(lesson)
            html, media = _article(rich, lesson, post, first=position == 0)
            keep_out = post["id"] == series.pending
            if keep_out:
                pending.extend(lesson.vocab)
            if old:
                html += _recall(lesson, old, pending)
            if not keep_out:
                pending.extend(lesson.vocab)
            old.extend(lesson.vocab)
            html += f"<p>#EspañolCadaDía #{lesson.level} #{lesson.kind_tag.lstrip('#')}</p>"
            out.append((lesson, RichMessage(html, media)))
    return out


def _article(rich: RichRenderer, lesson: Lesson, post: dict, first: bool) -> tuple[str, list[RichMedia]]:
    unit = lesson.unit
    title = f"Lección {lesson.number} · {lesson.level} · Tema {unit.number}"
    kind = lesson.kind_label if lesson.level == "A0" else KIND_ES.get(lesson.kind, lesson.kind_label)
    media = [RichMedia("cover", "photo", draw=lambda: cards.cover(
        title, lesson.title, unit.title, lesson.kind_emoji))]
    out = ['<figure><img src="tg://photo?id=cover"/></figure>',
           f"<p>🇪🇸 <b>Lección {lesson.number}</b> · {lesson.level} · Tema {unit.number}. {unit.title}</p>",
           f"<h2>{lesson.kind_emoji} {kind} · {lesson.title}</h2>"]
    if first:
        goal = unit.goals[0].rstrip(".")
        out.append(f"<h3>🎯 В этой теме вы научитесь:</h3><ul><li>{goal[0].lower() + goal[1:]}</li></ul>")
    shown = 0
    for block in lesson.blocks:
        part, start = copy(lesson), len(media)
        if block.type == "words":  # слова урока могут идти двумя порциями: split — сколько в первой
            part.vocab = lesson.vocab[shown:] if shown else lesson.vocab[:post.get("split")]
        html = rich._block(block, part, media, {})
        if block.type == "words":
            for n, item in enumerate((m for m in media[start:] if m.kind == "photo"), 1):
                new_id = f"card{n + shown}"
                html = html.replace(f'?id={item.id}"', f'?id={new_id}"')
                item.id = new_id
            shown += len(part.vocab)
        for item in media[start:]:
            if item.kind == "audio":
                item.title = f"{title} · {lesson.title}"
        out.append(html)
    return "".join(out), media


def _recall(lesson: Lesson, old: list, pending: list) -> str:
    """Восемь слов на повторение: сначала ещё не повторявшиеся, затем те, что не встречались дольше всех."""
    picks = pending[:8]
    del pending[:len(picks)]
    for w in old:
        if len(picks) >= 8:
            break
        if all(x.es != w.es for x in picks):
            picks.append(w)
    shown = {id(w) for w in picks}  # показанные слова уходят в конец очереди, поэтому соседние уроки не повторяются
    old[:] = [w for w in old if id(w) not in shown] + picks
    out = [f"<h3>🔁 {'Вспомним' if lesson.level == 'A0' else 'Repaso'}</h3>"]
    for n, w in enumerate(picks):
        es, ru = f"<i>{escape(w.es)}</i>", escape(w.ru)
        out.append(details(es, f"<p>{ru}</p>") if n % 2 else details(ru, f"<p>{es}</p>"))
    return "".join(out)


class ExtraLessons:
    """Готовые статьи всех уроков после курса — по порядку выхода."""

    def __init__(self, course: Course):
        self.items, pending, old = [], [], []
        for series in SERIES:
            if not series.carry:
                pending, old = [], []
            self.items += _render_series(series, course, pending, old)
        self.lessons = [lesson for lesson, _ in self.items]
        self._by_ref = {}
        for lesson, message in self.items:
            self._by_ref[lesson.id] = self._by_ref[str(lesson.number)] = (lesson, message)

    def get(self, ref: str | int) -> Lesson | None:
        found = self._by_ref.get(str(ref))
        return found[0] if found else None

    def message(self, lesson: Lesson) -> RichMessage | None:
        found = self._by_ref.get(lesson.id)
        return found[1] if found else None


def problems(extra: ExtraLessons, course: Course) -> list[str]:
    """Проверка перед публикацией: номера и id, лимиты Telegram, голоса, картинки, скрытый текст аудирования."""
    from .rich import rich_problems

    out = []
    if extra.lessons and extra.lessons[0].number != len(course.lessons):
        out.append(f"Уроки после курса: первый номер {extra.lessons[0].number}, а курс кончается "
                   f"на {len(course.lessons) - 1}")
    ids = [lesson.id for lesson in extra.lessons]
    out += [f"Уроки после курса: повторяется id {i}" for i in sorted({i for i in ids if ids.count(i) > 1})]
    for before, after in zip(extra.lessons, extra.lessons[1:]):
        if after.number != before.number + 1:
            out.append(f"Уроки после курса: за {before.number} идёт {after.number}")
    for lesson, message in extra.items:
        where = f"Урок {lesson.number} ({lesson.id})"
        out += [f"{where}: {p}" for p in rich_problems(message)]
        if re.search(r"\*\*|(?<![\w/=])_|_(?![\w/=])", re.sub(r"<[^>]+>", " ", message.html)):
            out.append(f"{where}: незакрытая разметка _ или **")
        out += [f"{where}: нет картинки к слову «{w.es}»" for w in lesson.vocab
                if not (w.emoji or cards.picture(w.es, w.ru))]
        for block in lesson.blocks:
            if block.type not in ("dialogue", "reading"):
                continue
            if lesson.kind == "listening" and not block.data.get("hidden"):
                out.append(f"{where}: в аудировании текст должен быть под спойлером (hidden: true)")
            if block.type == "dialogue":
                speakers = {speaker for speaker, _, _ in block.data["lines"]}
                if speakers != set(block.data["voices"]):
                    out.append(f"{where}: голоса и говорящие расходятся: "
                               f"{sorted(speakers ^ set(block.data['voices']))}")
    return out
