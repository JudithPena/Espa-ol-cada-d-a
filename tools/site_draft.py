#!/usr/bin/env python3
"""Собирает YAML темы курса сайта из короткого черновика (формат — docs/b1_build_progress.md).

    python tools/site_draft.py ЧЕРНОВИК [--dry]      — записать content/site/units/NN_<id>.yaml и навыки темы

Черновик нужен один раз, чтобы не писать вручную повторяющиеся поля (noaudio, free, format, транскрипцию,
тренировки по готовым карточкам). Дальше источник правды — YAML: правки вносятся в него.
"""
from __future__ import annotations

import hashlib
import functools
import json
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from espanol.site_audio import CAST
from espanol import morphology as morph  # noqa: E402
from espanol.course import FEATURES, load_course, parse_vocab  # noqa: E402
from espanol.lexicon import generated_forms  # noqa: E402
from espanol.tokens import spanish_words  # noqa: E402

SITE = ROOT / "content" / "site"
ACUTE = "\u0301"

# Готовые формулировки заданий. С B2 задания и вопросы — по-испански (решение автора 22.12.2026), перевод остаётся опорой.
RU_TEXTS = {
    "pairs": "Соедините пары", "which": "Какое слово подходит?", "gap": "Впишите слово", "part": "Впишите слово из записи", "hear": "Послушайте",
    "build": "Соберите фразу", "gloss": "Слова к тексту", "ask": "Что вы поняли?", "phrase": "фраза по-испански", "reply": "ответ", "review": "Вспомним",
    "translate": "Послушайте и выберите перевод", "spot": "Узнайте слово на слух", "heard": "Какое слово прозвучало?", "dictation": "Диктант",
    "line": "Поймите реплику", "recall": "Вспомните слово", "means": "Что значит «{}»?", "read": "Прочитайте: «{}» {}", "write": "Напишите по-испански: «{}».",
    "one": "одно слово", "many": "выражение: {} {}", "starts": ", начинается на «{}…»",
}
ES_TEXTS = {
    "pairs": "Relaciona las parejas", "which": "¿Qué palabra falta?", "gap": "Escribe la palabra que falta", "part": "Escucha y escribe la palabra que falta",
    "hear": "Escucha y elige", "build": "Ordena la frase", "gloss": "Palabras del texto", "ask": "¿Qué has entendido?", "phrase": "una frase en español",
    "reply": "tu respuesta", "review": "Repasamos", "translate": "Escucha y elige la traducción", "spot": "Escucha y elige la palabra",
    "heard": "¿Qué palabra has oído?", "dictation": "Escucha y escribe", "line": "Escucha y elige la traducción", "recall": "Recuerda la palabra",
    "means": "¿Qué significa «{}»?", "read": "Lee: «{}» {}", "write": "Escribe en español: «{}».",
    "one": "una palabra", "many": "{} {}", "starts": ", empieza por «{}…»",
}
TEXTS = dict(RU_TEXTS)
SE_FORMS_FROM = 72      # формы на -se (fuese, hubiese) вводит тема 72


# ---------------------------------------------------------------- транскрипция

STRONG, WEAK = "aeoáéó", "iuü"
RU = {"a": "а", "e": "э", "i": "и", "o": "о", "u": "у", "ü": "у"}


def _nuclei(w: str) -> tuple[list[int], set[int]]:
    """Слогообразующие гласные и безударные i / u, которые входят в дифтонг."""
    vow = [i for i, c in enumerate(w) if c in "aeiouáéíóúü" and not (c == "u" and w[i - 1:i] in tuple("qg") and i and w[i + 1:i + 2] in tuple("eiéí"))]
    glides: set[int] = set()
    for i in vow:
        if w[i] not in WEAK:
            continue
        nxt, prv = w[i + 1:i + 2], w[i - 1:i] if i else ""
        if nxt and nxt in STRONG + "íú" or prv and prv in STRONG and i - 1 not in glides:
            glides.add(i)
        elif nxt and nxt in WEAK and nxt != w[i]:
            glides.add(i)                      # viuda, cuidar: ударение и слог — у второй гласной
    return [i for i in vow if i not in glides], glides


def pron_word(word: str) -> str:
    w = word.lower()
    nuclei, glides = _nuclei(w)
    stress = next((i for i, c in enumerate(w) if c in "áéíóú"), None)
    if stress is None and len(nuclei) > 1:
        stress = nuclei[-2] if w[-1] in "aeiouns" else nuclei[-1]
    if len(nuclei) < 2:
        stress = None
    out, i = [], 0
    while i < len(w):
        c, nxt = w[i], w[i + 1:i + 2]
        plain, soft = morph.strip_accents(c), False
        if plain in "aeiouü" and c in "aeiouáéíóúü":
            prev = out[-1][-1:] if out else ""
            if i in glides and plain == "i":
                if nxt and nxt in "aeouáéóú":
                    out.append("ь" if prev and prev not in "аэоуийьь" else "й")
                else:
                    out.append("й")
            else:
                ch = RU[plain]
                if prev == "ь":
                    ch = {"а": "я", "э": "е"}.get(ch, ch)
                elif prev in ("л", "й") and prev:
                    ch = {"э": "е"}.get(ch, ch)
                out.append(ch + (ACUTE if i == stress else ""))
            i += 1
            continue
        step = 1
        if w.startswith("ch", i):
            r, step = "ч", 2
        elif w.startswith("ll", i):
            r, step = "й", 2
        elif w.startswith("rr", i):
            r, step = "рр", 2
        elif w.startswith("qu", i):
            r, step = "к", 2
        elif c == "g" and nxt == "u" and w[i + 2:i + 3] in tuple("eiéí"):
            r, step = "г", 2
        elif c == "g":
            r = "х" if nxt in tuple("eiéí") else "г"
        elif c == "c":
            r = "θ" if nxt in tuple("eiéí") else "к"
        elif c == "x":
            r = "кс" if i else "с"
        elif c == "l":
            r = "л" if nxt and nxt in "aeiouáéíóú" else "ль"
        elif c == "y":
            r = "й" if nxt or i else "и"
        elif c == "h":
            r = ""
        elif c == "n" and nxt and nxt in "vbp":
            r = "м"
        else:
            r = {"z": "θ", "j": "х", "ñ": "нь", "v": "б", "b": "б", "w": "у", "d": "д", "f": "ф", "k": "к", "m": "м", "n": "н",
                 "p": "п", "r": "р", "s": "с", "t": "т"}.get(c, c)
        if r:
            out.append(r)
        i += step
    return "".join(out)


_ART = re.compile(r"^(el/la|los/las|el|la|los|las) ")


def pron(es: str) -> str:
    parts = []
    for variant in es.split(" / "):
        v = _ART.sub("", variant.strip())
        words = []
        for w in re.findall(r"[^\W\d_]+(?:/[^\W\d_]+)?", v):
            words.append(w)
        if len(words) == 1 and "/" in words[0]:
            parts += [pron_word(f) for f in morph.adjective_forms(words[0])]
        else:
            parts.append(" ".join(pron_word(morph.adjective_forms(w)[0] if "/" in w else w) for w in words))
    return ", ".join(parts)


