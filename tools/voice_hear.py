#!/usr/bin/env python3
"""Распознаёт записи ElevenLabs (Whisper): метки слов для длинных записей и проверка, что сказано то, что написано.

python tools/voice_hear.py ОТВЕТЫ.json ПАПКА МОДЕЛЬ [часть всего_частей]

Нужны faster-whisper и папка с моделью Systran/faster-whisper-small; ставьте их в отдельное окружение, проекту они не нужны.
ElevenLabs не отдаёт метки слов для текстов длиннее ~850 знаков. Результат: ПАПКА/<generation>.heard.json, его берёт voice_cut.py.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel


def main() -> None:
    items, out = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), Path(sys.argv[2])
    part, parts = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, 1)
    model = WhisperModel(sys.argv[3], device="cpu", compute_type="int8", cpu_threads=2)
    items = items["media"] if isinstance(items, dict) else items
    out.mkdir(parents=True, exist_ok=True)
    for item in sorted(items, key=lambda x: -x["duration_secs"])[part::parts]:
        raw, heard = (out / (item["generation_id"] + end) for end in (".raw.mp3", ".heard.json"))
        if heard.exists():
            continue
        if not raw.exists():
            subprocess.run(["curl", "-sSf", "-m", "60", "-o", str(raw), item["url"]], check=True)
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(raw), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                             capture_output=True, check=True).stdout
        parts_, _ = model.transcribe(np.frombuffer(pcm, np.int16).astype(np.float32) / 32768, language="es",
                                     word_timestamps=True, condition_on_previous_text=False)
        words = [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for s in parts_ for w in s.words]
        heard.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
