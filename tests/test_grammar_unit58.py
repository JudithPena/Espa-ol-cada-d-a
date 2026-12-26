"""Юнит 58: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, questions, raw_unit, unit

NUMBER = 58
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [8, 8, 13, 8]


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


def test_learning_route():
    u = unit(NUMBER)
    assert u["id"] == "058_trabaje_comi_vivi" and u["level"] == "A2"
    assert u["learningOrder"] == ["section:0", "exercise:58.1", "section:1", "exercise:58.2",
                                  "section:2", "exercise:58.3", "section:3", "exercise:58.4", "summary"]
    assert [section["presentation"] in {"paradigm", "examples", "comparison"} for section in u["sections"]] == [True] * 4


def test_complete_three_regular_paradigms_and_both_pronoun_rows():
    table = unit(NUMBER)["sections"][0]["table"]
    assert table["heads"] == ["Кто", "trabajar (-ar)", "comer (-er)", "vivir (-ir)"]
    assert len(table["rows"]) == 8 and table["compactForms"] is True
    rows = {r[0]: r[1:] for r in table["rows"]}
    assert rows["yo"] == ["trabajé", "comí", "viví"]
    assert rows["tú"] == ["trabajaste", "comiste", "viviste"]
    assert rows["nosotros / -as"] == ["trabajamos", "comimos", "vivimos"]
    assert rows["vosotros / -as"] == ["trabajasteis", "comisteis", "vivisteis"]
    assert rows["ellos / -as"] == ["trabajaron", "comieron", "vivieron"]
    spelling = " ".join(unit(NUMBER)["sections"][1]["paragraphs"])
    assert all(word in spelling for word in ("saqué", "empecé", "llegué", "di", "dio", "vi", "vio"))


def test_stress_is_heard_before_it_is_written():
    q = next(q for q in questions(NUMBER) if q.get("sort") and q["sort"]["cards"][0].get("voice"))
    said = {c["es"].split()[0]: q["sort"]["columns"][c["column"]] for c in q["sort"]["cards"]}
    assert said == {"Hablo": "Я сейчас", "Hablé": "Я вчера", "Habló": "Она вчера", "Trabajo": "Я сейчас", "Trabajé": "Я вчера", "Trabajó": "Она вчера"}


def test_one_syllable_forms_have_no_accent_and_yo_keeps_the_sound():
    assert by_answer(NUMBER, "Di")["answers"] == ["Di"] and {"dí", "dé"} <= set(by_ref(NUMBER, "58.3.8")["mistakes"])
    assert by_ref(NUMBER, "58.3.4+5")["answers"] == ["Me acerqué vi"]
    assert by_ref(NUMBER, "58.3.6+7")["answers"] == ["vio llamó"]
    assert by_ref(NUMBER, "58.3.10+11")["answers"] == ["Apagué regresé"]
    for answer, slip in (("Llegué", "llegé"), ("saqué", "sacé"), ("Empecé", "empezé")):
        assert slip in by_answer(NUMBER, answer)["mistakes"]


def test_lola_is_asked_about_herself_or_about_two():
    chat = next(g for g in raw_unit(NUMBER)["exercises"] if g["id"] == "58.2")["questions"]
    two = [q for q in chat if q.get("answerWarnings")]
    assert [q["answers"][0] for q in two] == ["disteis", "visteis", "hablasteis"]
    for q in two:   # «мы» в реплике — вопрос к двоим, форма ustedes из Америки отмечена, а не отвергнута
        assert "mos" in " ".join(line["es"] for line in q["lines"])
        assert all(note["source"] == "https://www.rae.es/dpd/vosotros" for note in q["answerWarnings"].values())
    assert by_ref(NUMBER, "58.2.1")["answers"] == ["¿A quién conociste?"] and by_answer(NUMBER, "diste")["answers"] == ["diste"]


def test_night_story_keeps_its_order_and_changes_the_speaker():
    story = [q for q in next(g for g in raw_unit(NUMBER)["exercises"] if g["id"] == "58.3")["questions"] if not q.get("aside")]
    assert [q["answers"][0] for q in story] == [
        "Me levanté encendí", "Me acerqué vi", "vio llamó", "Di", "se alejó", "Apagué regresé",
        "me acosté otra vez y cerré los ojos", "encontré", "perdí llamé apagaste"]
    assert by_answer(NUMBER, "vio dio apagó")["aside"] is True


def test_biography_follows_the_dates():
    article = [q for q in next(g for g in raw_unit(NUMBER)["exercises"] if g["id"] == "58.4")["questions"] if q.get("facts")]
    assert [q["answers"][0] for q in article] == [
        "Nació", "se trasladó", "se casó nació", "se refugió vivió", "allí escribió su primera novela", "se mudó vive"]
    assert "vivió" in article[-1]["mistakes"], "actualmente возвращает рассказ в настоящее время"


def test_images():
    from PIL import Image
    for q in [q for g in raw_unit(NUMBER)["exercises"] for q in g["questions"] if q.get("image")]:
        image = GRAMMAR / q["image"]
        assert image.is_file() and Image.open(image).size == (384, 384)
    assert all(q["image"].startswith("data:image/webp;base64,") for q in questions(NUMBER) if q.get("image"))
