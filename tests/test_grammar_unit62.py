"""Юнит 62: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, questions, raw_unit, unit

NUMBER = 62
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [12, 9, 5]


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


def test_same_sentence_changes_tense_with_the_situation():
    q = by_answer(NUMBER, "he comido comí")
    assert len(q["situations"]) == 2
    rows = "___".join(q["gapParts"]).split("\n")
    assert rows[0] == rows[1], "фраза одна, меняется только день"
    assert q["answers"][0] == "he comido comí"


def test_haber_stays_singular():
    q = by_ref(NUMBER, "62.2.4+5")
    assert q["answers"][0] == "ha habido hubo" and {"han habido", "hubieron"} <= set(q["mistakes"])
    assert by_answer(NUMBER, "ha habido")["answers"] == ["ha habido", "hubo"]


def test_both_tenses_are_right_after_hace_poco():
    q = by_ref(NUMBER, "62.2.2")
    assert q["answers"] == ["Оба"] and {line["es"].split(" un ")[0] for line in q["quotes"]} == {"Mi vecina tuvo", "Mi vecina ha tenido"}


def test_dates_keep_indefinido_and_reject_perfecto():
    for ref, answer, slip in (("62.1.3", "nació", "ha nacido"), ("62.2.6", "Has visto vi", "he visto"), ("62.2.8", "Has comprado compré", "he comprado")):
        q = by_ref(NUMBER, ref)
        assert q["answers"][0] == answer and slip in q["mistakes"]
        # Вариант Латинской Америки не ошибка, но дата в ответе всё равно требует indefinido.
        assert all(a.split()[-1] == answer.split()[-1] for a in q["answers"])
    for answer in ("trabajé", "hice", "compró", "vinieron", "hicieron"):
        assert by_answer(NUMBER, answer)["answers"] == [answer]


def test_american_norm_is_a_note_not_a_mistake():
    soft = [q for q in questions(NUMBER) if q.get("answerWarnings")]
    assert len(soft) >= 10
    for q in soft:
        for value, note in q["answerWarnings"].items():
            assert value not in q.get("mistakes", {}) and note["source"].startswith("https://www.rae.es/")


def test_letter_is_one_text():
    group = next(g for g in raw_unit(NUMBER)["exercises"] if g["id"] == "62.4")
    assert group["thread"]["kind"] == "story" and group["questions"][-1]["aside"]
    tenses = [q["answers"][0].split()[0] in {"ha", "hemos"} for q in group["questions"][:-1]]
    assert True in tenses and False in tenses


def test_images():
    from PIL import Image
    for q in [q for g in raw_unit(NUMBER)["exercises"] for q in g["questions"] if q.get("image")]:
        image = GRAMMAR / q["image"]
        assert image.is_file() and Image.open(image).size == (384, 384)
    assert all(q["image"].startswith("data:image/webp;base64,") for q in questions(NUMBER) if q.get("image"))
