"""Юнит 91: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 91
SOURCE_ITEMS = [7, 8, 7, 2]
NOT_TRANSFERRED = {'91.2.1': 'Заполненный образец источника показан на вступительном экране.', '91.1.1': 'Заполненный образец источника показан на вступительном экране.', '91.3.1': 'Заполненный образец источника показан на вступительном экране.'}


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



def test_banks_and_dialogues_keep_all_source_prompts():
    u=unit()
    for g in u['exercises'][:2]:
        assert len(g['comicVerbs'])==len(g['questions'])
        assert all(q['comicVerb'] in g['comicVerbs'] for q in g['questions'])
    assert all('referenceTable' not in g for g in u['exercises'])
    assert all(len(q['gapParts'])==len(q['gapWordCounts'])+1 for g in u['exercises'][2:] for q in g['questions'])
    q=u['exercises'][3]['questions'][0]
    assert 'Si la ves' in q['prompt'] and q['gapWordCounts']==[1,1,1]
    assert len(u['exercises'][3]['vocabulary']['rows'])==2

def test_consequence_alternatives_negative_imperative_and_habit():
    refs={q['sourceRef']:q for g in unit()['exercises'] for q in g['questions']}
    assert {'se morirán','se mueren'}<=set(refs['91.2.3']['answers'])
    assert refs['91.2.7']['answers']==['No te preocupes']
    assert refs['91.4.2b']['answers']==['prepara friego']
    assert refs['91.4.2c']['answers']==['tomo duermo']
    assert refs['91.3.4']['gapWordCounts']==[2,2]
    assert len(unit()['summary']['topicMap']['cards'])==6
