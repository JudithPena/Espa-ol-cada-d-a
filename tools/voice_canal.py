#!/usr/bin/env python3
"""Собирает задания для озвучки постов канала в Fish Audio (docs/voice/canal).

python tools/voice_canal.py 149,151-181 55-87 [--first 6600] [--next 7900]

Берёт уроки с аудио, у которых ещё нет своей записи (content/audio/<урок>/telegram.json), по порядку аргументов.
Урок целиком попадает в один файл. Цена у Fish — 1 кредит за байт UTF-8, пустые строки тоже считаются.
index.json: порция → голос и фразы; каждую фразу потом ищем по голосу и тексту. Не пересобирайте посреди записи:
номера порций сдвинутся.
"""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
OUT = ROOT / "docs/voice/canal"
LIMIT = 490                      # байт в одной генерации: на бесплатном тарифе не больше 500
MALE = {("ciudad/lectura", "a2")}   # рассказ от лица мужчины, а в посте роль f1
MALE_LINES = {"Soy de Ucrania. Soy ucraniano.", "Soy cubano.", "¿Cómo estás? Estoy cansado.",
              "Estoy cansado porque trabajo mucho."}   # мужчина говорит о себе
VOICES = {"f1": ("A", "Alba", "женский"), "m1": ("B", "Javier", "мужской"),
          "f2": ("C", "второй женский", "женский, не Alba")}


def size(phrases: list[str]) -> int:
    return len("\n\n".join(phrases).encode())


def lines(lesson_id: str, media_id: str, role: str, text: str) -> list[tuple[str, str]]:
    """Абзацы — отдельными фразами; слову без знака в конце ставим точку, чтобы диктор закончил фразу."""
    role = "m1" if (lesson_id, media_id) in MALE or text.strip() in MALE_LINES else role
    parts = [" ".join(p.split()) for p in text.split("\n\n") if p.strip()]
    return [(role, p if p[-1] in ".?!…" else p + ".") for p in parts]


def lessons(refs: list[str]) -> list[dict]:
    from espanol.__main__ import build, make_publisher
    from espanol.config import load_settings
    from espanol.rich import RichMessage

    settings = load_settings()
    course, _, renderer = build(settings)
    publisher = make_publisher(settings, course, renderer, need_api=False)
    numbers = [n for ref in refs for part in ref.split(",") for a, _, b in [part.partition("-")]
               for n in range(int(a), int(b or a) + 1)]
    by_number = {x.number: x for x in publisher.lessons}
    out = []
    for n in numbers:
        lesson = by_number[n]
        if (ROOT / "content/audio" / lesson.id / "telegram.json").is_file():
            continue
        found = [line for message in publisher.render(lesson) if isinstance(message, RichMessage)
                 for m in message.media if m.kind == "audio"
                 for role, text in m.segments for line in lines(lesson.id, m.id, role, text)]
        if found:
            out.append({"number": n, "lines": list(dict.fromkeys(found))})
    return out


def portions(group: list[dict]) -> list[dict]:
    """Порции одного файла: у каждой один голос, порядок — по первому уроку."""
    done, seen = [], set()
    for role in VOICES:
        phrases, first = [], 0
        for lesson in group:
            for r, text in lesson["lines"]:
                if r != role or (r, text) in seen:
                    continue
                seen.add((r, text))
                if phrases and size([*phrases, text]) > LIMIT:
                    done.append({"role": role, "first": first, "phrases": phrases})
                    phrases = []
                first = first if phrases else lesson["number"]
                phrases.append(text)
        if phrases:
            done.append({"role": role, "first": first, "phrases": phrases})
    return sorted(done, key=lambda p: (p["first"], list(VOICES).index(p["role"])))


def split(items: list[dict], first: int, following: int) -> list[list[dict]]:
    files = [[]]
    for lesson in items:
        limit = first if len(files) == 1 else following
        if files[-1] and sum(size(p["phrases"]) for p in portions([*files[-1], lesson])) > limit:
            files.append([])
        files[-1].append(lesson)
    return files


def spans(numbers: list[int]) -> str:
    out: list[list[int]] = []
    for n in numbers:
        if out and out[-1][1] == n - 1:
            out[-1][1] = n
        else:
            out.append([n, n])
    return ", ".join(str(a) if a == b else f"{a}–{b}" for a, b in out)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("lessons", nargs="+")
    parser.add_argument("--first", type=int, default=6600)
    parser.add_argument("--next", type=int, default=7900)
    args = parser.parse_args()
    head = (OUT / "instruccion.txt").read_text(encoding="utf-8").strip()
    index, number = [], 0
    for old in OUT.glob("Fish-*.txt"):
        old.unlink()
    for k, group in enumerate(split(lessons(args.lessons), args.first, args.next), 1):
        blocks, start, total = [], number + 1, 0
        for p in portions(group):
            number += 1
            cost = size(p["phrases"])
            total += cost
            letter, name, kind = VOICES[p["role"]]
            blocks.append(f"===== ПОРЦИЯ {number:02d} · файл fish-{number:02d}.mp3 · голос {letter}: {name} ({kind}) · "
                          f"{cost} кредитов, фраз: {len(p['phrases'])} =====\n\n" + "\n\n".join(p["phrases"]))
            index.append({"n": number, "file": k, "role": p["role"], "cost": cost, "phrases": p["phrases"]})
        name = OUT / f"Fish-{k:02d}.txt"
        about = (f"Уроки канала: {spans([x['number'] for x in group])}. Порции {start:02d}–{number:02d}, "
                 f"всего {total} кредитов, если каждый голос стоит 1 кредит за байт.")
        name.write_text("\n\n".join([head.replace("{ПЕРВАЯ}", f"{start:02d}").replace("{О ФАЙЛЕ}", about), *blocks]) + "\n",
                        encoding="utf-8")
        print(name.name, about)
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
