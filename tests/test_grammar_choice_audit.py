"""Content-quality regressions from the 17-unit choice audit, not a new UI snapshot."""
import json
from pathlib import Path

import pytest

from espanol.grammar import load_grammar


def groups(unit):
    return unit['exercises']


def test_audit_covers_all_units_and_offers_every_accepted_choice():
    units = load_grammar()
    audit = json.loads((Path(__file__).parent/'data/grammar_choice_audit.json').read_text(encoding='utf-8'))
    assert [u['unit'] for u in audit['units']] == list(range(1, 18))
    for unit, record in zip(units, audit['units']):
        total = sum(len(g['questions']) for g in groups(unit))
        assert total > 0 and record['reviewed'] >= total
        for group in groups(unit):
            choices = [q for q in group['questions'] if q.get('options') and not q.get('guidedGaps')]
            assert all(set(q['answers']) <= set(q['options']) for q in choices)
            # Source order is not presentation order. Runtime distribution is checked
            # against persisted per-attempt plans in site_grammar.test.cjs.


def test_plural_production_and_kinship_use_the_rule_instead_of_recognition():
    units = load_grammar()
    plural = units[2]
    assert all(not q.get('options') for q in plural['exercises'][0]['questions'])
    assert all(not q.get('options') for q in plural['exercises'][2]['questions'])
    family = units[0]['exercises'][2]['questions']
    assert set(family[1]['options']) == {'madre', 'abuela', 'hermana'}
    assert set(family[4]['options']) == {'hermano', 'nieto', 'hijo'}
    assert set(family[7]['options']) == {'hermana', 'tía', 'abuela'}


def test_optional_normative_forms_remain_accepted_without_becoming_false_choices():
    units = load_grammar()
    assert 'el gorila' not in [word[0] for group in units[1]['sections'][5]['wordGroups'] for word in group['words']]
    pictures = units[1]['exercises'][2]['questions']
    assert set(pictures[4]['answers']) == {'el gorila', 'la gorila'}


def test_no_theory_sections_have_mini_checks():
    units = load_grammar()
    assert len(units) >= 72
    for unit in units:
        assert all('check' not in section for section in unit['sections']), unit['id']


def test_choices_must_offer_all_accepted_alternatives(tmp_path):
    fixture = {'id': 'fixture', 'sections': [], 'exercises': [{'id': 'a', 'questions': [{
        'prompt': 'rubí → ___', 'answers': ['rubíes', 'rubís'],
        'options': ['rubí', 'rubíes', 'rubies'], 'explain': 'Оба варианта правильные: rubíes и rubís.'
    }]}]}
    (tmp_path / '001.json').write_text(json.dumps(fixture), encoding='utf-8')
    with pytest.raises(ValueError, match='correct answer missing'):
        load_grammar(tmp_path)


@pytest.mark.parametrize('labels', [
    {'other':'Son las'}, {'la':''}, {'la':'Es la','las':'Es la'}, {'la':None}, ['Es la'],
])
def test_rejects_option_labels_that_hide_or_misidentify_answers(tmp_path, labels):
    fixture = {'id':'fixture','sections':[],'exercises':[{'id':'a','questions':[{
        'prompt':'___ una.', 'answers':['la'], 'options':['la','las'],
        'optionLabels':labels, 'explain':'Es la una.'}]}]}
    (tmp_path/'001.json').write_text(json.dumps(fixture),encoding='utf-8')
    with pytest.raises(ValueError,match='option labels'):
        load_grammar(tmp_path)
