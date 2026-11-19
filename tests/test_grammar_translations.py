"""Учебные переводы сохраняют полные реплики и формы, которые отрабатываются."""
import json

import pytest

from espanol.grammar import GRAMMAR


def question(unit, group_id, index):
    data = json.loads(next(GRAMMAR.glob(f"{unit:03d}_*.json")).read_text(encoding="utf-8"))
    groups = [*data["exercises"], *(s["check"] for s in data["sections"])]
    group = next(g for g in groups if g["id"] == group_id)
    return group["questions"][index - 1]


@pytest.mark.parametrize("unit, group, index, translation", [
    (48, "48.2", 1, "— Во сколько вы ужинаете? — Мы ужинаем в девять."),
    (48, "48.2", 6, "— Что вы пьёте за едой? — Обычно мы пьём воду."),
    (49, "49.1", 4, "— Вы предпочитаете мясо или рыбу? — Я предпочитаю рыбу."),
    (52, "52.1", 3, "— С каких пор ты не видишь Петру? — Я не вижу её с прошлого лета."),
    (53, "53.4", 1, "— Во сколько ты встаёшь? — Я встаю в семь."),
    (55, "55.1", 9, "— Тебе нравятся кальмары, Нати? — Да, мне очень нравятся."),
    (38, "38.3", 1, "— Ты сказал Хуану, что мне нужна машина? — Да, я ему это сказал, но он говорит, что она ему тоже нужна."),
    (78, "78.1", 3, "— Мне пожарить картофель? — Да, жарь его уже. — Нет, пока не жарь его."),
    (98, "98.5", 4, "Врач посоветовал ему не употреблять сахар, но он продолжает его употреблять."),
    # Если в испанском оригинале ответ действительно неполный, перевод не расширяется.
    (52, "52.3", 1, "— Сколько вы уже живёте в Кито? — Десять месяцев."),
])
def test_translation_preserves_the_spanish_construction(unit, group, index, translation):
    assert question(unit, group, index)["translation"] == translation


def test_gap_dialogues_have_a_translation():
    """Диалоги с пропусками показывают перевод обеих реплик, а не лишь ситуацию."""
    missing = []
    for path in sorted(GRAMMAR.glob("[0-9]*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        groups = [*data["exercises"], *(s["check"] for s in data["sections"])]
        for group in groups:
            for index, q in enumerate(group["questions"], 1):
                if "—" in q["prompt"] and "___" in q["prompt"] and not any("А" <= c <= "я" for c in q["prompt"]):
                    if not q.get("translation", "").strip():
                        missing.append((path.name, group["id"], index))
    assert not missing, missing
