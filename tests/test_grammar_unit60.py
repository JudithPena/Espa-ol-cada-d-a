"""Юнит 60: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, green, questions, raw_unit, unit

NUMBER = 60
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [8, 10, 8]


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


def test_haber_paradigm_and_participles():
    rows = unit(NUMBER)["sections"][0]["table"]["rows"]
    assert [r[1] for r in rows] == ["he", "has", "ha", "ha", "hemos", "habéis", "han", "han"]
    answers = " ".join(q["answers"][0] for q in questions(NUMBER)).lower()
    for form in ("he visto", "has leído", "ha ido", "hemos cenado", "habéis hecho", "han chocado"):
        assert form in answers, form
    for participle in ("hecho", "visto", "abierto", "vuelto", "dicho", "escrito"):
        assert participle in answers, participle
    # Причастие рядом с estar меняется, рядом с haber — нет: обе фразы стоят в одном вопросе.
    assert any({"La mesa está puesta.", "He puesto la mesa."} <= {line["es"] for line in q.get("quotes", [])}
               for q in questions(NUMBER))
    assert green(by_ref(NUMBER, "60.1.8")) == ["Se ha acostado"]


def test_order_of_pronoun_haber_and_subject():
    keys = by_answer(NUMBER, "no las he visto")
    assert {"he no", "las no", "vistas"} <= set(keys["mistakes"])
    news = by_ref(NUMBER, "60.3.5")
    assert {"han chocado dos coches", "dos coches han chocado"} <= set(news["answers"])


def test_first_step_recalls_perfecto():
    first = raw_unit(NUMBER)["exercises"][0]
    recall = first["questions"][:first["stages"][1]["at"]]
    assert [green(q) for q in recall] == [["he trabajado"], ["han traído"], ["hemos salido"]]


def test_open_and_closed_periods_meet_in_one_phrase():
    pair = next(q for q in questions(NUMBER) if q.get("situations"))
    assert pair["answers"] == ["He perdido Perdí"]
    voices = next(q for q in questions(NUMBER) if q.get("sort"))
    assert len(voices["sort"]["columns"]) == 2 and all(c["voice"] for c in voices["sort"]["cards"])


def test_images():
    from PIL import Image
    for q in [q for g in raw_unit(NUMBER)["exercises"] for q in g["questions"] if q.get("image")]:
        image = GRAMMAR / q["image"]
        assert image.is_file() and Image.open(image).size == (384, 384)
    assert all(q["image"].startswith("data:image/webp;base64,") for q in questions(NUMBER) if q.get("image"))
