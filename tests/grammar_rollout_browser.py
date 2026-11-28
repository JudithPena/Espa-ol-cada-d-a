"""Exercise the actual built grammar engine in isolated localhost profiles.

Usage: python tests/grammar_rollout_browser.py --site DIR --baseline DIR
       --output DIR --axe PATH [--inventory-only]
No production account, external progress or content is modified.
"""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
from grammar_unit48_pilot_browser import serve, start, prepare, regression_view


INVENTORY = """async () => {
  const results=[];
  for(const unit of COURSE.grammar) {
    if(unit._data) await dataLoad(unit._data);
    store.set(G_ATTEMPTS_KEY,'{}');
    gStart(unit.id,gRoutes(unit)[0]);
    if(G?.unit!==unit.id) throw Error('Failed to start '+unit.id);
    G.steps=gSteps(unit,'all'); G.route='all';
    const counts={theory:0,intro:0,question:0,summary:0}, errors=[];
    for(let at=0;at<G.steps.length;at++) {
      G.at=at; const step=G.steps[at];
      try {
        const html=gPlayerView(); counts[step.type]++;
        if(!html.includes('data-gdesign="bc"') || !html.includes(`Unidad ${unit.number} ·`) || !html.includes('aria-current="step"') || html.includes('class="ghearts"')) throw Error('Invalid shared design shell');
        if(unit.number!==48 && html.includes('class="g48-active-ref"')) throw Error('48.1 reference escaped scope');
      } catch(e) { errors.push({step,message:String(e)}); }
    }
    results.push({number:unit.number, id:unit.id, counts, errors});
  }
  return results;
}"""

# Each case uses real unit data. Find the first matching screen dynamically
# instead of relying on a hard-coded question offset or editing content.
CASES = [
    (1, 'family', 'group.family'),
    (3, 'pictures', 'q.pictureCount'),
    (5, 'article', 'group.allowNoArticle'),
    (7, 'choice', 'q.options'),
    (8, 'word-groups', 'section.wordGroups'),
    (9, 'clock', 'q.clock'),
    (12, 'distance', 'q.distance'),
    (13, 'illustration', 'section.illustration'),
    (15, 'facts', 'q.facts'),
    (16, 'build', 'q.tiles'),
    (17, 'ratings', 'q.ratings'),
    (17, 'guided-gaps', 'q.guidedGaps'),
    (18, 'summary', None),
    (20, 'dialogue', 'section.dialogues'),
    (25, 'table', 'section.table'),
    (28, 'schemes', 'section.schemes'),
    (30, 'dialogue', 'section.dialogues'),
    (34, 'illustration', 'section.illustration'),
    (42, 'dialogue', 'section.dialogues'),
    (48, 'theory', 'section.dialogues'),
    (48, 'pilot-ref', 'group.id==="48.1"'),
    (48, 'comic', 'q.comicScene'),
    (49, 'multi-gap', 'q.gapParts'),
    (49, 'build', 'q.tiles'),
    (53, 'summary', None),
    (56, 'formula', 'section.formulas'),
    (63, 'transformation', 'q.sourceParts'),
    (60, 'summary', None),
    (63, 'forms', 'section.table'),
    (66, 'summary', None),
    (67, 'summary', None),
    (71, 'table', 'section.table'),
    (73, 'theory', 'section.table'),
    (74, 'question', 'q.prompt'),
    (75, 'theory', 'section.table'),
    (76, 'word-bank', 'group.comicVerbs'),
    (77, 'question', 'q.prompt'),
    (78, 'gaps', 'q.gapParts'),
    (79, 'formula', 'section.formulas'),
    (88, 'reference-table', 'group.referenceTable'),
    (89, 'reference-table', 'group.referenceTable'),
    (91, 'schemes', 'section.schemes'),
    (99, 'reference-table', 'group.referenceTable'),
    (100, 'table', 'section.table'),
    (110, 'summary', None),
    (116, 'theory', 'section.paragraphs'),
    (126, 'summary', None),
]


