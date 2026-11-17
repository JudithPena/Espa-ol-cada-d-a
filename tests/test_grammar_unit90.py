"""Юнит 90: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 90
SOURCE_ITEMS = [6, 8, 6, 6]
NOT_TRANSFERRED = {'90.2.1': 'Заполненный образец источника показан на вступительном экране.', '90.1.1': 'Заполненный образец источника показан на вступительном экране.', '90.3.1': 'Заполненный образец источника показан на вступительном экране.', '90.4.1': 'Заполненный образец источника показан на вступительном экране.'}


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



def test_requests_keep_source_and_banks_preserve_repeated_ir():
    u=unit()
    assert all(q.get('sourceParts') for q in u['exercises'][0]['questions'])
    assert u['exercises'][1]['comicVerbs'].count('ir')==2
    assert all(q.get('comicVerb') in g['comicVerbs'] for g in u['exercises'][1:] for q in g['questions'])
    assert all('referenceTable' not in g for g in u['exercises'])

def test_imperfect_variants_negative_request_and_reporting_contrast():
    refs={q['sourceRef']:q for g in unit()['exercises'] for q in g['questions']}
    assert set(refs['90.2.3']['answers'])=={'volviera','volviese'}
    assert set(refs['90.2.8']['answers'])=={'aparcara','aparcase'}
    assert set(refs['90.4.6']['answers'])=={'que no dijera nada','que no dijese nada'}
    assert refs['90.4.4']['answers']==['que te calles']
    assert 'quiere' in unit()['exercises'][1]['preview']['answer']
    assert len(unit()['summary']['topicMap']['cards'])==6
