import copy
import json
from pathlib import Path
import pytest
from espanol.grammar import load_grammar, GRAMMAR

def test_summary_maps_keep_fallback_and_resolve_existing_illustrations():
    units = load_grammar()
    assert len(units) == 126
    for u in units:
        m=u['summary'].get('topicMap')
        cs=u['summary'].get('cheatSheet')
        assert cs is not None, f"unit {u['number']} missing summary.cheatSheet"
        assert cs['archetype'] and cs['lead'] and cs['pills'] and cs['blocks']
        assert u['learningOrder'][-1]=='summary'
        if u['number'] not in (22, 48) and u['number'] < 60:
            assert m is None
            continue
        assert (u['summary'].get('rows') and u['summary'].get('heads')) or u['summary'].get('wordGroups')
        assert len(m['cards'])==6 if u['number'] in (60,61) else 3<=len(m['cards'])<=8
        assert u['learningOrder'][-1]=='summary'
        for c in m['cards']:
            if 'illustrationSection' in c:
                assert u['sections'][c['illustrationSection']]['illustration']['image'].startswith('data:image/')


def test_map_illustration_reference_cannot_silently_point_outside_unit(tmp_path):
    u=json.loads((GRAMMAR/'060_he_trabajado.json').read_text(encoding='utf8'))
    u['summary']['topicMap']['cards'][0]['illustrationSection']=999
    (tmp_path/'060_test.json').write_text(json.dumps(u),encoding='utf8')
    with pytest.raises(ValueError,match='summary map illustrationSection'):
        load_grammar(tmp_path,schema_check=True)
