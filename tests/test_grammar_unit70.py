"""Юнит 70: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, green, questions, unit

NUMBER = 70
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [7, 6, 8, 8]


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


def test_situation_leads_to_one_form():
    # Вопрос различает формы: зелёная одна, вторая верная форма — жёлтая, с объяснением оттенка.
    for ref, form, other in (("70.2.2", "van a hacer", "harán"), ("70.2.4", "llamaré", "voy a llamar"), ("70.2.5", "va a llamar", "llamará"), ("70.4.3", "vamos a trabajar", "trabajamos"),
                             ("70.4.6", "vas a hacer", "haces"), ("70.4.8", "vas a acabar", "acabarás"), ("70.3.6", "regresas", "regresarás"), ("70.3.7", "nos casaremos", "nos casamos")):
        q = by_ref(NUMBER, ref)
        assert green(q) == [form] and other in q["answerWarnings"], ref


def test_same_phrase_two_situations():
    for answer in ("va a romper romperá", "Será Es"):
        rows = "…".join(by_answer(NUMBER, answer)["gapParts"]).split("\n")
        assert len(rows) == 2 and rows[0] == rows[1]


def test_visible_signs_and_guesses_stay_strict():
    assert "Saldrá" in by_ref(NUMBER, "70.1.4")["mistakes"]
    assert "Hay" in by_ref(NUMBER, "70.3.8")["mistakes"]
    assert by_ref(NUMBER, "70.3.5")["answers"] == ["vive Vivirá"]
    assert by_ref(NUMBER, "70.1.2")["answers"] == ["Será"]


def test_no_single_form_passes_the_unit():
    forms = [green(q)[0].lower() for q in questions(NUMBER) if not (q.get("sort") or q.get("own") or q.get("options") or q.get("tiles") or q.get("gapParts"))]
    plans = [f for f in forms if f.split()[0] in ("voy", "vas", "va", "vamos", "vais", "van")]
    assert len(forms) > 15 and 0 < len(plans) <= len(forms) // 2 + 1


def test_moving_day_needs_every_form():
    chat = group(4)
    assert chat["thread"]["kind"] == "chat"
    answers = " | ".join(q["answers"][0] for q in chat["questions"])
    for form in ("Estará", "se va a caer", "Serán", "devolveré", "sale", "voy a llevar"):
        assert form in answers
    assert [n["tense"] for n in chat["questions"][-1]["own"]["needs"]] == ["ir_a", "futuro"]