def open_case(page, number, label, predicate):
    if predicate is None:
        prepare(page, number, 'summary')
        return
    route, offset = page.evaluate("""async ([n,expr])=>{
      const unit=COURSE.grammar.find(u=>u.number===n); if(unit._data) await dataLoad(unit._data);
      const found=gSteps(unit).find(s=>{
        const section=s.type==='theory'?unit.sections[s.section]:null;
        const group=s.group?gGroups(unit).find(g=>g.id===s.group):null;
        const q=s.type==='question'?group.questions[s.qi]:null;
        if(!(expr.startsWith('section')?section:q))return false;
        return Function('section','group','q','return '+expr)(section,group,q);
      });
      if(!found)throw Error('No matching format: '+n+' '+expr);
      const route=gStepRoute(unit,found);
      return [route,gSteps(unit,route).findIndex(s=>JSON.stringify(s)===JSON.stringify(found))];
    }""", [number, predicate])
    prepare(page, number, route)
    page.evaluate('(at)=>{G.at=at; render()}', offset)


def asset_hashes(root):
    return {str(p.relative_to(root)).replace('\\', '/'): hashlib.sha256(p.read_bytes()).hexdigest()
            for d in ('d', 'g', 'a') for p in (root / d).rglob('*') if p.is_file()}


def measure(page):
    return page.evaluate("""()=>{
      const p=document.querySelector('.gplayer'), b=p.querySelector('.pbody');
      const rail=p.querySelector('.gdesign-rail'), f=p.querySelector('.gdesign-folio b');
      const over=[...p.querySelectorAll('*')].filter(e=>e.clientWidth>0 && e.scrollWidth>e.clientWidth+3 && getComputedStyle(e).overflowX==='visible').slice(0,12).map(e=>[e.tagName,e.className?.baseVal||e.className,e.clientWidth,e.scrollWidth]);
      return {doc:document.documentElement.scrollWidth, viewport:innerWidth,
        body:b.clientWidth, scroll:b.scrollWidth, player:p.scrollWidth,
        design:p.dataset.gdesign, folio:f?.textContent, current:rail?.querySelectorAll('[aria-current=step]').length,
        lives:p.querySelectorAll('.ghearts').length, errors:[...p.querySelectorAll('img')].filter(x=>x.complete&&!x.naturalWidth).map(x=>x.alt), over};
    }""")


def interactions(page, url):
    """Use real controls for grading; direct positioning only selects a screen."""
    start(page, url)
    checks = []
    open_case(page, 7, 'choice', 'q.options')
    wrong = page.evaluate("()=>{const s=G.steps[G.at],q=gGroups(gUnit()).find(g=>g.id===s.group).questions[s.qi]; return q.options.find(v=>!grammarCorrect(q,v));}")
    old_at = page.evaluate('G.at')
    page.locator('[data-gpick]').evaluate_all('(buttons,v)=>buttons.find(b=>b.dataset.gvalue===v).focus()', wrong)
    page.keyboard.press('Enter')
    assert page.evaluate('G.at') == old_at and page.locator('.pfoot .fb').is_visible()
    assert page.evaluate('!gResponse(G.steps[G.at]).good')
    assert page.locator('[data-gpick]').first.is_disabled()
    page.locator('[data-gnext]').click()
    assert page.evaluate('G.at') == old_at+1
    checks.append('choice: keyboard, immediate correction, disabled answer, manual continuation')

    open_case(page, 3, 'alternate', 'q.answers.length>1 && !q.options && !q.gapParts && !q.tiles')
    alternate = page.evaluate("()=>{const s=G.steps[G.at]; return gGroups(gUnit()).find(g=>g.id===s.group).questions[s.qi].answers[1];}")
    answer = page.locator('#g-answer')
    answer.fill(alternate)
    answer.press('Enter')
    assert page.evaluate('gResponse(G.steps[G.at]).good')
    checks.append('a real alternative answer accepted by engine')

    open_case(page, 16, 'build', 'q.tiles')
    tile = page.locator('[data-gadd]').first
    tile.focus()
    assert tile.evaluate("e=>getComputedStyle(e).outlineStyle!=='none'")
    tile.press('Enter')
    assert page.locator('[data-gremove]').count() == 1
    page.locator('[data-gremove]').click()
    assert page.locator('[data-gremove]').count() == 0
    assert page.locator('.gplayer').evaluate("e=>getComputedStyle(e.querySelector('.btn')).transitionDuration==='0s'")
    checks.append('builder keyboard and removal, visible focus, reduced motion')

    prepare(page, 63, 'summary')
    if page.locator('.gplayer audio').count():
        audio = page.locator('.gplayer audio').first
        src = audio.evaluate('e=>e.src')
        response = page.request.get(src)
        assert response.ok and len(response.body())>0
        audio.evaluate('e=>{e.preload="metadata"; e.load()}')
        page.wait_for_function("document.querySelector('.gplayer audio').readyState>=1")
        checks.append('unit 63 review recording available and browser decoded metadata')
    else:
        checks.append('unit 63 review audio unavailable in this build')
    return checks


