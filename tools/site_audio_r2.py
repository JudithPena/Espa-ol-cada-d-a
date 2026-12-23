"""Озвучка сайта в Cloudflare R2.

check — только читает: включён ли R2 и хватает ли прав ключу. Ничего не создаёт и не меняет.
sync  — кладёт записи из _site/a в хранилище, сверяет каждую и лишь потом убирает их из выкладки сайта.
        Из хранилища ничего не удаляет. Если R2 не готов, записи остаются в сайте, и он выкладывается по-старому.
fetch — для сборки (espanol/site_audio.py): берёт из хранилища записи, которых нет в кэше GitHub, чтобы не озвучивать их заново.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BUCKET = "espanol-cada-dia-audio"
BINDING = "SITE_AUDIO"          # это имя ждёт functions/_site-audio.js
API = "https://api.cloudflare.com/client/v4"
MESSAGES = {
    "ready": "R2 включён, прав ключа хватает.",
    "disabled": "R2 ещё не включён в кабинете Cloudflare.",
    "forbidden": "Ключу CLOUDFLARE_API_TOKEN не хватает права на R2 (или R2 ещё не включён).",
    "error": "Cloudflare ответил неожиданно, состояние R2 узнать не удалось.",
}


def call(path: str, method: str = "GET", body: dict | None = None) -> tuple[int, dict]:
    request = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                     headers={"Authorization": f"Bearer {os.environ['CLOUDFLARE_API_TOKEN']}",
                                              "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        try:
            return error.code, json.load(error)
        except ValueError:
            return error.code, {}


def state(status: int, answer: dict) -> str:
    codes = {e.get("code") for e in answer.get("errors") or []}
    if status == 200 and answer.get("success"):
        return "ready"
    if 10042 in codes:
        return "disabled"
    return "forbidden" if status in (401, 403) or 10000 in codes else "error"


def check() -> tuple[str, list[str]]:
    status, answer = call(f"/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID']}/r2/buckets")
    result = state(status, answer)
    codes = [e.get("code") for e in answer.get("errors") or []]
    print(f"R2: {MESSAGES[result]} (HTTP {status}, коды {codes})")
    names = [b["name"] for b in (answer.get("result") or {}).get("buckets", [])] if result == "ready" else []
    if result == "ready":
        print(f"Хранилищ: {len(names)}, хранилище озвучки {'есть' if BUCKET in names else 'ещё не создано'}.")
    return result, names


def plan(local: dict[str, str], remote: dict[str, str], replace: bool) -> list[str]:
    """Что отправить: новое всегда, изменённое — только с основного сайта, чтобы предпросмотр его не трогал."""
    return sorted(k for k, md5 in local.items() if k not in remote or (replace and remote[k] != md5))


def storage():
    import boto3
    from botocore.config import Config
    status, answer = call("/user/tokens/verify")
    if status != 200:
        status, answer = call(f"/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID']}/tokens/verify")
    if status != 200:
        raise RuntimeError(f"ключ не прошёл проверку (HTTP {status})")
    # Ключи S3 для R2 получаются из самого токена: https://developers.cloudflare.com/r2/api/tokens/
    return boto3.client("s3", region_name="auto", endpoint_url=f"https://{os.environ['CLOUDFLARE_ACCOUNT_ID']}.r2.cloudflarestorage.com",
                        aws_access_key_id=answer["result"]["id"],
                        aws_secret_access_key=hashlib.sha256(os.environ["CLOUDFLARE_API_TOKEN"].encode()).hexdigest(),
                        config=Config(max_pool_connections=32, retries={"max_attempts": 6, "mode": "standard"}))


def listing(s3) -> dict[str, str]:
    pages = s3.get_paginator("list_objects_v2").paginate(Bucket=BUCKET, Prefix="a/")
    return {o["Key"]: o["ETag"].strip('"') for page in pages for o in page.get("Contents", [])}


def fetch(ids: list[str], cache: Path) -> int:
    """Скачивает готовые записи в кэш и возвращает их число. Имя записи — хеш текста и голоса, поэтому она всегда та же самая."""
    s3 = storage()
    stored = listing(s3)

    def load(i: str) -> bool:
        body = s3.get_object(Bucket=BUCKET, Key=f"a/{i}.mp3")["Body"].read()
        if hashlib.md5(body).hexdigest() != stored[f"a/{i}.mp3"]:
            return False
        part = cache / f"{i}.r2"
        part.write_bytes(body)
        part.replace(cache / f"{i}.mp3")
        return True

    with ThreadPoolExecutor(32) as pool:
        return sum(pool.map(load, [i for i in ids if f"a/{i}.mp3" in stored]))


def bind(project: str, environment: str) -> None:
    """Подключает хранилище к сайту и проверяет, что остальные настройки остались на месте."""
    path = f"/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID']}/pages/projects/{project}"

    def config() -> dict:
        status, answer = call(path)
        if status != 200:
            raise RuntimeError(f"не прочитать настройки сайта (HTTP {status})")
        return answer["result"]["deployment_configs"][environment]

    before = config()
    if (before.get("r2_buckets") or {}).get(BINDING, {}).get("name") == BUCKET:
        return
    status, _ = call(path, "PATCH", {"deployment_configs": {environment: {"r2_buckets": {BINDING: {"name": BUCKET}}}}})
    after = config() if status == 200 else {}
    lost = [k for k, v in before.items() if isinstance(v, dict) and set(v) - set(after.get(k) or {})]
    if status != 200 or lost or BINDING not in (after.get("r2_buckets") or {}):
        raise RuntimeError(f"хранилище не подключилось к сайту (HTTP {status}, пропали настройки: {lost})")


def sync(site: Path, project: str, environment: str, replace: bool) -> bool:
    result, names = check()
    if result != "ready":
        print("::notice::Озвучка остаётся внутри сайта: R2 не готов.")
        return False
    files = {p.relative_to(site).as_posix(): p for p in (site / "a").rglob("*.mp3")}
    local = {k: hashlib.md5(p.read_bytes()).hexdigest() for k, p in files.items()}
    if BUCKET not in names:
        status, answer = call(f"/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID']}/r2/buckets", "POST", {"name": BUCKET})
        if status != 200:
            raise RuntimeError(f"не создать хранилище (HTTP {status}, коды {[e.get('code') for e in answer.get('errors') or []]})")
    s3 = storage()
    todo = plan(local, listing(s3), replace)
    print(f"Записей на сайте: {len(local)}, отправляю в R2: {len(todo)}", flush=True)
    with ThreadPoolExecutor(24) as pool:
        list(pool.map(lambda k: s3.put_object(Bucket=BUCKET, Key=k, Body=files[k].read_bytes(), ContentType="audio/mpeg"), todo))
    left = plan(local, listing(s3), replace)
    if left:
        raise RuntimeError(f"в R2 не хватает записей: {len(left)}, из сайта ничего не убираю")
    bind(project, environment)
    for path in files.values():
        path.unlink()
    print(f"Все {len(local)} записей в R2, из выкладки сайта они убраны.")
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["check", "sync"])
    parser.add_argument("--site", type=Path, default=Path("_site"))
    parser.add_argument("--project", default="espanolcadadia")
    parser.add_argument("--environment", choices=["preview", "production"], default="preview")
    args = parser.parse_args()
    if args.command == "check":
        check()
    else:
        sync(args.site, args.project, args.environment, replace=args.environment == "production")


if __name__ == "__main__":
    main()
