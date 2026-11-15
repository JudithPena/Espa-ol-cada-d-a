"""Юнит 48: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 48
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [4, 12, 6]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {"48.3.1": "заполненный образец ¿Ves algo? показан на вступительном экране"}
PLAIN_TEXT = ("prompt", "context", "explain", "translation", "answerHint")


def unit():
    return next(u for u in load_grammar() if u["number"] == NUMBER)


def questions():
    return [q for g in unit()["exercises"] for q in g["questions"]]


def by_ref(ref):
    return next(q for q in questions() if q["sourceRef"] == ref)


def test_previous_units_are_untouched():
    before = json.loads(Path(f"tests/data/grammar_before_unit{NUMBER}.json").read_text(encoding="utf-8"))
    assert len(before) == len([p for p in GRAMMAR.glob("[0-9]*.json") if int(p.name[:3]) < NUMBER])
    for name, digest in before.items():
        data = (GRAMMAR / name).read_bytes().replace(b"\r\n", b"\n")
        assert hashlib.sha256(data).hexdigest() == digest, name


def test_every_source_item_is_accounted_for():
    refs = [q["sourceRef"] for q in questions()]
    assert all(refs), "у каждого вопроса упражнения есть sourceRef"
    used = [r for r in refs if r != "extra"]
    assert len(used) == len(set(used)), "один пункт источника не переносится дважды"
    covered = {re.sub(r"[a-z]$", "", r) for r in used}
    expected = {f"{NUMBER}.{g}.{i}" for g, count in enumerate(SOURCE_ITEMS, 1) for i in range(1, count + 1)}
    assert not covered & set(NOT_TRANSFERRED)
    assert covered | set(NOT_TRANSFERRED) == expected
    assert all(len(reason) >= 15 for reason in NOT_TRANSFERRED.values())


def test_unit_contract():
    u = unit()
    assert u["id"] == next(GRAMMAR.glob(f"{NUMBER:03d}_*.json")).stem
    assert u["learningOrder"][-1] == "summary"
    for index, section in enumerate(u["sections"]):
        check = section["check"]
        assert check["title"] == "Мини-проверка"
        assert isinstance(check["instruction"], str)
        if index:
            assert check["instruction"].strip()
        else:
            assert check["instruction"] == "", "в первой мини-проверке убрали дублирующую инструкцию"
        assert len(check["questions"]) == 3 and "inputFormat" not in check
        for q in check["questions"]:
            assert len(q.get("options", [])) >= 2 and set(q["options"]) - set(q["answers"]), q["prompt"]
    for group in [s["check"] for s in u["sections"]] + u["exercises"]:
        for q in group["questions"]:
            assert q.get("context") and q.get("learningAction")
            for field in PLAIN_TEXT:
                assert "`" not in q.get(field, "") and "**" not in q.get(field, ""), (group["id"], field)
            if q.get("options"):
                assert 2 <= len(q["options"]) <= 6
            typed = not q.get("options") and not q.get("tiles") and not q.get("guidedGaps")
            if typed:
                fmt = q.get("inputFormat") or group.get("inputFormat")
                assert fmt and fmt["instruction"] and fmt["placeholder"], group["id"]
                assert "".join(q["inputChars"]) == "áéíóúüñ"
                assert q.get("accentPolicy") or group.get("accentPolicy"), "режим ударений задан явно"
    for group in u["exercises"]:
        assert group["theorySections"] and 3 <= len(group["questions"]) <= 15
        assert group["title"].startswith(group["id"] + " · ")


def test_verb_forms_are_strict_and_full_paradigms_are_shown():
    u = unit()
    assert all(g["accentPolicy"] == "strict" for g in u["exercises"])
    forms = {row[1] for row in u["sections"][0]["table"]["rows"]}
    assert forms == {"trabajo", "trabajas", "trabaja", "trabajamos", "trabajáis", "trabajan"}
    rows = u["sections"][1]["table"]["rows"]
    assert {r[1] for r in rows} == {"como", "comes", "come", "comemos", "coméis", "comen"}
    assert {r[2] for r in rows} == {"vivo", "vives", "vive", "vivimos", "vivís", "viven"}
    # В формулах и итоговой памятке показываем полные формы, а не «com + o / es / ...».
    paradigms = [
        ("trabajar", 0, ["trabajo", "trabajas", "trabaja", "trabajamos", "trabajáis", "trabajan"]),
        ("comer", 1, ["como", "comes", "come", "comemos", "coméis", "comen"]),
        ("vivir", 1, ["vivo", "vives", "vive", "vivimos", "vivís", "viven"]),
    ]
    for verb, section_index, full_forms in paradigms:
        formula = next(f for f in u["sections"][section_index]["formulas"] if verb[:3] in f)
        rendered_forms = formula.split("→", 1)[1].replace("**", "").strip().split(" · ")
        assert rendered_forms == full_forms, verb
        recap = next(row[1] for row in u["summary"]["rows"] if row[0] == f"Глагол на -{verb[-2:]}")
        assert recap.split(", ") == full_forms, verb
    notes = " ".join(u["sections"][1]["notes"])
    assert "veo" in notes and "veis" in notes and "véis" not in json.dumps(u, ensure_ascii=False)


def test_negative_forms_and_all_four_uses_are_practised():
    assert by_ref("48.1.3b")["answers"] == ["No trabajo"]
    assert by_ref("48.2.8")["answers"] == ["no viajamos"]
    assert by_ref("48.1.4c")["answers"] == ["no trabaja estudia"]
    titles = [s["title"] for s in unit()["sections"]]
    assert "привычк" in titles[2] and "верно всегда" in titles[3] and "сейчас" in titles[3]
    assert {g["id"] for g in unit()["exercises"] if 3 in g["theorySections"]} == {"48.3"}


def test_report_exists():
    assert Path(f"docs/grammar_units/{NUMBER:02d}.md").exists()
