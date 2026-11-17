"""Юнит 73: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 73
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [5, 10, 5]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {"73.1.1": "Заполненный совет Practique сохранён в preview.", "73.2.1": "Заполненная просьба Abre сохранена в preview."}
PLAIN_TEXT = ("prompt", "context", "explain", "translation", "answerHint")


def unit():
    return next(u for u in load_grammar() if u["number"] == NUMBER)


def test_previous_units_are_untouched():
    before = json.loads(Path(f"tests/data/grammar_before_unit{NUMBER}.json").read_text(encoding="utf-8"))
    assert len(before) == len([p for p in GRAMMAR.glob("[0-9]*.json") if int(p.name[:3]) < NUMBER])
    for name, digest in before.items():
        data = (GRAMMAR / name).read_bytes().replace(b"\r\n", b"\n")
        assert hashlib.sha256(data).hexdigest() == digest, name


def test_every_source_item_is_accounted_for():
    refs = [q["sourceRef"] for g in unit()["exercises"] for q in g["questions"]]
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
    for section in u["sections"]:
        check = section["check"]
        assert check["title"] == "Мини-проверка" and check["instruction"].strip()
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


def test_report_exists():
    assert Path(f"docs/grammar_units/{NUMBER:02d}.md").exists()



def by_ref(ref):
    return next(q for g in unit()["exercises"] for q in g["questions"] if q["sourceRef"] == ref)


def test_addressees_and_spelling():
    assert by_ref("73.2.2")["answers"] == ["Cruzad"]
    assert by_ref("73.2.9")["answers"] == ["Crucen"]
    assert by_ref("73.2.10")["answers"] == ["Paguen"]
    assert by_ref("73.3.5")["answers"] == ["Envíe Participe gane"]
    assert all(g["accentPolicy"] == "strict" for g in unit()["exercises"])


def test_related_actions_stay_together():
    for ref in ("73.2.4", "73.2.5", "73.2.6", "73.2.7", "73.3.2a", "73.3.2b", "73.3.3", "73.3.4", "73.3.5"):
        q = by_ref(ref)
        assert len(q["gapParts"]) == len(q["gapWordCounts"]) + 1
        assert sum(q["gapWordCounts"]) == len(q["answers"][0].split())


def test_doctor_word_bank_and_partial_ad_example():
    g = unit()["exercises"][0]
    assert g["preview"]["answer"] == "Practique"
    assert sorted(g["comicVerbs"]) == sorted(q["comicVerb"] for q in g["questions"])
    assert all(q.get("image") and q.get("imageAlt") for q in g["questions"])
    assert by_ref("73.3.1")["answers"] == ["pague"]


def test_summary_and_illustration_assets():
    u=json.loads((GRAMMAR / '073_abre_la_ventana.json').read_text(encoding='utf-8'))
    assert len(u["summary"]["topicMap"]["cards"]) == 6
    for section in u["sections"]:
        art = section["illustration"]
        assert art["captionExamples"] is False
        assert art["placement"] in ("examples", "dialogues")
        assert (GRAMMAR / art["image"]).is_file()
    text=json.dumps(u["sections"],ensure_ascii=False)
    for forms in ("ve, vea, ved, vean", "pague", "escoja", "practique", "cruce"):
        assert forms in text