def isolated_regression(browser, baseline, candidate, output):
    """Compare decoded pixels in sequential, independent browser contexts."""
    results = []
    for width, height in [(390,844), (768,1024), (1440,900)]:
        for name in ('home','course','lesson','grammar','books','words','review','stats'):
            html, images = [], []
            for label, url in [('baseline',baseline), ('candidate',candidate)]:
                context = browser.new_context(viewport={'width':width,'height':height}, color_scheme='light', reduced_motion='reduce', device_scale_factor=1)
                page = context.new_page()
                markup, _ = regression_view(page,url,name)
                page.wait_for_timeout(700)
                png = page.screenshot(animations='disabled')
                html.append(markup); images.append(Image.open(io.BytesIO(png)).convert('RGB'))
                (output/f'{width}-{name}-{label}.png').write_bytes(png)
                context.close()
            diff = ImageChops.difference(*images)
            changed = sum(1 for pixel in diff.getdata() if pixel!=(0,0,0))
            results.append({'width':width,'view':name,'htmlIdentical':html[0]==html[1], 'pixelsIdentical':changed==0, 'differentPixels':changed, 'boundingBox':diff.getbbox()})
            print(width,name,'different pixels:',changed,flush=True)
    return results


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--site', type=Path, required=True)
    parser.add_argument('--baseline', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--axe', type=Path)
    parser.add_argument('--inventory-only', action='store_true')
    parser.add_argument('--regression-only', action='store_true')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    site, url = serve(args.site)
    baseline, baseurl = serve(args.baseline)
    before, after = asset_hashes(args.baseline), asset_hashes(args.site)
    report = {'assets': {'baseline': len(before), 'candidate': len(after), 'changed': sorted(k for k in before.keys() | after.keys() if before.get(k)!=after.get(k))}, 'units': [], 'captures': [], 'regression': [], 'interactions': []}

    def save_report():
        (args.output/'verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')

    try:
        with sync_playwright() as pw:
            opt = {'headless': True}
            if os.environ.get('ECD_CHROME'):
                opt['executable_path'] = os.environ['ECD_CHROME']
            browser = pw.chromium.launch(**opt)
            if args.regression_only:
                report['regression'] = isolated_regression(browser,baseurl,url,args.output)
                browser.close()
                save_report()
                if report['assets']['changed'] or any(not (r['htmlIdentical'] and r['pixelsIdentical']) for r in report['regression']):
                    raise SystemExit('Regression differences; see verification.json')
                return
            page = browser.new_page(viewport={'width': 1440, 'height': 900})
            start(page, url)
            report['units'] = page.evaluate(INVENTORY)
            print('Inventory:', len(report['units']), 'units', sum(sum(u['counts'].values()) for u in report['units']), 'screens', flush=True)
            page.close()
            save_report()
            if args.inventory_only:
                if report['assets']['changed'] or any(u['errors'] for u in report['units']):
                    raise SystemExit('Inventory or media changed; see verification.json')
                return
            context = browser.new_context(viewport={'width':390,'height':844}, color_scheme='light', reduced_motion='reduce')
            try:
                report['interactions'] = interactions(context.new_page(), url)
            except Exception as exc:
                report['interactionError'] = str(exc)
            context.close(); save_report()
            for width, height in [(390,844), (768,1024), (1440,900)]:
                for theme in ('light','dark'):
                    context = browser.new_context(viewport={'width':width,'height':height}, color_scheme=theme, reduced_motion='reduce', device_scale_factor=1)
                    page = context.new_page()
                    js_errors = []
                    page.on('pageerror', lambda e: js_errors.append(str(e)))
                    start(page, url)
                    for number, label, predicate in CASES:
                        ident = f'{width}-{theme}-{number:03}-{label}'
                        item = {'width':width,'theme':theme,'unit':number,'format':label,'file':ident+'.png'}
                        try:
                            open_case(page, number, label, predicate)
                            page.evaluate('document.fonts.ready')
                            page.wait_for_timeout(80)
                            item.update(measure(page))
                            page.screenshot(path=str(args.output/item['file']), animations='disabled')
                            if args.axe and width in (390,1440):
                                if not page.evaluate('typeof axe!=="undefined"'):
                                    page.add_script_tag(path=str(args.axe))
                                item['axe'] = page.evaluate("""async()=> (await axe.run(document.querySelector('.gplayer'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))""")
                        except Exception as exc:
                            item['exception'] = str(exc)
                        item['jsErrors'] = js_errors[:]; js_errors.clear()
                        report['captures'].append(item)
                        print(ident, 'axe', len(item.get('axe',[])), item.get('exception',''), flush=True)
                    context.close(); save_report()
                for name in ('home','course','lesson','grammar','books','words','review','stats'):
                    a=browser.new_context(viewport={'width':width,'height':height}, color_scheme='light', reduced_motion='reduce')
                    b=browser.new_context(viewport={'width':width,'height':height}, color_scheme='light', reduced_motion='reduce')
                    old_page, new_page = a.new_page(), b.new_page()
                    old=regression_view(old_page,baseurl,name); new=regression_view(new_page,url,name)
                    old_hashes, new_hashes = [old[1]], [new[1]]
                    # Some non-grammar screens settle asynchronously. Keep the
                    # initial mismatch in the report, then capture both builds
                    # again in the very same profiles to detect timing variance.
                    if old[1]!=new[1]:
                        for _ in range(3):
                            old_page.wait_for_timeout(400); new_page.wait_for_timeout(400)
                            old_hashes.append(hashlib.sha256(old_page.screenshot(animations='disabled')).hexdigest())
                            new_hashes.append(hashlib.sha256(new_page.screenshot(animations='disabled')).hexdigest())
                            if set(old_hashes)&set(new_hashes):
                                break
                    report['regression'].append({'width':width,'view':name,'htmlIdentical':old[0]==new[0], 'initialPixelsIdentical':old[1]==new[1], 'pixelsIdentical':bool(set(old_hashes)&set(new_hashes)), 'baselineHashes':old_hashes, 'candidateHashes':new_hashes})
                    a.close(); b.close()
                save_report()
            browser.close()
    finally:
        site.shutdown(); baseline.shutdown(); save_report()

    failures = [u for u in report['units'] if u['errors']]
    failures += [c for c in report['captures'] if c.get('exception') or c.get('jsErrors') or c.get('design')!='bc' or c.get('folio')!=str(c['unit']) or c.get('current')!=1 or c.get('lives') or c.get('errors') or c.get('doc',0)>c['width']+1 or c.get('player',0)>c['width']+1 or c.get('scroll',0)>c.get('body',0)+1 or c.get('axe')]
    failures += [v for v in report['regression'] if not v['htmlIdentical'] or not v['pixelsIdentical']]
    if failures or report['assets']['changed'] or report.get('interactionError'):
        raise SystemExit(f'{len(failures)} failed cases; see verification.json')


if __name__=='__main__':
    main()
