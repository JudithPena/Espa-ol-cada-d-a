"""Юнит 61: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, green, questions, raw_unit, unit

NUMBER = 61
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [6, 5, 4, 5]


def test_previous_units_are_untouched():
    before = json.loads(Path(f"tests/data/grammar_before_unit{NUMBER}.json").read_text(encoding="utf-8"))
    assert len(before) == len([p for p in GRAMMAR.glob("[0-9]*.json") if int(p.name[:3]) < NUMBER])
    for name, digest in before.items():
        data = (GRAMMAR / name).read_bytes().replace(b"\r\n", b"\n")
        assert hashlib.sha256(data).hexdigest() == digest, name


def test_every_source_item_is_accounted_for():
    check_source(NUMBER, SOURCE_ITEMS)


def test_unit_contract():
    check_contract(NUMBER)


def test_experience_and_negation():
    assert by_ref(NUMBER, "61.1.2")["answers"] == ["escrito"]
    assert green(by_ref(NUMBER, "61.1.6")) == ["han tenido"]
    # Никогда — одно отрицание перед глаголом: оба порядка верны, двойное отрицание объясняется отдельно.
    for ref in ("61.2.4", "61.2.5"):
        q = by_ref(NUMBER, ref)
        assert any(" nunca he" in f" {a}" for a in q["answers"]) and any("no he" in a and " nunca " in a for a in q["answers"])
        assert {"nunca no", "no nunca"} <= set(q["mistakes"])


def test_normative_olvidar_variants_and_subjects():
    assert green(by_ref(NUMBER, "61.3.2")) == ["se ha roto"]
    assert set(green(by_ref(NUMBER, "61.3.3"))) == {"he olvidado", "me he olvidado", "se me ha olvidado"}
    assert green(by_ref(NUMBER, "61.3.4")) == ["hemos trabajado"]
    assert set(by_ref(NUMBER, "61.2.3")["answers"]) == {"me he enamorado", "me enamoré"}


def test_ya_and_todavia_take_both_places_and_pronouns_never_split_the_verb():
    assert {"ya lo he reservado", "lo he reservado ya"} <= set(by_ref(NUMBER, "61.4.2")["answers"])
    assert set(green(by_answer(NUMBER, "todavía no las he sacado"))) == {"todavía no las he sacado", "no las he sacado todavía"}
    assert set(by_answer(NUMBER, "por fin lo he encontrado")["answers"]) == {"por fin lo he encontrado", "lo he encontrado por fin"}
    assert {"lo ya he reservado", "ya he lo reservado"} <= set(by_ref(NUMBER, "61.4.2")["mistakes"])
    # RAE, NGLE 23.1k: наречие между haber и причастием встречается, поэтому ответ жёлтый.
    assert by_ref(NUMBER, "61.4.2")["answerWarnings"]["lo he ya reservado"]["preferred"] == "ya lo he reservado"
    assert by_ref(NUMBER, "61.4.3")["answers"] == ["Sí, ya lo he pedido."]
    assert "no lo he cambiado" in by_ref(NUMBER, "61.4.4")["answers"]


def test_images():
    from PIL import Image
    for q in [q for g in raw_unit(NUMBER)["exercises"] for q in g["questions"] if q.get("image")]:
        image = GRAMMAR / q["image"]
        assert image.is_file() and Image.open(image).size == (384, 384)
    assert all(q["image"].startswith("data:image/webp;base64,") for q in questions(NUMBER) if q.get("image"))
