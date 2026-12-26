"""Юнит 66: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, questions, unit

NUMBER = 66
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [5, 9, 5]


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


def test_witness_keys():
    assert by_ref(NUMBER, "66.1.2")["answers"] == ["se había ido"]
    assert by_ref(NUMBER, "66.1.5")["answers"][0] == "había habido"
    assert by_ref(NUMBER, "66.2.2")["answers"] == ["Se habían dejado las luces encendidas", "Se habían dejado encendidas las luces"]
    assert by_ref(NUMBER, "66.2.5")["answers"][0] == "se había teñido"
    assert {"todavía no había recogido", "no había recogido todavía"} <= set(by_ref(NUMBER, "66.3.2")["answers"])
    assert {"todavía no se había vestido", "no se había vestido todavía"} <= set(by_ref(NUMBER, "66.3.4")["answers"])


def test_story_is_solved_by_the_order_of_events():
    # Герои всюду опаздывают на час. Первое событие истории названо последним: ночью перевели часы.
    story = group(1)["questions"]
    assert group(1)["thread"]["kind"] == "story"
    assert "habían cambiado la hora" in story[-3]["answers"][0]
    assert story[-1]["answers"] == ["Habían cambiado la hora."]
    assert set(story[-1]["mistakes"]) == set(story[-1]["options"]) - set(story[-1]["answers"])


def test_form_alone_decides_whether_they_met():
    cards = group(1)["questions"][2]["sort"]["cards"]
    assert all(("había" in card["es"]) == (card["column"] == 1) for card in cards)
    assert any(card["es"].startswith("Luis había") for card in cards), "порядок частей фразы не подсказывает ответ"


def test_same_phrase_in_different_situations():
    for answer, count in (("había roto rompió", 2), ("habían desayunado estaban desayunando desayunaron", 3)):
        rows = "…".join(by_answer(NUMBER, answer)["gapParts"]).split("\n")
        assert len(rows) == count and len(set(rows)) == 1


def test_habia_with_a_noun_is_not_pluperfect():
    card = next(c for c in group(2)["questions"][0]["sort"]["cards"] if "había mucho tráfico" in c["es"])
    assert card["column"] == 1 and "hay" in card["note"]


def test_indefinido_is_soft_only_when_the_order_is_clear():
    # После porque порядок ясен из смысла, и «estudió» — не ошибка. С ya прямо сказано «раньше», и нужен шаг назад.
    soft = {key: w["preferred"] for q in questions(NUMBER) for key, w in (q.get("answerWarnings") or {}).items()}
    pairs = {"estudió": "había estudiado", "compró": "había comprado", "tuvo": "había tenido", "se tiñó": "se había teñido", "comí": "había comido", "Perdiste": "Habías perdido", "dijo": "había dicho"}
    assert pairs.items() <= soft.items()
    for ref, wrong in (("66.1.2", "se fue"), ("66.1.3", "cerraron"), ("66.2.8", "se fue"), ("66.3.3", "ya hizo")):
        q = by_ref(NUMBER, ref)
        assert wrong in q["mistakes"] and wrong not in q["answers"], ref


def test_voices_are_retold():
    q = by_answer(NUMBER, "se había dormido se había equivocado")
    assert [line["es"] for line in q["quotes"]] == ["Me dormí y llegué tarde.", "Me equivoqué de calle y llegué tarde."]
    assert all(line["voice"] for line in q["quotes"])


def test_last_task_sums_up_the_past_tenses():
    needs = group(3)["questions"][-1]["own"]["needs"]
    assert [n["tense"] for n in needs] == ["imperfecto", "indefinido", "pluscuamperfecto"]
