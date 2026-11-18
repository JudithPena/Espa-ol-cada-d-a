"""Source coverage and study flow for units 110–115."""
import hashlib
import json
from pathlib import Path

import pytest

from espanol.grammar import GRAMMAR, load_grammar


SOURCE_COUNTS = {
    110: (9, 9, 7, 6),
    111: (8, 11, 8),
    112: (6, 10, 11),
    113: (8, 4, 9, 8),
    114: (7, 8, 8, 9),
    115: (8, 9, 9, 6),
}


@pytest.fixture(scope="module")
def units():
    return {u["number"]: u for u in load_grammar() if u["number"] in SOURCE_COUNTS}


@pytest.mark.parametrize("number", SOURCE_COUNTS)
def test_source_items_and_study_flow(units, number):
    unit = units[number]
    assert len(unit["exercises"]) == len(SOURCE_COUNTS[number])
    for index, count in enumerate(SOURCE_COUNTS[number], 1):
        group = unit["exercises"][index - 1]
        assert group["id"] == f"{number}.{index}"
        assert group["preview"]["answer"]
        assert [q["sourceRef"] for q in group["questions"]] == [
            f"{number}.{index}.{item}" for item in range(2, count + 1)
        ]
        route = unit["learningOrder"]
        assert all(route.index(f"section:{s}") < route.index(f"exercise:{group['id']}")
                   for s in group["theorySections"])
        for question in group["questions"]:
            assert question["translation"] and question["explain"]
            if question.get("image"):
                assert question["image"].startswith("data:image/webp;base64,")
                assert question["imageAlt"]
            if not (question.get("options") or question.get("tiles")):
                assert "".join(question["inputChars"]) == "áéíóúüñ"
                assert group["accentPolicy"] == "strict"
            if group.get("comicBankLabel") and question.get("comicVerb"):
                assert question["comicVerb"] in group["comicVerbs"]
    assert unit["learningOrder"][-1] == "summary"
    assert 3 <= len(unit["summary"]["topicMap"]["cards"]) <= 8
    assert all(len(section["check"]["questions"]) == 3 for section in unit["sections"])


@pytest.mark.parametrize("number", SOURCE_COUNTS)
def test_previous_units_are_untouched(number):
    path = Path(f"tests/data/grammar_before_unit{number}.json")
    hashes = json.loads(path.read_text(encoding="utf-8"))
    files = {p.name: p for p in GRAMMAR.glob("[0-9]*.json") if int(p.name[:3]) < number}
    assert hashes.keys() == files.keys()
    for name, file in files.items():
        data = file.read_bytes().replace(b"\r\n", b"\n")
        assert hashlib.sha256(data).hexdigest() == hashes[name], name


def test_linked_gaps_and_personal_forms(units):
    questions = {
        q["sourceRef"]: q
        for unit in units.values() for group in unit["exercises"] for q in group["questions"]
    }
    date_range = questions["110.3.2"]
    assert date_range["gapWordCounts"] == [1, 1]
    assert {"de a", "desde hasta"} <= set(date_range["answers"])
    assert questions["111.2.9"]["gapWordCounts"] == [1, 1]
    assert questions["113.1.2"]["optionLabels"]["∅"] == "Без предлога"
    assert set(questions["114.3.3"]["answers"]) == {"contra", "para"}
    assert questions["115.4.3"]["answers"] == ["conmigo"]
    assert questions["115.4.5"]["answers"] == ["de mí"]
