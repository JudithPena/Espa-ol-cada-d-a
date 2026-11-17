"""Юнит 84: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 84
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [10, 7, 6, 6]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {
    '84.1.1': 'Первый заполненный образец включён в двойной preview.',
    '84.1.2': 'Второй заполненный образец включён в двойной preview.',
    '84.2.1': 'Заполненная фраза об Альберто показана в preview.',
    '84.3.1': 'Заполненное пожелание приятного отдыха показано в preview.',
    '84.4.1': 'Заполненное пожелание победы показано в preview.'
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


def test_same_actor_infinitives_and_linked_reflexive_contrast():
    r = refs()
    assert r['84.1.5']['answers'] == ['conocer']
    assert r['84.1.8']['answers'] == ['poder']
    assert r['84.1.9']['answers'] == ['descansar']
    assert r['84.1.7']['answers'] == ['esperes quedarme']
    assert r['84.1.7']['gapWordCounts'] == [1, 1]
    assert len(r['84.1.7']['gapParts']) == 3
    assert r['84.1.10']['answers'] == ['prefiero que se vayan']


def test_conditional_alternatives_and_past_request():
    r = refs()
    assert set(r['84.2.3']['answers']) == {'invitara', 'invitase', 'invite'}
    assert set(r['84.2.6']['answers']) == {'fuera', 'fuese', 'sea'}
    assert set(r['84.2.4']['answers']) == {
        'lo dejáramos', 'lo dejásemos', 'le dejáramos', 'le dejásemos'}
    assert all(q.get('sourceParts') for q in unit()['exercises'][1]['questions'])


def test_wish_word_bank_and_distinct_addressees():
    r = refs()
    bank = unit()['exercises'][2]['comicVerbs']
    assert bank.count('tener') == 2 and 'pasar' not in bank
    assert r['84.3.2']['answers'] == ['encuentre']
    assert r['84.3.3']['answers'] == ['tengáis']
    assert r['84.3.4']['answers'] == ['tengas']
    assert r['84.3.5']['answers'] == ['seáis']
    assert r['84.3.6']['answers'] == ['te diviertas']
    assert all(q.get('comicVerb') for q in unit()['exercises'][2]['questions'])


def test_ojala_realizability_optional_que_and_direct_address():
    r = refs()
    assert set(r['84.4.3']['answers']) == {'ojalá aprobemos', 'ojalá que aprobemos'}
    assert r['84.4.4']['answers'] == ['llueva']
    assert r['84.4.5']['answers'] == ['fuera', 'fuese']
    assert r['84.4.6']['answers'] == ['supieras', 'supieses']
    assert 'tú' in r['84.4.6']['context']


def test_precise_previews_summary_and_no_global_independent_table():
    u = unit()
    assert len(u['sections']) == 5
    assert [len(g['questions']) for g in u['exercises']] == [8, 6, 5, 5]
    assert u['exercises'][0]['preview']['gapAnswers'] == ['encontrar', 'llames']
    assert all(g['accentPolicy'] == 'strict' for g in u['exercises'])
    assert all('referenceTable' not in g for g in u['exercises'])
    assert len(u['summary']['topicMap']['cards']) == 6
    assert u['learningOrder'][-1] == 'summary'
