#!/usr/bin/env python3
"""Юниты с живой практикой (58–66) в настоящем Chromium: весь путь ученика на четырёх ширинах экрана.

320 px: на каждый вопрос сначала неверный ответ, 390 px: верный, 768 и 1280 px: только вёрстка.
Вопросы читаются из данных юнита, поэтому правка упражнений не требует править этот тест.
"""
import argparse
import json
import re
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

GRAMMAR = Path(__file__).resolve().parents[1] / "content" / "grammar"
PLAN = {320: "wrong", 390: "right", 768: "look", 1280: "look"}

OPEN = r"""async ({number, route}) => {
  const lazy = COURSE.grammar.find(u => u.number === number);
  if (lazy._data && !lazy.exercises?.[0]?.questions) await dataLoad(lazy._data);
  const u = COURSE.grammar.find(u => u.number === number), routes = gRoutes(u), at = routes.indexOf(route);
  if (at < 0) throw Error('Нет раздела ' + route);
  P.grammar ||= {}; P.grammarRead ||= {};
  for (const stage of routes.slice(0, at)) {
    const g = u.exercises.find(e => stage === 'exercise:' + e.id);
    if (g) P.grammar[grammarKey(u, g)] = {correct: 1, total: g.questions.length};
    else P.grammarRead[u.id + '/' + stage] = true;
  }
  const group = u.exercises.find(g => route === 'exercise:' + g.id);
  if (group) { const all = gAttempts(); delete all[grammarKey(u, group)]; store.set(G_ATTEMPTS_KEY, JSON.stringify(all)); }
  save(); gStart(u.id, route); gSave(); render();
}"""
SHOW = r"""qi => { G.at = G.steps.findIndex(s => s.type === 'question' && s.qi === qi); gSave(); render(); }"""
LAYOUT = r"""() => ({
  width: innerWidth, page: document.documentElement.scrollWidth, qi: G.steps[G.at]?.qi ?? null,
  outside: [...document.querySelectorAll('.gplayer *')].filter(e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && (r.left < -2 || r.right > innerWidth + 2) && !e.closest('.sr-only');
  }).slice(0, 3).map(e => e.outerHTML.slice(0, 120)),
  small: [...document.querySelectorAll('.gplayer button, .gplayer input, .gplayer summary')].filter(e => {
    const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 24 && !e.closest('.sr-only');
  }).slice(0, 3).map(e => e.outerHTML.slice(0, 120)),
  broken: [...document.querySelectorAll('.gplayer img')].filter(i => i.complete && !i.naturalWidth).map(i => i.src)
})"""
STATE = r"""() => { const r = gResponse(G.steps[G.at]); return {
  checked: !!r.checked, good: !!r.good, first: !!r.first, second: r.second ? !!r.second.good : null,
  panel: document.querySelector('.pfoot')?.innerText || ''}; }"""


def open_route(page, unit, route):
    page.evaluate(OPEN, {"number": unit["number"], "route": route})
    page.wait_for_selector(".gplayer")   # пока грузятся данные юнита, на экране «Загружаем материал…»


def check_layout(page, tag, qi=None):
    info = page.evaluate(LAYOUT)
    assert info["page"] <= info["width"] + 1 and not info["outside"], (tag, "шире экрана", info)
    assert not info["small"], (tag, "мелкая кнопка", info["small"])
    assert not info["broken"], (tag, "картинка не загрузилась", info["broken"])
    assert qi is None or info["qi"] == qi, (tag, "открыт не тот вопрос", info["qi"])


def slip(q):
    """Предсказуемая ошибка из данных вопроса; для пропусков — та, что не подходит ни к одному полю даже с пометкой."""
    words = set(" ".join([*q["answers"], *q.get("answerWarnings", {})]).lower().split())
    return next((key for key in q.get("mistakes", {}) if not set(key.lower().split()) <= words), "nada")


def fill(page, q, wrong):
    """Ответ через настоящие кнопки и поля. Возвращает, нужно ли нажимать «Проверить»."""
    right = q["answers"][0]
    if q.get("sort"):
        for i, card in enumerate(q["sort"]["cards"]):
            column = (card["column"] + 1) % len(q["sort"]["columns"]) if wrong and not i else card["column"]
            page.locator(f'[data-gsort="{i}"][data-gcolumn="{column}"]').click()
    elif q.get("own"):
        page.locator("#g-answer").fill("Hoy yo comido y ella he ido." if wrong else right)
    elif q.get("options"):
        choice = next(o for o in q["options"] if o not in q["answers"]) if wrong else right
        page.locator(f"[data-gvalue={json.dumps(choice, ensure_ascii=False)}]").click()
        return False
    elif q.get("tiles"):
        while page.locator("[data-gremove]").count():
            page.locator("[data-gremove]").first.click()
        words, used = right.replace(",", "").split(), set()   # запятые в плитки не входят
        if wrong:
            words[1 if len(words) > 1 else 0] = q["tiles"][len(words)]
        for word in words:
            tile = next(i for i, text in enumerate(q["tiles"]) if text == word and i not in used)
            used.add(tile)
            page.locator(f'[data-gadd="{tile}"]').click()
    elif q.get("gapParts"):
        words, at = right.split(), 0
        for i, count in enumerate(q.get("gapWordCounts") or [1] * (len(q["gapParts"]) - 1)):
            page.locator(f'[data-ggap="{i}"]').fill(slip(q) if wrong and not i else " ".join(words[at:at + count]))
            at += count
    else:
        page.locator("#g-answer").fill(slip(q) if wrong else right)
    return True


