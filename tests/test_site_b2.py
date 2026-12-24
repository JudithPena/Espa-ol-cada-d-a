"""B2 на сайте: формы на -se, пометка регистра, второй образец письма; устройство тем и покрытие справочника."""

import json
import re
from pathlib import Path

import pytest

from espanol import morphology as m
from espanol.course import FEATURES, ContentError, load_course, parse_vocab
from espanol.lexicon import generated_forms
from espanol.site import _word

ROOT = Path(__file__).resolve().parent.parent
OPEN_TASKS = 20      # открытых заданий в теме: письмо и свои реплики в разговоре (docs/b2_course_plan.md, раздел 3)


@pytest.fixture(scope="module")
def site():
    return load_course(ROOT / "content" / "site")


@pytest.fixture(scope="module")
def b2(site):
    return [u for u in site.units if u.level == "B2"]


# ---------------------------------------------------------------- движок

@pytest.mark.parametrize("verb, forms", [
    ("hablar", "hablase hablases hablase hablásemos hablaseis hablasen"),
    ("haber", "hubiese hubieses hubiese hubiésemos hubieseis hubiesen"),
    ("ir", "fuese fueses fuese fuésemos fueseis fuesen"),
    ("pedir", "pidiese pidieses pidiese pidiésemos pidieseis pidiesen"),
])
def test_imperfect_subjunctive_in_se(verb, forms):
    assert m.imperfect_subjunctive_se(verb) == forms.split()


def test_se_forms_wait_for_their_own_topic():
    tener = parse_vocab("tener — иметь", "тест")
    assert "tuviese" not in generated_forms(tener, {"imperfect_subjunctive"})
    assert "tuviese" in generated_forms(tener, {"imperfect_subjunctive_se"})
    assert "imperfect_subjunctive_se" in FEATURES


def test_register_label_reaches_the_card():
    lio = parse_vocab("🧶 el lío [ли́о] — путаница {reg: разговорное} :: ¡Qué lío! — Ну и путаница!", "тест")
    assert _word(lio, None)["reg"] == "разговорное"
    with pytest.raises(ContentError):
        parse_vocab("el lío — путаница {reg: просторечие}", "тест")


# ---------------------------------------------------------------- темы

def _open_tasks(unit) -> int:
    """Письма и ходы разговора, где ученик строит ответ сам. Выбор варианта в разговоре не считаем."""
    n = 0
    for lesson in unit.lessons:
        for b in lesson.blocks:
            if b.type == "compose":
                n += len(b.data["items"])
            elif b.type == "chat":
                n += sum(it["kind"] in ("compose", "write", "build") for it in b.data["items"])
    return n


def test_every_topic_asks_to_speak_and_write(b2):
    for unit in b2:
        assert _open_tasks(unit) >= OPEN_TASKS, f"{unit.id}: открытых заданий {_open_tasks(unit)}"


def test_topic_tests_ask_to_produce_and_to_listen(b2):
    for unit in b2:
        for lesson in unit.lessons:
            if lesson.kind != "quiz":
                continue
            tasks = [(b.type, bool(it.get("say"))) for b in lesson.blocks if b.type in ("choose", "write", "build", "compose") for it in b.data["items"]]
            tasks += [("choose", False)] * len(lesson.quiz)
            made = sum(kind != "choose" for kind, _ in tasks)
            assert 14 <= len(tasks) <= 16, lesson.id
            assert made * 2 >= len(tasks), f"{lesson.id}: ввода и сборки {made} из {len(tasks)}"
            assert sum(ear for _, ear in tasks) >= 4, f"{lesson.id}: мало заданий на слух"


def test_every_topic_ends_with_a_test_and_has_a_long_text(b2):
    for unit in b2:
        kinds = [lesson.kind for lesson in unit.lessons if lesson.kind != "finale"]
        assert kinds[-1] in ("quiz", "final"), unit.id
        readings = [b.data["text"] for lesson in unit.lessons for b in lesson.blocks if b.type == "reading"]
        assert any(len(re.findall(r"\w+", t)) >= 400 for t in readings), f"{unit.id}: нет текста от 400 слов"


def test_final_exam_is_a_control_of_the_whole_level(b2):
    """Экзамен B2: 30 заданий, порог 80 % (check: control), не меньше половины — ввод и сборка, по два текста на слух и на чтение."""
    exams = [lesson for unit in b2 for lesson in unit.lessons if lesson.kind == "final"]
    assert len(exams) == 1, "экзамен уровня — один, в последней теме"
    exam = exams[0]
    assert exam.check == "control"
    items = [(b.type, it) for b in exam.blocks if b.type in ("choose", "write", "build") for it in b.data["items"]]
    assert len(items) == 30
    assert all(it["meta"].get("skill") for _, it in items)
    assert sum(kind != "choose" for kind, _ in items) * 2 >= len(items)
    assert len({tag for _, it in items for tag in it["meta"]["skill"]}) >= 25
    kinds = [b.type for b in exam.blocks]
    assert kinds.count("dialogue") >= 2 and kinds.count("reading") >= 2


def test_spanish_rules_have_a_translation_on_tap(b2):
    """Правило — по-испански, перевод — в свёрнутом «По-русски» сразу под ним."""
    for unit in b2:
        for lesson in unit.lessons:
            for b, after in zip(lesson.blocks, [*lesson.blocks[1:], None]):
                if b.type not in ("note", "rule", "tip"):
                    continue
                assert not re.search(r"[А-Яа-яЁё]{3,}", str(b.data)), f"{lesson.id}: правило не по-испански — {str(b.data)[:60]}"
                assert after is not None and after.type == "more" and re.search(r"[а-яё]{3,}", after.data["text"]), \
                    f"{lesson.id}: у правила нет перевода — {str(b.data)[:60]}"


def test_reference_entries_of_ready_topics_are_introduced(b2):
    """Каждая запись справочника и добавки, назначенная теме в docs/b2_vocab_map.md, введена в уроке этой темы."""
    plan = (ROOT / "docs" / "b2_vocab_map.md").read_text(encoding="utf-8")
    path = ROOT / "docs" / "b2_vocab_coverage.json"
    done = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    for unit in b2:
        section = re.search(rf"^## {unit.number} .*?(?=^## |\Z)", plan, re.S | re.M)
        want = set(re.findall(r"^\| (Д?\d+) \|", section.group(0), re.M)) if section else set()
        got = done[unit.id]
        assert want <= set(got), f"{unit.id}: не введены {sorted(want - set(got))}"
        assert set(got.values()) <= {lesson.id.split("/")[-1] for lesson in unit.lessons}


def test_b2_is_open_on_the_main_site(site, b2):
    # Уровень открыт по слову автора 24 декабря 2026.
    opened = site.settings["site_open_units"]
    assert opened is None or {u.number for u in b2} <= set(opened)
