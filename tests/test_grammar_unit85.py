"""Юнит 85: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 85
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [8, 5, 6, 7]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {
    '85.1.1': 'Заполненное llueva показано в preview первого упражнения.',
    '85.2.1': 'Заполненный ответ о Мигеле показан в preview.',
    '85.3.1': 'Заполненное veré показано в preview ответа о будущем.',
    '85.4.1': 'Заполненное sea показано в preview смешанной практики.'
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


def test_present_alternatives_and_negation_are_fair():
    r = refs()
    assert set(r['85.1.6']['answers']) == {'hay', 'haya'}
    assert r['85.1.4']['answers'] == ['no venga']
    assert 'no' not in r['85.1.4']['prompt'].split('Puede que')[1].split('___')[0].split()
    assert r['85.1.7']['answers'] == ['quiera']
    assert 'trabajar' in r['85.1.7']['prompt']


def test_past_indicative_and_both_subjunctive_endings():
    r = refs()
    assert set(r['85.2.3']['answers']) == {'hizo', 'hiciera', 'hiciese'}
    assert set(r['85.2.4']['answers']) == {'estuviera', 'estuviese'}
    assert set(r['85.2.5']['answers']) == {
        'tal vez se olvidó', 'tal vez se olvidara', 'tal vez se olvidase'}
    assert all(q.get('sourceParts') for q in unit()['exercises'][1]['questions'])


def test_surely_answers_change_speaker_and_preserve_normative_variants():
    r = refs()
    assert r['85.3.2']['answers'] == ['aprobaré']
    assert r['85.3.3']['answers'] == ['iremos']
    assert 'ustedes' in r['85.3.3']['prompt']
    assert r['85.3.4']['answers'] == ['encontrarás']
    assert set(r['85.3.5']['answers']) == {'tiene', 'tenga'}
    assert set(r['85.3.6']['answers']) == {'ha pintado', 'pintó'}


def test_mixed_practice_tracks_subject_not_object():
    r = refs()
    assert set(r['85.4.3']['answers']) == {'gustas', 'gustes'}
    assert set(r['85.4.5']['answers']) == {'vio', 'viera', 'viese'}
    assert r['85.4.6']['answers'] == ['tengas']
    assert set(r['85.4.7']['answers']) == {
        'puede que me sentara algo mal', 'puede que me sentase algo mal'}
    assert r['85.4.7']['clues'][0][0] == 'sentar mal'


def test_scope_route_previews_and_summary():
    u = unit()
    assert len(u['sections']) == 5
    assert [len(g['questions']) for g in u['exercises']] == [7, 4, 5, 6]
    assert all(g['accentPolicy'] == 'strict' for g in u['exercises'])
    assert all(g['preview']['targetPrefix'] == '' for g in u['exercises'])
    assert all('referenceTable' not in g for g in u['exercises'])
    assert len(u['summary']['topicMap']['cards']) == 6
    assert u['learningOrder'][-1] == 'summary'
    assert any('indicativo' in p for p in u['sections'][1]['paragraphs'])
