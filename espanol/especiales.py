"""Праздничные посты вне курса: content/especiales/<id>.yaml.

Одна статья с обложкой, карточками слов и озвучкой. У поста нет номера, прогресс публикации
он не меняет и в дневной лимит уроков не входит. Отправляется только вручную:
«Тест урока в личку» с lesson = especial:<id> (сначала личка, в канал — после «можно» автора).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

import yaml

from . import cards
from .course import ContentError, Course, Lesson, Unit, parse_lesson
from .lexicon import Lexicon, generated_forms, lesson_texts
from .markup import checkable, escape, plain, strip_tags, to_html
from .render import Message
from .rich import RichMedia, RichMessage, RichRenderer, rich_problems
from .tokens import spanish_words

ESPECIAL_REF = re.compile(r"especial:([\w-]+)$")


@dataclass
class Especial:
    id: str
    kicker: str
    heading: str
    emoji: str
    subtitle: str
    tags: list[str]
    lesson: Lesson


def is_especial_ref(ref: str) -> bool:
    return bool(ESPECIAL_REF.match(str(ref)))


def load_especial(content_dir: str | Path, course: Course, ref: str) -> Especial:
    match = ESPECIAL_REF.match(str(ref))
    path = Path(content_dir) / "especiales" / f"{match.group(1) if match else ref}.yaml"
    if not path.is_file():
        raise KeyError(f"нет праздничного поста «{ref}»")
    raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    where = f"especiales/{path.name}"
    for key in ("id", "title", "heading", "blocks"):
        if key not in raw:
            raise ContentError(f"{where}: нет поля {key}")
    unit = Unit(id="especial", number=0, level="A1", title="Праздничный пост", goals=[])
    lesson = parse_lesson({
        "id": raw["id"], "kind": "culture", "title": raw["title"], "vocab": raw.get("vocab"),
        "blocks": raw["blocks"], "forms": raw.get("forms"), "allow": raw.get("allow"), "audio": True,
    }, unit, where)
    lesson.index = len(course.lessons) - 1  # проверка слов и подписи — как после всего курса
    return Especial(str(raw["id"]), str(raw.get("kicker", "")), str(raw["heading"]), str(raw.get("emoji", "")),
                    str(raw.get("cover_subtitle", "")), [str(t) for t in raw.get("tags") or []], lesson)


class EspecialRenderer(RichRenderer):
    def render_especial(self, post: Especial) -> list[Message]:
        lesson = post.lesson
        media: list[RichMedia] = []
        out: list[str] = []
        if self.images:
            media.append(RichMedia("cover", "photo", draw=lambda: cards.cover(
                post.kicker, plain(lesson.title), post.subtitle, post.emoji)))
            out.append('<figure><img src="tg://photo?id=cover"/></figure>')
        out.append(f"<h2>{escape(post.emoji)} {to_html(post.heading)}</h2>")
        voices: dict[str, str] = {}
        out += [self._block(block, lesson, media, voices) for block in lesson.blocks]
        if post.tags:
            out.append("<p>" + " ".join(f"#{escape(t)}" for t in post.tags) + "</p>")
        # Флаг у перевода не ставим, как и в разборах видео.
        return [RichMessage("".join(out).replace("🇷🇺 ", "🔤 "), media)]

    def _audio(self, lesson: Lesson, media: list[RichMedia], segments: list[tuple[str, str]],
               name: str, caption: str = "", pauses: bool = False) -> str:
        """Как у урока, но без «Lección N» в названии трека."""
        out = super()._audio(lesson, media, segments, name, caption, pauses)
        if out:
            media[-1].title = f"{plain(lesson.title)} · {name}"
        return out


def especial_problems(post: Especial, lexicon: Lexicon, message: RichMessage) -> list[str]:
    """Лимиты Telegram и правило «только пройденные слова»."""
    lesson = post.lesson
    known = {w.lower() for w in [*lesson.forms, *lesson.allow]}
    for item in lesson.vocab:
        known |= item.base_forms() | generated_forms(item, lexicon.features_at[lesson.index])
    problems = [f"{post.id}: {p}" for p in rich_problems(message)]
    for place, text in [("заголовок", post.heading), *lesson_texts(lesson)]:
        for word in spanish_words(checkable(strip_tags(text))):
            if word.lower() not in known and lexicon.unknown_words(word, lesson):
                problems.append(f"{post.id}, {place}: слово «{word}» не пройдено и не разобрано в vocab")
    return problems
