#!/usr/bin/env python3
"""Кладёт проверенные записи слов, примеров и фраз заданий из папки voice_cut.py в content/audio/voces: уровень — по первому уроку, где есть фраза.

  python tools/voice_add.py ПАПКА [фраза, которую пропустить …]

После этого запустите tools/voice_site.py, он свяжет записи с уроками.
"""
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "tools")]

from espanol.course import load_course  # noqa: E402
from espanol.site import site_data  # noqa: E402
from espanol.site_audio import audio_texts  # noqa: E402
from espanol.wordcards import load_cards  # noqa: E402
from voice_script import clean, sound, spoken  # noqa: E402

NEW = ROOT / "content/audio/voces"


def main() -> None:
    source, skip = Path(sys.argv[1]), {sound(t) for t in sys.argv[2:]}
    voices = json.loads((ROOT / "docs/voice/voces.json").read_text(encoding="utf-8"))["voices"]
    voices = {v["voice_id"]: k for k, v in voices.items()}
    lessons = site_data(load_course(str(ROOT / "content/site")), load_cards(str(ROOT / "content")), include_library=False)["lessons"]
    where: dict[str, tuple] = {}
    for lesson in lessons:
        for w in lesson["words"]:
            for text in [w.get("say")] + [e[0] for e in w.get("ex") or []]:
                where.setdefault(sound(spoken(clean(text))), (lesson["level"].lower(), clean(text)))
    for lesson in lessons:    # фразы заданий — после слов и примеров: запись хранится там, где фраза встретилась раньше
        for text in audio_texts({"lessons": [lesson]}):
            if not text.startswith("@"):
                where.setdefault(sound(spoken(text)), (lesson["level"].lower(), text))
    new: dict[str, list] = {}
    for c in json.loads((source / "clips.json").read_text(encoding="utf-8")):
        key = sound(c["text"])
        if key in skip:
            continue
        if key not in where:
            raise SystemExit(f"нет такой фразы в уроках: {c['text']}")
        level, text = where[key]
        shutil.copy(source / c["file"], NEW / level / "clips" / c["file"])
        new.setdefault(level, []).append({"voice": voices[c["voice_id"]], "text": text, "file": c["file"], "site": [text]})
    for level, clips in new.items():
        index, names = NEW / level / "clips.json", {c["file"] for c in clips}
        old = [c for c in json.loads(index.read_text(encoding="utf-8")) if c["file"] not in names]
        index.write_text(json.dumps(old + clips, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(level, "добавлено:", len(clips))


if __name__ == "__main__":
    main()
