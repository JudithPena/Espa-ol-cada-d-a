"""Юнит 65: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, questions, raw_unit, unit

NUMBER = 65
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [6, 7, 6]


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
    assert by_ref(NUMBER, "65.1.3")["answers"] == ["estaba hablando estaba leyendo"]
    assert by_ref(NUMBER, "65.1.6")["answers"] == ["estaban aparcando estaba echando"]
    assert by_ref(NUMBER, "65.1.4")["answers"][0] == "Estábamos mirando"
    assert by_ref(NUMBER, "65.2.5")["answers"] == ["se cayó se rompió estaba jugando"]
    assert by_ref(NUMBER, "65.3.4")["answers"] == ["Estaba cenando Llevaba Parecía"]


def test_inspector_can_find_the_liar():
    # Алиби Рубена спорит со словами Томаса, и оба показания ученик записывает сам.
    chat = group(1)["questions"]
    assert group(1)["thread"]["kind"] == "chat" and chat[-1]["options"]
    assert chat[-1]["answers"] == ["Rubén. No estaba en casa: Tomás lo vio en la plaza."]
    alibi, seen = chat[-2], chat[-3]
    assert "en casa" in alibi["prompt"] and alibi["answers"][:2] == ["me estaba lavando", "estaba lavándome"]
    assert "Mi vecino Rubén" in seen["prompt"] and "al lado de las bicis" in seen["prompt"]


def test_same_phrase_in_two_situations():
    rows = "…".join(by_answer(NUMBER, "estábamos preparando preparamos")["gapParts"]).split("\n")
    assert len(rows) == 2 and rows[0] == rows[1]


def test_pablo_is_heard_before_the_retelling():
    voiced = [q for q in group(2)["questions"] if any(line.get("voice") for line in q.get("quotes", []))]
    assert [len(q["quotes"]) for q in voiced] == [2, 1]
    assert {line["who"] for q in voiced for line in q["quotes"]} == {"Пабло"}


def test_simple_imperfect_is_never_an_error_for_an_action():
    # «Hablaba» и «estaba hablando» здесь нормативны: простая форма принята с пометкой, но не показана как лучшая.
    soft = {key: w["preferred"] for q in questions(NUMBER) for key, w in (q.get("answerWarnings") or {}).items()}
    pairs = {"hablaba": "estaba hablando", "Nevaba": "Estaba nevando", "Me duchaba": "Me estaba duchando", "Viajaban": "Estaban viajando", "dormía": "estaba durmiendo", "hacías": "estabas haciendo"}
    assert pairs.items() <= soft.items()


def test_states_stay_in_the_simple_form():
    states = {"65.3.6": ("necesitaba", "estaba necesitando"), "65.3.4": ("Llevaba", "Estaba llevando")}
    for ref, (right, wrong) in states.items():
        q = by_ref(NUMBER, ref)
        assert right in " ".join(q["answers"]) and wrong in q["mistakes"], ref
    cards = group(3)["questions"][0]["sort"]["cards"]
    assert [c["column"] for c in cards] == [0, 1, 0, 1, 0, 1]


def test_typical_errors_are_fixed_by_hand():
    fixes = [q for q in group(2)["questions"] if q["learningAction"] == "исправление ошибки"]
    assert [("".join(q["sourceParts"]), q["answers"][0]) for q in fixes] == [
        ("Cuando me llamaste, dormí y no oí el teléfono.", "estaba durmiendo"),
        ("Estuvimos cenando cuando llamaron a la puerta.", "Estábamos"),
    ]


def test_own_answer_needs_both_forms():
    needs = group(3)["questions"][-1]["own"]["needs"]
    assert [n["tense"] for n in needs] == ["estaba", "indefinido"]


def test_images():
    from PIL import Image
    for q in [q for g in raw_unit(NUMBER)["exercises"] for q in g["questions"] if q.get("image")]:
        image = GRAMMAR / q["image"]
        assert image.is_file() and Image.open(image).size == (384, 384)
    assert all(q["image"].startswith("data:image/webp;base64,") for q in questions(NUMBER) if q.get("image"))
