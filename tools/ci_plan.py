"""Что запускать в workflow «Проверка курса» для этого push (задание plan в .github/workflows/tests.yml).

Пишет в GITHUB_OUTPUT два ответа:
  skip=true      тот же коммит уже прошёл проверку на рабочей ветке, на основной повторять незачем;
  grammar=true   менялась грамматика, нужны её проверки в браузере (самая долгая часть).

При любом сомнении (нет истории, ошибка GitHub, ночной или ручной запуск) запускается всё.
Проверить локально: python tools/ci_plan.py --base 1315ed6 --head 1811ead
"""
import argparse
import json
import os
import re
import subprocess
import urllib.request

MAIN = "ccr-f4c9bfd6-txio5n"
GRAMMAR = re.compile(
    r"^(content/grammar/"
    r"|espanol/grammar"
    r"|espanol/site_src/\w+/grammar"
    r"|tests/[^/]*grammar"
    r"|tools/(grammar|ci_plan)"
    r"|requirements\.txt$"
    r"|\.github/workflows/tests\.yml$)"
)


def git(*args):
    return subprocess.run(["git", "-c", "core.quotepath=off", *args],
                          check=True, capture_output=True, text=True).stdout.strip()


def grammar_changed(paths):
    return any(GRAMMAR.match(path) for path in paths)


def diff_base(event, ref, before):
    """Основная ветка сравнивается с прошлым push, остальные — с основной целиком.

    Ветку нельзя сравнивать с её прошлым push: сломанная грамматика покраснеет один раз, а следующая
    мелкая правка пройдёт без проверок в браузере, станет зелёной и спрячет ошибку.
    """
    if event == "push" and ref == MAIN:
        if not before.strip("0"):
            raise ValueError("нет предыдущего коммита")
        return before
    return git("merge-base", f"origin/{MAIN}", "HEAD")


def passed_elsewhere(runs, sha):
    """Прошёл ли ровно этот коммит полную проверку на другой ветке."""
    return any(run.get("head_sha") == sha and run.get("conclusion") == "success"
               and run.get("event") == "push" and run.get("head_branch") != MAIN for run in runs)


def fetch_runs(repo, sha, token):
    url = f"https://api.github.com/repos/{repo}/actions/workflows/tests.yml/runs?head_sha={sha}&per_page=50"
    request = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}",
                                                   "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.load(response)["workflow_runs"]


def plan(env):
    event, ref, sha = (env.get(key, "") for key in ("GITHUB_EVENT_NAME", "GITHUB_REF_NAME", "GITHUB_SHA"))
    if event not in ("push", "pull_request"):
        return False, True, "ночной или ручной запуск: проверяем всё"
    if event == "push" and ref == MAIN:
        try:
            if passed_elsewhere(fetch_runs(env["GITHUB_REPOSITORY"], sha, env["GH_TOKEN"]), sha):
                return True, False, "этот коммит уже прошёл проверку на рабочей ветке: не повторяем"
        except Exception as exc:  # сеть, права, формат ответа — просто проверяем как обычно
            print(f"Не удалось узнать о прошлых проверках ({type(exc).__name__}), проверяем как обычно")
    try:
        paths = git("diff", "--name-only", diff_base(event, ref, env.get("BEFORE", "")), "HEAD").splitlines()
    except Exception as exc:
        return False, True, f"не удалось сравнить изменения ({type(exc).__name__}): проверяем всё"
    if grammar_changed(paths):
        return False, True, "менялась грамматика: проверяем всё"
    return False, False, "грамматика не менялась: её проверки в браузере пройдут ночью"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base")
    parser.add_argument("--head", default="HEAD")
    args = parser.parse_args()
    if args.base:
        print("grammar =", grammar_changed(git("diff", "--name-only", args.base, args.head).splitlines()))
        return
    skip, grammar, why = plan(os.environ)
    lines = f"skip={str(skip).lower()}\ngrammar={str(grammar).lower()}\n"
    print(lines + why)
    for name, text in (("GITHUB_OUTPUT", lines), ("GITHUB_STEP_SUMMARY", why + "\n")):
        if os.environ.get(name):
            with open(os.environ[name], "a", encoding="utf-8") as out:
                out.write(text)


if __name__ == "__main__":
    main()
