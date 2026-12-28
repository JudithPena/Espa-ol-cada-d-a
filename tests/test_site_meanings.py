"""Равнозначные выражения в свободном письме: верный ответ другими словами проходит, ответ без нужного смысла — нет."""

import json
import re
from pathlib import Path

import pytest

from espanol.course import ContentError, load_course, parse_block
from espanol.meanings import MeaningError, expand, fragment, load_meanings, phrases, widen
from espanol.scenario import compose_passes
from espanol.site import site_data
from espanol.wordcards import load_cards

ROOT = Path(__file__).resolve().parent.parent
ANSWERS = json.loads((ROOT / "tests/data/compose_answers.json").read_text(encoding="utf-8"))
MEANINGS = load_meanings(ROOT / "content" / "site")


@pytest.fixture(scope="module")
def site():
    return load_course(ROOT / "content" / "site")


@pytest.fixture(scope="module")
def compose(site):
    """Все пункты письма курса: блоки compose и реплики разговоров."""
    out = []

    def walk(x):
        if isinstance(x, dict):
            if "checks" in x and "sample" in x:
                out.append(x)
            for v in x.values():
                walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    for unit in site.units:
        for lesson in unit.lessons:
            for block in lesson.blocks:
                walk(block.data)
    return out


def signs(it, text):
    ok = compose_passes(it, text)
    return "".join("+" if x else "-" for x in ok[len(ok) - len(it["checks"]):])


def test_answers_in_other_words(compose):
    by_key = {(it["sample"], len(it["checks"])): it for it in compose}      # один образец бывает и в уроке, и в разговоре
    wrong = []
    for row in ANSWERS:
        for text, want in row["answers"]:
            it = by_key[row["sample"], len(want)]
            if (got := signs(it, text)) != want:
                wrong.append(f"{row['level']} {row['unit']}: «{text}» ждали {want}, вышло {got}")
    assert not wrong, "\n".join(wrong)
    assert sum("-" in want for row in ANSWERS for _, want in row["answers"]) > 25      # и ответы без нужного смысла


def test_every_sample_passes(compose):
    bad = [t for it in compose for t in (it["sample"], it["simple"]) if t and not all(compose_passes(it, t))]
    assert not bad


def test_meaning_of_its_own_only():
    """Смысл не должен узнавать себя в посторонней фразе."""
    hit = lambda name, text: bool(re.search(phrases([expand(MEANINGS[name], MEANINGS)]), text))
    for name, yes, no in [
        ("no_entiendo", ["no lo entiendo", "no comprendo", "no he entendido"], ["entiendo la palabra", "entiendo bien"]),
        ("pedir_repetir", ["repite por favor", "puede repetir", "mas lento", "otra vez"], ["por favor", "no entiendo"]),
        ("motivo", ["porque llueve", "es que llueve", "ya que llueve"], ["llueve mucho"]),
        ("pasado", ["ayer fui al cine", "se caso con ana"], ["un rio muy largo", "el tio emilio", "el trabajo es facil"]),
        ("infinitivo", ["quiero parar aqui", "voy a comerlo"], ["duerme mucho", "mis compañeros", "buena suerte"]),
        ("orden_tu", ["llama a ana", "no fumes"], ["se llamaba ana", "no sabes nada", "es para ti"]),
        ("orden_usted", ["llame a ana", "no toque nada"], ["la calle de ana", "este vino", "entre las dos"]),
        ("desear", ["que tengas suerte", "ojala venga"], ["el libro que leo", "la casa que esta alli"]),
        ("malo", ["huele mal", "no funciona"], ["perdon por todo", "un poco de sal"]),
    ]:
        assert all(hit(name, t) for t in yes), name
        assert not any(hit(name, t) for t in no), name


def test_fragment_notation():
    hit = lambda text, flat: bool(re.search(phrases([fragment(text)]), flat))
    assert hit("repit* | (una|otra) vez", "repita por favor") and hit("repit* | (una|otra) vez", "otra vez")
    assert not hit("sal", "salada")                                  # только целые слова
    assert hit("no (lo |la )?entiendo", "no lo entiendo") and hit("no (lo |la )?entiendo", "no entiendo")
    assert hit("(?!(para|cara)( |$))\\w+ar", "parar")                # «( |$)» — конец слова: para не запрещает parar
    assert hit("mañana", "hasta mañana por la tarde")                # ñ — буква, а не граница слова
    for bad in ("Repite", "¿repite?", "(repite", "( a | b )*"):
        with pytest.raises(MeaningError):
            fragment(bad)


def test_widen_keeps_the_rule_of_the_lesson():
    check = {"label": "x", "any": [], "all": [], "starts": [], "re": r"\bhace \w+", "mean": ["motivo"], "also": ["desde *"], "times": 1}
    widen(check, MEANINGS)
    for text in ("hace años", "porque si", "desde ayer"):
        assert re.search(check["re"], text)
    assert not re.search(check["re"], "vivo aqui")
    assert "{motivo}" in check["page_re"] and "{" not in re.sub(r"\{\d+,?\d*\}", "", check["re"])
    twice = {"label": "x", "any": ["porque"], "all": [], "starts": [], "re": "", "mean": [], "also": ["ya que"], "times": 2}
    widen(twice, MEANINGS)
    assert re.search(twice["re"], "porque llueve y ya que hace frio") and not re.search(twice["re"], "porque llueve")


def test_unknown_meaning_and_question_mark(tmp_path):
    with pytest.raises(MeaningError):
        widen({"label": "x", "any": [], "all": [], "starts": [], "re": "", "mean": ["net_takogo"], "also": [], "times": 1}, MEANINGS)
    block = {"compose": {"items": [{"q": "Спросите.", "checks": [{"label": "вопрос", "any": ["qué"], "ask": True}], "sample": "¿Qué es?"}]}}
    it = parse_block(block, "t").data["items"][0]
    assert signs(it, "¿Vienes?") == "+" and signs(it, "Vienes.") == "-"
    with pytest.raises(ContentError):
        parse_block({"compose": {"items": [{"q": "x", "checks": [{"label": "x", "ask": True}], "sample": "¿Qué es?"}]}}, "t")


def test_page_gets_every_meaning_once(site):
    data = site_data(site, load_cards(ROOT / "content"))
    assert set(data["meanings"]) == set(MEANINGS)
    rules = re.findall(r'"re": "((?:[^"\\]|\\.)*)"', json.dumps(data["lessons"], ensure_ascii=False))
    used = {name for rule in rules for name in re.findall(r"\{([a-z_]+)\}", rule)}
    assert len(used) > 100 and used <= set(MEANINGS)
