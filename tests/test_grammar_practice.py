"""Живые форматы грамматики: какие данные не пропустит линтер и кем озвучены реплики."""
import copy

import pytest

from espanol.grammar_practice import practice_issues, voiced_lines
from espanol.site_audio import grammar_voices

TYPED, GAPS, BUILD, SORT, SITUATIONS, OWN = range(6)
SOFT = {"preferred": "había salido", "message": "Так тоже можно", "explanation": "Порядок ясен.", "source": "https://www.rae.es/"}
GROUP = {
    "id": "1.1",
    "stages": [{"at": 0, "name": "Вспомни"}, {"at": 3, "name": "Заметь"}],
    "thread": {"kind": "chat", "name": "Marta"},
    "questions": [
        {"prompt": "Sí, ___ al cine.", "answers": ["he ido", "fui"], "answerWarnings": {"fui": {**SOFT, "preferred": "he ido"}}, "retryHint": "Говори о себе.",
         "lines": [{"es": "¿Has salido?", "voice": True}], "after": [{"es": "¡Qué bien!"}], "mistakes": {"has ido": {"note": "Has — это «ты».", "reply": "¿Yo?"}}},
        {"prompt": "Cuando ___, Ana ya ___.", "answers": ["llegué había salido"], "gapParts": ["Cuando ", ", Ana ya ", "."], "gapWordCounts": [1, 2], "retryHint": "Она ушла первой.",
         "answerWarnings": {"salió": SOFT}, "mistakes": {"llegó": {"note": "Это форма «он»."}}},
        {"prompt": "___.", "answers": ["ayer, por suerte, llegué pronto"], "interaction": "build", "normalize": "phrase", "tiles": ["ayer", "por", "suerte", "llegué", "pronto", "llegó"],
         "retryHint": "Говори о себе.", "mistakes": {"llegó": {"note": "Это форма «он»."}}},
        {"prompt": "Когда это было?", "answers": ["сейчас · раньше"], "aside": True, "interaction": "sort",
         "sort": {"columns": ["сейчас", "раньше"], "cards": [{"es": "Estoy aquí.", "column": 0, "note": "Настоящее."}, {"es": "Estaba aquí.", "column": 1, "note": "Прошлое."}]}},
        {"prompt": "Ana ___. Ana ___.", "answers": ["sale salía"], "aside": True, "gapParts": ["Ana ", ".\nAna ", "."], "gapWordCounts": [1, 1], "situations": ["Сейчас.", "Раньше."]},
        {"prompt": "Ответь.", "answers": ["Ayer fui al parque."], "interaction": "own", "own": {"needs": [{"label": "Событие", "tense": "indefinido", "count": 1}]}},
    ],
}


def rules(group):
    return [(rule, number) for rule, number, _ in practice_issues(group)]


def test_valid_group_has_no_issues():
    assert practice_issues(GROUP) == []


def put(index, **fields):
    return lambda g: g["questions"][index].update(fields)


def drop(index, *fields):
    return lambda g: [g["questions"][index].pop(field) for field in fields]


@pytest.mark.parametrize("rule, number, change", [
    ("STAGE_ORDER", None, lambda g: g["stages"][0].update(at=1)),
    ("STAGE_ORDER", None, lambda g: g["stages"][1].update(at=6)),
    ("STAGE_ORDER", None, lambda g: g.pop("stages")),
    ("THREAD_RULES", 2, drop(GAPS, "retryHint")),
    ("PRACTICE_MODE", 6, put(OWN, interaction="build")),
    ("PRACTICE_MODE", 4, put(SORT, options=["сейчас"])),
    ("SORT_ANSWER", 4, put(SORT, answers=["раньше · сейчас"])),
    ("SORT_ANSWER", 4, lambda g: [card.update(column=0) for card in g["questions"][SORT]["sort"]["cards"]]),
    ("OWN_NEEDS", 6, lambda g: g["questions"][OWN]["own"]["needs"][0].update(no=True)),
    ("OWN_NEEDS", 6, put(OWN, own={"needs": [{"label": "Вопрос", "question": True, "self": True}]})),
    ("SITUATION_ARITY", 5, put(SITUATIONS, situations=["Сейчас."])),
    ("VARIANT_IS_GREEN", 2, put(GAPS, answers=["llegué había salido", "llegué salió"])),
    ("MISTAKE_KEY", 1, put(TYPED, mistakes={"He ido.": {"note": "Верный ответ."}})),
    ("MISTAKE_KEY", 1, put(TYPED, mistakes={"has ido": {"note": "Это «ты»."}, "Has ido": {"note": "Это «ты»."}})),
    ("MISTAKE_KEY", 3, put(BUILD, mistakes={"llegaba": {"note": "Такой плитки нет."}})),
    ("MISTAKE_KEY", 3, put(BUILD, mistakes={"por suerte": {"note": "Есть в верном ответе."}})),
    ("MISTAKE_KEY", 5, put(SITUATIONS, mistakes={"sale": {"note": "Это сейчас.", "reply": "¿Qué?"}})),
    ("HINT_REVEALS_ANSWER", 1, put(TYPED, retryHint="Нужна форма he.")),
    ("HINT_REVEALS_ANSWER", 2, put(GAPS, mistakes={"llegó": {"note": "Говори о себе: llegué."}})),
    ("VOICE_TEXT", 1, put(TYPED, lines=[{"es": "¿Has salido вчера?", "voice": True}])),
])
def test_broken_data_is_named(rule, number, change):
    group = copy.deepcopy(GROUP)
    change(group)
    assert (rule, number) in rules(group)


def test_thread_fields_need_a_thread():
    group = copy.deepcopy(GROUP)
    del group["thread"]
    found = rules(group)
    assert ("THREAD_RULES", TYPED + 1) in found and ("THREAD_RULES", SORT + 1) in found
    assert ("MISTAKE_KEY", TYPED + 1) in found, "реплика собеседника звучит только в переписке"


def test_warned_variant_may_stay_in_answers_of_a_simple_question():
    # Для обычного ввода жёлтый вариант стоит в answers, и подсказка вправе его назвать: ученику он не поможет.
    group = copy.deepcopy(GROUP)
    group["questions"][TYPED]["retryHint"] = "Fui говорит о вчерашнем дне."
    assert practice_issues(group) == []


def test_voices_follow_the_speaker():
    unit = {"exercises": [copy.deepcopy(GROUP)]}
    unit["exercises"][0]["questions"][GAPS]["quotes"] = [{"who": "Пабло", "es": "Llegué  tarde.", "voice": True}, {"who": "Nina", "es": "Me dormí.", "voice": True}]
    assert voiced_lines(unit) == {"¿Has salido?": "Marta", "Llegué tarde.": None, "Me dormí.": "Nina"}
    voices = grammar_voices(unit)
    # Имя латиницей закрепляет голос персонажа, кириллицей — подойдёт любая запись этой фразы.
    assert voices["Me dormí."][0] == f"@{voices['Me dormí.'][1]}|Me dormí."
    assert voices["Llegué tarde."][0] == "Llegué tarde."
