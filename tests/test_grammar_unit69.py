"""Юнит 69: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, green, questions, unit

NUMBER = 69
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [4, 7, 3, 4]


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


def test_both_pronoun_positions_are_accepted():
    assert green(by_ref(NUMBER, "69.1.2")) == ["van a bañarse", "se van a bañar"]
    assert green(by_ref(NUMBER, "69.2.3")) == ["Vamos a acostarnos", "Nos vamos a acostar"]
    assert {"voy a ducharme", "me voy a duchar"} == set(by_answer(NUMBER, "voy a ducharme")["answers"])


def test_missing_preposition_and_finite_verb_are_explained():
    q = by_ref(NUMBER, "69.2.2+4")
    assert {"voy comer", "voy a como"} <= set(q["mistakes"])
    assert "me voy a comer" in q["answerWarnings"], "comerse un bocadillo — обычная испанская фраза"


def test_plan_is_told_from_movement():
    cards = group(1)["questions"][1]["sort"]["cards"]
    assert [c["column"] for c in cards].count(1) == 3
    assert all((c["column"] == 1) == any(v in c["es"] for v in ("comprar", "visitar", "cenar")) for c in cards)


def test_voices_are_ready_recordings():
    spoken = [c["es"] for q in questions(NUMBER) if q.get("sort") for c in q["sort"]["cards"] if c.get("voice")]
    recorded = {key.split("|")[-1] for site in Path("content/audio/voces").glob("*/site.json")
                for phrases in json.loads(site.read_text(encoding="utf-8")).values() for key in phrases}
    assert len(spoken) == 5 and set(spoken) <= recorded


def test_other_ways_to_speak_of_the_future_are_soft():
    for ref, forms in (("69.3.2b", {"Iré", "Voy"}), ("69.4.2", {"Empieza", "Empezará"})):
        assert forms <= set(by_ref(NUMBER, ref)["answerWarnings"]), ref


def test_plans_chat():
    assert group(2)["thread"]["kind"] == "chat"
    assert group(2)["questions"][-1]["own"]["needs"][0]["tense"] == "ir_a"
