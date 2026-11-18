"""Source coverage and orthography contracts for units 123–126."""

import hashlib
import json
from pathlib import Path

import pytest

from espanol.grammar import GRAMMAR, load_grammar


COUNTS = {
    123: (25, 25, 10, 10),
    124: (20, 10, 20, 4),
    125: (8, 6, 9, 5),
    126: (7, 8, 8, 7),
}


@pytest.fixture(scope="module")
def units():
    return {unit["number"]: unit for unit in load_grammar() if unit["number"] in COUNTS}


@pytest.mark.parametrize("number", COUNTS)
def test_source_and_study_order(units, number):
    unit = units[number]
    route = unit["learningOrder"]
    assert route[-1] == "summary"
    assert 4 <= len(unit["summary"]["topicMap"]["cards"]) <= 8
    groups = [section["check"] for section in unit["sections"]]
    assert all(len(group["questions"]) == 3 for group in groups)
    for index, (group, count) in enumerate(zip(unit["exercises"], COUNTS[number], strict=True), 1):
        group_id = f"{number}.{index}"
        assert group["id"] == group_id
        assert group["preview"]["answer"]
        assert all(route.index(f"section:{section}") < route.index(f"exercise:{group_id}")
                   for section in group["theorySections"])
        refs = [question["sourceRef"] for question in group["questions"]]
        if (number, index) == (124, 1):
            assert set(refs) == {f"{group_id}.{item}{phase}" for item in range(2, count + 1) for phase in "ab"}
        elif (number, index) == (124, 4):
            assert refs == [f"{group_id}.{item}{half}" for item in range(1, count + 1) for half in "ab"]
        else:
            assert refs == [f"{group_id}.{item}" for item in range(2, count + 1)]
        assert len(refs) == len(set(refs))
        groups.append(group)
    for group in groups:
        for question in group["questions"]:
            assert question["translation"] and question["explain"]
            assert question.get("caseSensitive", False) == (number == 125)
            if not question.get("options"):
                assert "".join(question["inputChars"]) == "áéíóúüñ"
                assert group["accentPolicy"] == "strict"
            if question.get("gapParts"):
                widths = question["gapWordCounts"]
                assert len(question["gapParts"]) == len(widths) + 1
                assert len(question["answers"][0].split()) == sum(widths)


@pytest.mark.parametrize("number", COUNTS)
def test_existing_units_are_unchanged(number):
    path = Path(f"tests/data/grammar_before_unit{number}.json")
    expected = json.loads(path.read_text(encoding="utf-8"))
    files = {p.name: p for p in GRAMMAR.glob("[0-9]*.json") if int(p.name[:3]) < number}
    assert expected.keys() == files.keys()
    for name, file in files.items():
        assert hashlib.sha256(file.read_bytes().replace(b"\r\n", b"\n")).hexdigest() == expected[name], name


def test_current_spellings_and_catalog(units):
    answers = {q["sourceRef"]: q["answers"] for unit in units.values()
               for group in unit["exercises"] for q in group["questions"]}
    assert answers["124.4.2a"] == ["reí reíste rio"]
    assert "La Boca" in answers["125.3.6"][0]
    assert answers["125.4.3"] == ["ovni"]
    assert answers["125.4.5"] == ["sida"]
    assert answers["126.2.5"] == ["huis"]
    assert answers["126.3.4"] == ["andá"]
    catalog = json.loads((GRAMMAR / "sections.json").read_text(encoding="utf-8"))
    assert catalog["sections"][-1]["units"] == list(COUNTS)
    assert not set(COUNTS) & {lesson["number"] for lesson in catalog["planned"]}
