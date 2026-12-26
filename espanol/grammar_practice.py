"""Проверка данных новых форматов грамматики: шаги, переписка, сортировка, ответ своими словами.

Схема JSON описывает поля по отдельности, а здесь — их сочетания: ключ пояснения должен быть неверным ответом,
подсказка перед второй попыткой не выдаёт форму, строка `answers` у сортировки совпадает со столбцами карточек.
Находки получает `grammar_quality.structure_unit`, поэтому с ошибкой юнит не соберётся.
"""

from __future__ import annotations

import re

SORT_JOIN = " · "
CYRILLIC = re.compile("[а-яё]", re.I)
LINE_FIELDS = ("lines", "after", "quotes")
GROUP_ONLY = ("mistakes", "lines", "after", "aside", "quotes", "sort", "situations", "own")


def norm(text: str) -> str:
    """Сравнение ответов как в плеере: без внешней пунктуации, регистра и лишних пробелов."""
    text = " ".join(str(text).lower().split())
    return re.sub(r"[.!?]+$", "", re.sub(r"^[¿¡]+", "", text)).strip()


def gap_values(question: dict, answer: str) -> list[str]:
    """Значения пропусков gapParts в строке ответа."""
    words, out, at = answer.split(), [], 0
    for n in question.get("gapWordCounts") or [1] * (len(question["gapParts"]) - 1):
        out.append(" ".join(words[at:at + n]))
        at += n
    return out


def contains(text: str, phrase: str) -> bool:
    return bool(phrase) and re.search(rf"(?<!\w){re.escape(phrase)}(?!\w)", norm(text)) is not None


def revealed(answers: list[str], hint: str, known: str = "") -> list[str]:
    """Слова верного ответа, которые называет подсказка (known — слова из самой ошибки, их ученик уже написал)."""
    words = {w for a in answers for w in re.findall(r"\w+", norm(a))} - set(re.findall(r"\w+", norm(known)))
    return sorted(w for w in words if contains(hint, w))


def spoken_items(question: dict) -> list[dict]:
    """Реплики, цитаты и карточки вопроса: всё, что можно прочитать или услышать."""
    return [line for field in LINE_FIELDS for line in question.get(field) or []] + (question.get("sort") or {}).get("cards", [])


def voiced_lines(unit: dict) -> dict[str, str | None]:
    """Голосовые фразы юнита: текст → кто говорит (имя для `site_audio.cast`, None — голос по тексту)."""
    out: dict[str, str | None] = {}
    for group in unit.get("exercises", []):
        host = (group.get("thread") or {}).get("name", "")
        for q in group.get("questions", []):
            for item in spoken_items(q):
                if item.get("voice"):
                    who = item.get("who") or host
                    out.setdefault(" ".join(item["es"].split()), None if CYRILLIC.search(who) else who or None)
    return out


