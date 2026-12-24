#!/usr/bin/env python3
"""Связывает новые записи ElevenLabs (content/audio/voces/УРОВЕНЬ) с уроками сайта: пишет site.json каждого уровня.

  python tools/voice_site.py

Запись звучит только там, где её говорит тот же персонаж (или тот же чтец текста); слова урока и примеры к ним читает диктор
(слово без записи диктора берёт готовую реплику персонажа). Записи автора из других папок
content/audio главнее: их ключи пропускаем. Запускать после новых записей и после правки реплик или голосов CAST.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "tools")]

from espanol.course import load_course  # noqa: E402
from espanol.site import site_data  # noqa: E402
from espanol.wordcards import load_cards  # noqa: E402
from voice_script import clean, role, sound, spoken  # noqa: E402

AUDIO = ROOT / "content/audio"
NEW = AUDIO / "voces"


def lines(lesson: dict):
    """Реплики урока: (имя, голос сайта, текст, звучит ли строка и без имени персонажа)."""
    for b in lesson["blocks"]:
        if b["t"] == "dialogue":
            yield from ((x[0], b["cast"][x[0]]["v"], clean(x[3]), True) for x in b["lines"])
        elif b["t"] == "chat":
            yield from ((b["who"], b["cast"][b["who"]]["v"], clean(x[3]), False) for x in [i["line"] for i in b["items"]] + b["end"])
        elif b["t"] == "choose":
            for it in b["items"]:
                yield from ((x[0], it["cast"][x[0]]["v"], clean(x[3]), False) for x in it.get("lines") or [])


def main() -> int:
    lessons = site_data(load_course(str(ROOT / "content/site")), load_cards(str(ROOT / "content")), include_library=False)["lessons"]
    own: dict[str, set] = {}
    for index in AUDIO.glob("*/*/site.json"):
        if index.parent.parent != NEW:
            for lesson_id, keys in json.loads(index.read_text(encoding="utf-8")).items():
                own.setdefault(lesson_id, set()).update(keys)
    clips, anyone, texts, used = {}, {}, {}, set()
    for index in sorted(NEW.glob("*/clips.json")):
        for c in json.loads(index.read_text(encoding="utf-8")):
            where = index.parent.name, "clips/" + c["file"]
            clips.setdefault((c["voice"], sound(c["text"])), where)
            anyone.setdefault(sound(c["text"]), where)
            for text in c["site"]:
                texts.setdefault(clean(text), where)
    out: dict[str, dict] = {d.name: {} for d in sorted(NEW.iterdir()) if d.is_dir()}
    for L in lessons:
        keys: dict[str, tuple] = {}
        for name, voice, text, alone in lines(L):
            if clip := clips.get((role(name, L["unit"]), sound(spoken(text)))):
                keys.setdefault(f"@{voice}|{text}", clip)
                if alone:
                    keys.setdefault(text, clip)
        for b in L["blocks"]:
            if b["t"] == "reading" and (clip := texts.get(clean(b.get("say")))):
                keys[clean(b["say"])] = clip
        for w in L["words"]:    # слово при изучении читает диктор
            say = sound(spoken(clean(w.get("say"))))
            # диктор не читал — берём реплику персонажа: сначала из этого же урока
            here = next((c for k, c in keys.items() if sound(spoken(k.split("|")[-1])) == say), None)
            if clip := clips.get(("d1", say)) or clips.get(("d2", say)) or here or anyone.get(say):
                keys.setdefault(clean(w["say"]), clip)
            for example, *_ in w.get("ex") or []:
                say = sound(spoken(clean(example)))
                if clip := clips.get(("d1", say)) or clips.get(("d2", say)):
                    keys.setdefault(clean(example), clip)
        for key, (level, file) in keys.items():
            if key not in own.get(L["id"], ()):
                out[level].setdefault(L["id"], {})[key] = file
                used.add((level, file))
    for level, index in out.items():
        (NEW / level / "site.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(level, "уроков:", len(index), "· связей:", sum(map(len, index.values())))
    idle = {(lv, "clips/" + f.name) for lv in out for f in (NEW / lv / "clips").glob("*.mp3")} - used
    print("записей без места:", len(idle), *sorted(f for _, f in idle)[:10])
    return 1 if idle else 0


if __name__ == "__main__":
    raise SystemExit(main())
