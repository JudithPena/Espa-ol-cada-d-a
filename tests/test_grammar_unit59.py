"""Юнит 59: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, questions, raw_unit, unit

NUMBER = 59
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [12, 9, 2]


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


def group(ref):
    return next(g for g in raw_unit(NUMBER)["exercises"] if g["id"] == ref)["questions"]


def test_learning_route():
    u = unit(NUMBER)
    assert u["id"] == "059_durmio_leyo_hizo" and u["level"] == "A2"
    assert u["learningOrder"] == [
        "section:0", "exercise:59.1a", "section:1", "exercise:59.1b", "section:2", "exercise:59.1c",
        "section:3", "exercise:59.1d", "section:4", "exercise:59.2", "exercise:59.3", "summary"]
    assert len(u["sections"]) == 5 and len(u["summary"]["rows"]) == 8


def test_theory_tables_are_correct():
    sections = unit(NUMBER)["sections"]
    stem, vowel, _, _, ser_ir = [{r[0]: r[1:] for r in (s.get("table") or {}).get("rows", [])} for s in sections]
    assert stem["yo"] == ["pedí", "dormí"] and stem["nosotros / -as"] == ["pedimos", "dormimos"]
    assert stem["él / ella"] == ["pidió", "durmió"] and stem["ellos / -as"] == ["pidieron", "durmieron"]
    assert vowel["yo"] == ["leí", "construí", "oí"]
    assert vowel["usted / él / ella"] == ["leyó", "construyó", "oyó"]
    assert vowel["ustedes / ellos"] == ["leyeron", "construyeron", "oyeron"]
    assert [r[1] for r in sections[4]["table"]["rows"]] == ["fui", "fuiste", "fue", "fuimos", "fuisteis", "fueron"]
    theory = " ".join(" ".join(s["paragraphs"]) for s in sections)
    assert all(form in theory for form in ("dijeron", "trajeron", "condujeron", "hizo", "hubo", "fueron"))


def test_special_stems_stay_in_three_groups():
    stems = unit(NUMBER)["sections"][2]
    assert [len(g["words"]) for g in stems["wordGroups"]] == [2, 4, 1]
    full = " ".join(stems["paragraphs"] + stems["table"]["heads"] + [" ".join(pair) for g in stems["wordGroups"] for pair in g["words"]])
    for word in ("decir", "estar", "haber", "hacer", "poder", "poner", "querer", "saber", "tener", "traer", "venir"):
        assert word in full, word


def test_vowel_changes_only_for_other_people():
    bill = group("59.1a")
    own = {"Pedí", "Dormimos", "Preferimos"}
    for card in bill[0]["sort"]["cards"]:
        assert card["column"] == (0 if card["es"].split()[0] in own else 1), card["es"]
    asked = {q["answers"][0]: set(q["mistakes"]) for q in bill if q.get("mistakes") and not q.get("options")}
    for right, slip in (("Pedí", "pidí"), ("pidió", "pedió"), ("pedimos", "pidimos"), ("prefirió", "preferió"),
                        ("durmió", "dormió"), ("Dormiste", "durmiste")):
        assert slip in asked[right], right
    assert bill[-1]["answers"] == ["divertimos"]


def test_guests_write_about_themselves_and_the_learner_retells():
    retold = {q["answers"][0]: q["quotes"][0]["es"] for q in group("59.1c") if q.get("quotes")}
    for answer, said in (("quisieron", "quisimos"), ("pudieron tuvieron", "pudimos"), ("Perdió volvió", "perdí"), ("dijo", "dije"),
                         ("hizo puso", "Hice"), ("Estuvo", "Estuve")):
        assert said in retold[answer], answer
        slips = next(q for q in group("59.1c") if q["answers"][0] == answer)["mistakes"]
        assert said.lower() in slips, "ответ в лице говорящего объясняется отдельно"
    hubo = by_ref(NUMBER, "59.1.11")
    assert hubo["answers"] == ["hubo"] and {"hubieron", "hay"} <= set(hubo["mistakes"])


def test_story_about_the_storm_builds_up():
    assert [q["answers"][0] for q in group("59.1b") if not q.get("aside")] == [
        "oyeron", "cayó destruyó", "huyeron", "construyó", "oí", "Óscar leyó esta noticia y después miró el techo"]


def test_ducir_verbs():
    assert by_ref(NUMBER, "59.1.12")["answers"] == ["condujo Conduje"]
    assert by_answer(NUMBER, "conduje condujo condujeron")["facts"]["items"][0] == ["до Кордовы", "ты"]
    assert "conducimos" in by_answer(NUMBER, "condujimos")["mistakes"]


def test_ser_and_ir_are_told_apart():
    heard = group("59.2")[0]["sort"]
    assert all(card["voice"] for card in heard["cards"])
    for card in heard["cards"]:   # после ir — a и место, после ser — оценка или описание
        assert (" a " in card["es"]) == (heard["columns"][card["column"]].startswith("ir")), card["es"]
    assert by_answer(NUMBER, "Estuvimos")["sourceParts"][1] == "Fuimos"
    assert [q["answers"][0] for q in group("59.3")[:2]] == ["Fue profesora quince años.", "Fue a una ciudad nueva."]
    assert by_ref(NUMBER, "59.3.1a")["answers"] == ["Fui"] and by_ref(NUMBER, "59.3.1e")["answers"] == ["fue"]
    assert by_ref(NUMBER, "59.3.2c")["answers"] == ["Se divirtió"]


def test_museum_labels_keep_corrected_history():
    assert "siglo XV " in by_ref(NUMBER, "59.2.4")["prompt"] and by_ref(NUMBER, "59.2.4")["answers"] == ["construyeron"]
    assert "siglos IX y X" in by_ref(NUMBER, "59.2.7")["prompt"]
    assert by_ref(NUMBER, "59.2.5")["answers"] == ["trajeron"]
    assert by_ref(NUMBER, "59.2.2")["after"][0]["es"] == "Cuba se convirtió en república independiente el 20 de mayo de 1902."
    maya = by_ref(NUMBER, "59.2.9")
    assert maya["answers"] == ["fueron", "eran"] and maya["answerWarnings"]["eran"]["preferred"] == "fueron"


def test_images():
    from PIL import Image
    for q in [q for g in raw_unit(NUMBER)["exercises"] for q in g["questions"] if q.get("image")]:
        image = GRAMMAR / q["image"]
        assert image.is_file() and Image.open(image).size == (384, 384)
    assert all(q["image"].startswith("data:image/webp;base64,") for q in questions(NUMBER) if q.get("image"))
