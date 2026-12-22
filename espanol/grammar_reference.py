"""Independent, read-only grammar reference data (not course units)."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent / "content" / "grammar-reference"
# Записываем примеры, инфинитивы и самые нужные формы; остальные формы читает голос браузера.
# Число записей проверяет tests/test_grammar_reference.py.
FULL_AUDIO_TENSES = ("presente", "perfecto", "indefinido", "imperfecto", "futuro")


def group_verbs(verbs: dict, spec: dict) -> list[str]:
    """Глаголы списка: перечислены явно либо выбраны по чередованию или группе."""
    if "verbs" in spec:
        return spec["verbs"]
    key = "change" if "change" in spec else "group"
    return [v for v, data in verbs.items() if data.get(key) == spec[key]]


def load_reference(root: Path = ROOT) -> dict:
    def read(name):
        return json.loads((root / f"{name}.json").read_text(encoding="utf-8"))

    catalog = read("catalog")
    verbs = read("verbs")
    tenses = set(catalog["tenseNames"])
    groups = {g["id"] for g in catalog["verbGroups"]}
    changes = set(catalog["changes"])
    assert len(catalog["people"]) == 6
    for verb, spec in verbs.items():
        for tense in tenses & spec.keys():
            if len(spec[tense]) != (1 if spec.get("impersonal") else 6):
                raise ValueError(f"Invalid paradigm: {verb}/{tense}")
        if verb == "haber-aux":
            continue
        if spec.get("group") not in groups or spec.get("change", "e-ie") not in changes or not spec.get("examples"):
            raise ValueError(f"Incomplete reference verb: {verb}")
    if not set(catalog["mainVerbs"]) <= verbs.keys():
        raise ValueError("Unknown main verb")
    cards = []
    for card_id in catalog["cards"]:
        card = read(card_id)
        if card["id"] != card_id or card["kind"] not in {"tense", "choice", "topic"}:
            raise ValueError(f"Invalid reference card: {card_id}")
        used = set()
        if card["kind"] == "tense":
            if card_id not in tenses:
                raise ValueError(f"Unknown tense card: {card_id}")
            used |= {*card["form"].get("verbs", []), *card["form"].get("participles", [])}
            ids = [g["id"] for g in card["groups"]]
            if len(ids) != len(set(ids)):
                raise ValueError(f"Duplicate reference group: {card_id}")
            for group in card["groups"]:
                used |= {*group.get("table", []), *([group["model"]] if "model" in group else [])}
                for listed in group.get("lists", []):
                    found = group_verbs(verbs, listed)
                    if not found:
                        raise ValueError(f"Empty verb list: {card_id}/{group['id']}")
                    used |= set(found)
        elif card["kind"] == "topic":
            if not card["uses"] or any(len(row) != 1 + len(card["form"]["heads"]) for row in card["form"]["rows"]):
                raise ValueError(f"Invalid topic: {card_id}")
        else:
            if len(card["sides"]) != 2:
                raise ValueError(f"Choice needs two sides: {card_id}")
            used |= {s["verb"] for s in card["sides"] if "verb" in s}
            if not {s["link"] for s in card["sides"] if "link" in s} <= tenses:
                raise ValueError(f"Unknown tense link: {card_id}")
        if not used <= verbs.keys():
            raise ValueError(f"Unknown verb in {card_id}: {sorted(used - verbs.keys())}")
        cards.append(card)
    return {**catalog, "cards": cards, "verbs": verbs}


def reference_form(data, verb, tense, person):
    """Same declarative paradigms as the client, used to enumerate exact audio keys."""
    spec = data['verbs'][verb]
    if spec.get('impersonal'):
        return spec[tense][0] if person == 2 else None
    if verb == 'haber-aux':
        return spec['presente'][person]
    reflexive = verb.endswith('se')
    inf = verb[:-2] if reflexive else verb
    prefix = ['me', 'te', 'se', 'nos', 'os', 'se'][person] + ' ' if reflexive else ''
    stem, ending = inf[:-2], inf[-2:].replace('ír', 'ir')
    if tense == 'perfecto':
        part = spec.get('part', stem + ('ado' if ending == 'ar' else 'ido'))
        return prefix + data['verbs']['haber-aux']['presente'][person] + ' ' + part
    if tense == 'futuro':  # окончание прибавляем к целому глаголу или к особой основе fut
        return prefix + spec.get('fut', stem + ending) + data['regularEndings'][tense][ending][person]
    if tense in spec:
        return prefix + spec[tense][person]
    return prefix + stem + data['regularEndings'][tense][ending][person]


def reference_examples(data):
    """Все испанские примеры страниц: [испанский, русский]."""
    for card in data['cards']:
        if card['kind'] == 'tense':
            yield card['example']
            yield from (use[1:] for use in card['uses'])
            yield from card['markers']
            yield [card['mistake']['right'], card['mistake']['ru']]
            for group in card['groups']:
                yield from group.get('examples', [])
        elif card['kind'] == 'topic':
            for part in [*card['uses'], *card['groups']]:
                yield from part['examples']
            yield [card['mistake']['right'], card['mistake']['ru']]
        else:
            for side in card['sides']:
                yield from side['examples']
            if 'mistake' in card:
                yield [card['mistake']['right'], card['mistake']['ru']]
            if 'together' in card:
                yield [card['together']['es'], card['together']['ru']]
            for row in card.get('pairs', {}).get('rows', []):
                yield row[:2]
                yield row[2:]
    for spec in data['verbs'].values():
        yield from spec.get('examples', [])


def reference_audio_texts(data, include_curated=False):
    """Only exact Spanish forms/examples displayed in the reference; no new audio engine."""
    if not data:
        return set()
    texts = {es for es, _ in reference_examples(data)}
    full = {*data['mainVerbs'], 'haber-aux'}
    for card in data['cards']:
        if card['kind'] == 'topic':
            texts.update(form for row in card['form']['rows'] for form in row[1:])
        if card['kind'] != 'tense':
            continue
        full |= {*card['form'].get('verbs', []), *card['form'].get('participles', [])}
        shown = [v for g in card['groups'] for v in [*g.get('table', []), *([g['model']] if 'model' in g else [])]]
        texts.update(filter(None, (reference_form(data, v, card['id'], p) for v in shown for p in range(6))))
    for verb, spec in data['verbs'].items():
        texts.add(spec.get('label', verb))
        texts.update(filter(None, [spec.get('part'), spec.get('part2')]))
        if verb == 'haber-aux':
            texts.update(spec['presente'])
        elif verb in full or spec.get('impersonal'):
            texts.update(filter(None, (reference_form(data, verb, t, p) for t in FULL_AUDIO_TENSES for p in range(6))))
        else:
            texts.add(reference_form(data, verb, 'presente', 0))
            # Обычную форму на él читает голос браузера.
            if 'fut' in spec:
                texts.add(reference_form(data, verb, 'futuro', 0))
            if 'indefinido' in spec:
                texts.add(reference_form(data, verb, 'indefinido', 2))
    # Exact existing human/curated recordings are published via split_site instead.
    if not include_curated:
        for index in (ROOT.parent / 'grammar' / 'audio').glob('*/index.json'):
            texts.difference_update(json.loads(index.read_text(encoding='utf-8'))['phrases'])
    return {s for s in texts if s.strip()}
