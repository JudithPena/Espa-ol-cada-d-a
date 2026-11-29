"""Independent, read-only grammar reference data (not course units)."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parent.parent / "content" / "grammar-reference"


def load_reference(root: Path = ROOT) -> dict:
    def read(name):
        return json.loads((root / f"{name}.json").read_text(encoding="utf-8"))

    catalog = read("catalog")
    verbs = read("verbs")
    categories = {c["id"] for c in catalog["categories"]}
    tenses = set(catalog["tenseNames"])
    assert len(catalog["people"]) == 6
    cards = []
    for card_id in catalog["cards"]:
        card = read(card_id)
        if card["id"] != card_id or card["category"] not in categories or not card["blocks"]:
            raise ValueError(f"Invalid reference card: {card_id}")
        ids = set()
        for block in card["blocks"]:
            if block["id"] in ids:
                raise ValueError(f"Duplicate reference block: {card_id}/{block['id']}")
            ids.add(block["id"])
            kind = block["type"]
            if kind == "table":
                if not block["columns"] or any(len(row) != len(block["columns"]) for row in block["rows"]):
                    raise ValueError(f"Nonrectangular reference table: {card_id}/{block['id']}")
            elif kind in {"paradigm", "verbs", "comparison"}:
                if not set(block["verbs"]) <= verbs.keys():
                    raise ValueError(f"Unknown verb in {card_id}/{block['id']}")
                if not set(block.get("tenses", [block.get("tense")])) <= tenses:
                    raise ValueError(f"Unknown tense in {card_id}/{block['id']}")
            else:
                raise ValueError(f"Unknown reference block type {kind}")
        cards.append(card)
    for verb, spec in verbs.items():
        for tense in tenses & spec.keys():
            if len(spec[tense]) != (1 if spec.get("impersonal") else 6):
                raise ValueError(f"Invalid paradigm: {verb}/{tense}")
    return {**catalog, "cards": cards, "verbs": verbs}


def reference_form(data, verb, tense, person, all_impersonal=False):
    """Same declarative paradigms as the client, used to enumerate exact audio keys."""
    spec = data['verbs'][verb]
    if spec.get('impersonal'):
        return spec.get(tense, [None])[0] if all_impersonal or person == 2 else None
    if verb == 'haber-aux':
        return spec['presente'][person]
    reflexive = verb.endswith('se')
    inf = verb[:-2] if reflexive else verb
    prefix = ['me', 'te', 'se', 'nos', 'os', 'se'][person] + ' ' if reflexive else ''
    stem, ending = inf[:-2], inf[-2:].replace('ír', 'ir')
    if tense == 'perfecto':
        part = spec.get('part', stem + ('ado' if ending == 'ar' else 'ido'))
        return prefix + data['verbs']['haber-aux']['presente'][person] + ' ' + part
    if tense in spec:
        return prefix + spec[tense][person]
    suffix = data['regularEndings'].get(tense, {}).get(ending)
    return prefix + stem + suffix[person] if suffix else None


def reference_audio_texts(data, include_curated=False):
    """Only exact Spanish forms/examples displayed in the reference; no new audio engine."""
    if not data:
        return set()
    texts = set()
    for card in data['cards']:
        for block in card['blocks']:
            if block['type'] == 'table':
                for row in block['rows']:
                    for cell in row:
                        if isinstance(cell, dict) and cell.get('es'):
                            texts.update(re.split(r' · | / | → ', cell['es']))
            else:
                for verb in block['verbs']:
                    if block['type'] != 'paradigm':
                        texts.add(data['verbs'][verb].get('label', verb))
                    for tense in block.get('tenses', [block.get('tense')]):
                        for person in range(6):
                            form = reference_form(data, verb, tense, person, block['type'] == 'comparison')
                            if form:
                                texts.add(form)
    # Exact existing human/curated recordings are published via split_site instead.
    if not include_curated:
        for index in (ROOT.parent / 'grammar' / 'audio').glob('*/index.json'):
            texts.difference_update(json.loads(index.read_text(encoding='utf-8'))['phrases'])
    return {s for s in texts if s.strip() and '+' not in s}
