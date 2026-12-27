"""Общие проверки юнитов с живой практикой: шаги, реестр учебника, виды заданий.

Правила формата — раздел «Живые форматы» в docs/grammar/GRAMMAR_UNIT_GUIDE.md.
"""
import json
import re
from itertools import groupby
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

PLAIN_TEXT = ("prompt", "context", "explain", "translation", "answerHint", "retryHint")
REPORT_TITLE = "## Живая практика"


def unit(number):
    return next(u for u in load_grammar() if u["number"] == number)


def raw_unit(number):
    return json.loads(next(GRAMMAR.glob(f"{number:03d}_*.json")).read_text(encoding="utf-8"))


def questions(number):
    return [q for g in unit(number)["exercises"] for q in g["questions"]]


def by_ref(number, ref):
    return next(q for q in questions(number) if q["sourceRef"] == ref)


def by_answer(number, answer):
    return next(q for q in questions(number) if answer in q["answers"])


def green(q):
    """Ответы, которые приняты без пометки. Допустимые варианты с жёлтым пояснением стоят в answerWarnings."""
    return [a for a in q["answers"] if a not in q.get("answerWarnings", {})]


def source_items(ref):
    """Пункты учебника, на которых держится вопрос: '63.3.2+3' → 63.3.2 и 63.3.3, '60.2.2a' → 60.2.2."""
    if ref == "extra":
        return []
    head, *more = [re.sub(r"[a-z]+$", "", part) for part in ref.split("+")]
    return [head, *(head.rsplit(".", 1)[0] + "." + part for part in more)]


def registry(number):
    """Таблица «Пункт | Судьба | Вопрос или причина» из отчёта юнита: {пункт: (судьба, причина)}."""
    text = Path(f"docs/grammar_units/{number:02d}.md").read_text(encoding="utf-8")
    text = text[text.index(REPORT_TITLE):]
    rows = re.findall(r"^\| (\d+\.\d+\.\d+) \| ([^|]+) \| ([^|]+) \|$", text, re.M)
    assert len(rows) == len({item for item, _, _ in rows}), "пункт записан в реестр дважды"
    return {item: (fate.strip(), why.strip()) for item, fate, why in rows}


def check_source(number, items):
    """Каждый пункт учебника либо стал вопросом, либо заменён с записанной причиной."""
    refs = [q["sourceRef"] for q in questions(number)]
    assert all(refs), "у каждого вопроса упражнения есть sourceRef"
    used = [r for r in refs if r != "extra"]
    assert len(used) == len(set(used)), "один пункт источника не переносится дважды"
    covered = {item for ref in used for item in source_items(ref)}
    table = registry(number)
    assert set(table) == {f"{number}.{g}.{i}" for g, count in enumerate(items, 1) for i in range(1, count + 1)}
    assert covered == {item for item, (fate, _) in table.items() if fate == "сохранён"}
    assert all(len(why) >= 15 for fate, why in table.values() if fate == "заменён")


def mode(q):
    """Что ученик делает руками: по этому считаются однотипные экраны подряд."""
    if q.get("situations"):
        return "ситуации"
    if q.get("interaction") in ("sort", "own", "build"):
        return q["interaction"]
    return "выбор" if q.get("options") else "пропуски" if q.get("gapParts") else "ввод"


def check_contract(number):
    u = unit(number)
    assert u["id"] == next(GRAMMAR.glob(f"{number:03d}_*.json")).stem
    assert u["learningOrder"][-1] == "summary"
    assert all("check" not in section for section in u["sections"])
    for group in u["exercises"]:
        assert group["theorySections"] and 3 <= len(group["questions"]) <= 15
        assert group["title"].startswith(group["id"] + " · ") and group["stages"]
        assert group["accentPolicy"] == "strict", "режим ударений задан явно"
        assert max(len(list(run)) for _, run in groupby(map(mode, group["questions"]))) <= 6, group["id"]
        for q in group["questions"]:
            assert q.get("context") and q.get("learningAction")
            for field in PLAIN_TEXT:
                assert "`" not in q.get(field, "") and "**" not in q.get(field, ""), (group["id"], field)
            if q.get("options"):
                assert 2 <= len(q["options"]) <= 6
            if mode(q) in ("ввод", "пропуски", "ситуации"):
                fmt = q.get("inputFormat") or group.get("inputFormat")
                assert fmt and fmt["instruction"] and fmt["placeholder"], group["id"]
                assert "".join(q["inputChars"]) == "áéíóúüñ"
    everything = [q for g in u["exercises"] for q in g["questions"]]
    assert len({q["learningAction"] for q in everything}) >= 4
    assert len({mode(q) for q in everything}) >= 3
    # Поставить инфинитив в нужную форму — только часть практики, а не вся она.
    drills = [q for q in everything if q["learningAction"] == "воспроизведение"]
    assert len(drills) * 2 <= len(everything)