# ---------------------------------------------------------------- карточки

def entry(n: str) -> int | str:
    """Номер записи карты слов: 249 — из справочника, Д1 — из добавки автора."""
    return n if n.startswith("Д") else int(n)


RECOGNISE_FROM = 81     # с темы 81 слова «только узнавать» (сленг, грубое, устаревшее) в тренировках не вписывают


@functools.lru_cache(maxsize=1)
def recognise_only() -> frozenset[int]:
    """Номера записей с пометкой «узнавать» в карте слов B2."""
    text = (ROOT / "docs" / "b2_vocab_map.md").read_text(encoding="utf-8")
    return frozenset(int(n) for n in re.findall(r"^\| *(\d+) \|[^\n]*\| узнавать \|", text, re.M))


def order(n: int | str) -> tuple[bool, int]:
    return isinstance(n, str), int(str(n).lstrip("Д"))


class Card:
    def __init__(self, line: str, lesson: str):
        m = re.match(r"\+([Д\d,]*) (\S+) (.+)$", line)
        if not m:
            sys.exit(f"не карточка: {line}")
        self.nums = [entry(n) for n in m.group(1).split(",") if n and n != "0"]
        self.emoji, self.lesson = m.group(2), lesson
        f = [x.strip() for x in m.group(3).split(" = ")]
        if len(f) < 6:
            sys.exit(f"у карточки меньше шести полей: {line}")
        self.es, self.ru, self.e1, self.r1, self.e2, self.r2 = f[:6]
        self.note, self.forms, self.reg = "", [], ""
        for extra in f[6:]:
            if extra.startswith("f:"):
                self.forms = [x.strip() for x in extra[2:].split(",")]
            elif extra.startswith("r:"):
                self.reg = extra[2:].strip()
            else:
                self.note = extra
        first = _ART.sub("", self.es).split()[0].strip("¿?¡!").lower()
        self.verb, self.auto = first, []
        if len(self.es.split()) > 1 and " / " not in self.es and morph.is_verb(first) and not _ART.match(self.es) and first != "ir":
            info = morph.verb_info(first)
            self.auto = sorted({*morph.present(first, info), *morph.preterite(first, info), *morph.imperfect(first), *morph.conditional(first),
                                *morph.imperative(first, info), morph.gerund(first, info), morph.participle(first, info)})

    def yaml(self, known_verbs: frozenset[str] = frozenset()) -> str:
        opts = ""
        # «trabaje» у «trabajar en equipo» — форма глагола из A1: объявить её словом этой темы значит ошибиться уроком.
        old = set(morph.imperative(self.verb, morph.verb_info(self.verb))) - set(morph.present(self.verb)) if self.auto and self.verb in known_verbs else set()
        forms = self.forms + [f for f in self.auto if f not in old]
        if self.note or forms or self.reg:
            d = ([f"forms: [{', '.join(forms)}]"] if forms else []) + ([f"reg: {self.reg}"] if self.reg else []) + ([f"note: {json.dumps(self.note, ensure_ascii=False)}"] if self.note else [])
            opts = " {" + ", ".join(d) + "}"
        return f"{self.emoji} {self.es} [{pron(self.es)}] — {self.ru}{opts} :: {_plain(self.e1)} — {self.r1}"

    def short(self) -> str:
        """Сторона пары: «reunir», «el yerno», «viudo/a»."""
        return self.es


def _plain(s: str) -> str:
    return re.sub(r"\*([^*]*)\*", lambda m: m.group(1).split("/")[0], s)


def find_target(card_es: str, sentence: str, forms: list[str] = ()) -> tuple[str, list[str]] | None:
    """Предложение с пропуском и допустимые ответы: отмеченное *слово* или форма слова карточки."""
    m = re.search(r"\*([^*]*)\*", sentence)
    if m:
        alts = m.group(1).split("/")
        # Артикль остаётся в фразе, в пропуск пишем только слово.
        article = re.match(r"(?:el|la|los|las|un|una|unos|unas) (?=\S)", alts[0], re.I)
        if article and all(a.lower().startswith(article[0].lower()) for a in alts):
            return sentence.replace(m.group(0), article[0] + "___"), [a[article.end():] for a in alts]
        return sentence.replace(m.group(0), "___"), alts
    item = parse_vocab({"es": card_es, "ru": "x", "forms": list(forms)}, card_es)
    cand = set()
    for core in item.cores:
        cand.add(core)
        if item.pos == "noun":
            cand.add(morph.plural(core))
        if item.pos == "adj":
            cand |= {g for f in morph.adjective_forms(core) for g in (f, morph.plural(f))}
        if item.pos == "verb":
            cand |= generated_forms(item, set(FEATURES)) | {core, morph.split_verb(core)[0]}
        if item.pos == "word":
            cand.add(morph.plural(core))
    cand |= {f for f in forms if " " in f or item.pos in ("verb", "word", "adj")}
    best = None
    for c in cand:
        mm = re.search(rf"(?<!\w){re.escape(c)}(?!\w)", sentence, re.I)
        if mm and (best is None or len(mm.group(0)) > len(best.group(0))):
            best = mm
    if best is None:
        return None
    return sentence[: best.start()] + "___" + sentence[best.end():], [best.group(0)]


# ---------------------------------------------------------------- вывод YAML

def q(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def emit(value, ind: int) -> str:
    pad = " " * ind
    if isinstance(value, dict):
        out = []
        for k, v in value.items():
            key = k if re.fullmatch(r"\w+", str(k)) else q(str(k))
            if isinstance(v, (dict, list)) and v and not _inline(v):
                out.append(f"{pad}{key}:\n{emit(v, ind + 2)}")
            elif isinstance(v, str) and "\n" in v:
                body = "\n".join((" " * (ind + 2) + ln) if ln else "" for ln in v.strip().split("\n"))
                out.append(f"{pad}{key}: |\n{body}")
            else:
                out.append(f"{pad}{key}: {scalar(v)}")
        return "\n".join(out)
    out = []
    for v in value:
        if isinstance(v, dict) and not _inline(v):
            body = emit(v, ind + 2)
            out.append(f"{pad}- {body[ind + 2:]}")
        else:
            out.append(f"{pad}- {scalar(v)}")
    return "\n".join(out)


def _inline(v) -> bool:
    if isinstance(v, list):
        return all(isinstance(x, (str, int)) and len(str(x)) < 60 for x in v) and sum(len(str(x)) for x in v) < 130
    return set(v) <= {"q", "a", "options", "answer"} and "q" in v and len(v) > 1 and v.get("_inline", False)


def scalar(v) -> str:
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, list):
        return "[" + ", ".join(scalar(x) for x in v) + "]"
    if isinstance(v, dict):
        return "{" + ", ".join(f"{k if re.fullmatch(r'[A-Za-z_]+', k) else q(k)}: {scalar(x)}" for k, x in v.items()) + "}"
    if re.fullmatch(r"[a-z][a-z_0-9]*", v) and v not in ("y", "n", "no", "yes", "on", "off", "true", "false", "null"):
        return v
    return q(v)


