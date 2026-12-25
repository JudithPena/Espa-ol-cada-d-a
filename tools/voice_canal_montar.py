#!/usr/bin/env python3
"""Собирает дорожки постов канала из нарезанных фраз Fish Audio.

python tools/voice_canal_montar.py ПАПКА

ПАПКА — результат voice_cut.py: clips.json (voice_id — буква голоса из voice_canal.py) и mp3 фраз.
Пишет content/audio/<урок>/a1.mp3… и telegram.json для уроков из index.json в docs/voice/canal, у которых есть все фразы.
Паузы между фразами как в прежних записях: 1,5 с в словах для повторения, 0,6 с в остальных.
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_canal import OUT, ROOT, lines
from voice_cut import HEAD, TAIL


def join(clips: list[tuple[Path, float]], target: Path) -> None:
    """Склейка: после каждой фразы, кроме последней, тишина заданной длины."""
    inputs = [x for path, _ in clips for x in ("-i", str(path))]
    chain = [f"[{i}:a]aresample=44100,aformat=channel_layouts=mono,apad=pad_dur={gap:.2f}[p{i}]"
             for i, (_, gap) in enumerate(clips)]
    graph = ";".join(chain) + ";" + "".join(f"[p{i}]" for i in range(len(clips))) + f"concat=n={len(clips)}:v=0:a=1[out]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-map", "[out]",
                    "-ar", "44100", "-ac", "1", "-b:a", "128k", str(target)], check=True)


def main() -> None:
    from espanol.__main__ import build, make_publisher
    from espanol.config import load_settings
    from espanol.rich import RichMessage

    folder = Path(sys.argv[1])
    clips = {(c["voice_id"], c["text"]): folder / c["file"]
             for c in json.loads((folder / "clips.json").read_text(encoding="utf-8"))}
    settings = load_settings()
    course, _, renderer = build(settings)
    publisher = make_publisher(settings, course, renderer, need_api=False)
    jobs, ready, missing = [], [], {}
    casts = {k: v for f in sorted(OUT.rglob("index.json")) for k, v in json.loads(f.read_text(encoding="utf-8"))["cast"].items()}
    for lesson_id, cast in casts.items():
        article = next(m for m in publisher.render(publisher.lesson(lesson_id)) if isinstance(m, RichMessage))
        audio = [m for m in article.media if m.kind == "audio"]
        tracks = {m.id: [(cast[role], text) for segment in m.segments for role, text in lines(lesson_id, m.id, *segment)]
                  for m in audio}
        absent = [x for track in tracks.values() for x in track if x not in clips]
        if absent:
            missing[lesson_id] = len(absent)
            continue
        target = ROOT / "content/audio" / lesson_id
        target.mkdir(parents=True, exist_ok=True)
        for m in audio:
            gap = (1.5 if m.pauses else 0.6) - HEAD - TAIL
            track = tracks[m.id]
            jobs.append(([(clips[x], gap if n < len(track) else 0) for n, x in enumerate(track, 1)], target / f"{m.id}.mp3"))
        (target / "telegram.json").write_text(
            json.dumps({m.id: m.segments for m in audio}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        ready.append(lesson_id)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda job: join(*job), jobs))
    print(f"собрано уроков: {len(ready)}, дорожек: {len(jobs)}; ждут фраз: {len(missing)}")


if __name__ == "__main__":
    main()
