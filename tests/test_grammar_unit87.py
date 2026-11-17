"""Юнит 87: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 87
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [8, 8, 5, 6]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {
    '87.1.1': 'Заполненный диалог о девушке Федерико показан в preview.',
    '87.1.2': 'Оба заполненных пропуска диалога о Грасиэле показаны в preview.',
    '87.2.1': 'Заполненное опровержение об Альфонсо показано в preview.',
    '87.3.1': 'Заполненное описание танцующего человека показано в preview.',
    '87.4.1': 'Заполненное требование к книге о Кубе показано в preview.'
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


def test_negative_question_allows_two_readings_and_dialogues_are_complete():
    r = refs()
    assert set(r['87.1.7']['answers']) == {'hace mucho calor', 'haga mucho calor'}
    assert all(q['prompt'].startswith('—') and q['prompt'].count('—') >= 2
               for q in unit()['exercises'][0]['questions'])
    assert set(r['87.1.3']['answers']) == {'gustara dibujar', 'gustase dibujar'}
    preview = unit()['exercises'][0]['preview']
    assert preview['gapAnswers'] == ['tenga', 'es', 'sea']
    assert len(preview['gapParts']) == 4


def test_denial_scope_and_past_variants():
    r = refs()
    assert r['87.2.2']['answers'] == ['hace']
    assert r['87.2.3']['answers'] == ['hay']
    assert 'es evidente que no ___' in r['87.2.3']['prompt']
    assert set(r['87.2.4']['answers']) == {'fuera', 'fuese'}
    assert set(r['87.2.7']['answers']) == {'estudiara', 'estudiase'}
    assert r['87.2.8']['answers'] == ['tenga']
    text = ' '.join(unit()['sections'][2]['paragraphs'])
    assert 'возможен также indicativo' in text


def test_word_banks_specific_book_and_negative_requirement():
    u, r = unit(), refs()
    assert u['exercises'][2]['comicVerbs'] == [
        'bailar bien', 'enseñar a programar', 'enseñar bien', 'haber coches', 'saber ruso']
    assert u['exercises'][3]['comicVerbs'].count('tener') == 2
    for g in u['exercises'][2:]:
        assert all(q['comicVerb'] in g['comicVerbs'] for q in g['questions'])
    assert r['87.3.3']['answers'] == ['enseña a programar']
    assert r['87.3.4']['answers'] == ['no haya coches']
    assert r['87.4.2']['answers'] == ['tiene']
    assert 'конкретную' in r['87.4.2']['context']
    assert set(r['87.4.5']['answers']) == {'hiciera', 'hiciese'}
    assert r['87.4.6']['answers'] == ['ayuden']


def test_old_uniqueness_claim_is_corrected_without_losing_grammar():
    text = ' '.join(x[0] for s in unit()['sections'] for x in s.get('examples', []))
    assert 'Costa Rica es un país de América que no tiene ejército permanente.' in text
    assert 'único país' not in text
    assert 'Conozco a un chico que toca el oboe.' in text
    assert 'Necesitaríamos un editor que supiera árabe.' in text


def test_route_summary_and_answer_contract():
    u = unit()
    assert len(u['sections']) == 5
    assert [len(g['questions']) for g in u['exercises']] == [6, 7, 4, 5]
    assert all(g['accentPolicy'] == 'strict' for g in u['exercises'])
    assert all('referenceTable' not in g for g in u['exercises'])
    assert len(u['summary']['topicMap']['cards']) == 6
    assert u['learningOrder'][-1] == 'summary'
    for g in u['exercises']:
        assert g['preview']['targetPrefix'] == ''
        for q in g['questions']:
            if len(q['answers'][0].split()) > 1 and not q.get('options'):
                assert q['normalize'] == 'phrase'
