"""Юнит 79: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 79
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [10, 10, 7]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {
    '79.1.1': 'Заполненное ayudes показано в preview упражнения.',
    '79.2.1': 'Заполненное esté показано в preview диалогов.',
    '79.3.1': 'Заполненное beba показано в preview преобразования.'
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


def test_complete_regular_and_special_paradigms():
    u=unit()
    regular=u['sections'][0]['table']['rows']
    assert len(regular)==8
    assert regular[4][1:]==['trabajemos','comamos','vivamos']
    assert regular[5][1:]==['trabajéis','comáis','viváis']
    special=u['sections'][1]['table']['rows']
    assert len(special)==8
    assert special[0][1:]==['dé','esté','sea','vea']
    assert special[4][1:]==['demos','estemos','seamos','veamos']
    assert special[5][1:]==['deis','estéis','seáis','veáis']


def test_dialogues_keep_person_change_and_reflexive_pronouns():
    r=refs()
    assert r['79.1.5']['gapWordCounts']==[1,1]
    assert r['79.1.5']['answers']==['escriban escribas']
    assert r['79.2.4']['answers']==['estudiar estudie']
    assert r['79.2.7']['answers']==['nos casemos']
    assert r['79.2.9']['answers']==['nos marchemos']
    assert r['79.2.8']['answers']==['den']


def test_transformations_preserve_targets_and_strict_accents():
    u=unit();r=refs()
    assert r['79.1.7']['answers']==['lea']
    assert r['79.1.10']['answers']==['lleguen']
    assert r['79.3.5']['answers']==['dé']
    assert r['79.3.6']['answers']==['veas']
    assert r['79.3.7']['answers']==['trabajéis']
    assert all(q.get('sourceParts') for q in u['exercises'][2]['questions'])
    assert all(g['accentPolicy']=='strict' for g in u['exercises'])


def test_probability_is_not_taught_as_false_absolute_rule():
    text=' '.join(unit()['sections'][3]['paragraphs'])
    assert 'indicativo' in text and 'quizás' in text
    assert unit()['exercises'][1]['questions'][0]['interaction']=='gap-choice'


def test_tables_are_only_used_where_they_help_and_map_is_last():
    u=unit()
    assert all('referenceTable' not in g for g in u['exercises'])
    assert len(u['summary']['topicMap']['cards'])==6
    assert u['learningOrder'][-1]=='summary'