def practice_issues(group: dict) -> list[tuple[str, int | None, str]]:
    """[(правило, номер вопроса с 1 или None, что не так)]."""
    questions = group.get("questions") or []
    stages, thread = group.get("stages"), group.get("thread")
    out: list[tuple[str, int | None, str]] = []
    if stages:
        starts = [s["at"] for s in stages]
        if starts[0] != 0 or starts != sorted(set(starts)) or starts[-1] >= len(questions):
            out.append(("STAGE_ORDER", None, "шаги идут по порядку, первый начинается с вопроса 0, каждый содержит вопросы"))
    elif thread or any(field in q for q in questions for field in GROUP_ONLY):
        out.append(("STAGE_ORDER", None, "новые форматы работают только в группе со stages"))
    for number, q in enumerate(questions, 1):
        def issue(rule: str, text: str) -> None:
            out.append((rule, number, text))

        answers = q.get("answers") or []
        mode = q.get("interaction")
        own, sort = q.get("own"), q.get("sort")
        chat = bool(thread and thread["kind"] == "chat" and not q.get("aside"))
        if not thread and any(field in q for field in ("lines", "after", "aside")):
            issue("THREAD_RULES", "lines, after и aside нужны только вместе с thread")
        if chat and not own and not q.get("retryHint"):
            issue("THREAD_RULES", "в переписке нужна подсказка retryHint перед второй попыткой")
        if (mode == "sort") != bool(sort) or (mode == "own") != bool(own):
            issue("PRACTICE_MODE", "interaction должен совпадать с полем sort или own")
        if (sort or own) and any(q.get(field) for field in ("options", "tiles", "gapParts", "guidedGaps")):
            issue("PRACTICE_MODE", "sort и own не сочетаются с другими способами ответа")
        if sort:
            columns, used = sort["columns"], {card["column"] for card in sort["cards"]}
            if used != set(range(len(columns))):
                issue("SORT_ANSWER", "каждый столбец получает хотя бы одну карточку, лишних номеров нет")
            elif answers != [SORT_JOIN.join(columns[card["column"]] for card in sort["cards"])]:
                issue("SORT_ANSWER", "answers повторяет столбцы карточек по порядку через « · »")
        if own:
            for need in own["needs"]:
                if sum(field in need for field in ("tense", "no", "question", "words")) != 1 or (("count" in need or "self" in need) and "tense" not in need):
                    issue("OWN_NEEDS", f"требование «{need['label']}» должно проверять что-то одно")
        if q.get("situations"):
            rows = "\0".join(q.get("gapParts") or []).split("\n")
            if len(rows) != len(q["situations"]) or any(row.count("\0") != 1 for row in rows):
                issue("SITUATION_ARITY", "на каждую ситуацию приходится одна строка gapParts с одним пропуском")
        noted = {norm(key): norm(w["preferred"]) for key, w in (q.get("answerWarnings") or {}).items()}
        if noted and q.get("gapParts"):
            rows = {a: [norm(v) for v in gap_values(q, a)] for a in answers}
            for answer, row in rows.items():
                if answer not in q["answerWarnings"] and any(v in noted and row[:i] + [noted[v]] + row[i + 1:] in rows.values() for i, v in enumerate(row)):
                    issue("VARIANT_IS_GREEN", f"«{answer}» засчитается без пояснения: вариант с пометкой не пишут в answers целиком, хватит ключа answerWarnings")
        accepted = {norm(a) for a in answers}
        best = [a for a in answers if a not in (q.get("answerWarnings") or {})]   # без допустимых вариантов с пометкой
        inside = q.get("tiles") or q.get("normalize") == "phrase"   # ключ — часть ответа, а не весь ответ
        seen: set[str] = set()
        for key, mistake in (q.get("mistakes") or {}).items():
            if norm(key) in seen:
                issue("MISTAKE_KEY", f"«{key}» записан дважды: регистр и знаки по краям не различаются, сработает только первое пояснение")
            seen.add(norm(key))
            slots = [gap_values(q, a) for a in answers] if q.get("gapParts") else []
            if norm(key) in accepted:
                issue("MISTAKE_KEY", f"«{key}» — верный ответ, пояснение об ошибке ему не нужно")
            elif q.get("options") and key not in q["options"]:
                issue("MISTAKE_KEY", f"«{key}» нет среди вариантов")
            elif inside and any(contains(a, key) for a in answers):
                issue("MISTAKE_KEY", f"«{key}» встречается и в верном ответе")
            elif q.get("tiles") and any(word not in q["tiles"] for word in key.split()):
                issue("MISTAKE_KEY", f"«{key}» не складывается из плиток")
            elif len(slots) == 1 and all(norm(value) == norm(key) for value in slots[0]):
                issue("MISTAKE_KEY", f"«{key}» верно в каждом пропуске")
            if mistake.get("reply") and not chat:
                issue("MISTAKE_KEY", "reply — реплика собеседника, она звучит только в переписке")
            if chat and (told := revealed(best, mistake["note"], known=key)):
                issue("HINT_REVEALS_ANSWER", f"пояснение к «{key}» выдаёт до второй попытки: {', '.join(told)}")
        if chat and (told := revealed(best, q.get("retryHint", ""))):
            issue("HINT_REVEALS_ANSWER", f"retryHint выдаёт до второй попытки: {', '.join(told)}")
        for item in spoken_items(q):
            if item.get("voice") and CYRILLIC.search(item["es"]):
                issue("VOICE_TEXT", "голосовая фраза записывается испанским голосом, русских букв в ней нет")
    return out
