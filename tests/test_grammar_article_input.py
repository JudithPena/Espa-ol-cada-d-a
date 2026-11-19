"""Article production keeps course identity, a gradual introduction and explicit omission."""
import json
from pathlib import Path
import pytest
from espanol.grammar import load_grammar

NO_REPEAT_REPLACED = {('6.4', 5), ('9.2', 5), ('9.2', 7), ('9.2', 9), ('9.2', 10), ('9.2', 15)}

# 19.11.2026: автор утвердил полный учебный перевод. Исторический снимок
# конвертации артиклей остаётся неизменным; ожидаем именно новые переводы.
TRANSLATION_REWORK = {
    ('6.3', 1): 'Сусана находится в саду.',
    ('6.3', 2): 'Закрой окно.',
    ('6.3', 3): 'Передай мне воду.',
    ('6.3', 4): 'Одолжи мне словарь.',
    ('6.3', 5): 'Включи свет.',
    ('6.3', 6): 'Передай мне ножницы.',
    ('6.4', 3): 'Мы хотим увидеть заведующего учебной частью.',
    ('9.2', 2): 'Я хожу в спортзал по вторникам.',
    ('10.3', 2): 'Он идёт в тюрьму.',
    ('11.2', 1): 'Какие очки ты хочешь? Те, что справа.',
    ('11.2', 2): 'Кто такой Альберто? Тот, у кого короткие волосы.',
    ('11.2', 3): 'Какую скульптуру ты предпочитаешь? Ту, что слева.',
    ('11.2', 4): 'Какое печенье ты хочешь? То, что с шоколадом.',
    ('11.2', 5): 'Кто такая Роси? Та, что в длинной юбке.',
    ('11.2', 6): 'Какие туфли ты предпочитаешь? Те, что сверху.',
    ('11.2', 7): 'Какой роман ты читаешь? Тот, что написала Сандра Аренас.',
    ('11.2', 8): 'Кто твой отец? Тот, у кого усы.',
}


def test_article_input_audit_keeps_a_mixed_progression_and_all_question_answers():
    units = load_grammar()
    changes = json.loads(Path('docs/grammar_article_input_changes.json').read_text())
    audit = json.loads(Path('docs/grammar_article_input_audit.json').read_text())
    assert [u['unit'] for u in audit['units']] == list(range(1, 18))
    assert sum(len(u['exercises']) for u in audit['units']) == 60
    assert changes['convertedChoices'] == 173
    for change in changes['questions']:
        # Fable stages 4, 5, 7, 8 redesigned 7, 5, 8, 2. This snapshot is dated.
        if change['unit'] in (2, 5, 7, 8):
            continue
        unit = units[change['unit'] - 1]
        group = next(g for g in unit['exercises'] if g['id'] == change['group'])
        q = group['questions'][change['question'] - 1]
        # 13.11.2026: these repeated the previous sentence with its answer already
        # filled in, so they were replaced by new sentences on the same topic.
        if (change['group'], change['question']) in NO_REPEAT_REPLACED:
            assert q['interaction'] == 'article-input' and q['sourceRef'] == 'extra'
            continue
        for key in ('prompt', 'answers', 'explain', 'translation', 'sourceRef', 'answerWarnings'):
            expected = change['before'].get(key)
            if key == 'translation':
                expected = TRANSLATION_REWORK.get((change['group'], change['question']), expected)
            assert q.get(key) == expected, (group['id'], key)
        assert not q.get('options') and q['interaction'] == 'article-input'
        assert 'example' not in q['inputFormat']
    family = units[5]['exercises'][1]
    assert len(family['questions']) == 8
    assert all(q['interaction'] == 'article-input' for q in family['questions'])
    assert family['questions'][0]['translation'] == 'Отца Марты зовут Фелипе.'
    for n, gid in [(6, '6.2'), (6, '6.3'), (11, '11.2')]:
        group = next(g for g in units[n - 1]['exercises'] if g['id'] == gid)
        assert group['preview']['source'] not in [q['prompt'] for q in group['questions']]
    for n, gid in [(2, '2.1'), (4, '4.1'), (6, '6.1')]:
        group = next(g for g in units[n - 1]['exercises'] if g['id'] == gid)
        assert group['questions'][0].get('options')
        assert any(q.get('interaction') == 'article-input' for q in group['questions'])
    for u in units:
        for g in u['exercises']:
            if any('Без артикля' in q['answers'] and not q.get('options') for q in g['questions']):
                assert g.get('allowNoArticle'), g['id']


@pytest.mark.parametrize('kind', ['options', 'wrong_word', 'missing_omission', 'bad_flag'])
def test_invalid_article_input_configuration_is_rejected(tmp_path, kind):
    q = {'prompt': '___ libro', 'answers': ['el'], 'explain': 'el libro', 'interaction': 'article-input'}
    g = {'id': 'a', 'questions': [q]}
    if kind == 'options': q['options'] = ['el', 'la']
    elif kind == 'wrong_word': q['answers'] = ['libro']
    elif kind == 'missing_omission': q['answers'] = ['Без артикля']
    else: g['allowNoArticle'] = 'true'
    (tmp_path / '001.json').write_text(json.dumps({'id': 'fixture', 'sections': [], 'exercises': [g]}))
    with pytest.raises(ValueError, match='article-input|allowNoArticle'):
        load_grammar(tmp_path)
