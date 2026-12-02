#!/usr/bin/env python3
"""Управление манифестом озвучки сайта и пакетный перевод временных дорожек на ElevenLabs.

Примеры:
  python3 tools/audio_manifest.py status .cache/audio
  ELEVENLABS_API_KEY=... python3 tools/audio_manifest.py upgrade .cache/audio --limit 50
"""

from __future__ import annotations

import argparse
import os
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from espanol.site_audio import (  # noqa: E402
    PROVIDER_ELEVENLABS,
    load_manifest,
    pending_elevenlabs,
    save_manifest,
)

# Голоса ElevenLabs по умолчанию для испанских ролей edge-tts (можно переопределить через env).
DEFAULT_ELEVENLABS_VOICES = {
    "es-ES-ElviraNeural": os.environ.get("ELEVENLABS_VOICE_F1", "EXAVITQu4vr4xnSDxMaL"),
    "es-ES-XimenaNeural": os.environ.get("ELEVENLABS_VOICE_F2", "21m00Tcm4TlvDq8ikWAM"),
    "es-ES-AlvaroNeural": os.environ.get("ELEVENLABS_VOICE_M1", "TxGEqnHWrfWFTfGW9XjX"),
}


def cmd_status(cache_dir: Path) -> int:
    manifest = load_manifest(cache_dir)
    if not manifest:
        print(f"Манифест пуст или не найден в {cache_dir}")
        return 0
    counts = Counter(meta.get("provider", "unknown") for meta in manifest.values())
    pending = pending_elevenlabs(cache_dir)
    print(f"Всего дорожек в манифесте: {len(manifest)}")
    for provider, count in sorted(counts.items()):
        print(f"  - {provider}: {count}")
    print(f"Ожидают замены на ElevenLabs: {len(pending)}")
    return 0


def cmd_upgrade(cache_dir: Path, limit: int, model_id: str, dry_run: bool) -> int:
    pending = pending_elevenlabs(cache_dir)
    if not pending:
        print("Все дорожки в кеше уже озвучены через ElevenLabs.")
        return 0
    batch = pending[:limit] if limit > 0 else pending
    if dry_run:
        print(f"[dry-run] Будет переозвучено {len(batch)} из {len(pending)} дорожек:")
        for item in batch[:10]:
            print(f"  {item['id']}: ({item['voice']}) {item['text'][:60]}")
        return 0

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        print("Ошибка: задайте переменную окружения ELEVENLABS_API_KEY.", file=sys.stderr)
        return 2

    import requests

    manifest = load_manifest(cache_dir)
    upgraded = 0
    for item in batch:
        fid = item["id"]
        base_voice = item["voice"].partition("@")[0]
        el_voice = DEFAULT_ELEVENLABS_VOICES.get(base_voice, DEFAULT_ELEVENLABS_VOICES["es-ES-ElviraNeural"])
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{el_voice}"
        resp = requests.post(
            url,
            headers={"xi-api-key": api_key, "Accept": "audio/mpeg", "Content-Type": "application/json"},
            json={"text": item["text"], "model_id": model_id},
            timeout=30,
        )
        if resp.status_code != 200 or len(resp.content) < 500:
            print(f"Стоп на {fid}: HTTP {resp.status_code} ({len(resp.content)} байт)", file=sys.stderr)
            break
        target = cache_dir / f"{fid}.mp3"
        tmp = target.with_suffix(".part")
        tmp.write_bytes(resp.content)
        tmp.replace(target)
        manifest[fid] = {**manifest[fid], "provider": PROVIDER_ELEVENLABS, "elevenlabs_voice": el_voice}
        upgraded += 1
        if upgraded % 10 == 0:
            save_manifest(cache_dir, manifest)
            print(f"Переозвучено {upgraded}/{len(batch)}…", flush=True)
    save_manifest(cache_dir, manifest)
    print(f"Готово: переозвучено {upgraded} из {len(batch)} дорожек (осталось {len(pending) - upgraded}).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Манифест провайдеров озвучки сайта.")
    sub = parser.add_subparsers(dest="cmd", required=True)
    p_status = sub.add_parser("status", help="Показать статистику edge-tts vs ElevenLabs")
    p_status.add_argument("cache_dir", type=Path)

    p_up = sub.add_parser("upgrade", help="Переозвучить временные edge-tts дорожки через ElevenLabs")
    p_up.add_argument("cache_dir", type=Path)
    p_up.add_argument("--limit", type=int, default=0, help="Максимум дорожек за один запуск (0 = все)")
    p_up.add_argument("--model", default="eleven_multilingual_v2", help="Модель ElevenLabs")
    p_up.add_argument("--dry-run", action="store_true", help="Показать список без запросов к API")

    args = parser.parse_args()
    if args.cmd == "status":
        return cmd_status(args.cache_dir)
    return cmd_upgrade(args.cache_dir, args.limit, args.model, args.dry_run)


if __name__ == "__main__":
    raise SystemExit(main())
