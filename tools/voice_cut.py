#!/usr/bin/env python3
"""Режет записи ElevenLabs на фразы курса.

python tools/voice_cut.py ОТВЕТЫ.json ПАПКА [--palabras]

ОТВЕТЫ.json — список записей из ответа creative_get_flow_run_status (media): url, prompt, words, voice.
Фразы в prompt разделены пустой строкой. Режем посередине тишины рядом с меткой первого слова следующей фразы,
громкость выравниваем одним усилением на всю запись. --palabras — списки слов с метками ElevenLabs: паузы там короткие,
границу ищем только между метками соседних слов. В ПАПКЕ: <voice_id>-<generation>-NN.mp3 и clips.json.
"""
import difflib
import json
import re
import subprocess
import sys
import unicodedata
from array import array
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


def plain(word: str) -> str:
    word = unicodedata.normalize("NFD", word.lower())
    return "".join(c for c in word if c.isalnum())


def heard_words(path: Path, texts: list[str]) -> list[dict]:
    """Метки слов из распознавания (voice_hear.py), если ElevenLabs их не дал; неуслышанные слова — между соседями."""
    heard = json.loads(path.read_text(encoding="utf-8"))
    match = difflib.SequenceMatcher(None, [plain(t) for t in texts], [plain(w[0]) for w in heard], autojunk=False)
    times: list = [None] * len(texts)
    for a, b, size in match.get_matching_blocks():
        for i in range(size):
            times[a + i] = heard[b + i][1:]
    known = [-1] + [i for i, t in enumerate(times) if t] + [len(texts)]
    for left, right in zip(known, known[1:]):
        a = times[left][1] if left >= 0 else 0.0
        b = times[right][0] if right < len(texts) else heard[-1][2]
        for i in range(left + 1, right):
            step = (b - a) / (right - left - 1)
            times[i] = [a + step * (i - left - 1), a + step * (i - left)]
    return [{"text": t, "start": x, "end": y} for t, (x, y) in zip(texts, times)]


def pauses(marks: list[float], quiet: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """Паузы между фразами сразу для всей записи: по порядку, длинные и близкие к меткам (метки сдвинуты до секунды)."""
    best: dict[int, tuple[float, list]] = {-1: (0.0, [])}   # номер последней паузы -> (счёт, выбранные)
    for mark in marks:
        step = {}
        for i, (x, y) in enumerate(quiet):
            away = max(x - mark, mark - y, 0.0)
            before = [v for j, v in best.items() if j < i]
            if away < 3 and before:
                score, chosen = max(before, key=lambda v: v[0])
                step[i] = (score + min(y - x, 0.6) - 0.5 * away, chosen + [(x, y)])
        if not step:
            raise SystemExit(f"нет паузы около {mark:.2f} с")
        best = step
    return max(best.values(), key=lambda v: v[0])[1]


def gaps(path: Path, bounds: list[tuple[dict, dict]]) -> list[tuple[float, float]]:
    """Самое длинное тихое место у границы двух слов, не дальше середины каждого; нет тишины — самая тихая точка."""
    pcm = array("h", subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
                                    capture_output=True, check=True).stdout)
    level = [max(map(abs, pcm[i:i + 80]), default=0) for i in range(0, len(pcm), 80)]    # по 10 мс
    out = []
    for left, right in bounds:
        a = int(max(left["end"] - 0.2, (left["start"] + left["end"]) / 2) * 100)
        b = min(len(level), int(min(right["start"] + 0.2, (right["start"] + right["end"]) / 2) * 100) + 1)
        runs, i = [], a
        while i < b:
            j = i
            while j < b and level[j] < 500:
                j += 1
            if j - i >= 3:
                runs.append((i, j))
            i = max(j, i + 1)
        low = min(range(a, b), key=level.__getitem__)
        x, y = max(runs, key=lambda r: r[1] - r[0], default=(low, low + 1))
        while x and level[x - 1] < 500:
            x -= 1
        while y < len(level) and level[y] < 500:
            y += 1
        out.append((x / 100, y / 100))
    return out


def cut(item: dict, out: Path, words_only: bool = False) -> list[dict]:
    raw = out / f"{item['generation_id']}.raw.mp3"
    if not raw.exists():
        run("curl", "-sS", "-f", "-m", "60", "-o", str(raw), item["url"])
    lines = [x.strip() for x in item["prompt"].split("\n\n") if x.strip()]
    words = item.get("words") or heard_words(out / f"{item['generation_id']}.heard.json", " ".join(lines).split())
    if [w["text"] for w in words] != " ".join(lines).split():
        raise SystemExit(f"{item['generation_id']}: слова ответа не совпали с текстом")
    quiet = silences(raw)
    log = run("ffmpeg", "-hide_banner", "-i", str(raw), "-af", "ebur128", "-f", "null", "-")
    gain = LOUD - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
    marks, bounds, k = [], [], 0
    for line in lines[:-1]:
        k += len(line.split())
        marks.append((words[k - 1]["end"] + words[k]["start"]) / 2)
        bounds.append((words[k - 1], words[k]))
    edges = gaps(raw, bounds) if words_only else pauses(marks, quiet)
    notes = [line for line, (x, y) in zip(lines, edges) if y - x < (0.1 if words_only else 0.3)]
    start = [q[1] for q in quiet if q[0] < 0.02][:1]
    begin = [max(0.0, (start or [0.0])[0] - HEAD)] + [max((a + b) / 2 if words_only else a, b - HEAD) for a, b in edges]
    finish = [min((a + b) / 2 if words_only else b, a + TAIL) for a, b in edges] + [None]
    clips = []
    for n, (text, a, b) in enumerate(zip(lines, begin, finish), 1):
        name = f"{item['voice']['voice_id']}-{item['generation_id']}-{n:02d}.mp3"
        to = ["-to", f"{b:.3f}"] if b else []
        run("ffmpeg", "-v", "error", "-y", "-i", str(raw), "-ss", f"{a:.3f}", *to,
            "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-ar", "44100", "-b:a", "128k", str(out / name))
        clips.append({"voice_id": item["voice"]["voice_id"], "text": text, "file": name,
                      "from": round(a, 2), "to": round(b or words[-1]["end"] + 1, 2), "check": text in notes})
    return clips


def main() -> None:
    items, out = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), Path(sys.argv[2])
    if isinstance(items, dict):   # ответ целиком
        if not items["all_completed"]:
            raise SystemExit("ещё не всё готово, спросите статус снова")
        items = items["media"]
    out.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        clips = [c for part in pool.map(lambda item: cut(item, out, "--palabras" in sys.argv), items) for c in part]
    (out / "clips.json").write_text(json.dumps(clips, ensure_ascii=False, indent=1), encoding="utf-8")
    print("фраз:", len(clips), "· без ясной паузы, проверить на слух:", [c["text"] for c in clips if c["check"]])


if __name__ == "__main__":
    main()
