"""Юнит 64: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, questions, unit

NUMBER = 64
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [9, 3, 20]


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


def test_background_and_event_keys():
    assert by_ref(NUMBER, "64.1.5")["answers"][0] == "Carolina estaba en medio del campo cuando empezó a llover"
    assert by_ref(NUMBER, "64.1.7")["answers"] == ["estabas empezó"]
    assert by_ref(NUMBER, "64.1.9")["answers"] == ["hacías vio"]
    assert by_ref(NUMBER, "64.1.3")["answers"] == ["estuvimos había"]
    assert by_ref(NUMBER, "64.3.14+15")["answers"] == ["Había se movía"]
    assert by_ref(NUMBER, "64.3.18+19+20")["answers"] == ["Me desmayé regresaron encontraron"]


def test_pairs_differ_only_in_the_verb():
    # Одна и та же фраза в двух временах: смысл меняет только глагол.
    cards = next(q["sort"]["cards"] for q in group(1)["questions"] if q.get("sort"))
    openings = [c["es"].split(",")[0] for c in cards]
    assert len(cards) == 6 and all(openings.count(o) == 2 for o in openings)
    assert all({c["column"] for c in cards if c["es"].startswith(o + ",")} == {0, 1} for o in openings)
    rows = "…".join(by_answer(NUMBER, "salió salía")["gapParts"]).split("\n")
    assert len(rows) == 2 and rows[0] == rows[1]


def test_russian_traps_are_fixed_by_hand():
    fixes = [q for q in group(1)["questions"] if q["learningAction"] == "исправление ошибки"]
    assert [("".join(q["sourceParts"]), q["answers"][0]) for q in fixes] == [
        ("Ayer iba al cine y vi una película muy buena.", "fui"),
        ("Ayer trabajaba todo el día y llegué a casa muy tarde.", "trabajé"),
        ("Estuve en la cama cuando llamaron a la puerta.", "Estaba"),
    ]


def test_diego_is_heard_and_retold_in_third_person():
    voiced = [q for q in group(2)["questions"] if any(line.get("voice") for line in q.get("quotes", []))]
    assert len(voiced) == 5 and {line["who"] for q in voiced for line in q["quotes"]} == {"Диего"}
    assert voiced[0]["answers"][0] == "Le robaron la cartera en el metro"
    assert voiced[3]["answers"] == ["Fue encontró llevó"]
    assert by_ref(NUMBER, "64.2.2b")["answers"] == ["Estaban oyeron"], "ответ доньи Пилар передаём от третьего лица"


def test_other_viewpoint_is_accepted_with_a_note():
    # Грамматически верный вариант с другим смыслом — жёлтый ответ и никогда не полностью верный.
    soft = {key: w["preferred"] for q in questions(NUMBER) for key, w in (q.get("answerWarnings") or {}).items()}
    assert {"Fuiste": "Ibas", "viví": "vivía", "Fue": "Era", "hubo": "había", "salía": "salió", "bajaba": "bajé"}.items() <= soft.items()
    assert all(not set(q["answers"]) & {"Fuiste viviste", "era fui", "conocí viví"} for q in questions(NUMBER))


def test_story_gaps_match_merged_refs():
    story = group(4)
    assert story["thread"]["kind"] == "story"
    for q in story["questions"]:
        if q.get("gapParts"):
            assert len(q["gapParts"]) - 1 == len(q["sourceRef"].split("+"))
    needs = story["questions"][-1]["own"]["needs"]
    assert [(n["tense"], n["count"]) for n in needs] == [("imperfecto", 2), ("indefinido", 2)]
