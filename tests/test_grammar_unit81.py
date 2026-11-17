"""Юнит 81: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 81
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [12, 8, 6]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {
    '81.1.1': 'Заполненное traiga показано в preview упражнения.',
    '81.2.1': 'Заполненное haya показано в preview диалогов.',
    '81.3.1': 'Заполненное se caigan показано в preview преобразования.'
}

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



def test_all_source_models_and_persons_are_present():
    u=unit();a=u['sections'][0]['table']['rows'];b=u['sections'][1]['table']['rows'];c=u['sections'][2]['table']['rows']
    assert a==[['conocer','conozca','conozcas','conozcamos','conozcáis','conozcan'],['huir','huya','huyas','huyamos','huyáis','huyan']]
    assert len(b)==9
    assert b[0]==['traer','traiga','traigas','traigamos','traigáis','traigan']
    assert b[3]==['oír','oiga','oigas','oigamos','oigáis','oigan']
    assert c[0]==['ir','vaya','vayas','vayamos','vayáis','vayan']
    assert c[1]==['saber','sepa','sepas','sepamos','sepáis','sepan']

def test_haber_and_personal_forms_are_distinct():
    r={q['sourceRef']:q for g in unit()['exercises'] for q in g['questions']}
    assert r['81.1.2']['answers']==['tenga']
    assert r['81.1.12']['answers']==['haya']
    assert r['81.3.2']['answers']==['haya']
    assert r['81.1.9']['answers']==['te caigas']
    assert r['81.1.10']['answers']==['salgamos']
    assert r['81.3.5']['answers']==['reconozca']

def test_contextual_tables_transformations_and_final_map():
    u=unit()
    assert all('referenceTable' not in g for g in u['exercises'])
    assert all(q.get('sourceParts') for q in u['exercises'][1]['questions'])
    assert u['exercises'][2]['questions'][-1]['answers']==['conozcáis traigáis']
    assert len(u['summary']['topicMap']['cards'])==6
    assert all(g['accentPolicy']=='strict' for g in u['exercises'])
