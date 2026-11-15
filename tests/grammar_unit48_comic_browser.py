#!/usr/bin/env python3
"""Chromium regression for the source-based six-panel comic in grammar exercise 48.3."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

PREPARE = r"""async () => {
  const u = COURSE.grammar.find(u => u.number === 48);
  if (!u) throw Error('Unit 48 missing');
  if (u._data && !u.exercises?.find(g => g.id === '48.3')?.questions) await dataLoad(u._data);
  P.grammar ||= {}; P.grammarRead ||= {};
  const route = 'exercise:48.3';
  const idx = gRoutes(u).indexOf(route);
  if (idx < 0) throw Error('Exercise 48.3 missing');
  for (const stage of gRoutes(u).slice(0, idx)) {
    const g = stage.startsWith('section:') ? u.sections[+stage.split(':')[1]].check
      : u.exercises.find(x => stage === 'exercise:' + x.id);
    if (g) P.grammar[grammarKey(u, g)] = {correct: 1, total: g.questions.length};
    else P.grammarRead[u.id + '/' + stage] = true;
  }
  const g = u.exercises.find(g => g.id === '48.3');
  const attempts = gAttempts();
  delete attempts[grammarKey(u, g)];
  store.set(G_ATTEMPTS_KEY, JSON.stringify(attempts));
  save();
  gStart(u.id, route);
}"""

def fit(page, label):
    info = page.evaluate("""() => {
      const fig = document.querySelector('.gcomic');
      const bubble = fig?.querySelector('.gcomic-bubble');
      const img = fig?.querySelector('img');
      const a = fig?.getBoundingClientRect();
      const b = bubble?.getBoundingClientRect();
      const viewport = innerWidth;
      return {
        viewport,
        document: document.documentElement.scrollWidth,
        player: document.querySelector('.gplayer')?.scrollWidth,
        imageLoaded: !!img && img.complete && img.naturalWidth === 480,
        bubbleInside: !!a && !!b && b.left >= a.left - 1 && b.right <= a.right + 1
            && b.top >= a.top - 1 && b.bottom <= a.bottom + 1,
        answer: !!document.querySelector('#g-answer'),
        bubbleText: bubble?.textContent,
        bubbleVisible: !!b && b.top >= (document.querySelector('.gplayer .ptop')?.getBoundingClientRect().bottom || 0)-2,
        scene: img?.getAttribute('src'),
      };
    }""")
    assert info["document"] <= info["viewport"] + 2, (label, info)
    assert (info["player"] or 0) <= info["viewport"] + 2, (label, info)
    assert info["imageLoaded"], (label, info)
    assert info["bubbleInside"] and info["bubbleVisible"], (label, info)
    return info

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--site", type=Path, default=Path("site"))
    ap.add_argument("--report", type=Path, default=Path("/tmp/grammar48-comic-browser.json"))
    args=ap.parse_args()
    args.report.parent.mkdir(parents=True, exist_ok=True)
    shots=args.report.parent/"grammar48-comic-screenshots"
    shots.mkdir(parents=True, exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(args.site.resolve())))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    results=[]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            for width in (320, 390, 768, 1280):
                context=browser.new_context(viewport={"width":width,"height":820})
                page=context.new_page()
                errors=[]
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                page.route("https://**/*", lambda route: route.abort())
                page.goto(f"http://127.0.0.1:{server.server_port}/", wait_until="domcontentloaded")
                page.wait_for_function("typeof gStart === 'function' && COURSE.grammar.length > 0")
                page.evaluate(PREPARE)
                page.locator(".gcomic-example img").wait_for()
                page.wait_for_function("document.querySelector('.gcomic-example img')?.naturalWidth === 480")
                intro=fit(page, f"{width}:sample")
                assert "¿Ves algo?" in intro["bubbleText"], intro
                assert page.locator(".gcomic-bank strong").count() == 5
                page.screenshot(path=str(shots/f"unit48-{width}-example.png"), animations="disabled")
                scenes=[(0,"eat","comes"),(1,"emergency","pasa"),(2,"hat","Lleva"),(3,"drink","bebes"),(4,"headwear","llevas")]
                for qi,scene,answer in scenes:
                    page.evaluate("""qi => {
                      const g = gUnit().exercises.find(g => g.id === '48.3');
                      G.at = G.steps.findIndex(s => s.type === 'question' && s.group === g.id && s.qi === qi);
                      gSave(); render();
                    }""", qi)
                    page.wait_for_function("document.querySelector('.gcomic img')?.naturalWidth === 480")
                    page.evaluate("document.querySelector('.gplayer .pbody')?.scrollTo(0,0)")
                    info=fit(page,f"{width}:48.3:{qi}")
                    assert info["scene"].endswith("comic48-generated.avif"), (qi,info)
                    assert page.locator(".gcomic-"+scene).count() == 1, (qi,scene)
                    assert info["answer"],(qi,info)
                    assert page.locator(".gfill-sentence").count() == 0, "speech must not repeat under the picture"
                    assert page.locator(".gcomic-bubble").count() == 1
                    assert page.locator(".gcomic-bank strong").count() == 5
                    assert page.locator(".gcomic-bank strong.is-used").count() == qi
                    if qi in (0,2,4):
                        page.screenshot(path=str(shots/f"unit48-{width}-scene-{scene}.png"), animations="disabled")
                    page.locator("#g-answer").fill(answer)
                    page.locator("[data-gcheck]").click()
                    assert page.evaluate("gResponse(G.steps[G.at]).good"),(width,qi,answer)
                    assert page.locator(".gcomic-bank strong.is-used").count() == qi + 1
                    if qi == 2: assert page.locator(".gcomic-bank strong.is-used[data-comic-verb=llevar]").count() == 1
                    if qi == 4: assert page.locator(".gcomic-bank strong.is-used[data-comic-verb=llevar]").count() == 2
                page.evaluate(PREPARE)
                page.evaluate("gMove(1)")
                page.locator("#g-answer").fill("bebes")
                page.locator("[data-gcheck]").click()
                assert page.locator(".gcomic-bank strong.is-used").count() == 0, "wrong answer must not consume any ticket"
                assert not errors, (width,errors)
                results.append({"width":width,"panels":6,"checked":5,"horizontalOverflow":False,"pageErrors":errors})
                context.close()
            browser.close()
    finally:
        server.shutdown()
    args.report.write_text(json.dumps({"unit":48,"results":results},ensure_ascii=False,indent=2),encoding="utf-8")
    assert len(results)==4
    print("Unit 48 comic passed: 6 panels, 5 typed forms, 320/390/768/1280, no overflow")

if __name__=="__main__":
    main()
