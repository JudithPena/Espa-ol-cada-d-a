import json

import pytest

from espanol.grammar_reference import (ROOT, group_verbs, load_reference, reference_audio_texts,
                                       reference_examples, reference_form)

TENSES = ('presente', 'perfecto', 'indefinido', 'imperfecto', 'futuro')


@pytest.fixture(scope='module')
def data():
    return load_reference()


def test_reference_pages_keep_one_structure(data):
    cards = {c['id']: c for c in data['cards']}
    assert tuple(c['id'] for c in data['cards'] if c['kind'] == 'tense') == TENSES
    assert {c['id'] for c in data['cards'] if c['kind'] == 'choice'} == {
        'perfecto-o-indefinido', 'indefinido-o-imperfecto', 'ser-o-estar', 'saber-o-conocer', 'por-o-para',
        'voy-a-o-hare'}
    articles = cards['articulos']
    assert articles['kind'] == 'topic' and articles['units'] == list(range(4, 11)) and len(articles['uses']) == 3
    assert [row[1:] for row in articles['form']['rows']] == [
        ['un libro', 'el libro'], ['una mesa', 'la mesa'], ['unos libros', 'los libros'], ['unas mesas', 'las mesas']]
    pronouns = cards['pronombres']
    assert pronouns['kind'] == 'topic' and len(pronouns['uses']) == 3 and len(pronouns['groups']) == 6
    assert [row[1:] for row in pronouns['form']['rows']][2::3] == [['lo, la', 'le', 'se'], ['los, las', 'les', 'se']]
    prepositions = cards['preposiciones']
    assert len(prepositions['uses']) == 4 and len(prepositions['groups']) == 6 and prepositions['link'] in cards
    assert prepositions['form']['rows'][:2] == [['yo', 'para mí', 'conmigo'], ['tú', 'para ti', 'contigo']]
    # Названия времён — только испанские: так попросил автор.
    assert [cards[t]['title'] for t in TENSES] == [data['tenseNames'][t] for t in TENSES] == [
        'Presente', 'Pretérito perfecto', 'Pretérito indefinido', 'Pretérito imperfecto', 'Futuro simple']
    for t in TENSES:
        card = cards[t]
        assert 3 <= len(card['uses']) <= 4 and card['groups'] and card['units'] and card['lead'] and card['mistake']['why']
        assert card['mistake']['wrong'] != card['mistake']['right']
    assert data['people'][2] == 'él, ella, usted' and data['people'][5] == 'ellos, ellas, ustedes'


def test_groups_match_the_forms_they_explain(data):
    verbs = data['verbs']
    groups = {(c['id'], g['id']): g for c in data['cards'] if c['kind'] == 'tense' for g in c['groups']}
    listed = lambda key: [v for part in groups[key]['lists'] for v in group_verbs(verbs, part)]
    form = lambda v, t, p: reference_form(data, v, t, p)
    vowel = listed(('presente', 'vowel'))
    assert len(vowel) == len(set(vowel)) == sum(v.get('group') == 'vowel' for v in verbs.values())
    assert all(verbs[v]['part'] for v in listed(('perfecto', 'special')) + listed(('perfecto', 'accent')))
    assert all(verbs[v]['part'].endswith('ído') for v in listed(('perfecto', 'accent')))
    for v in listed(('indefinido', 'stem')):
        assert form(v, 'indefinido', 2)[-1] == 'o', v          # без ударения: tuvo, hizo, hubo
    for v in listed(('indefinido', 'y')):
        assert form(v, 'indefinido', 2).endswith('yó') and form(v, 'indefinido', 5).endswith('yeron'), v
    for v in listed(('indefinido', 'spelling')):
        assert form(v, 'indefinido', 0).endswith(('qué', 'gué', 'cé')), v
    irregular = {v for v, s in verbs.items() if 'imperfecto' in s and not s.get('impersonal')}
    assert irregular == {'ser', 'ir', 'ver'} == set(groups['imperfecto', 'irregular']['table'])
    assert not irregular & set(listed(('imperfecto', 'regular')))


def test_forms_that_are_easy_to_break(data):
    form = lambda v, t, p: reference_form(data, v, t, p)
    assert form('huir', 'presente', 4) == 'huis' and form('huir', 'indefinido', 0) == 'hui'
    assert form('ver', 'indefinido', 2) == 'vio' and form('reírse', 'indefinido', 2) == 'se rio'
    assert form('conducir', 'indefinido', 5) == 'condujeron' and form('hacer', 'indefinido', 2) == 'hizo'
    assert form('seguir', 'presente', 0) == 'sigo' and form('elegir', 'presente', 0) == 'elijo'
    assert form('dormir', 'indefinido', 5) == 'durmieron' and form('construir', 'indefinido', 2) == 'construyó'
    assert form('haber', 'indefinido', 0) is None and form('haber', 'indefinido', 2) == 'hubo'
    assert form('haber', 'perfecto', 2) == 'ha habido'
    futures = dict(hablar='hablaré', volver='volveré', ir='iré', oír='oiré', reírse='me reiré', levantarse='me levantaré', tener='tendré',
                   venir='vendré', poner='pondré', suponer='supondré', salir='saldré', valer='valdré', poder='podré', querer='querré',
                   saber='sabré', caber='cabré', hacer='haré', decir='diré', satisfacer='satisfaré')
    assert {v: form(v, 'futuro', 0) for v in futures} == futures
    assert form('haber', 'futuro', 2) == 'habrá' and form('tener', 'futuro', 3) == 'tendremos' and form('ser', 'futuro', 5) == 'serán'
    stems = {v for c in data['cards'] if c['id'] == 'futuro' for g in c['groups'] if g['id'] == 'stem' for part in g['lists'] for v in part['verbs']}
    assert stems == {v for v, s in data['verbs'].items() if 'fut' in s}
    for verb in data['verbs']:
        if verb != 'haber-aux':
            assert all(form(verb, t, 2) for t in TENSES), verb


def test_every_example_is_translated(data):
    for es, ru in reference_examples(data):
        assert es.strip() and ru.strip() and es != ru
    assert all(2 <= len(v['examples']) <= 3 for k, v in data['verbs'].items() if k != 'haber-aux')


def test_every_reference_file_is_used():
    names = {p.stem for p in ROOT.glob('*.json')} - {'catalog', 'verbs'}
    assert names == set(json.loads((ROOT / 'catalog.json').read_text(encoding='utf-8'))['cards'])


def test_audio_covers_key_forms_and_stays_within_the_file_limit(data):
    texts = reference_audio_texts(data)
    assert {'he hablado', 'hablábamos', 'fueron', 'ha habido', 'nos hemos levantado', 'quisieron', 'querer', 'unas mesas', 'Me gusta el café.'} <= texts
    assert 'Antes leía mucho.' not in texts  # existing curated recording
    # Озвучка лежит в R2, места хватает; число держим явным, чтобы записи не прибавлялись незаметно.
    assert len(reference_audio_texts(data, include_curated=True)) <= 1103
