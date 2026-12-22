"""Уроки канала после курса (151–400): порядок, id, лимиты Telegram, спрятанное аудирование."""

import json
import re

import pytest

from espanol.bonus_compact import ExtraLessons, problems
from espanol.publisher import Publisher
from espanol.rich import RichMessage


@pytest.fixture(scope="module")
def extra(course):
    return ExtraLessons(course)


def make(course, renderer, tmp_path, extra, published):
    state = tmp_path / "state.json"
    state.write_text(json.dumps({
        "published": [{"id": i, "at": "2000-01-01T00:00:00+00:00"} for i in published]}))
    return Publisher(course, renderer, None, "@test", state, delay=0, extra=extra)


def test_numbers_and_ids(extra, course):
    assert [lesson.number for lesson in extra.lessons] == list(range(151, 401))
    ids = [lesson.id for lesson in extra.lessons]
    assert ids[0] == "mas/b01_01" and ids[31] == "a2/01_01"  # по ним хранится прогресс публикации
    assert len(set(ids) | {lesson.id for lesson in course.lessons}) == 250 + len(course.lessons)


def test_no_problems(extra, course):
    assert problems(extra, course) == []


def test_listening_text_is_only_inside_details(extra):
    checked = 0
    for lesson, message in extra.items:
        if lesson.kind != "listening":
            continue
        visible = message.html
        while "<details" in visible:
            shorter = re.sub(r"<details[^>]*>(?:(?!<details).)*?</details>", "", visible, flags=re.S)
            assert shorter != visible
            visible = shorter
        for block in lesson.blocks:
            if block.type == "dialogue":
                phrases = [es for _, es, _ in block.data["lines"]]
            elif block.type == "reading":
                phrases = [block.data["text"]]
            else:
                continue
            for phrase in phrases:
                if len(phrase.split()) > 5:
                    assert phrase not in visible, (lesson.number, phrase)
                    checked += 1
    assert checked > 300


def test_queue_continues_after_the_course(course, renderer, tmp_path, extra):
    done = [lesson.id for lesson in course.lessons]
    pub = make(course, renderer, tmp_path, extra, done[:-1])
    assert pub.next_lesson(pub.load_state()).id == done[-1]
    pub = make(course, renderer, tmp_path, extra, done)
    first = pub.next_lesson(pub.load_state())
    assert first.number == 151
    assert "151" in pub.publish_next(dry_run=True)
    [message] = pub.render(first)
    assert isinstance(message, RichMessage) and "Lección 151" in message.html
    pub = make(course, renderer, tmp_path, extra, done + [lesson.id for lesson in extra.lessons])
    assert "полностью опубликован" in pub.publish_next()


def test_interrupted_extra_lesson_resumes(course, renderer, tmp_path, extra):
    pub = make(course, renderer, tmp_path, extra, [lesson.id for lesson in course.lessons])
    state = pub.load_state()
    state.current = {"id": "a2/01_01", "step": 0}
    assert pub.next_lesson(state).number == 182


def test_lesson_by_number_and_id(course, renderer, tmp_path, extra):
    pub = make(course, renderer, tmp_path, extra, [])
    assert pub.lesson("400").id == pub.lesson(extra.lessons[-1].id).id
    assert pub.lesson("8") is course.lesson(8)
    with pytest.raises(KeyError):
        pub.lesson("401")
