#!/usr/bin/env python3
"""Порции озвучки для ElevenLabs: по голосам, фразы через пустую строку, абзацы одного текста — через один перенос.

python tools/voice_batches.py ТЕМА_С ТЕМА_ПО [знаков в порции]
"""
import json
import re
import sys
from pathlib import Path

VOICE = Path(__file__).resolve().parent.parent / "docs/voice"


def main() -> None:
    first, last = int(sys.argv[1]), int(sys.argv[2])
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 2500
    voices = json.loads((VOICE / "voces.json").read_text(encoding="utf-8"))["voices"]
    lines: dict[str, list[str]] = {}
    for track in json.loads((VOICE / "curso_a0_b1/index.json").read_text(encoding="utf-8")):
        if track["queue"] == 1 and first <= int(track["file"][:2]) <= last:
            for clip in track["clips"]:
                lines.setdefault(clip["voice"], []).append(re.sub(r"\n+", "\n", clip["text"]))
    total = 0.0
    for role in sorted(lines):
        parts, size = [[]], 0
        for text in lines[role]:
            if parts[-1] and size + len(text) > limit:
                parts.append([])
                size = 0
            parts[-1].append(text)
            size += len(text) + 2
        for n, part in enumerate(parts, 1):
            prompt = "\n\n".join(part)
            total += len(prompt) / 2
            print(f"===== {role}-{n} {voices[role]['who']} {voices[role]['voice_id']} фраз {len(part)}, кредитов {len(prompt) / 2}")
            print(prompt)
    print("ИТОГО кредитов", total)


if __name__ == "__main__":
    main()
