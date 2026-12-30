"""Юнит 67: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, green, unit

NUMBER = 67
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [12, 7, 4]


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


def test_regular_future_keeps_the_infinitive():
    assert green(by_ref(NUMBER, "67.1.4")) == ["acabaremos"]
    assert green(by_ref(NUMBER, "67.1.8")) == ["se morirán", "morirán"]
    assert by_answer(NUMBER, "entenderás")["sourceParts"][1] == "entienderás"


def test_plan_and_present_are_accepted_with_a_note():
    # «Voy a llamar» и «llamo» — верный испанский: ответ принят, но пояснение возвращает к теме юнита.
    for ref, right, others in (("67.1.3", "llamaré", ["voy a llamar", "llamo"]), ("67.1.10", "Comeremos", ["Vamos a comer", "Comemos"])):
        q = by_ref(NUMBER, ref)
        assert green(q) == [right] and set(others) <= set(q["answers"]) & set(q["answerWarnings"])


def test_one_question_three_addressees():
    for answer in ("volveréis volverás volverá", "ganará ganarás ganaréis"):
        rows = "…".join(by_answer(NUMBER, answer)["gapParts"]).split("\n")
        assert len(rows) == 3 and len(set(rows)) == 1


def test_forecast_is_solved_by_the_data():
    colder, warmer = by_ref(NUMBER, "67.2.2"), by_ref(NUMBER, "67.2.4+5")
    assert colder["answers"][0] == "bajarán" and warmer["answers"] == ["subirán seguirá"]
    assert all({c[0] for c in q["clues"]} >= {"bajar", "subir"} and q["facts"] for q in (colder, warmer))


def test_horoscope_speaks_to_usted_and_is_retold_to_a_friend():
    assert [by_ref(NUMBER, f"67.3.{i}")["answers"] for i in range(1, 5)] == [
        ["Será se sentirá Gastará"], ["Se verá ayudarán será"], ["Viajará conocerá Mejorará"], ["Desaparecerán Pasará recibirá"]]
    assert by_answer(NUMBER, "Recibirás viajarás")["learningAction"] == "преобразование"


def test_flatmate_chat():
    assert group(2)["thread"]["kind"] == "chat"
    needs = group(2)["questions"][-1]["own"]["needs"]
    assert (needs[0]["tense"], needs[0]["count"], needs[0]["self"]) == ("futuro", 2, True)
