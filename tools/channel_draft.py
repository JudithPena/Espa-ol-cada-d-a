"""Посты канала уровня B1: короткий черновик ↔ espanol/bonus_b1.json и проверка слов и грамматики.

    python tools/channel_draft.py put черновик.txt      # записать темы и посты из черновика в JSON
    python tools/channel_draft.py show 01.03 [02 …]     # показать пост (или всю тему) в виде черновика
    python tools/channel_draft.py check [01 02 …]       # проверить слова, повторы и полноту тем
    python tools/channel_draft.py cover                 # что из программы сайта ещё не встретилось
    python tools/channel_draft.py pictures [01 02 …]    # слова без рисунка: пост, имя файла, слово, перевод, пример

Черновик. Тема начинается строкой «=== номер | название | чему научитесь», пост — «--- 01.03 kind | Заголовок».
Дальше, пока не начнутся блоки, могут идти строки «skills: …» (навыки сайта из skills.yaml), «unlocks: …»
(грамматика, после которой понятны новые формы) и «allow: …». Слова: «+ el reencuentro :: пример — перевод».
Эмодзи, произношение, перевод и подсказка берутся с сайта; без «::» берётся и пример. Слово, которого на сайте
нет, пишется целиком: «+ 🧭 la brújula [бру́хула] — компас :: пример — перевод».

Блоки: абзац без метки — текст; @words [сколько слов в первой порции]; @h заголовок; @rule, @tip, @note, @culture,
@latam, @task — текст до следующей метки; @table [заголовок] и строки «а | б»; @conj глагол | перевод | шесть форм;
@ex [заголовок] и строки «es — ru»; @dlg [заголовок] | Имя f, Имя m и строки «Имя: es | ru»; @read [заголовок],
текст, строка «=>» и перевод; @q [заголовок] и строки «вопрос => ответ»; @list, @cando. У @dlg и @read
окончание h (@dlgh, @readh) прячет текст: сначала слушаем.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import yaml  # noqa: E402

if hasattr(yaml, "CSafeLoader"):   # уроки сайта большие: быстрый загрузчик экономит полминуты на каждой проверке
    yaml.safe_load = lambda stream: yaml.load(stream, Loader=yaml.CSafeLoader)

from espanol import morphology as morph  # noqa: E402
from espanol.course import load_course, parse_lesson, parse_vocab_line, Unit  # noqa: E402

DATA = ROOT / "espanol" / "bonus_b1.json"
SITE_FIRST, SITE_LAST = 43, 67   # темы B1 на сайте: тема канала n опирается на тему сайта 42 + n
VOICES = {**dict.fromkeys("Ana Irina Laura Marta Inés Olga Sofía Carmen Elena Paula Natalia Isabel Lola".split(), "f"),
          **dict.fromkeys("Diego Pablo Óscar Tom Mario Luis Sergio Emilio Andrés".split(), "m")}
TEXT_BLOCKS = {"h": "header", "rule": "rule", "tip": "tip", "note": "note", "culture": "culture",
               "latam": "latam", "task": "task"}
META = ("skills", "unlocks", "allow", "forms")


class DraftError(Exception):
    pass


# ---------------------------------------------------------------- слова сайта


def site_units(first: int = SITE_FIRST, last: int = SITE_LAST) -> list[dict]:
    out = []
    for path in sorted((ROOT / "content" / "site" / "units").glob("*.yaml")):
        number = int(path.name[:2])
        if first <= number <= last:
            out.append({**yaml.safe_load(path.read_text(encoding="utf-8")), "number": number})
    return out


def site_words() -> dict[str, dict]:
    """Слово → поля карточки сайта (и номер темы канала, в которой его ждём)."""
    out = {}
    for unit in site_units():
        for lesson in unit["lessons"]:
            for raw in lesson.get("vocab") or []:
                data = parse_vocab_line(raw, unit["id"]) if isinstance(raw, str) else dict(raw)
                out[data["es"].lower()] = {**data, "unit": unit["number"] - SITE_FIRST + 1}
    return out


def site_skills() -> dict[str, tuple[int, str]]:
    """Навык грамматики B1 → (тема канала, название). Словарные навыки покрывают сами слова."""
    lessons = {f"{u['id']}/{x['id']}": (u["number"] - SITE_FIRST + 1, x["kind"]) for u in site_units() for x in u["lessons"]}
    raw = yaml.safe_load((ROOT / "content" / "site" / "skills.yaml").read_text(encoding="utf-8"))
    return {tag: (lessons[s["lesson"]][0], s["title"]) for tag, s in raw.items()
            if s["lesson"] in lessons and lessons[s["lesson"]][1] != "vocab"}


# ---------------------------------------------------------------- черновик → JSON


def parse_word(line: str, where: str, site: dict[str, dict]) -> dict:
    head = line.split(" :: ", 1)[0]
    if " — " in head:
        data = parse_vocab_line(line, where)
    else:
        es = re.sub(r"\s*\{.*\}\s*$", "", head).strip()
        if es.lower() not in site:
            raise DraftError(f"{where}: слова «{es}» нет среди слов B1 сайта — напишите карточку целиком")
        data = {k: v for k, v in site[es.lower()].items() if k != "unit"}
        if options := re.search(r"\{.*\}\s*$", head):
            data.update(yaml.safe_load(options.group()))
        if " :: " in line:
            data["ex"] = line.split(" :: ", 1)[1].strip()
    data["example"] = data.pop("ex", None) or data.get("example")
    if not data["example"] or " — " not in data["example"]:
        raise DraftError(f"{where}: у слова «{data['es']}» нет примера с переводом")
    order = ("emoji", "es", "pron", "ru", "example", "note", "forms", "pos", "pl")
    return {k: data[k] for k in order if data.get(k)}


def _pairs(lines: list[str], sep: str, where: str) -> list[str]:
    for line in lines:
        if sep not in line:
            raise DraftError(f"{where}: в строке нет «{sep.strip()}»: {line[:80]}")
    return lines


def parse_block(tag: str, arg: str, body: list[str], where: str):
    hidden = {"hidden": True} if tag in ("dlgh", "readh") else {}
    text = "\n".join(body).strip()
    lines = [line.strip() for line in body if line.strip()]
    title = {"title": arg} if arg else {}
    if tag in TEXT_BLOCKS:
        value = "\n".join(x for x in (arg, text) if x)
        if not value:
            raise DraftError(f"{where}: пустой блок @{tag}")
        return {TEXT_BLOCKS[tag]: value}
    if tag == "table":
        rows = [[cell.strip() for cell in line.split(" | ")] for line in lines]
        if len({len(r) for r in rows}) != 1:
            raise DraftError(f"{where}: в таблице строки разной длины: {rows}")
        return {"table": {**title, "rows": rows}}
    if tag == "conj":
        verb, ru, forms = (x.strip() for x in arg.split("|"))
        forms = [f.strip() for f in forms.split(",")]
        if len(forms) != 6:
            raise DraftError(f"{where}: у {verb} должно быть шесть форм: {forms}")
        return {"conjugation": {"verb": verb, "ru": ru, "forms": forms}}
    if tag == "ex":
        return {"examples": {**title, "items": _pairs(lines, " — ", where)}}
    if tag in ("dlg", "dlgh"):
        name, _, voices = arg.partition("|")
        extra = dict(x.split() for x in voices.split(",")) if voices.strip() else {}
        speakers = dict.fromkeys(line.split(":", 1)[0].strip() for line in _pairs(lines, " | ", where))
        missing = [s for s in speakers if s not in extra and s not in VOICES]
        if missing:
            raise DraftError(f"{where}: укажите голос: @{tag} заголовок | {missing[0]} f")
        return {"dialogue": {**({"title": name.strip()} if name.strip() else {}), **hidden,
                             "voices": {s: extra.get(s) or VOICES[s] for s in speakers}, "lines": lines}}
    if tag in ("read", "readh"):
        es, found, ru = text.partition("\n=>\n")
        if not found:
            raise DraftError(f"{where}: в тексте для чтения нет строки «=>» перед переводом")
        es, ru = ("\n\n".join(p.strip() for p in x.strip().split("\n") if p.strip()) for x in (es, ru))
        if es.count("\n\n") != ru.count("\n\n"):
            raise DraftError(f"{where}: абзацев в тексте {es.count(chr(10)) // 2 + 1}, а в переводе {ru.count(chr(10)) // 2 + 1}")
        return {"reading": {**title, "text": es, "translation": ru, **hidden}}
    if tag == "q":
        return {"exercise": {**title, "items": _pairs(lines, " => ", where)}}
    if tag in ("list", "cando"):
        return {tag: lines}
    raise DraftError(f"{where}: неизвестный блок @{tag}")


def parse_draft(text: str) -> list[dict]:
    site = site_words()
    modules: list[dict] = []
    module = post = None
    blocks: list[tuple[str, str, list[str]]] = []

    def close():
        if post is None:
            return
        for tag, arg, body in blocks:
            where = f"{post['id']} @{tag}"
            if tag == "words":
                if arg:
                    post["split"] = int(arg)
                if {"words": True} in post["blocks"] and "split" not in post:
                    raise DraftError(f"{where}: слова идут дважды — у первого @words укажите, сколько слов показать")
                post["blocks"].append({"words": True})
            elif tag == "p":
                for paragraph in re.split(r"\n\s*\n", "\n".join(body).strip()):
                    if not paragraph.strip():
                        continue
                    if post["blocks"] and isinstance(post["blocks"][-1], str):
                        post["blocks"][-1] += "\n\n" + paragraph.strip()
                    else:
                        post["blocks"].append(paragraph.strip())
            else:
                post["blocks"].append(parse_block(tag, arg, body, where))
        if bool(post["vocab"]) != ({"words": True} in post["blocks"]):
            raise DraftError(f"{post['id']}: слова есть, а блока @words нет (или наоборот)")
        parse_lesson(post, Unit("b1", 0, "B1", "", []), post["id"])   # структура, понятная движку
        blocks.clear()

    for n, raw in enumerate(text.splitlines(), 1):
        line = raw.rstrip()
        if line.startswith("=== "):
            close()
            post = None
            number, name, goal = (x.strip() for x in line[4:].split("|", 2))
            module = {"n": int(number), "name": name, "level": "B1", "goal": goal, "posts": []}
            modules.append(module)
        elif line.startswith("--- "):
            close()
            head, _, title = line[4:].partition("|")
            code, kind = head.split()
            if module is None or int(code.split(".")[0]) != module["n"]:
                module = {"n": int(code.split(".")[0]), "posts": []}
                modules.append(module)
            post = {"id": code, "kind": kind, "title": title.strip(), "audio": True, "vocab": [], "blocks": []}
            module["posts"].append(post)
        elif post is None:
            if line.strip():
                raise DraftError(f"строка {n}: текст до первого поста: {line[:60]}")
        elif not blocks and (m := re.match(rf"({'|'.join(META)}):\s*(.+)", line)):
            post[m.group(1)] = re.split(r"[,\s]+", m.group(2).strip())
        elif line.startswith("+ ") and not any(tag not in ("words",) for tag, _, _ in blocks):
            post["vocab"].append(parse_word(line[2:].strip(), post["id"], site))
        elif m := re.match(r"@(\w+)\s*(.*)$", line):
            blocks.append((m.group(1), m.group(2).strip(), []))
        else:
            if not blocks or blocks[-1][0] in ("words", "h", "conj"):
                blocks.append(("p", "", []))
            blocks[-1][2].append(line)
    close()
    return modules


# ---------------------------------------------------------------- JSON → черновик


def dump(post: dict, site: dict[str, dict]) -> str:
    out = [f"--- {post['id']} {post['kind']} | {post['title']}"]
    out += [f"{k}: {', '.join(post[k])}" for k in META if post.get(k)]
    for w in post["vocab"]:
        known = site.get(w["es"].lower())
        if known and all((known.get(k) or "") == (w.get(k) or "") for k in ("emoji", "pron", "ru", "note")):
            out.append(f"+ {w['es']} :: {w['example']}")
        else:
            note = f" {json.dumps({'note': w['note']}, ensure_ascii=False)}" if w.get("note") else ""
            out.append(f"+ {w['emoji']} {w['es']} [{w['pron']}] — {w['ru']}{note} :: {w['example']}")
    names, split, glue = {v: k for k, v in TEXT_BLOCKS.items()}, post.get("split"), False
    for block in post["blocks"]:
        if isinstance(block, str):
            out += ([] if not glue else ["@p"]) + [block]
            glue = False
            continue
        key, value = next(iter(block.items()))
        glue = key not in ("words", "header", "conjugation")
        if key == "words":
            out.append(f"@words {split}" if split else "@words")
            split = None
        elif key in names:
            out.append(f"@{names[key]} {value}")
        elif key == "table":
            out += [f"@table {value.get('title', '')}".rstrip(), *(" | ".join(r) for r in value["rows"])]
        elif key == "conjugation":
            out.append(f"@conj {value['verb']} | {value['ru']} | {', '.join(value['forms'])}")
        elif key == "examples":
            out += [f"@ex {value.get('title', '')}".rstrip(), *value["items"]]
        elif key == "dialogue":
            extra = ", ".join(f"{k} {v}" for k, v in value["voices"].items() if VOICES.get(k) != v)
            out += [f"@dlg{'h' if value.get('hidden') else ''} {value.get('title', '')}{' | ' + extra if extra else ''}".rstrip(),
                    *value["lines"]]
        elif key == "reading":
            out += [f"@read{'h' if value.get('hidden') else ''} {value.get('title', '')}".rstrip(),
                    value["text"].replace("\n\n", "\n"), "=>", value["translation"].replace("\n\n", "\n")]
        elif key == "exercise":
            out += [f"@q {value.get('title', '')}".rstrip(), *value["items"]]
        else:
            out += [f"@{key}", *value]
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------- файл


def load() -> list[dict]:
    return json.loads(DATA.read_text(encoding="utf-8")) if DATA.exists() else []


def save(modules: list[dict]) -> None:
    DATA.write_text(json.dumps(modules, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def merge(modules: list[dict], new: list[dict]) -> list[str]:
    done = []
    for module in new:
        old = next((m for m in modules if m["n"] == module["n"]), None)
        if old is None:
            if "name" not in module:
                raise DraftError(f"темы {module['n']} ещё нет: начните черновик строкой «=== {module['n']} | …»")
            old = {**module, "posts": []}
            modules.append(old)
        old.update({k: v for k, v in module.items() if k != "posts"})
        for post in module["posts"]:
            place = next((i for i, p in enumerate(old["posts"]) if p["id"] == post["id"]), None)
            if place is None:
                old["posts"].append(post)
            else:
                old["posts"][place] = post
            done.append(post["id"])
        old["posts"].sort(key=lambda p: p["id"])
    modules.sort(key=lambda m: m["n"])
    return done


# ---------------------------------------------------------------- проверка


def lexicon(modules: list[dict]):
    """Словарь: A0–A2 сайта, все прежние посты канала и посты B1 по порядку."""
    from espanol import bonus_compact as bonus
    from espanol.lexicon import Lexicon

    site, channel = load_course(ROOT / "content" / "site"), load_course(ROOT / "content")
    before = [x for x in site.lessons if x.unit.number < SITE_FIRST] + channel.lessons
    before += [x for x in bonus.ExtraLessons(channel).lessons if not x.id.startswith("b1/")]
    lessons = []
    for module in modules:
        unit = Unit(f"b1{module['n']}", module["n"], "B1", module["name"], [module["goal"]])
        glossed: set[str] = set()
        for post in module["posts"]:
            lesson = parse_lesson(post, unit, post["id"])
            lesson.id = post["id"]
            # Незнакомые обороты переводит 💡 — до конца темы они уже понятны
            hints = " ".join(b.data for b in lesson.blocks if b.type in ("tip", "note", "culture", "latam"))
            glossed |= forms_of(re.findall(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+", " ".join(re.findall(r"_([^_]+)_", hints))))
            lesson.allow = [*lesson.allow, *glossed]
            unit.lessons.append(lesson)
            lessons.append(lesson)
    site.names.update(channel.names)
    site.meta_words |= channel.meta_words
    site.lessons = before + lessons
    for index, lesson in enumerate(site.lessons):
        lesson.index = index
    return Lexicon(site), lessons


def verb_forms(inf: str) -> set[str]:
    inf = inf[:-2] if inf.endswith("se") else inf
    info = morph.verb_info(inf)
    return {inf, inf + "se", morph.gerund(inf, info), morph.participle(inf, info), *morph.present(inf, info),
            *morph.preterite(inf, info), *morph.imperfect(inf), *morph.imperative(inf, info)}


def forms_of(words: list[str]) -> set[str]:
    """Слово из подсказки 💡 и его обычные формы: aplicación → aplicaciones, calvo → calva, prometer → prometido."""
    out = set()
    for word in {w.lower() for w in words}:
        out |= {word, word + "s", morph.plural(word)}
        if word.endswith("o"):
            out |= {word[:-1] + end for end in ("a", "os", "as")}
        if len(word) > 3 and morph.is_verb(word[:-2] if word.endswith("se") else word):
            try:
                out |= verb_forms(word)
            except Exception:   # noqa: BLE001 — слово только похоже на глагол
                pass
    return out


def familiar(lessons) -> set[str]:
    """Слова без карточки, которые читатель уже не раз встречал в постах канала (preguntar, acercarse…)."""
    seen: dict[str, set[str]] = {}
    for lesson in lessons:
        for block in lesson.blocks:
            d = block.data
            texts = ([es for _, es, _ in d["lines"]] if block.type == "dialogue" else [d["text"]] if block.type == "reading"
                     else [x.es for x in d["items"]] if block.type == "examples" else [])
            for word in re.findall(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+", " ".join(texts)):
                seen.setdefault(word.lower(), set()).add(lesson.id)
    out = {w for w, ids in seen.items() if len(ids) >= 4}
    for inf in VERBS_SEEN | {w for w in seen if len(w) > 3 and morph.is_verb(w)}:
        try:
            forms = verb_forms(inf)
        except Exception:   # noqa: BLE001 — слово только похоже на глагол
            continue
        if len(set().union(*(seen.get(f, set()) for f in forms))) >= 4:
            out |= forms
    return out


VERBS_SEEN = {"preguntar", "acercar", "prometer", "desaparecer", "reconocer", "caber"}


def is_name(word: str, text: str) -> bool:
    """Имя собственное: с большой буквы не в начале предложения."""
    return word[:1].isupper() and bool(re.search(rf"[a-záéíóúüñ,;)] {re.escape(word)}\b", text))


def check(modules: list[dict], wanted: set[int]) -> list[str]:
    from espanol.lexicon import lesson_texts

    out, seen, site, skills = [], {}, site_words(), site_skills()
    lex, lessons = lexicon(modules)
    often = familiar(lex.course.lessons[:-len(lessons)])
    names: dict[str, str] = {}
    for lesson in lessons:
        module = lesson.unit.number
        for item in lesson.vocab:
            if item.key in seen:
                out.append(f"{lesson.id}: слово «{item.es}» уже было в {seen[item.key]}")
            seen.setdefault(item.key, lesson.id)
            if item.key in site and site[item.key]["unit"] != module and module in wanted:
                out.append(f"{lesson.id}: «{item.es}» — слово темы {site[item.key]['unit']}")
        if module not in wanted:
            continue
        if len(lesson.vocab) > 8:
            out.append(f"{lesson.id}: новых слов {len(lesson.vocab)}, а нужно не больше 8")
        texts = lesson_texts(lesson)
        everything = " ".join(t for _, t in texts)
        unknown: dict[str, str] = {}
        for where, text in texts:
            for word in lex.unknown_words(text, lesson):
                if is_name(word, everything):
                    names.setdefault(word, lesson.id)
                elif word.lower() not in often and not lex.is_known(word.lower(), lesson):
                    unknown.setdefault(word.lower(), re.sub(r"\s+", " ", text)[max(0, text.find(word) - 30):][:70])
        for word, where in unknown.items():
            later = lex.first_seen.get(word)
            hint = f" (вводится в {later.id})" if later else ""
            out.append(f"{lesson.id}: незнакомое «{word}»{hint} — …{where}…")
    posts = {p["id"]: p for m in modules for p in m["posts"]}
    for n in sorted(wanted):
        ids = [i for i in posts if int(i.split(".")[0]) == n]
        if [int(i.split(".")[1]) for i in ids] != list(range(1, len(ids) + 1)):
            out.append(f"тема {n}: номера постов идут не подряд: {ids}")
        words = {w["es"].lower() for i in ids for w in posts[i]["vocab"]}
        # слово, которое канал уже ввёл в A2, второй раз не вводим
        missing = [w for w, d in site.items() if d["unit"] == n and w not in words and w not in EARLIER]
        if missing:
            out.append(f"тема {n}: нет слов сайта ({len(missing)}): {'; '.join(missing)}")
        told = {s for i in ids for s in posts[i].get("skills", [])}
        lost = [f"{s} — {title}" for s, (unit, title) in skills.items() if unit == n and s not in told]
        if lost:
            out.append(f"тема {n}: не объяснена грамматика: {'; '.join(lost)}")
        if odd := told - set(skills):
            out.append(f"тема {n}: нет таких навыков: {', '.join(sorted(odd))}")
    if names:
        print("Имена и названия:", ", ".join(sorted(names)))
    return out


EARLIER = {"señalar", "la rebanada", "el capítulo"}   # введены в A2 канала


def pictures(modules: list[dict], wanted: set[int]) -> None:
    from espanol import cards

    for module in modules:
        for post in module["posts"] if module["n"] in wanted else ():
            for w in post["vocab"]:
                if not cards.picture(w["es"], w["ru"]):
                    name = cards._ascii_slug(w["es"].lower().replace("ñ", "ny"))
                    print(post["id"], f"{name}.png", w["es"], w["ru"], w["example"], sep="\t")


def main(args: list[str]) -> int:
    if not args or args[0] not in ("put", "show", "check", "cover", "pictures"):
        print(__doc__)
        return 1
    command, rest, modules = args[0], args[1:], load()
    if command == "put":
        try:
            new = [m for path in rest for m in parse_draft(Path(path).read_text(encoding="utf-8"))]
            done = merge(modules, new)
        except DraftError as problem:
            print(f"❌ {problem}")
            return 1
        save(modules)
        print(f"✅ записано постов: {len(done)} ({', '.join(done)}); всего {sum(len(m['posts']) for m in modules)}")
        return 0
    if command == "show":
        site = site_words()
        for module in modules:
            for post in module["posts"]:
                if post["id"] in rest or f"{module['n']:02}" in rest:
                    print(dump(post, site))
        return 0
    wanted = {int(x) for x in rest} or {m["n"] for m in modules}
    if command == "pictures":
        pictures(modules, wanted)
        return 0
    if command == "cover":
        wanted = set(range(1, SITE_LAST - SITE_FIRST + 2))
    found = check(modules, wanted)
    if command == "cover":
        found = [x for x in found if x.startswith("тема")]
    print("\n".join(found) or "✅ слова, повторы и программа в порядке")
    return 1 if found else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
