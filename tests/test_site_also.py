"""also — дополнительные верные ответы заданий сайта: разбор, повторы, метки и запрет спорить с mistakes."""
import pytest

from espanol.course import MAX_ALSO, ContentError, _also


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
