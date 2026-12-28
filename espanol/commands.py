"""Испанские заголовки упражнений на сайте: content/site/commands.yaml — с какой темы какая команда.

В темах заголовок пишется по-русски, а при сборке меняется на испанский по расписанию, поэтому команду можно
сдвинуть на другую тему в одном месте. Пока команда новая, рядом с ней стоит перевод.
"""
from __future__ import annotations

import html
import re
from pathlib import Path

import yaml

from .course import ContentError

TYPES = ("choose", "write", "build", "match", "sort")
CARD_KEYS = ("pairs", "gap", "build", "hear", "recall", "recallArticle", "fill")


def _stages(raw, gloss: dict[str, str], where: str) -> dict[int, str]:
    if not isinstance(raw, dict) or not raw:
        raise ContentError(f"commands.yaml: {where}: нужно from: {{номер темы: заголовок}}")
    for title in raw.values():
        if title not in gloss:
            raise ContentError(f"commands.yaml: {where}: у «{title}» нет перевода в gloss")
    return {int(n): str(raw[n]) for n in sorted(raw)}


def _at(stages: dict[int, str], unit: int) -> tuple[int, str] | None:
    """Команда, которая действует в теме, и тема, с которой она действует."""
    return max(((n, t) for n, t in stages.items() if n <= unit), default=None)


_INFINITIVE = re.compile(r"\([^()]*[aeií]r(se)?\b[^()]*\)")


def _model(item: dict) -> str:
    """Верный ответ задания: образец ввода или первый вариант выбора."""
    return (item["a"][0] if item.get("a") else item["o"][0][1]).strip()


class Commands:
    def __init__(self, raw: dict):
        self.gloss = {str(k): str(v) for k, v in (raw.get("gloss") or {}).items()}
        self.gloss_units = {int(n) for n in raw.get("gloss_units") or []}
        self.rules = []
        for k, rule in enumerate(raw.get("rules") or [], 1):
            unknown = set(rule) - {"type", "say", "gap", "verb", "phrase", "source", "titles", "from"}
            if unknown or not rule.get("titles") or rule.get("type", "choose") not in TYPES:
                raise ContentError(f"commands.yaml: правило {k}: неизвестное поле, вид задания или нет titles")
            self.rules.append({**rule, "titles": {str(t or "") for t in rule["titles"]},
                               "from": _stages(rule.get("from"), self.gloss, f"правило {k}")})
        self.cards = {}
        for key, stages in (raw.get("cards") or {}).items():
            if key not in CARD_KEYS:
                raise ContentError(f"commands.yaml: cards: неизвестное задание «{key}»")
            self.cards[key] = _stages(stages, self.gloss, f"cards.{key}")
        self.questions = dict(raw.get("card_questions") or {})
        self.formats = raw.get("formats") or {}
        # С какой темы команда есть в расписании: одна и та же команда может стоять в нескольких правилах.
        self.start: dict[str, int] = {}
        for stages in [r["from"] for r in self.rules] + list(self.cards.values()):
            for n, title in stages.items():
                self.start[title] = min(n, self.start.get(title, n))

    def shown(self, title: str, unit: int, first: int) -> str:
        """Заголовок для страницы: в первой теме команды (first) и в первой теме уровня — с переводом."""
        out = html.escape(title, quote=False)
        if unit == first or unit in self.gloss_units:
            out += f' <small class="cmd">{html.escape(self.gloss[title], quote=False)}</small>'
        return out

    def title(self, block: dict, blocks: list[dict], unit: int) -> str | None:
        """Испанская команда блока страницы или None, если в этой теме заголовок остаётся как есть."""
        own = re.sub(r"<[^>]+>", "", block.get("title") or "")
        items = block.get("items") or []
        for rule in self.rules:
            if own not in rule["titles"] or rule.get("type", block["t"]) != block["t"]:
                continue
            if rule.get("say") and not all(it.get("say") for it in items):
                continue
            if rule.get("gap") and not all("___" in it.get("q", "") for it in items):
                continue
            if rule.get("verb") and not all(_INFINITIVE.search(it.get("q", "")) for it in items):
                continue
            if rule.get("phrase") and not any(" " in _model(it) for it in items):
                continue
            if rule.get("source") and {blocks[it["src"]]["t"] if it.get("src") is not None else "" for it in items} != {rule["source"]}:
                continue
            found = _at(rule["from"], unit)
            return found[1] if found else None
        return own if self.start.get(own, unit + 1) <= unit else None

    def apply(self, lessons: list[dict]) -> None:
        """Меняет заголовки в данных уроков (lesson_data) до B2: с B2 они испанские в самих темах."""
        found, first = [], {}
        for lesson in lessons:
            if lesson["level"] >= "B2":
                continue
            self._formats(lesson)
            for block in lesson["blocks"]:
                title = self.title(block, lesson["blocks"], lesson["unit"]) if block["t"] in TYPES else None
                if title:
                    found.append((block, title, lesson["unit"]))
                    first[title] = min(lesson["unit"], first.get(title, lesson["unit"]))
        for block, title, unit in found:
            block["title"] = self.shown(title, unit, first[title])

    def _formats(self, lesson: dict) -> None:
        if not self.formats or lesson["unit"] < int(self.formats["from"]):
            return
        texts = self.formats.get("texts") or {}
        for block in lesson["blocks"]:
            for it in block.get("items") or [] if block["t"] == "write" else []:
                for task in (it, it.get("noaudio") or {}):
                    if task.get("format") in texts:
                        task["format"] = texts[task["format"]]

    def card_texts(self, units: list[int]) -> list[list]:
        """Заголовки заданий к карточкам: [[с какой темы, {задание: заголовок}], …] — только темы, где что-то меняется."""
        out, last = [], {}
        for unit in units:
            now = {key: self.shown(found[1], unit, found[0]) for key, stages in self.cards.items() if (found := _at(stages, unit))}
            if self.questions and unit >= int(self.questions["from"]):
                now.update({k: v for k, v in self.questions.items() if k != "from"})
            if now != last:
                out.append([unit, now])
                last = now
        return out


def load_commands(content_dir: str | Path) -> Commands | None:
    path = Path(content_dir) / "commands.yaml"
    return Commands(yaml.safe_load(path.read_text(encoding="utf-8")) or {}) if path.is_file() else None
