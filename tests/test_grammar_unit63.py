"""Юнит 63: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
from pathlib import Path

from espanol.grammar import GRAMMAR
from grammar_practice_contract import by_answer, by_ref, check_contract, check_source, questions, unit

NUMBER = 63
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [7, 7, 25]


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


def test_forms_and_irregulars():
    assert by_ref(NUMBER, "63.1.2")["answers"] == ["eran llevaban escuchaban"]
    assert by_ref(NUMBER, "63.1.4b")["answers"] == ["se duchaba se hacía"]
    assert by_ref(NUMBER, "63.1.6")["answers"] == ["vivíamos íbamos"]
    assert by_ref(NUMBER, "63.1.7")["answers"] == ["querías"]
    assert by_ref(NUMBER, "63.3.11+12")["answers"] == ["trabajaba cultivaba"]
    fixes = [q for q in group(1)["questions"] if q["learningAction"] == "исправление ошибки"]
    assert [q["answers"][0] for q in fixes] == ["veía", "íbamos", "trabajabais"]


def test_now_and_then_are_shown_side_by_side():
    now = [q for q in group(1)["questions"] if q.get("quotes")]
    assert len(now) == 7 and all(q["quotes"][0]["who"] == "Сейчас" for q in now)


def test_closed_epochs_are_accepted_with_a_note():
    # Los aztecas vivieron en… грамматически верно, поэтому это не ошибка, а жёлтый ответ.
    soft = {key: w["preferred"] for q in group(2)["questions"] for key, w in (q.get("answerWarnings") or {}).items()}
    assert soft == {"vivieron": "vivían", "adoraron": "adoraban", "criaron": "criaban", "tuvieron": "tenían", "fueron": "eran"}
    assert "bebieron" in by_ref(NUMBER, "63.2.5")["mistakes"], "обычай на каждом празднике — только imperfecto"
    assert by_ref(NUMBER, "63.3.21")["answers"] == ["había", "hubo"]


def test_habit_and_single_event_stand_together():
    q = by_answer(NUMBER, "hacía hizo")
    assert len(q["situations"]) == 2 and q["prompt"].count("___") == 2
    assert by_answer(NUMBER, "llegó")["learningAction"] == "выбор по контексту"


def test_yard_accepts_both_verbs():
    answers = by_ref(NUMBER, "63.3.5+6")["answers"]
    assert answers[0] == "Tenía había" and "Tenía tenía" in answers


def test_narrator_recordings_follow_the_questions():
    manifest = json.loads((GRAMMAR / "audio" / unit(NUMBER)["id"] / "index.json").read_text(encoding="utf-8"))
    plain = lambda text: text.lower().strip("—. ").replace(" —", "—").replace(",", "")
    for g in unit(NUMBER)["exercises"]:
        recorded = manifest["questions"][g["id"]]
        assert len(recorded) == len(g["questions"])
        for q, phrase in zip(g["questions"], recorded):
            if not phrase:
                continue
            assert phrase in manifest["phrases"]
            words = q["answers"][0].split()
            if q.get("gapParts"):   # запись дословно повторяет собранную фразу
                parts, at = [q["gapParts"][0]], 0
                for n, part in zip(q["gapWordCounts"], q["gapParts"][1:]):
                    parts += [" ".join(words[at:at + n]), part]
                    at += n
                said = "".join(parts)
            else:
                said = q["prompt"].replace("___", q["answers"][0])
            assert plain(said) == plain(phrase)
    assert sum(bool(p) for g in manifest["questions"].values() for p in g) == 31


def test_diego_answers_with_voice_and_then_asks():
    chat = group(4)
    assert chat["thread"]["kind"] == "chat"
    voiced = [line["es"] for q in chat["questions"] for line in q.get("lines", []) if line.get("voice")]
    assert len(voiced) == 5 and voiced[-1] == "Oye, ¿y cómo era tu ciudad hace veinte años?"
    assert [q["interaction"] for q in chat["questions"] if q.get("own")] == ["own"]
