"""Published source items and safe revision boundaries for the perfecto rework."""
import json
import re
from pathlib import Path

import pytest

from espanol.grammar import load_grammar
from grammar_practice_contract import questions, registry, source_items, unit

BASELINE = json.loads(Path('tests/data/grammar60_61_source_baseline.json').read_text(encoding='utf8'))
# revision групп до последней правки состава: новый состав вопросов обязан её повысить, иначе старая попытка не перестроится.
PUBLISHED = {'60.1': 2, '60.2': 3, '61.3': 3, '61.4': 3}
REWORKED = [60, 61]


@pytest.mark.parametrize('number', REWORKED)
def test_every_published_item_keeps_its_participle_or_has_a_recorded_replacement(number):
    table = registry(number)
    kept = {item: q for q in questions(number) for item in source_items(q['sourceRef'])}
    for published in BASELINE[str(number)]:
        ref = re.sub(r'[a-z]$', '', published['ref'])
        assert table[ref][1]
        if ref in kept:
            # Лицо и порядок могли смениться вместе с ситуацией, но отрабатывается то же причастие.
            accepted = ' | '.join(kept[ref]['answers']).lower()
            participles = re.findall(r'\w+(?:do|to|cho)\b', published['answers'][0].lower())
            assert participles and all(word in accepted for word in participles), ref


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
