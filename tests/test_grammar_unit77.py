"""Юнит 77: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 77
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [4, 9, 15]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {"77.1.1": "Заполненный образец Pónganse показан в preview.", "77.2.1": "Заполненный запрет No te pongas показан в preview.", "77.3.1": "Заполненная просьба Péinate показана в preview."}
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




def test_pronoun_placement_and_vosotros():
    u=unit()
    rows=u['sections'][0]['table']['rows']
    assert rows[0][1]=='lávate / no te laves'
    assert rows[2][1]=='lavaos / no os lavéis'
    assert rows[2][3]=='subíos / no os subáis'
    refs={q['sourceRef']:q for g in u['exercises'] for q in g['questions']}
    assert refs['77.2.8']['answers']==['siéntate estate']
    assert refs['77.2.8']['gapWordCounts']==[1,1]
    assert refs['77.3.3']['answers']==['No os vayáis']


def test_irregular_forms_and_accepted_iros():
    u=unit();rows=u['sections'][3]['table']['rows']
    assert rows[1][2]=='váyase / no se vaya'
    assert rows[3][2]=='váyanse / no se vayan'
    assert set(u['sections'][3]['check']['questions'][2]['answers'])=={'Idos','Iros'}
    text=json.dumps(u['sections'],ensure_ascii=False)
    assert 'no os riais' in text and 'no os riáis' not in text
    assert 'no os durmáis' in text


def test_comic_bank_and_strict_input():
    u=unit();g=u['exercises'][0]
    assert len(g['questions'])==3
    assert sorted(g['comicVerbs'])==sorted(q['comicVerb'] for q in g['questions'])
    assert all(q.get('image') and q.get('imageAlt') for q in g['questions'])
    assert all(g['accentPolicy']=='strict' for g in u['exercises'])
    assert len(u['summary']['topicMap']['cards'])==6