# ---------------------------------------------------------------- разбор черновика

class Lesson:
    def __init__(self, lid, kind, title, goal):
        self.id, self.kind, self.title, self.goal = lid, kind, title, goal
        self.cards: list[Card] = []
        self.verbs: list[str] = []
        self.blocks: list = []
        self.quiz: list = []
        self.extra: dict = {}
        self.learned: list[Card] = []
        self.sources = 0
        self.source = None
        self.supplemental = kind in ("listen", "recall")


def split(s: str, sep: str = " = ") -> list[str]:
    """Поля строки. Пустые тоже считаются: «a | | b» — три поля, «a = b =» — тоже три."""
    if sep in (" = ", " | "):
        return [x.strip() for x in re.split(rf"(?:^|(?<=\s))\{sep.strip()}(?=\s|$)", s)]
    return [x.strip() for x in s.split(sep)]


def mistakes(s: str) -> dict:
    out = {}
    for part in s.split(" ;; "):
        wrong, _, why = part.partition(" > ")
        out[wrong.strip()] = why.strip()
    return out


def fmt_words(answer: str, letter: bool = False) -> str:
    n = len(answer.split())
    unit = "palabras" if TEXTS["one"] == ES_TEXTS["one"] else "слова" if n < 5 else "слов"
    head = TEXTS["one"] if n == 1 else TEXTS["many"].format(n, unit)
    return head + (TEXTS["starts"].format(answer.strip("¿¡")[0].lower()) if letter else "")


def end_dot(s: str) -> str:
    return s if s[-1:] in ".!?…»" else s + "."


def say_choose(es: str, options: list[str], explain: str = "", ask: str = "") -> dict:
    it = {"say": es}
    if ask:
        it["q"] = ask
    it["options"] = " | ".join(options)
    it["explain"] = explain or f"{es} — {options[0]}"
    it["noaudio"] = {"q": TEXTS["means"].format(es.rstrip(".")) if not ask else TEXTS["read"].format(es, ask), "options": " | ".join(options)}
    return it


def dictation(es: str, ru: str, explain: str = "") -> dict:
    a = es.rstrip(".")
    alts = [a] + ([a.replace(",", "")] if "," in a and False else [])
    return {"say": es, "a": " | ".join(alts), "explain": explain or f"{es} — {ru}",
            "noaudio": {"q": TEXTS["write"].format(ru.rstrip(".")), "a": " | ".join(alts)}}


# Готовые куски проверок для compose и chat: в черновике пишем {RA}, {SUBJ}, {FUT}; свои — строкой «@re ИМЯ = выражение».
# {3:ИМЯ} — три разных места текста подряд (три слова урока). Имена — только большие буквы, поэтому \\w{2,4} не задевают.
_INDICATIVE = ("come|comes|comen|hace|haces|hacen|dice|dices|dicen|tiene|tienes|tienen|viene|vienes|vienen|quiere|quieres|quieren|puede|puedes|pueden|"
               "sabe|sabes|saben|vive|vives|viven|gusta|gustan|habla|hablan|trabaja|trabajan|cocina|cocinan|llega|llegas|llegan|canta|cantan|baila|bailan|"
               "pasa|pasan|falta|faltan|era|eran|ama|aman|esta|estas|estan|van|sale|salen|mucha|la|las|una|casa|mesa|hora|buena|mala|toda|cena|comida|cama|"
               "vida|para|cara|parece|duerme|duermen|siempre|entre|donde|este|ese|nadie")
CHECKS = {
    "RA": r"que( \w+){0,5} \w+(ra|ras|ramos|ran|rais|se|ses|semos|sen|seis)\b",
    "SUBJ": r"\bque (no |nunca |siempre |nos |os |te |se |le |les |l[oa]s? )*(?!(?:" + _INDICATIVE + r")\b)\w+(e|a|es|as|en|an|emos|amos|eis|ais)\b",
    "FUT": r"\b((?!(?:para|cara|clara|rara|compara|prepara|separa|repara|dispara|mascara|camara|era|eran|primera|tercera|entera|madera|manera|escalera|"
           r"cartera|nevera|cafetera|pulsera|acera|bandera|carretera|frontera|fuera|cualquiera|quisiera|pudiera|tuviera|hubiera|soltera|verdadera|espera|"
           r"esperan|mira|miran|tira|tiran|gira|giran|mentira|respira|retira|piedra)\b)\w+(ara|era|ira|aran|eran|iran|dra|dran)|habra|habran|va a|van a)\b",
}


def expand_checks(text: str) -> str:
    """Подставляет готовые куски проверок вместо {ИМЯ} и {3:ИМЯ}."""
    known = dict(CHECKS)
    for name, value in re.findall(r"^@re ([A-Z]+) = (.+)$", text, re.M):
        known[name] = value.strip()
    text = re.sub(r"^@re .*\n", "", text, flags=re.M)

    def put(m: re.Match) -> str:
        if m[2] not in known:
            sys.exit(f"в черновике нет проверки {{{m[2]}}}")
        return ".*".join([known[m[2]]] * int(m[1] or 1))
    return re.sub(r"\{(?:(\d):)?([A-Z]+)\}", put, text)


