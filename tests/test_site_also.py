"""also — дополнительные верные ответы заданий сайта: разбор, повторы, метки и запрет спорить с mistakes."""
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
