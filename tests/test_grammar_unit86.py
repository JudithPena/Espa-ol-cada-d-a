"""Юнит 86: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 86
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [8, 7, 10, 6]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {
    '86.1.1': 'Заполненная фраза о танго показана в preview.',
    '86.2.1': 'Заполненная реакция на звонок Тересы показана в preview.',
    '86.3.1': 'Заполненная оценка выбора Лупе показана в preview.',
    '86.4.1': 'Заполненная реакция на отсутствие магазинов показана в preview.'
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
    return {q['sourceRef']: q for g in unit()['exercises'] for q in g['questions']}


def test_emotion_transformations_keep_actor_and_preposition():
    r = refs()
    assert r['86.1.2']['answers'] == ['trabajar']
    assert r['86.1.3']['answers'] == ['de que']
    assert r['86.1.4']['answers'] == ['esté']
    assert 'gastando' in r['86.1.4']['prompt']
    assert r['86.1.5']['answers'] == ['ayuden']
    assert r['86.1.7']['answers'] == ['tenga']
    assert all(q.get('sourceParts') for q in unit()['exercises'][0]['questions'])


def test_past_conditional_variants_and_infinitive():
    r = refs()
    assert set(r['86.2.3']['answers']) == {'se portara', 'se portase'}
    assert set(r['86.2.4']['answers']) == {'estuviera', 'estuviese', 'esté'}
    assert set(r['86.2.5']['answers']) == {'cantara', 'cantase'}
    assert r['86.2.6']['answers'] == ['verte']
    assert set(r['86.2.7']['answers']) == {'viniera', 'viniese', 'llegara', 'llegase'}
    assert 'no ___ a tiempo' in r['86.2.7']['prompt']


def test_event_time_and_singular_gente_are_not_overridden_by_evaluation():
    r = refs()
    assert set(r['86.3.4']['answers']) == {'pudiéramos', 'pudiésemos'}
    assert set(r['86.3.5']['answers']) == {'decidiera', 'decidiese'}
    assert r['86.3.5']['prompt'].startswith('Es comprensible')
    assert r['86.3.6']['answers'] == ['pase']
    assert set(r['86.3.10']['answers']) == {'gustara', 'gustase'}
    assert all(q.get('sourceParts') for q in unit()['exercises'][2]['questions'])


def test_generic_evaluations_and_fictional_observations():
    r = refs()
    assert r['86.3.2']['answers'] == ['ser']
    assert set(r['86.3.7']['answers']) == {
        'es importante aprender idiomas', 'aprender idiomas es importante'}
    assert set(r['86.3.9']['answers']) == {'es bueno ser educado', 'ser educado es bueno'}
    assert r['86.4.3']['answers'] == ['sea']
    assert r['86.4.4']['answers'] == ['sean']
    assert r['86.4.5']['answers'] == ['no puedan']
    assert 'вымышленной' in unit()['exercises'][3]['instruction']
    assert all(q.get('sourceParts') for q in unit()['exercises'][3]['questions'])


def test_route_summary_and_contract_of_new_unit():
    u = unit()
    assert len(u['sections']) == 5
    assert [len(g['questions']) for g in u['exercises']] == [7, 6, 9, 5]
    assert all(g['accentPolicy'] == 'strict' for g in u['exercises'])
    assert all(g['preview']['targetPrefix'] == '' for g in u['exercises'])
    assert all('referenceTable' not in g for g in u['exercises'])
    assert len(u['summary']['topicMap']['cards']) == 6
    assert u['learningOrder'][-1] == 'summary'