class Draft:
    def __init__(self, path: Path):
        self.unit: dict = {}
        self.goals: list[str] = []
        self.skills: list[tuple[str, str, str]] = []
        self.lessons: list[Lesson] = []
        self.rules: list[tuple[int | str, str]] = []
        self.note = ""
        self.recall: list[tuple[int, int]] = []      # @recall 41:0 40:1 — из каких тем и какие (чётные или нечётные) слова вернуть
        self.parse(expand_checks(path.read_text(encoding="utf-8")).split("\n"))

    # ---- строки
    def parse(self, lines):
        head, buf, cur = None, [], None

        def flush():
            nonlocal head, buf
            if head is not None:
                self.block(cur, head, [b for b in buf if b.strip()])
            head, buf = None, []

        for raw in lines:
            line = raw.rstrip()
            if line.startswith("%"):
                continue
            if line.startswith("@"):
                key, _, rest = line[1:].partition(" ")
                if key == "unit":
                    uid, num, level, title = split(rest, " | ")
                    self.unit = {"id": uid, "number": int(num), "level": level, "title": title}
                    TEXTS.update(RU_TEXTS if level in ("A0", "A1", "A2", "B1") else ES_TEXTS)
                    continue
                if key == "goal":
                    self.goals.append(rest); continue
                if key == "about":
                    self.note += rest + "\n"; continue
                if key == "skill":
                    self.skills.append(tuple(split(rest))); continue
                if key == "recall":
                    self.recall = [tuple(int(x) for x in part.split(":")) for part in rest.split()]; continue
                if key == "rule":
                    lesson, nums = split(rest)
                    self.rules += [(entry(n.strip()), lesson) for n in nums.split(",")]; continue
            if line.startswith("=== "):
                flush()
                parts = split(line[4:], " | ")
                cur = Lesson(*parts[:4])
                cur.args = parts[4] if len(parts) > 4 else ""
                self.lessons.append(cur)
                continue
            if cur is None:
                continue
            if head is None and not line.strip():
                continue
            if line.startswith("["):
                flush()
                m = re.match(r"\[([^\]]*)\]\s*(.*)$", line)
                head = m.group(1)
                if m.group(2):
                    buf.append(m.group(2))
                continue
            if line.startswith("+"):
                flush(); cur.cards.append(Card(line, cur.id)); continue
            if line.startswith("> "):
                flush(); cur.blocks.append(line[2:]); continue
            if line.startswith(": "):
                flush()
                key, _, rest = line[2:].partition(" ")
                cur.extra.setdefault(key, []).extend(x.strip() for x in rest.split(","))
                continue
            if head is not None:
                buf.append(line)
            elif line.strip():
                sys.exit(f"{cur.id}: непонятная строка: {line}")
        flush()

    # ---- блоки
    def graded(self, L: Lesson, kind: str, title: str, items, skill="", rule="", source=False, **more):
        d: dict = {"title": title}
        if source:
            d["source"] = L.source
        elif L.sources:
            d["free"] = True
        if skill:
            d["skill"] = skill if "," not in skill else [s.strip() for s in skill.split(",")]
        if not source:
            d["rule"] = rule or "none"
        elif rule:
            d["rule"] = rule
        d.update(more)
        d["pairs" if kind == "match" else "groups" if kind == "sort" else "items"] = items
        L.blocks.append({kind: d})

    def se_known(self, L) -> bool:
        """Ученик уже встретил формы на -se: до их урока слово в ключе было бы незнакомым, а в самом уроке из -se делают -ra."""
        n = int(self.unit["number"])
        return n > SE_FORMS_FROM or n == SE_FORMS_FROM and any(x.id == "formas_se" for x in self.lessons if x is not L)

    def block(self, L: Lesson, head: str, body: list[str]):
        word, _, rest = head.partition(" ")
        p = split(rest, " | ") if rest else []
        get = lambda i, default="": p[i] if len(p) > i and p[i] else default
        nums = lambda s: [L.cards[i - 1] for part in s.split(",") for i in range(int(part.split("-")[0]), int(part.split("-")[-1]) + 1)]

        if word == "learn":
            L.blocks.append({"learn": [c.es for c in nums(get(0))]})
            L.learned += nums(get(0))
        elif word == "match" and re.match(r"^[\d,-]+$", get(0, "x")):
            self.graded(L, "match", get(1, TEXTS["pairs"]), [f"{c.short()} — {c.ru}" for c in nums(get(0))])
        elif word == "match":
            self.graded(L, "match", get(0, TEXTS["pairs"]), [" — ".join(split(b)) for b in body], rule=get(1), skill=get(2))
        elif word == "pick":
            cards = nums(get(0))
            items = []
            for c in cards:
                gap, alts = find_target(c.es, c.e2, c.forms + c.auto) or sys.exit(f"{L.id}: нет слова «{c.es}» в «{c.e2}»")
                items.append({"q": f"{gap} — {c.r2}", "options": " | ".join([alts[0]] + self.near(L, c, alts, 2)), "explain": f"{c.es} — {c.ru}."})
            self.graded(L, "choose", get(1, TEXTS["which"]), items)
        elif word == "gaps":
            items = []
            for c in nums(get(0)):
                gap, alts = find_target(c.es, c.e2, c.forms + c.auto) or sys.exit(f"{L.id}: нет слова «{c.es}» в «{c.e2}»")
                items.append({"q": f"{end_dot(c.r2)} {gap}", "a": " | ".join(alts), "format": fmt_words(alts[0]), "explain": f"{_plain(c.e2)} — {c.r2}"})
            self.graded(L, "write", get(1, TEXTS["gap"]), items)
        elif word == "part":
            items = [self.partial(c, 2) for c in nums(get(0))]
            self.graded(L, "write", get(1, TEXTS["part"]), items)
        elif word == "hear":
            items = []
            for b in body:
                ref, wrong, *own = split(b)      # третья часть — навык одного задания (контрольная)
                m = re.match(r"^(\d+)('?)$", ref)
                if m:
                    c = L.cards[int(m.group(1)) - 1]
                    es, ru = (_plain(c.e2), c.r2) if m.group(2) else (_plain(c.e1), c.r1)
                else:
                    es, ru = split(ref, " / ")
                items.append(say_choose(es, [ru] + split(wrong, " | ")) | ({"skill": own[0]} if own else {}))
            self.graded(L, "choose", get(0, TEXTS["hear"]), items, skill=get(1), rule=get(2))
        elif word == "text":
            L.blocks.append({"text": {"id": get(0), **({"slide": "new"} if get(1) == "new" else {}), "text": " ".join(body)}})
        elif word in ("note", "tip", "rule"):
            d = {"id": get(0), **({"slide": "new"} if get(1) == "new" else {}), "text": re.sub(r"\s*¶\s*", "\n", "\n".join(body))}
            L.blocks.append({word: d})
        elif word == "list":
            L.blocks.append({"list": list(body)})
        elif word == "more":
            L.blocks.append({"more": {"title": get(0), "text": " ".join(body)}})
        elif word == "ru":      # перевод правила: открывается по нажатию под испанским объяснением и вместе с ним после ошибки
            L.blocks.append({"more": {"title": get(0, "По-русски"), "text": "\n".join(body)}})
        elif word == "table":
            d = {"id": get(0), **({"slide": "new"} if get(2) == "new" else {}), "title": get(1), "rows": [split(b) for b in body]}
            L.blocks.append({"table": d})
        elif word == "conj":
            L.blocks.append({"conjugation": {"id": get(0), "verb": get(1), "title": get(2), **({"slide": "new"} if get(3) == "new" else {}),
                                             **({"forms": split(body[0], ",")} if body else {})}})
        elif word == "examples":
            L.blocks.append({"examples": {**({"title": get(0)} if get(0) else {}), "items": [" — ".join(split(b)) for b in body]}})
        elif word == "compare":
            cards = []
            for b in body:
                f = split(b, " | ")
                cards.append({"head": f[0], "say": False, "label": f[1], "tone": f[2], "ex": [" — ".join(split(x)) for x in split(f[3], " ; ")]})
            L.blocks.append({"compare": {"id": get(0), "title": get(1), **({"slide": "new"} if get(2) == "new" else {}), "cards": cards}})
        elif word == "gloss":
            pairs = [x for b in body for x in split(b, " ; ")]
            L.extra.setdefault("allow", [])
            for x in pairs:
                es = x.split(" — ")[0]
                L.extra["allow"] += [w.lower() for w in spanish_words(es)]
                if m := re.fullmatch(r"(?:el|la) ([^\W\d_]+)", es.strip()):
                    L.extra["allow"].append(morph.plural(m.group(1)).lower())
                L.verbs.append(es)
                L.extra["allow"] += [f for w in re.findall(r"[^\W\d_]+/a\b", es) for g in morph.adjective_forms(w) for f in (g, morph.plural(g))]
            L.blocks.append({"table": {"title": get(0, TEXTS["gloss"]), "rows": [split(x, " — ") for x in pairs]}})
        elif word == "dialogue":
            d = {"id": get(0), **({"title": get(1)} if get(1) else {}), **({"hidden": True} if get(2) == "hidden" else {}), "lines": body}
            L.blocks.append({"dialogue": d}); L.sources += 1; L.source = get(0)
        elif word == "reading":
            es = [b[2:].strip() for b in body if b.startswith("T ")]
            ru = [b[2:].strip() for b in body if b.startswith("R ")]
            if len(es) != len(ru):
                sys.exit(f"{L.id}: абзацев текста {len(es)}, перевода {len(ru)}")
            if m := re.search(r"(?<!\*)\*[^*\n]+\*(?!\*)", " ¶ ".join(es + ru)):
                sys.exit(f"{L.id}: курсив в тексте пишется _так_, а звёздочки ученик увидит как есть: {m.group(0)[:60]}")
            L.blocks.append({"reading": {"id": get(0), "title": get(1), "text": "\n\n".join(es), "translation": "\n\n".join(ru)}})
            L.sources += 1; L.source = get(0)
        elif word == "mission":
            L.blocks.append({"mission": {"id": get(0), "title": get(1), "text": " ".join(body)}}); L.sources += 1; L.source = get(0)
        elif word in ("ask", "choose"):
            items = [self.choose_item(L, b) for b in body]
            if word == "ask":
                if get(2):
                    L.source = get(2)
                self.graded(L, "choose", get(0, TEXTS["ask"]), items, skill=get(1), source=True)
            else:
                self.graded(L, "choose", get(0), items, skill=get(1), rule=get(2))
        elif word == "write":
            items = []
            for b in body:
                f = split(b)
                if f[0].startswith("~"):
                    it = dictation(f[0][1:].strip(), f[1], f[2] if len(f) > 2 else "")
                    if len(f) > 3 and f[3]:
                        it["skill"] = f[3]
                    if len(f) > 4 and f[4]:   # другие верные переводы — для режима без звука
                        it["noaudio"]["a"] += f" | {f[4]}"
                    items.append(it)
                    continue
                if ">" in f[1]:
                    sys.exit(f"{L.id}: в ответе знак «>»: {b}")
                it = {"q": f[0], "a": with_se(f[0], f[1]) if self.se_known(L) else f[1]}
                if len(f) > 2 and f[2]:
                    it["explain"] = f[2]
                if len(f) > 3 and f[3]:
                    it["mistakes"] = mistakes(f[3])
                if len(f) > 4 and f[4]:
                    it["skill"] = f[4]
                items.append(it)
            self.graded(L, "write", get(0), items, skill=get(2), rule=get(3), format=get(1, TEXTS["phrase"]))
        elif word == "build":
            if re.match(r"^[\d,' ]+$", get(0, "x")):
                items = []
                for ref in get(0).split(","):
                    c = L.cards[int(ref.strip().rstrip("'")) - 1]
                    es, ru = (_plain(c.e2), c.r2) if "'" in ref else (_plain(c.e1), c.r1)
                    items.append({"es": es, "ru": ru, **({"extra": [get(1)]} if get(1) else {})})
                self.graded(L, "build", TEXTS["build"], items)
            else:
                items = []
                for b in body:
                    f = split(b)
                    it = {"es": f[0], "ru": f[1]}
                    if len(f) > 3 and f[3]:
                        it["alt"] = split(f[3], " | ")
                    if len(f) > 2 and f[2]:
                        it["extra"] = split(f[2], ",")
                    if len(f) > 4 and f[4]:
                        it["skill"] = f[4]
                    items.append(it)
                self.graded(L, "build", get(0, TEXTS["build"]), items, skill=get(1), rule=get(2))
        elif word == "sort":
            groups = {}
            for b in body:
                k, v = split(b)
                groups[k] = split(v, " | ")
            self.graded(L, "sort", get(0), groups, skill=get(1), rule=get(2))
        elif word == "compose":
            self.graded(L, "compose", get(0), [self.compose_item(split(b)) for b in body], skill=get(1), rule=get(2))
        elif word == "chat":
            turns = []
            for b in body:
                say, _, ans = b.partition(" :: ")
                t = {"say": say}
                if ans:
                    f = split(ans)
                    k, _, first = f[0].partition(" ")
                    if k == "b":
                        t["build"] = first; t["ru"] = f[1]
                        if len(f) > 2 and f[2]:
                            t["extra"] = split(f[2], ",")
                    elif k == "w":
                        t["task"] = first; t["write"] = with_se(first, f[1]) if self.se_known(L) else f[1]; t["format"] = f[2] if len(f) > 2 and f[2] else TEXTS["reply"]
                        if len(f) > 3 and f[3]:
                            t["mistakes"] = mistakes(f[3])
                        if len(f) > 4 and f[4]:
                            t["explain"] = f[4]
                    elif k == "c":
                        t["task"] = first; t["choose"] = f[1]
                        if len(f) > 2:
                            t["explain"] = f[2]
                    elif k == "f":
                        t["task"] = first
                        c = self.compose_item(["", *f[1:]])
                        c.pop("q")
                        t["compose"] = c
                    else:
                        sys.exit(f"{L.id}: ход разговора: {b}")
                turns.append(t)
            d = {"id": get(0), "title": get(1), "with": get(2), **({"skill": get(3) if "," not in get(3) else split(get(3), ",")} if get(3) else {}), "turns": turns}
            L.blocks.append({"chat": d})
        elif word == "review":
            L.blocks.append({"review": {"title": TEXTS["review"], "skills": split(get(0), ","), "n": int(get(1, "2"))}})
        elif word == "cando":
            L.blocks.append({"cando": body})
        elif word == "quiz":
            for b in body:
                f = split(b)
                L.quiz.append({"q": f[0], "options": f[1], "explain": f[2], **({"skill": f[3]} if len(f) > 3 and f[3] else {})})
        elif word == "header":
            L.blocks.append({"header": {**({"slide": "new"} if get(1) == "new" else {}), "text": get(0)}})
        elif word == "recap":
            L.blocks.append({"recap": {**({"phrase": body[0]} if body else {})}})
        else:
            sys.exit(f"{L.id}: неизвестный блок [{head}]")

    def choose_item(self, L, b: str) -> dict:
        f = split(b)
        q_, opts = f[0], f[1]
        ex, skill = (f[2] if len(f) > 2 else ""), (f[3] if len(f) > 3 else "")
        if q_.startswith("~"):
            it = say_choose(q_[1:].strip(), split(opts, " | "), ex)
        elif q_.startswith("@"):
            line, _, ask = q_[1:].partition(" / ")
            it = {"lines": [line.strip()], **({"q": ask.strip()} if ask else {}), "options": opts, **({"explain": ex} if ex else {})}
        else:
            it = {"q": q_, "options": opts, **({"explain": ex} if ex else {})}
        if skill:
            it["skill"] = skill
        return it

    @staticmethod
    def compose_item(f: list[str]) -> dict:
        it: dict = {"q": f[0], "format": f[1]}
        rng = f[2].split("/")
        it["words"] = [int(x) for x in rng[0].split("-")]
        if len(rng) > 1:
            it["sentences"] = int(rng[1])
        checks = []
        for c in split(f[3], " ;; "):
            label, _, spec = c.partition(" > ")
            d: dict = {"label": label.strip()}
            for part in split(spec, " & "):
                k, _, v = part.partition(":")
                d[k.strip()] = v.strip() if k.strip() == "re" else [x.strip() for x in v.split(",")]
            checks.append(d)
        it["checks"] = checks
        f = [*f[:4], *(re.sub(r"\s*¶\s*", "\n", x) for x in f[4:])]      # ¶ в образце — новый абзац
        it["sample"], it["sample_ru"] = f[4], f[5]
        if len(f) > 7:      # длинное письмо: ещё один образец, попроще
            it["simple"], it["simple_ru"] = f[6], f[7]
        return it

    # ---- тренировки по карточкам
    @staticmethod
    def rnd(key: str) -> random.Random:
        return random.Random(int(hashlib.sha256(key.encode()).hexdigest()[:12], 16))

    def near(self, L, card, alts, n):
        """Неверные варианты — другие слова того же урока, по возможности той же части речи."""
        own = parse_vocab({"es": card.es, "ru": "x"}, card.es).pos
        pool = []
        for c in L.learned or L.cards:      # только уже показанные слова
            if c is card:
                continue
            t = find_target(c.es, c.e2, c.forms + c.auto)
            if t and t[1][0].lower() not in (a.lower() for a in alts):
                pool.append((parse_vocab({"es": c.es, "ru": "x"}, c.es).pos != own, t[1][0]))
        r = self.rnd(L.id + card.es)
        r.shuffle(pool)
        pool.sort(key=lambda x: x[0])
        out = []
        for _, w in pool:
            if w not in out:
                out.append(w)
        return out[:n]

    @staticmethod
    def partial(c, which: int) -> dict:
        s, r = (c.e2, c.r2) if which == 2 else (c.e1, c.r1)
        gap, alts = find_target(c.es, s, c.forms + c.auto) or sys.exit(f"нет слова «{c.es}» в «{s}»")
        return {"say": _plain(s), "q": gap, "a": alts[0], "format": fmt_words(alts[0]),
                "noaudio": {"q": f"{end_dot(r)} {gap}", "a": " | ".join(alts), "format": fmt_words(alts[0])},
                "explain": f"{_plain(s)} — {r}"}

    def passive(self, card) -> bool:
        """Слово темы, которое ученик только узнаёт: его слышат и выбирают, но не вписывают."""
        return int(self.unit["number"]) >= RECOGNISE_FROM and bool(card.nums) and set(card.nums) <= recognise_only()

    def train_listen(self, L: Lesson):
        cards = [c for lid in split(L.args, ",") for x in self.lessons if x.id == lid for c in x.cards]
        r = self.rnd(L.id)
        used2 = L.extra.pop("used", [])
        r.shuffle(cards)
        if known := [c for c in cards if self.passive(c)]:      # сначала перевод на слух, ввод — только активные слова
            active = [c for c in cards if c not in known]
            cards = (known + active[8:])[:4] + active[:8] if len(known) < 4 else known[:4] + active
        cards = cards[:12]
        tr = cards[:4]
        items = []
        for c in tr:
            others = sorted((x for x in cards if x is not c), key=lambda x: abs(len(x.r2) - len(c.r2)))[:4]
            r.shuffle(others)
            items.append(say_choose(_plain(c.e2), [c.r2] + [o.r2 for o in others[:2]]))
        part = [self.partial(c, 2) for c in cards[4:8]]
        words = []
        for c in cards[8:10]:
            s = c.e2
            gap, alts = find_target(c.es, s, c.forms + c.auto)
            opts = [alts[0]]
            for o in sorted((x for x in cards if x is not c), key=lambda x: abs(len(x.es) - len(c.es))):
                t = find_target(o.es, o.e2, o.forms + o.auto)
                if t and t[1][0].lower() not in _plain(s).lower() and t[1][0] not in opts:
                    opts.append(t[1][0])
                if len(opts) == 3:
                    break
            words.append({"say": _plain(s), "q": TEXTS["heard"], "options": " | ".join(opts),
                          "noaudio": {"q": f"{end_dot(c.r2)} {gap}", "options": " | ".join(opts)}, "explain": f"{_plain(s)} — {c.r2}"})
        dict_ = sorted(cards[8:], key=lambda c: len(c.e1))[:2]
        self.graded(L, "choose", TEXTS["translate"], items[:2])
        self.graded(L, "write", TEXTS["part"], part[:2])
        if words:
            self.graded(L, "choose", TEXTS["spot"], words)
        self.graded(L, "choose", TEXTS["translate"], items[2:])
        self.graded(L, "write", TEXTS["part"], part[2:])
        if dict_:
            self.graded(L, "write", TEXTS["dictation"], [dictation(_plain(c.e1), c.r1) for c in dict_], format=TEXTS["phrase"])

    def train_recall(self, L: Lesson, words: list[dict]):
        """words: {es, forms, s, r} — слова прошлых тем: два на слух, шесть вводом, одна сборка."""
        r = self.rnd(L.id)
        r.shuffle(words)
        # Длинное выражение с одним ответом вписывать долго и спорно: его узнают на слух или собирают
        long = lambda w: len((find_target(w["es"], w["s"], w["forms"]) or ("", [""]))[1][0].split()) >= 3
        words.sort(key=lambda w: not long(w))
        ear, rest = words[:2], words[2:]
        fits = lambda w: 2 <= len(w["s"].split()) <= 10
        builds = [w for w in rest if long(w) and fits(w)]
        if not builds and len(rest) > 6:
            builds = [min(rest, key=lambda x: abs(len(x["s"].split()) - 7))]
        gaps = [w for w in rest if w not in builds]
        items = []
        for w in ear:
            others = sorted((x for x in words if x is not w), key=lambda x: abs(len(x["r"]) - len(w["r"])))[:4]
            r.shuffle(others)
            items.append(say_choose(_plain(w["s"]), [w["r"]] + [o["r"] for o in others[:2]]))
        self.graded(L, "choose", TEXTS["line"], items)

        def gap(w):
            g, alts = find_target(w["es"], w["s"], w["forms"])
            return {"q": f"{end_dot(w['r'])} {g}", "a": " | ".join(alts), "format": fmt_words(alts[0], True), "explain": f"{_plain(w['s'])} — {w['r']}"}
        self.graded(L, "write", TEXTS["recall"], [gap(w) for w in gaps[:3]])
        if builds:
            self.graded(L, "build", TEXTS["build"], [{"es": _plain(w["s"]), "ru": w["r"]} for w in builds])
        if gaps[3:]:
            self.graded(L, "write", TEXTS["recall"], [gap(w) for w in gaps[3:]])


