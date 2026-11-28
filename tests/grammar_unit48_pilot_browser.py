"""Local browser acceptance for the opt-in ECD unit 48 design pilot.

Build both sites with `python -m espanol site --preview -o <path>/index.html`.
Only isolated localhost browser profiles are used; no production account or progress.
"""
import argparse
import functools
import hashlib
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(path):
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(path.resolve())))
    Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_port}/'


def start(page, url):
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function("typeof gStart==='function' && COURSE.grammar.length>0")
    page.evaluate('document.fonts.ready')


# Seed only preceding routes in the local test profile, then use the normal engine
# to navigate and grade the actual exercise. No change to course or unit JSON.
PREPARE = """async ([n, route]) => {
  const unit=COURSE.grammar.find(u=>u.number===n); if(unit._data) await dataLoad(unit._data);
  P.grammar ||= {}; P.grammarRead ||= {};
  for (const r of gRoutes(unit).slice(0,gRoutes(unit).indexOf(route))) {
    const g=r.startsWith('section:')?unit.sections[+r.split(':')[1]].check:unit.exercises.find(g=>r==='exercise:'+g.id);
    if(g)P.grammar[grammarKey(unit,g)]={correct:g.questions.length,total:g.questions.length};
    else P.grammarRead[unit.id+'/'+r]=true;
  }
  save(); gStart(unit.id,route);
}"""


def prepare(page, number, route):
    page.evaluate(PREPARE, [number, route])
    page.locator('.gplayer').wait_for()


def capture(page, output, width, name, results, axe_path=None):
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(120)
    info=page.evaluate("""()=>{
      const root=document.querySelector('.gplayer'), body=root.querySelector('.pbody'), field=root.querySelector('#g-answer');
      const r=field?.getBoundingClientRect(), b=body.getBoundingClientRect();
      return {width:innerWidth,docWidth:document.documentElement.scrollWidth,playerWidth:root.scrollWidth,
        bodyWidth:body.clientWidth,bodyScrollWidth:body.scrollWidth,fieldVisible:r? r.top>=b.top-1 && r.bottom<=b.bottom+1:null,
        header:root.querySelector('.gcontext-title')?.innerText, active:root.querySelector('.gdesign-rail [aria-current=step]')?.innerText,
        images:[...root.querySelectorAll('img')].filter(x=>x.complete&&!x.naturalWidth).map(x=>x.src),
        hearts:root.querySelectorAll('.ghearts').length,pilot:root.dataset.gpilot};
    }""")
    assert info['pilot']=='unit48' and info['hearts']==0, (name,info)
    assert info['docWidth']<=width+1 and info['playerWidth']<=width+1 and info['bodyScrollWidth']<=info['bodyWidth']+1, (name,info)
    assert not info['images'], (name,info)
    file=f'{width}-{name}.png'; page.screenshot(path=str(output/file),animations='disabled')
    if axe_path and axe_path.exists():
        if not page.evaluate('typeof axe!=="undefined"'):page.add_script_tag(path=str(axe_path))
        info['axe']=page.evaluate("""async()=> (await axe.run(document.querySelector('.gplayer'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))""")
    info.update(name=name,file=file); results.append(info)
    print(width,name,'axe',len(info.get('axe',[])),flush=True)
    return info


def regression_view(page, url, name):
    start(page,url)
    if name=='home': pass
    elif name=='course':
        page.locator('[data-level="A0"]').first.click()
    elif name=='lesson':
        page.locator('[data-level="A0"]').first.click(); page.locator('[data-lesson]').first.click()
    elif name=='grammar': page.locator('[data-tab="grammar"]').first.click()
    elif name=='unit3': prepare(page,3,'section:0')
    elif name=='unit63': prepare(page,63,'section:0')
    elif name=='books': page.locator('[data-tab="books"]').first.click()
    elif name=='words': page.locator('[data-tab="words"]').first.click()
    elif name=='review': page.locator('[data-tab="review"]').first.click()
    elif name=='stats': page.locator('[data-tab="stats"]').first.click()
    page.evaluate("""async()=>{await document.fonts.ready; await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().width>0).map(i=>i.decode().catch(()=>{})));}""")
    page.wait_for_timeout(250)
    assert page.locator('[data-gpilot]').count()==0
    return (page.locator('#app').inner_html(), hashlib.sha256(page.screenshot(animations='disabled')).hexdigest())


