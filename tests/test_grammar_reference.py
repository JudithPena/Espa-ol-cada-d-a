from espanol.grammar_reference import load_reference, reference_form, reference_audio_texts


def test_reference_cards_and_sources_are_complete():
    d = load_reference()
    cards = {c['id']: c for c in d['cards']}
    assert set(cards) == {'presente', 'perfecto', 'indefinido', 'imperfecto', 'comparacion'}
    assert len(d['people']) == 6
    assert d['people'][2] == 'él / ella / usted'
    assert d['people'][5] == 'ellos / ellas / ustedes'
    blocks = lambda key: {b['id']: b for b in cards[key]['blocks']}
    assert len(blocks('presente')['stem-list']['rows']) == 36
    assert len(blocks('presente')['irregular']['verbs']) == 26
    assert len(blocks('perfecto')['irregular']['rows']) == 19
    assert len(blocks('perfecto')['accent']['rows']) == 5
    assert len(blocks('indefinido')['irregular']['verbs']) == 22
    assert len(blocks('imperfecto')['regular-other']['rows']) == 15
    assert len(blocks('imperfecto')['contrast']['rows']) == 11
    assert set('hablar comer vivir ser estar ir tener hacer poder querer decir venir saber conocer poner ver dar haber'.split()) <= set(blocks('comparacion')['forms']['verbs'])
    assert d['verbs']['huir']['presente'][4] == 'huis'
    assert d['verbs']['haber']['perfecto'] == ['ha habido']
    assert d['verbs']['ver']['indefinido'][2] == 'vio'


def test_reference_audio_keys_follow_exact_displayed_forms_and_reuse_curated_clip():
    d = load_reference()
    texts = reference_audio_texts(d)
    assert {'he hablado', 'hablábamos', 'fueron', 'ha habido', 'nos hemos levantado', 'huis'} <= texts
    assert 'Antes leía mucho.' not in texts  # existing curated recording
    assert reference_form(d, 'haber', 'indefinido', 0) is None
    assert reference_form(d, 'haber', 'indefinido', 5, True) == 'hubo'

