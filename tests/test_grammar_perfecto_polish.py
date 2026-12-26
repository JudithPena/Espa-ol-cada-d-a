"""Published source items and safe revision boundaries for the perfecto rework."""
import json
import re
from pathlib import Path

import pytest

from espanol.grammar import load_grammar
from grammar_practice_contract import questions, registry, source_items, unit

BASELINE = json.loads(Path('tests/data/grammar60_61_source_baseline.json').read_text(encoding='utf8'))
# revision групп до переделки: новый состав вопросов обязан её повысить, иначе старая попытка не перестроится.
PUBLISHED = {'60.2': 2, '61.3': 2, '61.4': 2}
REWORKED = [60]


@pytest.mark.parametrize('number', REWORKED)
def test_every_published_item_is_kept_with_its_form_or_has_a_recorded_replacement(number):
    table = registry(number)
    kept = {item: q for q in questions(number) for item in source_items(q['sourceRef'])}
    for published in BASELINE[str(number)]:
        ref = re.sub(r'[a-z]$', '', published['ref'])
        assert table[ref][1]
        if ref in kept:
            accepted = ' | '.join(kept[ref]['answers']).lower()
            assert any(answer.lower() in accepted for answer in published['answers']), ref


def test_unit_61_preserves_every_published_source_item_and_answer():
    kept = {q['sourceRef']: q for q in questions(61) if q['sourceRef'] != 'extra'}
    assert {ref: q['answers'] for ref, q in kept.items()} == {q['ref']: q['answers'] for q in BASELINE['61']}


@pytest.mark.parametrize('number', REWORKED)
def test_changed_attempts_have_revisions(number):
    for g in unit(number)['exercises']:
        assert g['revision'] == PUBLISHED.get(g['id'], 1) + 1


def test_both_final_situations_are_routed():
    for u in [u for u in load_grammar() if u['number'] in (60, 61)]:
        assert u['revision'] == 2
        final = u['exercises'][-1]
        assert u['learningOrder'][-2] == 'exercise:' + final['id']
        assert set(final['theorySections']) == set(range(len(u['sections'])))