def main():
    p=argparse.ArgumentParser(); p.add_argument('--site',type=Path,required=True); p.add_argument('--baseline',type=Path); p.add_argument('--output',type=Path,required=True); p.add_argument('--axe',type=Path)
    args=p.parse_args(); args.output.mkdir(parents=True,exist_ok=True)
    site,url=serve(args.site); baseline,baseurl=serve(args.baseline) if args.baseline else (None,None)
    results=[]; regression=[]; checks=[]
    def check(value,name):
        assert value,name
        checks.append(name)
    try:
        with sync_playwright() as pw:
            opt={'headless':True}
            if os.environ.get('ECD_CHROME'):opt['executable_path']=os.environ['ECD_CHROME']
            browser=pw.chromium.launch(**opt)
            for width,height in [(390,844),(768,1024),(1440,900)]:
                context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,color_scheme='light',reduced_motion='reduce')
                page=context.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
                start(page,url); prepare(page,48,'section:0'); page.locator('.gscene img').wait_for(); page.wait_for_function("document.querySelector('.gscene img').naturalWidth>0")
                capture(page,args.output,width,'theory-dialogue',results,args.axe)
                page.locator('.gforms-wide:visible, .gforms-mobile:visible').first.evaluate("e=>e.scrollIntoView({block:'start'})"); capture(page,args.output,width,'theory-table',results,args.axe)
                page.locator('[data-gart]').first.click(); check(page.locator('#g-art-modal').is_visible(),f'{width} original artwork enlargement'); page.keyboard.press('Escape');page.locator('#g-art-modal').wait_for(state='detached');check(page.locator('#g-art-modal').count()==0,f'{width} close with Escape')
                prepare(page,48,'exercise:48.1');page.locator('[data-gnext]').click(); check(page.locator('.g48-active-ref').inner_text().find('Segovia')>=0,f'{width} active group facts')
                info=capture(page,args.output,width,'practice',results,args.axe);check(info['fieldVisible'],f'{width} first answer visible')
                if width<740:page.locator('.g48-ref summary').click()
                check(page.locator('.g48-ref .gref-mobile').is_visible() and 'Buenos Aires' in page.locator('.g48-ref').inner_text(),f'{width} full reference available')
                if width<740:page.locator('.g48-ref summary').click()
                field=page.locator('#g-answer'); field.fill('trabaja');field.press('Enter');page.locator('.pfoot .fb').wait_for();check(not page.evaluate('gResponse(G.steps[G.at]).good'),f'{width} incorrect answer through real engine');check('trabajo' in page.locator('.pfoot .fb').inner_text(),f'{width} explanation and correct answer')
                capture(page,args.output,width,'incorrect-feedback',results,args.axe)
                check(page.locator('input[data-ggap]').first.is_disabled(),f'{width} checked field cannot be overwritten')
                page.locator('[data-gfeedback-toggle]').click();check(page.locator('#g-feedback-details').is_hidden(),f'{width} collapse feedback');page.locator('[data-gfeedback-toggle]').click();check(page.locator('#g-feedback-details').is_visible(),f'{width} expand feedback')
                page.locator('[data-gnext]').click()
                page.locator('#g-answer').fill('vivimos');page.locator('[data-gexit]').click();page.locator('[data-gresume]').click()
                check(page.evaluate('G.steps[G.at].qi===1') and page.locator('#g-answer').input_value()=='vivimos',f'{width} saved draft and step resume')
                for qi in range(1,4):
                    if qi>1:page.locator('[data-gnext]').click()
                    answer=page.evaluate("gGroups(gUnit()).find(g=>g.id==='48.1').questions[G.steps[G.at].qi].answers[0].split(' ')")
                    for i,a in enumerate(answer):page.locator('input[data-ggap]').nth(i).fill(a)
                    page.locator('[data-gcheck]').click();check(page.evaluate('gResponse(G.steps[G.at]).good'),f'{width} actual multi-gap question {qi+1}')
                page.locator('[data-gnext]').click();check('3 из 4' in page.locator('.gresult').inner_text(),f'{width} result 3/4');capture(page,args.output,width,'exercise-result',results,args.axe)
                page.locator('[data-gretry-mistakes]').click();check(page.evaluate('G.steps.length===1 && G.steps[0].qi===0 && G.steps[0].correction'),f'{width} retry only original mistake');page.locator('#g-answer').fill('trabajo');page.locator('[data-gcheck]').click();check(page.evaluate('gResponse(G.steps[G.at]).good'),f'{width} correction accepted')
                prepare(page,48,'summary');capture(page,args.output,width,'summary',results,args.axe);page.locator('[data-gcheat-key="group"][data-gcheat-val="2"]').click();page.locator('[data-gcheat-key="person"][data-gcheat-val="4"]').click();check('vivís' in page.locator('.gcheat-morph-workbench').inner_text(),f'{width} interactive summary real forms')
                before=page.evaluate('JSON.stringify(P.grammar)');page.locator('[data-gnext]').click();check(page.evaluate("gRouteDone(gUnit(),'summary')") and page.evaluate('JSON.stringify(P.grammar)')==before,f'{width} summary preserves scores');capture(page,args.output,width,'unit-complete',results,args.axe)
                check(not errors,f'{width} no JS errors: {errors}');context.close()
                # Separate pristine contexts avoid carrying localStorage or progress between builds.
                if baseline:
                    # Other grammar units now intentionally use the shared design;
                    # their rollout coverage is in grammar_rollout_browser.py.
                    for name in ('home','course','lesson','grammar','books','words','review','stats'):
                        a=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,color_scheme='light',reduced_motion='reduce'); b=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,color_scheme='light',reduced_motion='reduce')
                        old=regression_view(a.new_page(),baseurl,name);new=regression_view(b.new_page(),url,name);a.close();b.close()
                        check(old[0]==new[0],f'{width} {name} exact HTML parity');regression.append({'width':width,'view':name,'htmlIdentical':True,'pixelsIdentical':old[1]==new[1]})
            dark=browser.new_context(viewport={'width':390,'height':844},color_scheme='dark',reduced_motion='reduce');page=dark.new_page();start(page,url);prepare(page,48,'exercise:48.1');page.locator('[data-gnext]').click();capture(page,args.output,390,'dark-practice',results,args.axe);dark.close();browser.close()
    finally:
        site.shutdown()
        if baseline:baseline.shutdown()
        (args.output/'verification.json').write_text(json.dumps({'captures':results,'checks':checks,'regression':regression},ensure_ascii=False,indent=2),encoding='utf-8')


if __name__=='__main__':main()
