#!/usr/bin/env python3
"""Собирает задания для озвучки постов канала в Fish Audio (docs/voice/canal).

python tools/voice_canal.py 149,151-181 55-87 --first 6300 --next 7900
python tools/voice_canal.py 182-400 --dir a2 --start 45 --first 7950 --next 7950

Берёт уроки с аудио, у которых ещё нет своей записи (content/audio/<урок>/telegram.json), по порядку аргументов.
Урок целиком попадает в один файл. Цена у Fish — 1 кредит за байт UTF-8, пустые строки тоже считаются.
index.json: cast — урок → роль → голос, portions — порция → голос и фразы (фразу ищем по голосу и тексту). Не пересобирайте посреди записи:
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
MALE = {("ciudad/lectura", "a2"), ("a2/12_12", "a3"), ("a2/18_07", "a3")}   # рассказ от лица мужчины, а в посте роль f1
MALE_LINES = {"Soy de Ucrania. Soy ucraniano.", "Soy cubano.", "¿Cómo estás? Estoy cansado.",
              "Estoy cansado porque trabajo mucho.", "De niño viví en un pueblo.",
              "Estoy tumbado en el sofá porque he limpiado todo.", "Cuando era pequeño, vivía en un pueblo.",
              "Era un niño feliz.", "Era un niño muy travieso.", "En general, era un niño muy tranquilo.",
              "De pequeño quería tener una mascota.", "De pequeño me gustaban los dibujos de un león.",
              "De pequeño dibujaba osos.", "De niño solía jugar en el parque.",
              "De niño me gustaban las películas de acción."}   # мужчина говорит о себе
VOICES = {"A": "Alba (женский)", "B": "Javier (мужской)", "C": "Voz Femenina Español, автор Carla Santos (женский)",
          "D": "voz de locutor k, автор Ferrnanfloo (мужской)", "E": "jesus narrador, автор curso.excel787 (мужской)",
          "F": "Colombiana IA, автор Nathaniel Marte (женский)"}
SECOND = {"m2": "m1", "f3": "f1"}   # ещё один голос того же пола: следующий за голосом основной роли
CAST = {"f1": "AC", "m1": "BDE", "f2": "F"}   # голоса роли чередуются от урока к уроку; внутри урока голос один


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
    out, turn = [], dict.fromkeys(CAST, 0)
    for n in numbers:
        lesson = by_number[n]
        if (ROOT / "content/audio" / lesson.id / "telegram.json").is_file():
            continue
        found = [line for message in publisher.render(lesson) if isinstance(message, RichMessage)
                 for m in message.media if m.kind == "audio"
                 for role, text in m.segments for line in lines(lesson.id, m.id, role, text)]
        cast = {}
        for role in sorted({SECOND.get(role, role) for role, _ in found}):
            cast[role] = CAST[role][turn[role] % len(CAST[role])]
            turn[role] += 1
        for role, main_role in SECOND.items():
            if any(r == role for r, _ in found):
                pool = CAST[main_role]
                cast[role] = pool[(pool.index(cast[main_role]) + 1) % len(pool)]
        if found:
            out.append({"number": n, "id": lesson.id, "cast": cast,
                        "lines": list(dict.fromkeys((cast[role], text) for role, text in found))})
    return out


def portions(group: list[dict]) -> list[dict]:
    """Порции одного файла: у каждой один голос, порядок — по первому уроку."""
    done, seen = [], set()
    for voice in VOICES:
        phrases, first = [], 0
        for lesson in group:
            for v, text in lesson["lines"]:
                if v != voice or (v, text) in seen:
                    continue
                seen.add((v, text))
                if phrases and size([*phrases, text]) > LIMIT:
                    done.append({"voice": voice, "first": first, "phrases": phrases})
                    phrases = []
                first = first if phrases else lesson["number"]
                phrases.append(text)
        if phrases:
            done.append({"voice": voice, "first": first, "phrases": phrases})
    return sorted(done, key=lambda p: (p["first"], p["voice"]))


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
    parser.add_argument("--first", type=int, default=6300)
    parser.add_argument("--next", type=int, default=7900)
    parser.add_argument("--dir", default="", help="подпапка docs/voice/canal со своей instruccion.txt")
    parser.add_argument("--start", type=int, default=1, help="номер первой порции")
    args = parser.parse_args()
    out = OUT / args.dir
    head = (out / "instruccion.txt").read_text(encoding="utf-8").strip()
    index, cast, number = [], {}, args.start - 1
    digits, prefix = (3, f"Fish-{args.dir.upper()}") if args.dir else (2, "Fish")
    for old in out.glob("Fish-*.txt"):
        old.unlink()
    for k, group in enumerate(split(lessons(args.lessons), args.first, args.next), 1):
        blocks, start, total = [], number + 1, 0
        cast.update({x["id"]: x["cast"] for x in group})
        for p in portions(group):
            number += 1
            cost = size(p["phrases"])
            total += cost
            blocks.append(f"===== ПОРЦИЯ {number:0{digits}d} · файл fish-{number:0{digits}d}.mp3 · голос {p['voice']}: {VOICES[p['voice']]} · "
                          f"{cost} кредитов, фраз: {len(p['phrases'])} =====\n\n" + "\n\n".join(p["phrases"]))
            index.append({"n": number, "file": k, "voice": p["voice"], "cost": cost, "phrases": p["phrases"]})
        name = out / f"{prefix}-{k:02d}.txt"
        about = (f"Уроки канала: {spans([x['number'] for x in group])}. Порции {start:0{digits}d}–{number:0{digits}d}, "
                 f"всего {total} кредитов.")
        name.write_text("\n\n".join([head.replace("{О ФАЙЛЕ}", about).replace("{ВСЕГО}", str(total)), *blocks]) + "\n",
                        encoding="utf-8")
        print(name.name, about)
    (out / "index.json").write_text(json.dumps({"cast": cast, "portions": index}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
