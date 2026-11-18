"""Source coverage, study flow, and answer contracts for the adverbs section."""

import hashlib
import json
import re
from collections import Counter
from pathlib import Path

import pytest

from espanol.grammar import GRAMMAR, load_grammar


SOURCE_COUNTS = {
    100: (8, 8, 7),
    101: (6, 6, 7, 8),
    102: (7, 5, 8, 11),
    103: (8, 5, 6, 7),
    104: (10, 5, 10),
    105: (8, 12, 12),
    106: (5, 15, 8),
    107: (9, 8, 6, 7),
    108: (8, 10, 8, 5),
    109: (9, 8, 8, 6),
}


@pytest.fixture(scope="module")
def adverbs():
    return {u["number"]: u for u in load_grammar() if u["number"] in SOURCE_COUNTS}


def words(text):
    return Counter(re.findall(r"\w+", text.lower()))


@pytest.mark.parametrize("number", SOURCE_COUNTS)
def test_source_coverage_and_progression(adverbs, number):
    unit = adverbs[number]
    expected = {
        f"{number}.{exercise}.{item}"
        for exercise, size in enumerate(SOURCE_COUNTS[number], 1)
        for item in range(1, size + 1)
    }
    # Each exercise opens with the sample from the source.
    samples = {f"{number}.{i}.1" for i in range(1, len(SOURCE_COUNTS[number]) + 1)}
    refs = [q["sourceRef"] for g in unit["exercises"] for q in g["questions"]]
    assert len(refs) == len(set(refs))
    actual = {re.sub(r"[a-z]$", "", ref) for ref in refs}
    assert not actual & samples
    assert actual | samples == expected
    assert unit["learningOrder"][-1] == "summary"
    assert 3 <= len(unit["summary"]["topicMap"]["cards"]) <= 8
    assert Path(f"docs/grammar_units/{number}.md").is_file()
    assert len({q["learningAction"] for g in unit["exercises"] for q in g["questions"]}
               | {q["learningAction"] for s in unit["sections"] for q in s["check"]["questions"]}) >= 3
    for section in unit["sections"]:
        assert len(section["check"]["questions"]) == 3
        assert {q["learningAction"] for q in section["check"]["questions"]} == {
            "выбор по ситуации", "понимание смысла", "сравнение",
        }
    for group in unit["exercises"]:
        assert group["theorySections"] and 3 <= len(group["questions"]) <= 15
        for question in group["questions"]:
            assert question["context"] and question["explain"]
            if question.get("image"):
                assert question["image"].startswith("data:image/webp;base64,")
                assert question["imageAlt"]
            if question.get("tiles"):
                assert all(not (words(answer) - words(" ".join(question["tiles"])))
                           for answer in question["answers"])
            elif not question.get("options"):
                assert "".join(question["inputChars"]) == "áéíóúüñ"
                assert group["inputFormat"]["placeholder"] and group["accentPolicy"]


@pytest.mark.parametrize("number", SOURCE_COUNTS)
def test_previous_units_are_untouched(number):
    before = json.loads(Path(f"tests/data/grammar_before_unit{number}.json").read_text(encoding="utf-8"))
    files = [file for file in GRAMMAR.glob("[0-9]*.json") if int(file.name[:3]) < number]
    assert set(before) == {file.name for file in files}
    for file in files:
        contents = file.read_bytes().replace(b"\r\n", b"\n")
        assert before[file.name] == hashlib.sha256(contents).hexdigest(), file.name


def test_target_forms_and_connected_answers(adverbs):
    def question(number, ref):
        return next(q for g in adverbs[number]["exercises"] for q in g["questions"]
                    if q["sourceRef"] == ref)

    assert set(question(101, "101.4.4")["answers"]) == {"después", "luego"}
    assert set(question(102, "102.1.4")["answers"]) == {"todavía", "aún"}
    assert adverbs[102]["exercises"][0]["accentPolicy"] == "strict"
    assert question(103, "103.2.3")["answers"] == ["no viaja casi nunca"]
    assert set(question(105, "105.3.7")["answers"]) == {"buenísima", "bonísima"}
    assert set(question(106, "106.2.14")["answers"]) == {"claro", "claramente"}
    assert any(answer.startswith("la que") for answer in question(107, "107.4.7")["answers"])
    assert question(108, "108.2.5")["answers"] == ["Nadie sabe"]
    assert question(109, "109.4.5")["gapWordCounts"] == [1, 1, 1]
    assert question(109, "109.4.5")["answers"] == ["no no sí"]
