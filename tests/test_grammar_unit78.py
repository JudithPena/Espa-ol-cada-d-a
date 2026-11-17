"""Юнит 78: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 78
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [5, 12, 10, 8]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {
    '78.1.1': 'Заполненная пара hazla / no la hagas вынесена в preview.',
    '78.2.1': 'Заполненное pele показано в preview рецепта.',
    '78.2.2': 'Заполненное córtelas показано в том же preview рецепта.',
    '78.3.1': 'Заполненное apágala показано в preview.',
    '78.4.1': 'Заполненная пара no se la regales / regálamela показана в preview.'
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




def refs():
    return {q['sourceRef']:q for g in unit()['exercises'] for q in g['questions']}


def test_paired_answers_and_personal_leismo():
    r=refs()
    assert r['78.1.2']['gapWordCounts']==[1,3]
    assert r['78.1.2']['answers']==['abridlos no los abráis']
    assert set(r['78.1.3']['answers'])=={
        'despiértalo no lo despiertes','despiértalo no le despiertes',
        'despiértale no lo despiertes','despiértale no le despiertes'}
    assert r['78.3.8']['gapWordCounts']==[1,1]
    assert r['78.4.2']['gapWordCounts']==[4,1]


def test_recipe_keeps_full_sequence_and_valid_optional_clitics():
    u=unit();r=refs();g=u['exercises'][1]
    assert g['referenceTable']['rows'][0]['header'] is True
    assert len(g['referenceTable']['rows'][0]['cells'])==12
    assert len(g['referenceTable']['rows'][1]['cells'])==12
    assert unit()['exercises'][0]['referenceTable']['rows'][0]['header'] is True
    assert [q['tableGroup'] for q in g['questions']]==[str(i) for i in range(3,13)]
    assert set(r['78.2.3']['answers'])=={'Eche','Écheles'}
    assert set(r['78.2.11']['answers'])=={'Dele','Dé'}
    assert r['78.2.4']['answers']==['Fríalas']
    assert r['78.2.8']['answers']==['Mézclelos']
    assert set(r['78.3.9']['answers'])=={'no le enseñes','no enseñes'}


def test_full_paradigms_and_double_pronouns():
    u=unit();r=refs()
    assert [s['table']['rows'][2][1] for s in u['sections']]==['compradla','prestadme','dádmelo']
    assert u['sections'][2]['table']['rows'][1][2]=='no me lo dé'
    assert r['78.4.4']['answers']==['Enséñaselo']
    assert r['78.4.6']['answers']==['Póntela']
    assert r['78.4.7']['answers']==['No se lo des']
    assert r['78.4.8']['answers']==['no me lo enseñes']
    assert all(g['accentPolicy']=='strict' for g in u['exercises'])
    assert len(u['summary']['topicMap']['cards'])==6
