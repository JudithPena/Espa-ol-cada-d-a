"""Warnings annotate accepted answers without changing their identity or grammar context."""
import json

import pytest

from espanol.grammar import load_grammar


def test_warning_scope_is_explicit_and_preserves_feminine_and_plural_contexts():
    units = load_grammar()
    practice = {g['id'] for u in units for g in u['exercises'] if g.get('stages')}
    marked = [(u['number'], g['id'], i, q) for u in units
              for g in [*[s['check'] for s in u['sections'] if s.get('check')], *u['exercises']]
              for i, q in enumerate(g['questions']) if q.get('answerWarnings')]
    assert [(n, gid, i) for n, gid, i, _ in marked if n < 35] == [
        (1, '1.1', 6), (1, '1.2', 1), (4, '4.1', 11), (4, '4.3', 2), (4, '4.4', 3), (21, '21.2', 0)]
    assert [(gid, i) for n, gid, i, _ in marked if n == 35] == [
        ('35.1',0),('35.1',2),('35.1',5),
        ('35.2',1),('35.2',3),('35.2',4),('35.2',6),
        ('35.3',0),('35.3',6),('35.3',8),('35.4',4),('35.4',5)]
    for _, gid, _, q in marked:
        for value, warning in q['answerWarnings'].items():
            # В живой практике пометка может стоять у значения одного пропуска: «hice» при верном «he hecho».
            slot = value not in q['answers']
            # Ir a + инфинитив длиннее futuro simple на два слова: «voy a hacer» при верном «haré».
            assert not slot or (gid in practice and q.get('gapParts') and value.count(' ') <= max(q['gapWordCounts']) + (' a ' in f' {value} '))
            assert warning['preferred'] in (' '.join(q['answers']) if slot else q['answers'])
            assert warning['preferred'] not in q['answerWarnings']
            assert warning['source'].startswith('https://www.rae.es/')
    for gid, word in [('4.1', 'aula'), ('4.3', 'hacha'), ('4.4', 'águila')]:
        q = next(q for g in units[3]['exercises'] if g['id'] == gid for q in g['questions'] if word in q['prompt'] and q['answers'] == ['un', 'una'])
        assert set(q['options']) == {'un', 'una', 'unos', 'unas'}
        assert q['answerWarnings']['una']['message'] == f'Допустимо, но лучше сказать un {word}.'


@pytest.mark.parametrize('warnings', [
    None, [], {}, {'wrong': {'preferred': 'un'}},
    {'una': {'preferred': 'una', 'message': 'm', 'explanation': 'e', 'source': 'https://www.rae.es/dpd/uno'}},
    {'una': {'preferred': 'unos', 'message': 'm', 'explanation': 'e', 'source': 'https://www.rae.es/dpd/uno'}},
    {'una': {'preferred': 'un', 'message': '', 'explanation': 'e', 'source': 'https://www.rae.es/dpd/uno'}},
    {'una': {'preferred': 'un', 'message': 'm', 'explanation': 'e', 'source': 'not a source'}},
    {'una': {'preferred': 'un', 'message': 'm', 'explanation': 'e'}},
    {'una': 'rare'},
])
def test_warning_metadata_rejects_unaccepted_variants_and_unusable_feedback(tmp_path, warnings):
    u = {'id': 'fixture', 'sections': [], 'exercises': [{'id': 'a', 'questions': [{
        'prompt': '___ hacha', 'answers': ['un', 'una'], 'explain': 'un hacha', 'answerWarnings': warnings}]}]}
    (tmp_path / '001.json').write_text(json.dumps(u), encoding='utf-8')
    with pytest.raises(ValueError, match='answer warnings'):
        load_grammar(tmp_path)


@pytest.mark.parametrize('number, forms', [
    (59, 'prefería, Has dormido, querían, podían, sé, he sabido, Estaba, conducía, podíamos'),
    (60, 'fue, cenó, Se acostó, han hecho, hicieron, ya lo abrí'),
    (61, 'tuvieron, Saltasteis, Saltaron, se rompió, me olvidé, se me olvidó, trabajamos, lo reservé, no lo cambié'),
    (62, 'hay, contesté, probaron'),
    (64, 'estaba saliendo, estuve trabajando, estaba escuchando, había encontrado, te has venido, se estaba moviendo'),
    (65, 'estuvieron, Estuvimos'),
    (66, 'Habéis'),
])
def test_correct_spanish_is_marked_instead_of_rejected(number, forms):
    """Другое время или американская форма, верные в этой фразе, засчитываются с пояснением, а не как ошибка."""
    unit = next(u for u in load_grammar() if u['number'] == number)
    marked = {form for g in unit['exercises'] for q in g['questions'] for form in q.get('answerWarnings', {})}
    assert set(forms.split(', ')) <= marked
