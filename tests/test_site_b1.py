"""B1 на сайте: формы будущего, subjuntivo и глаголов с местоимениями; устройство тем и покрытие справочника."""

import json
import re
from pathlib import Path

import pytest

from espanol import morphology as m
from espanol.course import load_course
from espanol.lexicon import Lexicon

ROOT = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="module")
def site():
    return load_course(ROOT / "content" / "site")


@pytest.fixture(scope="module")
def b1(site):
    return [u for u in site.units if u.level == "B1"]


# ---------------------------------------------------------------- морфология

@pytest.mark.parametrize("verb, forms", [
    ("hablar", "hablaré hablarás hablará hablaremos hablaréis hablarán"),
    ("ir", "iré irás irá iremos iréis irán"),
    ("tener", "tendré tendrás tendrá tendremos tendréis tendrán"),
    ("hacer", "haré harás hará haremos haréis harán"),
    ("decir", "diré dirás dirá diremos diréis dirán"),
    ("haber", "habré habrás habrá habremos habréis habrán"),
    ("mantener", "mantendré mantendrás mantendrá mantendremos mantendréis mantendrán"),
])
def test_future(verb, forms):
    assert m.future(verb) == forms.split()


@pytest.mark.parametrize("verb, forms", [
    ("hablar", "hable hables hable hablemos habléis hablen"),
    ("comer", "coma comas coma comamos comáis coman"),
    ("volver", "vuelva vuelvas vuelva volvamos volváis vuelvan"),
    ("dormir", "duerma duermas duerma durmamos durmáis duerman"),
    ("pedir", "pida pidas pida pidamos pidáis pidan"),
    ("ser", "sea seas sea seamos seáis sean"),
    ("ir", "vaya vayas vaya vayamos vayáis vayan"),
    ("dar", "dé des dé demos deis den"),
    ("saber", "sepa sepas sepa sepamos sepáis sepan"),
    ("buscar", "busque busques busque busquemos busquéis busquen"),
    ("llegar", "llegue llegues llegue lleguemos lleguéis lleguen"),
    ("empezar", "empiece empieces empiece empecemos empecéis empiecen"),
    ("coger", "coja cojas coja cojamos cojáis cojan"),
    ("conducir", "conduzca conduzcas conduzca conduzcamos conduzcáis conduzcan"),
    ("enviar", "envíe envíes envíe enviemos enviéis envíen"),
])
def test_subjunctive(verb, forms):
    assert m.subjunctive(verb) == forms.split()


def test_imperfect_subjunctive_first_person():
    got = {v: m.imperfect_subjunctive(v)[0] for v in ("ser", "tener", "poder", "hacer", "estar", "hablar")}
    assert got == {"ser": "fuera", "tener": "tuviera", "poder": "pudiera", "hacer": "hiciera", "estar": "estuviera", "hablar": "hablara"}


@pytest.mark.parametrize("verb, form", [("seguir", "siguiendo"), ("distinguir", "distinguiendo"), ("reunir", "reuniendo"), ("reñir", "riñendo")])
def test_gerund(verb, form):
    assert m.gerund(verb) == form


def test_clitics_are_known_only_after_they_are_opened(site, b1):
    lex = Lexicon(site)
    first = b1[0].lessons[0]
    assert lex.is_known("contarte", first) and lex.is_known("verlo", first)
    before = site.lessons[first.index - 1]
    assert not lex.is_known("escribirte", before)


# ---------------------------------------------------------------- темы

def _tasks(lesson):
    """(вид, на слух ли) каждого задания урока."""
    for b in lesson.blocks:
        if b.type in ("choose", "write"):
            yield from ((b.type, bool(it.get("say"))) for it in b.data["items"])
        elif b.type in ("build", "compose"):
            yield from ((b.type, False) for _ in b.data["items"])


def test_topic_tests_ask_to_produce_and_to_listen(b1):
    for unit in b1:
        for lesson in unit.lessons:
            if lesson.kind != "quiz":
                continue
            tasks = list(_tasks(lesson)) + [("choose", False)] * len(lesson.quiz)
            made = sum(k in ("write", "build", "compose") for k, _ in tasks)
            assert 12 <= len(tasks) <= 18, lesson.id
            assert made * 3 >= len(tasks), f"{lesson.id}: ввода и сборки {made} из {len(tasks)}"
            assert sum(ear for _, ear in tasks) >= 3, f"{lesson.id}: мало заданий на слух"


def test_every_topic_ends_with_a_test_and_has_long_texts(b1):
    for unit in b1:
        kinds = [lesson.kind for lesson in unit.lessons if lesson.kind != "finale"]   # после экзамена идёт «Финиш»
        assert kinds[-1] in ("quiz", "final"), unit.id
        readings = [b.data["text"] for lesson in unit.lessons for b in lesson.blocks if b.type == "reading"]
        assert any(len(re.findall(r"\w+", t)) >= 180 for t in readings), f"{unit.id}: нет текста от 180 слов"


def test_reference_entries_of_ready_topics_are_introduced(b1):
    """Каждая запись справочника, назначенная теме в docs/b1_vocab_map.md, введена в уроке этой темы."""
    plan = (ROOT / "docs" / "b1_vocab_map.md").read_text(encoding="utf-8")
    done = json.loads((ROOT / "docs" / "b1_vocab_coverage.json").read_text(encoding="utf-8"))
    for unit in b1:
        section = re.search(rf"^## {unit.number} .*?(?=^## |\Z)", plan, re.S | re.M)
        want = set(re.findall(r"^\| (\d+) \|", section.group(0), re.M)) if section else set()   # в итоговой теме новых записей нет
        got = done[unit.id]
        assert want <= set(got), f"{unit.id}: не введены {sorted(want - set(got))}"
        assert set(got.values()) <= {lesson.id.split("/")[-1] for lesson in unit.lessons}


def test_final_exam_is_a_control_of_the_whole_level(b1):
    """Итоговый тест: 30 заданий, порог 80 % (check: control), у каждого задания навык, не меньше трети — ввод и сборка."""
    exams = [lesson for unit in b1 for lesson in unit.lessons if lesson.kind == "final"]
    for exam in exams:
        assert exam.check == "control"
        items = [(b.type, it) for b in exam.blocks if b.type in ("choose", "write", "build") for it in b.data["items"]]
        assert len(items) == 30
        assert all(it["meta"].get("skill") for _, it in items)
        assert sum(kind != "choose" for kind, _ in items) * 3 >= len(items)
        assert len({tag for _, it in items for tag in it["meta"]["skill"]}) >= 20
        assert {b.type for b in exam.blocks} >= {"dialogue", "reading"}
