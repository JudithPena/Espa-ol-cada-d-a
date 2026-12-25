"""Mini-checks after theory sections have been removed from all grammar units."""
import json

from espanol.grammar import GRAMMAR, load_grammar
from espanol.grammar_quality import breaking_findings, schema_validator, structure_unit


def test_no_grammar_unit_has_mini_checks_after_theory():
    units = load_grammar()
    assert len(units) >= 126
    for path in sorted(GRAMMAR.glob('[0-9]*.json')):
        raw = json.loads(path.read_text(encoding='utf-8'))
        for index, section in enumerate(raw['sections']):
            assert 'check' not in section, (path.name, index)


def test_schema_rejects_mini_check_on_theory_section():
    path = sorted(GRAMMAR.glob('[0-9]*.json'))[0]
    unit = json.loads(path.read_text(encoding='utf-8'))
    unit['sections'][0]['check'] = {
        'id': 'check-1',
        'title': 'Мини-проверка',
        'instruction': 'Выбери ответ.',
        'questions': [{'prompt': '___', 'answers': ['el'], 'options': ['el', 'la'], 'explain': 'Мужской род.'}],
    }
    findings = breaking_findings(structure_unit(unit, path.name, schema_validator()))
    assert any(f.rule == 'SCHEMA' for f in findings)
