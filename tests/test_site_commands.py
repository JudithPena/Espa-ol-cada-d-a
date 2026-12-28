"""Испанские заголовки упражнений: расписание content/site/commands.yaml и то, что видит ученик."""
from __future__ import annotations

import re
from pathlib import Path

import pytest

from espanol.commands import Commands, load_commands
from espanol.course import ContentError, load_course
from espanol.site import lesson_data

SITE = Path(__file__).resolve().parent.parent / "content" / "site"
GLOSS = re.compile(r' <small class="cmd">(.*?)</small>$')


@pytest.fixture(scope="module")
def course():
    return load_course(SITE)


@pytest.fixture(scope="module")
def pages(course):
    """Данные уроков A0–B1 до и после расписания: (урок, блок, прежний заголовок)."""
    lessons = [lesson_data(lesson, {}) for lesson in course.lessons if lesson.level < "B2"]
    before = [[b.get("title") for b in page["blocks"]] for page in lessons]
    course.commands.apply(lessons)
    return [(page, block, old) for page, olds in zip(lessons, before) for block, old in zip(page["blocks"], olds)]


def _shown(pages):
    return [(page, block, GLOSS.sub("", block["title"])) for page, block, old in pages if block.get("title") != old]


def test_every_russian_title_of_the_schedule_exists(course, pages):
    used = {old for _, _, old in pages}
    for rule in course.commands.rules:
        assert rule["titles"] & used, rule


def test_first_topic_of_a_command_shows_the_translation(course, pages):
    first: dict[str, int] = {}
    for page, _, title in _shown(pages):
        first[title] = min(page["unit"], first.get(title, 99))
    assert len(first) >= 25
    for page, block, title in _shown(pages):
        new = page["unit"] == first[title] or page["unit"] in course.commands.gloss_units
        assert bool(GLOSS.search(block["title"])) == new, (page["id"], block["title"])


def test_commands_grow_from_level_to_level(pages):
    share = {}
    for level in ("A0", "A1", "A2", "B1"):
        tasks = [b for page, b, _ in pages if page["level"] == level and b["t"] in ("choose", "write", "build", "match")]
        share[level] = sum(not re.search("[а-яё]", GLOSS.sub("", b["title"] or "а"), re.I) for b in tasks) / len(tasks)
    assert share["A0"] < 0.2 < share["A1"] < 0.6 < share["A2"] and share["B1"] > 0.65, share


def test_title_matches_the_task(pages):
    for page, block, title in _shown(pages):
        items = block.get("items") or []
        where = (page["id"], title)
        if "Escucha" in title and "responde" not in title:
            assert all(it.get("say") for it in items), where
        if re.search("Completa la frase|que falta|Pon el verbo|Elige la forma|Recuerda", title):
            assert all("___" in it["q"] for it in items), where
        if re.search(r"\bpalabra\b", title) and block["t"] == "write":
            assert not any(" " in it["a"][0].strip() for it in items), where


def test_schedule_errors_are_reported():
    with pytest.raises(ContentError, match="нет перевода"):
        Commands({"rules": [{"titles": ["Послушайте"], "from": {9: "Escucha"}}]})
    with pytest.raises(ContentError, match="неизвестное"):
        Commands({"gloss": {"Escucha": "послушайте"}, "cards": {"hum": {9: "Escucha"}}})
    assert load_commands(SITE.parent / "nowhere") is None
