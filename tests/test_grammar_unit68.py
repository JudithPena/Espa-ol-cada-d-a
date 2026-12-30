"""Юнит 68: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, green, unit

NUMBER = 68
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [7, 8, 7, 6]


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


def group(number):
    return unit(NUMBER)["exercises"][number - 1]


def test_impersonal_haber_is_singular():
    assert by_ref(NUMBER, "68.1.3")["answers"] == ["habrá hará"]
    for ref in ("68.2.7", "68.4.3"):
        q = by_ref(NUMBER, ref)
        assert not any("habrán" in a.lower().split() for a in q["answers"]), ref
        assert any("habrán" in o.lower() for o in q["options"]), ref
    assert by_ref(NUMBER, "68.2.5")["answers"][0].startswith("habrá ") and "habrán" in by_ref(NUMBER, "68.2.5")["tiles"]


def test_irregular_stems():
    for ref, form in (("68.1.2", "vendrá"), ("68.1.4", "diré"), ("68.1.5", "sabremos"), ("68.1.6", "saldrá"), ("68.1.7", "pondré"), ("68.2.4", "harán")):
        assert green(by_ref(NUMBER, ref)) == [form]


def test_gente_is_singular():
    assert green(by_ref(NUMBER, "68.2.2")) == ["vivirá"]
    assert by_ref(NUMBER, "68.2.3")["answers"] == ["la gente trabajará menos"] and "trabajarán" in by_ref(NUMBER, "68.2.3")["tiles"]


def test_subjunctive_after_probably_is_not_an_error():
    for ref, form in (("68.1.2", "venga"), ("68.3.3", "vayamos"), ("68.3.6", "estudie")):
        assert form in by_ref(NUMBER, ref)["answerWarnings"], ref


def test_guess_about_now_is_not_a_plan():
    # Va a ser и настоящее время не передают догадку о том, что происходит сейчас.
    for ref, form, plan in (("68.4.4", "Será", "Va a ser"), ("68.4.5", "sabrá", "va a saber"), ("68.4.6", "valdrán", "van a valer")):
        q = by_ref(NUMBER, ref)
        assert form in q["answers"] and plan in q["mistakes"], ref
    cards = group(4)["questions"][0]["sort"]["cards"]
    assert all((card["column"] == 1) == any(f in card["es"] for f in ("Será", "Estará", "Tendrá")) for card in cards)


def test_same_phrase_fact_and_guess():
    rows = "…".join(by_answer(NUMBER, "está estará")["gapParts"]).split("\n")
    assert len(rows) == 2 and rows[0] == rows[1]