def recall_pool(number: int, drafts: dict[int, "Draft"], plan: list[tuple[int, int]]) -> list[dict]:
    """Слова для «Вспоминаем» темы N: нечётные слова темы N−1 и чётные темы N−3 — каждое возвращается один раз."""
    out = []
    course = None
    for n, parity in plan or ((number - 1, 0), (number - 3, 1)):
        if n in drafts:
            cards = [c for L in drafts[n].lessons for c in L.cards
                     if number < RECOGNISE_FROM or not c.nums or not set(c.nums) <= recognise_only()]
            for c in cards[parity::2]:
                s, r = (c.e1, c.r1) if n == number - 1 else (c.e2, c.r2)
                if not find_target(c.es, s, c.forms + c.auto):
                    s, r = c.e2, c.r2
                if len(spanish_words(s)) >= 3:
                    out.append({"es": c.es, "ru": c.ru, "forms": c.forms + c.auto, "s": s, "r": r})
        else:
            course = course or load_course(SITE)
            items = [i for i in course.items if i.lesson and i.lesson.unit.number == n and i.example]
            for i in items[parity::2]:
                if find_target(i.es, i.example.es, i.extra_forms) and len(spanish_words(i.example.es)) >= 3:
                    out.append({"es": i.es, "ru": i.ru, "forms": i.extra_forms, "s": i.example.es, "r": i.example.ru})
    return out


