#!/usr/bin/env python3
"""Режет записи ElevenLabs на фразы курса.

python tools/voice_cut.py ОТВЕТЫ.json ПАПКА

ОТВЕТЫ.json — список записей из ответа creative_get_flow_run_status (media): url, prompt, words, voice.
Фразы в prompt разделены пустой строкой. Режем посередине тишины рядом с меткой первого слова следующей фразы,
громкость выравниваем одним усилением на всю запись. В ПАПКЕ: <voice_id>-<generation>-NN.mp3 и clips.json.
"""
import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

LOUD = -18.0     # LUFS для всех голосов
HEAD, TAIL = 0.05, 0.12


def run(*cmd: str) -> str:
    return subprocess.run(cmd, capture_output=True, text=True, check=True).stderr


def silences(path: Path) -> list[tuple[float, float]]:
    log = run("ffmpeg", "-hide_banner", "-i", str(path), "-af", "silencedetect=n=-38dB:d=0.1", "-f", "null", "-")
    starts = [max(0.0, float(x)) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    return list(zip(starts, ends))


def cut(item: dict, out: Path) -> list[dict]:
    raw = out / f"{item['generation_id']}.raw.mp3"
    if not raw.exists():
        run("curl", "-sS", "-f", "-m", "60", "-o", str(raw), item["url"])
    lines = [x.strip() for x in item["prompt"].split("\n\n") if x.strip()]
    words = item["words"]
    if [w["text"] for w in words] != " ".join(lines).split():
        raise SystemExit(f"{item['generation_id']}: слова ответа не совпали с текстом")
    quiet = silences(raw)
    log = run("ffmpeg", "-hide_banner", "-i", str(raw), "-af", "ebur128", "-f", "null", "-")
    gain = LOUD - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
    edges, k, notes = [], 0, []
    for line in lines[:-1]:
        k += len(line.split())
        left, right, last = words[k - 1]["start"], words[k]["start"], words[k]["end"]
        size = lambda q: q[1] - q[0]  # noqa: E731
        near = [q for q in quiet if left < q[0] and q[1] < last]
        if not near or size(max(near, key=size)) < 0.3:   # метки слов бывают сдвинуты до секунды
            near = [q for q in quiet if left < q[0] < right + 0.8 and size(q) >= 0.4] or near
        edges.append(max(near, key=size) if near else (words[k - 1]["end"], right))
        if size(edges[-1]) < 0.3 or not near:
            notes.append(line)
    start = [q[1] for q in quiet if q[0] < 0.02][:1]
    begin = [max(0.0, (start or [0.0])[0] - HEAD)] + [max(a, b - HEAD) for a, b in edges]
    finish = [min(b, a + TAIL) for a, b in edges] + [None]
    clips = []
    for n, (text, a, b) in enumerate(zip(lines, begin, finish), 1):
        name = f"{item['voice']['voice_id']}-{item['generation_id']}-{n:02d}.mp3"
        to = ["-to", f"{b:.3f}"] if b else []
        run("ffmpeg", "-v", "error", "-y", "-i", str(raw), "-ss", f"{a:.3f}", *to,
            "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-ar", "44100", "-b:a", "128k", str(out / name))
        clips.append({"voice_id": item["voice"]["voice_id"], "text": text, "file": name,
                      "check": text in notes})
    return clips


def main() -> None:
    items, out = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), Path(sys.argv[2])
    if isinstance(items, dict):   # ответ целиком
        if not items["all_completed"]:
            raise SystemExit("ещё не всё готово, спросите статус снова")
        items = items["media"]
    out.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        clips = [c for part in pool.map(lambda item: cut(item, out), items) for c in part]
    (out / "clips.json").write_text(json.dumps(clips, ensure_ascii=False, indent=1), encoding="utf-8")
    print("фраз:", len(clips), "· без ясной паузы, проверить на слух:", [c["text"] for c in clips if c["check"]])


if __name__ == "__main__":
    main()
