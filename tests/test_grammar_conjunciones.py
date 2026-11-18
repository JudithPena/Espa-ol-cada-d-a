"""Source coverage and study flow for conjunctions and clauses, units 116–122."""

from collections import Counter
import hashlib
import json
from pathlib import Path

import pytest

from espanol.grammar import GRAMMAR, load_grammar


SOURCE_COUNTS = {
    116: (8, 9, 6, 8),
    117: (10, 7, 7, 8),
    118: (8, 7, 9, 8),
    119: (8, 8, 8, 5),
    120: (8, 10, 6, 5),
    121: (7, 10, 7, 6),
    122: (2, 8, 8, 8),
}
EXTRA_SOLVED = {(117, 2), (122, 3)}


@pytest.fixture(scope="module")
def units():
    return {unit["number"]: unit for unit in load_grammar() if unit["number"] in SOURCE_COUNTS}


@pytest.mark.parametrize("number", SOURCE_COUNTS)
def test_source_items_and_study_flow(units, number):
    unit = units[number]
    route = unit["learningOrder"]
    for index, (group, count) in enumerate(zip(unit["exercises"], SOURCE_COUNTS[number], strict=True), 1):
        group_id = f"{number}.{index}"
        assert group["id"] == group_id
        assert group["preview"]["answer"]
        refs = [question["sourceRef"] for question in group["questions"]]
        if (number, index) == (122, 1):
            assert refs == ["122.1.1a", "122.1.1b", "122.1.2a", "122.1.2b"]
        else:
            start = 3 if (number, index) in EXTRA_SOLVED else 2
            assert refs == [f"{group_id}.{item}" for item in range(start, count + 1)]
            if start == 3:
                assert group["preview"]["tip"]
        assert all(route.index(f"section:{block}") < route.index(f"exercise:{group_id}")
                   for block in group["theorySections"])
        used_bank = Counter(q["comicVerb"] for q in group["questions"] if q.get("comicVerb"))
        assert used_bank <= Counter(group.get("comicVerbs", []))
        for q in group["questions"]:
            assert q["translation"] and q["explain"]
            if "tiles" in q:
                assert all(Counter(answer.split()) <= Counter(q["tiles"]) for answer in q["answers"])
                assert q["tiles"][:len(q["answers"][0].split())] != q["answers"][0].split()
            if not (q.get("options") or q.get("tiles")):
                assert "".join(q["inputChars"]) == "áéíóúüñ"
                assert group["accentPolicy"] == "strict"
            if q.get("gapParts"):
                counts = q["gapWordCounts"]
                assert len(q["gapParts"]) == len(counts) + 1
                assert len(q["answers"][0].split()) == sum(counts)
    assert route[-1] == "summary"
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


def test_legitimate_alternatives_and_linked_forms(units):
    questions = {q["sourceRef"]: q for unit in units.values()
                 for group in unit["exercises"] for q in group["questions"]}
    assert questions["116.1.7"]["answers"] == ["o y"]
    assert set(questions["117.4.2"]["answers"]) == {"para ver", "a ver"}
    assert "me he levantado me acueste" in questions["118.3.9"]["answers"]
    assert {"porque", "ya que", "puesto que"} == set(questions["119.2.5"]["answers"])
    assert {"fuera muy tarde", "fuese muy tarde"} <= set(questions["120.3.5"]["answers"])
    assert "tan pocas sillas que no pude sentarme" in questions["121.4.4"]["answers"]
    assert questions["122.4.8"]["gapWordCounts"] == [1, 1, 1]