# ---------------------------------------------------------------- сборка

KIND = {"listen": "practice", "recall": "practice", "words": "vocab", "writing": "practice"}


def _verb_forms(es: str, number: int) -> list[str]:
    """Формы глагола, с которого начинается запись: «asustar» → asusté, asustes; «acercarse a» → me acerco, acerques."""
    word = re.sub(r"^(?:no |me |te |se |le )+", "", es.strip().lower()).split(" ")[0]
    if not morph.is_verb(word):
        return []
    later = {"imperfect_subjunctive": 66, "subjunctive": 49, "imperfect_subjunctive_se": SE_FORMS_FROM}
    known = {f for f in FEATURES if number >= later.get(f, 0)}
    item = parse_vocab(f"{word} — глагол", "глоссарий")
    return sorted(generated_forms(item, known) | {word, morph.split_verb(word)[0]})


@functools.lru_cache(maxsize=1)
def _se_twins() -> dict[str, str]:
    """hubiera → hubiese: пары форм всех глаголов курса."""
    verbs = _verbs_before(1000) | {"dormir", "ser", "ir", "haber"}
    out: dict[str, str] = {}
    for v in verbs:
        out.update(zip(morph.imperfect_subjunctive(v), morph.imperfect_subjunctive_se(v)))
    return out