def submit(page, q, wrong):
    if fill(page, q, wrong):
        page.locator("[data-gcheck]").click()
    return page.evaluate(STATE)


def walk(page, group, how, tag, last):
    chat = (group.get("thread") or {}).get("kind") == "chat"
    page.locator("[data-gnext]").first.click()
    for qi, q in enumerate(group["questions"]):
        label = f"{tag} №{qi + 1}"
        if how == "look":
            page.evaluate(SHOW, qi)
        check_layout(page, label, qi)
        if how == "look":
            continue
        state = submit(page, q, how == "wrong")
        if how == "wrong" and (q.get("own") or chat and not q.get("aside")):
            # Собеседник переспросил или в своём тексте нашлась ошибка: ответ ещё не раскрыт, есть вторая попытка,
            # но в счёт идёт первая.
            assert state["first"] and not state["checked"], (label, "нет второй попытки", state)
            # Целым словом: в «los veranos» есть буквы eran, но это не ответ.
            assert not re.search(rf"(?<!\w){re.escape(q['answers'][0])}(?!\w)", state["panel"]), (label, "подсказка раскрыла ответ", state)
            check_layout(page, label + ", переспрос")
            state = submit(page, q, False)
            assert state["checked"] and state["second"] is True and not state["good"], (label, "вторая попытка", state)
        else:
            assert state["checked"] and state["good"] == (how == "right"), (label, "оценка", state)
        check_layout(page, label + ", после проверки")
        page.locator("[data-gnext]").first.click()
    if how != "look":
        while not page.locator(".gresult").count():   # после последнего упражнения сразу идёт памятка юнита
            check_layout(page, tag + ", памятка")
            page.locator("[data-gnext]").first.click()
        check_layout(page, tag + ", итог")
    if how == "wrong" and not last:
        page.locator("[data-gretry-mistakes]").click()
        assert page.evaluate("Boolean(G.retry)") and page.evaluate("G.steps.length") == len(group["questions"]), (tag, "повтор ошибок")
        check_layout(page, tag + ", повтор ошибок", 0)


def check_unit(browser, url, unit, shots):
    rows = []
    for width, how in PLAN.items():
        context = browser.new_context(viewport={"width": width, "height": 820})
        page, errors = context.new_page(), []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("https://**/*", lambda route: route.abort())
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("typeof gStart === 'function' && COURSE.grammar.length > 0")
        for i, _ in enumerate(unit["sections"]):
            open_route(page, unit, f"section:{i}")
            assert page.locator(".gtheory").count() == 1
            check_layout(page, f"{width}: теория {i + 1}")
        for group in unit["exercises"]:
            open_route(page, unit, "exercise:" + group["id"])
            check_layout(page, f"{width}: {group['id']}, вступление")
            walk(page, group, how, f"{width}: {group['id']}", group is unit["exercises"][-1])
            page.screenshot(path=str(shots / f"{group['id']}-{width}.png"), animations="disabled")
        assert not errors, (unit["number"], width, errors)
        rows.append({"width": width, "answers": how, "questions": sum(len(g["questions"]) for g in unit["exercises"])})
        context.close()
    return rows


def main(*default):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--site", type=Path, default=Path("site"))
    ap.add_argument("--report", type=Path, default=Path("/tmp/grammar-practice-browser.json"))
    ap.add_argument("--units", type=int, nargs="+", default=list(default))
    args = ap.parse_args()
    units = [json.loads(path.read_text(encoding="utf-8")) for path in sorted(GRAMMAR.glob("[0-9]*.json"))]
    units = [u for u in units if (u["number"] in args.units if args.units else any(g.get("stages") for g in u["exercises"]))]
    assert units, "нет юнитов для проверки"
    shots = args.report.parent / (args.report.stem + "-screenshots")
    shots.mkdir(parents=True, exist_ok=True)
    handler = partial(type("Quiet", (SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}), directory=str(args.site.resolve()))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    results = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for unit in units:
                rows = results[f"unit{unit['number']}"] = check_unit(browser, f"http://127.0.0.1:{server.server_port}/", unit, shots)
                print(f"Юнит {unit['number']}: вопросов {rows[0]['questions']}, ширины {', '.join(map(str, PLAN))} — без ошибок", flush=True)
            browser.close()
    finally:
        server.shutdown()
        args.report.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
