"""also — дополнительные верные ответы заданий сайта: разбор, повторы, метки и запрет спорить с mistakes."""
import re

import pytest

from espanol.course import MAX_ALSO, ContentError, VocabItem, _also, _load_synonyms, load_course


def test_also_expands_templates_and_drops_repeats():
    it = {"also": "(Yo) vivo en [Kiev/Kyiv] | vivo en Kiev."}
    assert _also(it, ["Vivo en Kiev"], "т") == ["Yo vivo en Kiev", "Yo vivo en Kyiv", "Vivo en Kyiv"]
    assert _also({}, ["Vivo en Kiev"], "т") == []


def test_also_rejects_unknown_mark_and_too_many_variants():
    assert _also({"also": "Me llamo {nombre}"}, [], "т") == ["Me llamo {nombre}"]
    with pytest.raises(ContentError, match="неизвестная метка"):
        _also({"also": "Me llamo {name}"}, [], "т")
    with pytest.raises(ContentError):
        _also({"also": " ".join("[a/b/c/d]" for _ in range(5))}, [], "т")
    assert MAX_ALSO == 256


def test_also_cannot_repeat_a_known_mistake():
    it = {"also": "Es médico", "mistakes": {"es medico": "Она — médica."}}
    with pytest.raises(ContentError, match="mistakes"):
        _also(it, ["Es médica"], "т")
    # Ответ уже записан в a, а ошибка касается только ударения: спора нет.
    assert _also({"also": "Sí", "mistakes": {"si": "Нужно ударение."}}, ["Sí"], "т") == []


def _word(es):
    return VocabItem(es=es, ru="", pos="phrase", cores=[])


def _synonyms(tmp_path, text, *words):
    (tmp_path / "synonyms.yaml").write_text(text, encoding="utf-8")
    by_es = {es: _word(es) for es in words}
    _load_synonyms(tmp_path, by_es)
    return by_es


def test_synonyms_mark_the_variants_that_fit_the_card_example(tmp_path):
    item = _synonyms(tmp_path, '"mucho gusto": "encantado* | es un placer"\n', "mucho gusto")["mucho gusto"]
    assert item.synonyms == ["encantado", "es un placer"]
    assert item.synonyms_in_example == ["encantado"]


@pytest.mark.parametrize("text, message", [
    ('"no existe": "nada"\n', "нет такого слова"),
    ('"mucho gusto": "Mucho gusto"\n', "повторяется"),
    ('"mucho gusto": "encantado | Encantado*"\n', "повторяется"),
    ('"mucho gusto": "очень приятно"\n', "непонятный вариант"),
])
def test_synonyms_reject_unknown_cards_repeats_and_russian(tmp_path, text, message):
    with pytest.raises(ContentError, match=message):
        _synonyms(tmp_path, text, "mucho gusto")


def test_course_accepts_encantado_for_mucho_gusto():
    words = {w.es: w for lesson in load_course("content/site").lessons for w in lesson.vocab}
    assert {"encantado", "encantada"} <= set(words["mucho gusto"].synonyms_in_example)


def _format_tasks(block):
    if block.type == "write":
        for it in block.data["items"]:
            for x in filter(None, (it, it.get("noaudio"))):
                yield x["format"] or block.data["format"], x["answers"]
    elif block.type == "chat":
        yield from ((it["format"], it["answers"]) for it in block.data["items"] if it["kind"] == "write")


def test_input_hint_does_not_show_the_answer():
    """Подсказка в поле ввода говорит, что писать, но не даёт готовый ответ («soy, eres или es»)."""
    counting = re.compile(r"^(una?|dos|tres|cuatro|\d)( o (dos|más))?(, dos o tres)? (palabras?|frase|prefijo)")
    words = lambda s: " ".join(re.findall(r"\w+", s.lower()))
    bad = []
    for lesson in load_course("content/site").lessons:
        for block in lesson.blocks or []:
            for hint, answers in _format_tasks(block):
                shown = f" {words(counting.sub('', hint))} "
                bad += [f"{lesson.id}: {hint} => {a}" for a in answers if words(a) and f" {words(a)} " in shown]
    assert not bad, "\n".join(bad)


def test_dialogue_example_keeps_russian_out_of_spanish():
    """Пример-диалог делится посередине: испанские реплики — в пример, русские — в перевод (просьба автора, 28 декабря 2026)."""
    from espanol.course import split_example
    assert split_example("— ¿Puedo pasar? — Por supuesto. — Можно войти? — Конечно.", "t") == (
        "— ¿Puedo pasar? — Por supuesto.", "— Можно войти? — Конечно.")
    assert split_example("¿Qué tal? — Vamos tirando. — Как дела? — Потихоньку.", "t") == (
        "¿Qué tal? — Vamos tirando.", "Как дела? — Потихоньку.")
    assert split_example("«Casa» es un sustantivo. — «Casa» — существительное.", "t") == (
        "«Casa» es un sustantivo.", "«Casa» — существительное.")
    assert split_example("La nariz es un rasgo de familia. — Нос — семейная черта.", "t") == (
        "La nariz es un rasgo de familia.", "Нос — семейная черта.")
    # Во всём курсе перевод примера не начинается с испанской реплики и не прячет её между русскими.
    quoted, spanish = re.compile("«[^»]*»"), re.compile(r"(?:^|[.?!…]\s|— )[¿¡]?[A-Za-zÁÉÍÓÚÑáéíóúñ][a-záéíóúñ][^А-Яа-яЁё]*[.?!…](?:\s|$)")
    bad = [f"{lesson.id}: {item.es}: {item.example.ru}" for unit in load_course("content/site").units for lesson in unit.lessons
           for item in lesson.vocab if item.example and spanish.search(quoted.sub("", item.example.ru))]
    assert not bad, bad