def with_se(question: str, answer: str) -> str:
    """Рядом с ответом на -ra принимается тот же ответ на -se: «vinieras | vinieses» — обе формы верны.
    Только после que и si («Quisiera hablar» форму на -se не допускает) и не там, где просят именно -ra."""
    if "-ra" in question or not answer:
        return answer
    alts, pairs = split(answer, "|"), dict(_se_twins())
    for v in filter(morph.is_verb, re.findall(r"\((\w+)", question)):      # глагол из скобок может быть и не из карточек
        pairs.update(zip(morph.imperfect_subjunctive(v), morph.imperfect_subjunctive_se(v)))
    for a in list(alts):
        whole = question.split("→")[-1].replace("___", a) if "___" in question else a
        for w in re.findall(r"\w+", a):
            twin = pairs.get(w)
            if twin and re.search(rf"\b(?:que|si)\b[^.?!]*\b{w}\b", whole, re.I):
                extra = re.sub(rf"\b{w}\b", twin, a)
                if extra not in alts:
                    alts.append(extra)
    return " | ".join(alts)


def _allowed_before(number: int) -> list[str]:
    """Слова из allow прошлых тем с B1: их ученик уже видел с переводом."""
    out: dict[str, None] = {}
    for p in sorted((ROOT / "content/site/units").glob("[0-9][0-9]_*.yaml")):
        if 43 <= int(p.name[:2]) < number:
            for allow in _yaml_lists(p.read_text(encoding="utf-8"), "allow"):
                out.update(dict.fromkeys(w.lower() for w in allow))
    return [w for w in out if w]


def _verbs_before(number: int) -> frozenset[str]:
    """Глаголы, у которых была своя карточка в прошлых темах."""
    out: set[str] = set()
    for p in sorted((ROOT / "content/site/units").glob("[0-9][0-9]_*.yaml")):
        if int(p.name[:2]) < number:
            out.update(re.findall(r'^ +- "\S+ ([a-záéíóúüñ]+) \[', p.read_text(encoding="utf-8"), re.M))
    return frozenset(w for w in out if morph.is_verb(w))


def _yaml_lists(text: str, key: str) -> list[list[str]]:
    """Списки key уроков темы: и «allow: [a, b]», и длинный — по слову в строке. Весь YAML разбирать для этого долго."""
    out = []
    for m in re.finditer(rf"^    {key}:(?: \[(.*)\]|((?:\n      - .*)+))$", text, re.M):
        raw = m.group(1).split(",") if m.group(1) is not None else re.findall(r"^      - (.*)$", m.group(2), re.M)
        out.append([w.strip(" \"'") for w in raw])
    return out


