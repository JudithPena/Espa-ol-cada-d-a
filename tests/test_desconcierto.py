import hashlib
import json
import re
from pathlib import Path

from PIL import Image


BOOK = Path('content/books/desconcierto-en-el-hospital')


def test_desconcierto_is_complete_and_preserves_level_and_source():
    meta = json.loads((BOOK / 'book.json').read_text(encoding='utf-8'))
    assert (meta['level'], meta['vocabulary_min_level']) == ('B2', 'B1')
    assert meta['title'] == 'Desconcierto en el hospital'
    assert meta['author'] == 'Feli Sanjuán López'
    assert 85 <= len(meta['annotation']) <= 350
    chapters = [json.loads(p.read_text(encoding='utf-8')) for p in sorted((BOOK / 'chapters').glob('*.json'))]
    assert [c['number'] for c in chapters] == list(range(1, 10))
    assert all(c['status'] == 'published' and c['title'] == '' for c in chapters)
    assert len({c['icon'] for c in chapters}) == 9
    blocks = [b for c in chapters for b in c['blocks']]
    assert len(blocks) == 112
    assert sum(len(b['es'].split()) for b in blocks) == 12653
    assert blocks[0]['es'].startswith('El personal sanitario estaba desconcertado.')
    assert blocks[-1]['es'].endswith('desaparición por amor».')
    terms = [n['term'] for b in blocks for n in b['notes']]
    assert len(terms) == len(set(terms)) == 519
    assert 'la cobertura' not in terms  # already taught in A2: mobile signal
    assert sum(len(b['pronouns']) for b in blocks) == 58
    for b in blocks:
        assert b['ru'].strip() and b['notes']
        for lang in ('es', 'ru'):
            assert not re.search(r'(?m)^[—–][^\n]*\n\n[—–]', b[lang])
            for note in b['notes']:
                assert all(mark in b[lang] for mark in note[lang])
    assert len([b for b in blocks if b.get('images')]) == 8
    illustrations = [i for b in blocks for i in b.get('images', [])]
    files = [BOOK / meta['cover'], *(BOOK / i['file'] for i in illustrations)]
    digests = set()
    for p in files:
        with Image.open(p) as im:
            assert im.format == 'WEBP' and im.width * 3 == im.height * 2
            im.verify()
        digest = hashlib.sha256(p.read_bytes()).digest()
        assert digest not in digests
        digests.add(digest)
    exercises = [e for c in chapters for e in c.get('exercises', [])]
    assert len(exercises) == len({e['id'] for e in exercises}) == 18
    assert sum(len(e['questions']) for e in exercises) == 95
    assert {p for e in exercises for p in e['source']['pdf_pages']} == {32, 33, 34, 35, 36}
    for c in chapters:
        for e in c.get('exercises', []):
            assert max(e['source']['chapters']) == c['number']
            for q in e['questions']:
                assert q['prompt'].strip()
                if q.get('kind') != 'reflection':
                    assert len(q['options']) == len(set(q['options']))
                    ans = q['answer'] if isinstance(q['answer'], list) else [q['answer']]
                    assert all(0 <= i < len(q['options']) for i in ans)

