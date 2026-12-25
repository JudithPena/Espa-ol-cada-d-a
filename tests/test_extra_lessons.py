"""Уроки канала после курса (с 151): порядок, id, лимиты Telegram, спрятанное аудирование."""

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
    assert [lesson.number for lesson in extra.lessons] == list(range(151, 151 + len(extra.lessons)))
    ids = [lesson.id for lesson in extra.lessons]
    assert ids[0] == "mas/b01_01" and ids[31] == "a2/01_01" and ids[250] == "b1/01_01"  # по ним хранится прогресс
    assert len(set(ids) | {lesson.id for lesson in course.lessons}) == len(ids) + len(course.lessons)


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


def test_recall_differs_from_the_previous_lesson(extra):
    """«Repaso» не повторяется слово в слово два урока подряд (раньше так было в 71 уроке)."""
    recalls = [message.html.rpartition("<h3>🔁")[2].partition("<p>#")[0] for _, message in extra.items]
    same = [lesson.number for (lesson, _), a, b in zip(extra.items[1:], recalls, recalls[1:]) if a and a == b]
    assert same == []


def test_no_author_marks_in_posts(extra):
    assert [lesson.number for lesson, message in extra.items if "Возможный повтор" in message.html] == []


def test_queue_continues_after_the_course(course, renderer, tmp_path, extra):
    done = [lesson.id for lesson in course.lessons]
    pub = make(course, renderer, tmp_path, extra, done[:-1])
    assert pub.next_lesson(pub.state())[0].id == done[-1]
    pub = make(course, renderer, tmp_path, extra, done)
    first, _ = pub.next_lesson(pub.state())
    assert first.number == 151
    assert "151" in pub.publish_next(dry_run=True)
    [message] = pub.render(first)
    assert isinstance(message, RichMessage) and "Lección 151" in message.html
    pub = make(course, renderer, tmp_path, extra, done + [lesson.id for lesson in extra.lessons])
    assert "полностью опубликован" in pub.publish_next()


def test_b1_continues_after_a2(extra):
    """Первый урок B1 — 401, тема 54; его «Repaso» повторяет слова A2, а не остаётся пустым."""
    lesson = extra.get("401")
    assert (lesson.id, lesson.level, lesson.unit.number) == ("b1/01_01", "B1", 54)
    assert "🔁 Repaso" in extra.message(lesson).html
    assert "🔁 Repaso" not in extra.message(extra.get("182")).html  # A2 начинался со своих слов


def test_interrupted_extra_lesson_resumes(course, renderer, tmp_path, extra):
    pub = make(course, renderer, tmp_path, extra, [lesson.id for lesson in course.lessons])
    state = pub.state()
    state.current = {"id": "a2/01_01", "sent": 0}
    assert pub.next_lesson(state)[0].number == 182


def test_lesson_by_number_and_id(course, renderer, tmp_path, extra):
    pub = make(course, renderer, tmp_path, extra, [])
    last = extra.lessons[-1]
    assert pub.lesson(str(last.number)).id == pub.lesson(last.id).id == last.id
    assert pub.lesson("8") is course.lesson(8)
    with pytest.raises(KeyError):
        pub.lesson(str(last.number + 1))


def test_published_extra_lesson_can_be_rewritten(course, renderer, tmp_path, extra):
    """«Тест урока в личку» с номером поста: исправленный урок после курса заменяет вышедший пост."""
    from test_publisher import FakeAPI

    api = FakeAPI()
    pub = Publisher(course, renderer, api, "@test", tmp_path / "state.json", delay=0, extra=extra,
                    synth=lambda segments, **_: b"\xff\xf3\x64\xc0" + bytes(140))
    pub.edit_rich("@test", 77, pub.lesson("182"))
    message_id, html = api.edited
    assert message_id == 77 and "Lección 182" in html