def compile_draft(d: Draft, drafts: dict[int, Draft]) -> str:
    u = d.unit
    known_verbs = _verbs_before(int(u["number"]))
    recalls = [L for L in d.lessons if L.kind == "recall"]
    pool = recall_pool(u["number"], drafts, d.recall)
    # Обычно по 10 слов на урок; до 12, если иначе последние слова не попали бы ни в один урок.
    size = min(12, max(10, -(-len(pool) // max(1, len(recalls)))))
    left = len(pool) - size * len(recalls)
    pool = pool[:size * len(recalls)]      # не поместились — уступают слова последнего источника из @recall
    Draft.rnd(u["id"]).shuffle(pool)
    for k, L in enumerate(recalls):
        words = pool[k * size:(k + 1) * size]
        if len(words) < 5:
            sys.exit(f"{L.id}: для «Вспоминаем» не хватает слов ({len(words)})")
        d.train_recall(L, words)
        short = [re.split(r"[;,(]", w["ru"])[0].strip() for w in words]
        short = sorted(short, key=len)[:2]
        L.title = L.title or f"Вспоминаем · {short[0]} · {short[1]}"
    if left > 0:
        print(f"  слов прошлых тем вне «Вспоминаем»: {left} из {left + len(pool)} — нужно уроков: {-(-(left + len(pool)) // size)}")
    for L in d.lessons:
        if L.kind == "listen":
            d.train_listen(L)
    least = 180 if u["level"] == "B1" else 400
    longest = max((len(re.findall(r"\w+", b["reading"]["text"])) for L in d.lessons for b in L.blocks if isinstance(b, dict) and "reading" in b), default=0)
    if longest < least:
        print(f"  в теме нет текста от {least} слов: самый длинный — {longest}")
    out = [f"id: {u['id']}", f"number: {u['number']}", f"level: {u['level']}", f"title: {q(u['title'])}", "goals:"]
    out += [f"  - {q(g)}" for g in d.goals]
    out += ["", *(f"# {ln}" for ln in d.note.strip().split("\n") if ln), f"# Карта экранов: docs/site_slide_maps/{u['number']}_{u['id']}.md", "lessons:"]
    # Слово с переводом рядом (глоссарий, пример к карточке) остаётся разрешённым в следующих уроках темы,
    # а в тренировках «Вспоминаем» и «На слух» — и из прошлых тем B1
    met: list[str] = []
    verbs: list[str] = []   # формы глаголов из глоссария и из карточек-выражений (acercarse a → acércate, acerques)
    before = _allowed_before(int(u["number"]))
    for L in d.lessons:
        if L.quiz and any(isinstance(b, dict) and ("dialogue" in b or "reading" in b) for b in L.blocks):
            for it in L.quiz:
                it.setdefault("free", True)
        said = set(re.findall(r"[^\W\d_]+", json.dumps([L.blocks, L.quiz], ensure_ascii=False, default=str).lower()))
        carry = [w for w in met + (before if L.kind in ("recall", "listen", "quiz", "practice") else []) if w in said]
        for es in [*L.verbs, *(c.es for c in L.cards if " " in c.es)]:
            verbs += [f for f in _verb_forms(es, int(u["number"])) if f not in verbs]
        carry += [f for f in verbs if f in said and f not in carry]
        met += [w for w in L.extra.get("allow", []) if w not in met]
        if carry:
            L.extra["allow"] = list(dict.fromkeys([*L.extra.get("allow", []), *carry]))
        head = {"id": L.id, "kind": KIND.get(L.kind, L.kind)}
        if L.supplemental:
            head["supplemental"] = True
        head.update({"title": L.title, **({"goal": L.goal} if L.goal else {}), "version": 2})
        if L.kind in ("quiz", "final"):
            head["check"] = L.extra.get("check", ["soft"])[0]
        for k, v in L.extra.items():
            if k in ("forms", "allow", "unlocks"):
                head[k] = list(dict.fromkeys(v))
        if L.cards:
            head["vocab"] = [c.yaml(known_verbs) for c in L.cards]
        head["blocks"] = L.blocks
        if L.quiz:
            head["quiz"] = L.quiz
        asked = [re.sub(r"\W+", " ", it["q"]).strip().lower() for b in L.blocks for kind in ("choose", "write") if isinstance(b, dict) and kind in b
                 for it in b[kind]["items"] if it.get("q") and not it.get("say") and not it.get("lines")]
        cast = {str(ln).split(":")[0].strip() for b in L.blocks if isinstance(b, dict) for ln in (b.get("dialogue") or {}).get("lines") or []}
        for who in sorted(cast - set(CAST)):
            print(f"  {L.id}: у персонажа {who} нет голоса в site_audio.CAST")
        for twice in {a for a in asked if asked.count(a) > 1}:
            print(f"  {L.id}: вопрос повторяется — «{twice}»")
        out.append(emit([head], 2) + "\n")
    return "\n".join(out).rstrip() + "\n"


def write_skills(d: Draft):
    path = SITE / "skills.yaml"
    text = path.read_text(encoding="utf-8")
    mark = f"# Тема {d.unit['number']} — "
    text = re.sub(rf"\n{re.escape(mark)}[^\n]*\n(?:[^\n#][^\n]*\n)*", "\n", text).rstrip() + "\n"
    text = re.sub(r"\n{3,}", "\n\n", text)      # пустые строки, оставшиеся от вынутого блока
    taken = set(re.findall(r"^(\w+):", text, re.M))
    if clash := [t for t, *_ in d.skills if t in taken]:
        raise SystemExit(f"навыки уже есть в skills.yaml у другой темы: {', '.join(clash)} — выберите другие имена")
    # Навык вводит урок, где он впервые встретился в заданиях
    order = [L.id for L in d.lessons]
    used = {L.id: json.dumps([L.blocks, L.quiz], ensure_ascii=False, default=str) for L in d.lessons}
    first = {tag: next((x for x in order if re.search(rf'"skill": "{tag}"', used[x])), lesson) for tag, _, lesson in d.skills}
    d.skills = [(tag, title, min(lesson, first[tag], key=order.index)) for tag, title, lesson in d.skills]
    if d.skills:
        text += f"\n{mark}{d.unit['title']}\n" + "".join(f"{t}: {{title: {q(title)}, lesson: {d.unit['id']}/{lesson}}}\n" for t, title, lesson in d.skills)
    path.write_text(text, encoding="utf-8")


def write_coverage(d: Draft):
    """Какая запись справочника в каком уроке. План — таблица темы в docs/b1_vocab_map.md (b2_…); расхождение печатаем."""
    n, level = d.unit["number"], d.unit["level"].lower()
    section = re.search(rf"^## {n} .*?(?=^## |\Z)", (ROOT / "docs" / f"{level}_vocab_map.md").read_text(encoding="utf-8"), re.S | re.M)
    plan = {entry(x) for x in re.findall(r"^\| (Д?\d+) \|", section.group(0), re.M)} if section else set()
    got = {num: L.id for L in d.lessons for c in L.cards for num in c.nums} | dict(d.rules)
    ids = {L.id for L in d.lessons}
    for num, lesson in d.rules:
        if lesson not in ids:
            sys.exit(f"@rule: нет урока {lesson}")
    if plan - set(got):
        print("  НЕ ВВЕДЕНЫ записи справочника:", sorted(plan - set(got), key=order))
    if set(got) - plan:
        print("  записи не из плана темы:", sorted(set(got) - plan, key=order))
    path = ROOT / "docs" / f"{level}_vocab_coverage.json"
    data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    data[d.unit["id"]] = {str(k): got[k] for k in sorted(got, key=order)}
    path.write_text("{\n" + ",\n".join(f"  {q(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in data.items()) + "\n}\n", encoding="utf-8")


def main():
    path = Path(sys.argv[1])
    drafts = {}
    for p in sorted(path.parent.glob("[0-9][0-9]*.txt")):
        if int(p.name[:2]) <= int(path.name[:2]):
            x = Draft(p)
            drafts[x.unit["number"]] = x
    d = drafts[int(path.name[:2])]
    text = compile_draft(d, drafts)
    if "--dry" in sys.argv:
        print(text)
        return
    target = SITE / "units" / f"{d.unit['number']}_{d.unit['id']}.yaml"
    target.write_text(text, encoding="utf-8")
    write_skills(d)
    if d.unit["level"] in ("B1", "B2"):
        write_coverage(d)
    print(f"{target.relative_to(ROOT)}: уроков {len(d.lessons)}, слов {sum(len(L.cards) for L in d.lessons)}")


if __name__ == "__main__":
    main()
