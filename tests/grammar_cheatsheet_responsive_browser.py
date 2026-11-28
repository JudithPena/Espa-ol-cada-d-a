"""Regression of the real grammar summary player at its effective content width.

Uses isolated localhost profiles; never signs in or writes production progress.
The page is not styled or resized artificially: Chromium lays out the actual
shell (including the route rail) at each requested viewport.
"""
import argparse
from collections import Counter
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright
from grammar_unit48_pilot_browser import serve, start

WIDTHS = (320, 390, 480, 600, 768, 900, 979, 980, 981, 1024, 1100, 1280, 1440, 1920)
REPRESENTATIVES = (1, 3, 12, 17, 48, 60, 63, 76, 89, 126)
PREPARE = """async()=>{
  for(const unit of COURSE.grammar) if(unit._data) await dataLoad(unit._data);
  return COURSE.grammar.map(u=>u.number);
}"""
OPEN = """n=>{
  const unit=COURSE.grammar.find(u=>u.number===n);
  P.grammar={}; P.grammarRead={};
  for(const r of gRoutes(unit).slice(0,gRoutes(unit).indexOf('summary'))){
    const g=r.startsWith('section:')?unit.sections[+r.split(':')[1]].check:unit.exercises.find(g=>r==='exercise:'+g.id);
    if(g)P.grammar[grammarKey(unit,g)]={correct:g.questions.length,total:g.questions.length};
    else P.grammarRead[unit.id+'/'+r]=true;
  }
  gStart(unit.id,'summary');
  const state=gUnitCheatState(unit); state.recall=false;state.revealed={};state.blocks={};
  const old=document.querySelector('.gcheat'); if(old)old.outerHTML=gCheatSheet(unit);
}"""
MEASURE = """(scope=null)=>{
  const player=document.querySelector('.gplayer'), body=player?.querySelector('.pbody'),
    content=player?.querySelector('.gdesign-content')||body?.querySelector('.wrap'), sheet=player?.querySelector('.gcheat');
  if(!sheet||!content||!body)throw Error('Missing real summary player');
  const box=sheet.getBoundingClientRect(), parent=content.getBoundingClientRect(), problems=[];
  const describe=e=>e.tagName.toLowerCase()+'.'+(typeof e.className==='string'?e.className:e.getAttribute('class')||'').trim().replace(/ +/g,'.');
  const record=(e,kind,amount)=>problems.push({element:describe(e),kind,amount:Math.round(amount*100)/100,text:(e.innerText||'').slice(0,120)});
  // Check inner boxes even when a distant ancestor clips/scrolls them. A
  // clipped or ellipsized text label fails too; hiding overflow is not a fix.
  for(const e of [sheet,...(scope?[scope,...scope.querySelectorAll('*')]:sheet.querySelectorAll('*'))]){
    const r=e.getBoundingClientRect(), css=getComputedStyle(e);
    if(!r.width||!r.height||css.display==='none'||css.visibility==='hidden')continue;
    if(r.left<box.left-1||r.right>box.right+1)record(e,'outside-sheet',Math.max(box.left-r.left,r.right-box.right));
    if(e.clientWidth>0&&e.scrollWidth>e.clientWidth+1)record(e,'scroll-width',e.scrollWidth-e.clientWidth);
    if(e.matches('img')&&e.complete&&!e.naturalWidth)record(e,'broken-image',1);
  }
  if(box.left<parent.left-1||box.right>parent.right+1)record(sheet,'outside-content',Math.max(parent.left-box.left,box.right-parent.right));
  for(const e of [document.documentElement,player,body,content])if(e.scrollWidth>e.clientWidth+1)record(e,'page-overflow',e.scrollWidth-e.clientWidth);
  return {contentWidth:Math.round(parent.width),sheetWidth:Math.round(box.width),rail:!!player.querySelector('.gdesign-rail')&&getComputedStyle(player.querySelector('.gdesign-rail')).display!=='none',problems};
}"""

VARIANTS = "()=>{const measure=" + MEASURE + """;
  const unit=gUnit(), state=gUnitCheatState(unit), blocks=unit.summary.cheatSheet.blocks;
  const before=JSON.stringify(P), issues=[];let checked=0;
  for(let bIdx=0;bIdx<blocks.length;bIdx++){
    const b=blocks[bIdx], variants=[];
    const pair=(a,an,z,zn)=>{for(let i=0;i<a;i++)for(let j=0;j<z;j++)variants.push({[an]:i,[zn]:j});};
    const single=(a,key)=>{for(let i=0;i<a;i++)variants.push({[key]:i});};
    if(b.kind==='morph')pair(b.groups.length,'group',b.persons.length,'person');
    if(b.kind==='scale')pair(b.levels.length,'level',Math.max(1,b.nouns?.length||0),'noun');
    if(b.kind==='tree')single(b.nodes.length,'node');
    if(b.kind==='transform')single(b.models.length,'model');
    if(b.kind==='shift')single(b.positions.length,'pos');
    for(const variant of variants){
      state.blocks[bIdx]=variant;
      document.querySelectorAll('.gcheat-block')[bIdx].outerHTML=gCheatBlock(unit,b,bIdx);
      const result=measure(document.querySelectorAll('.gcheat-block')[bIdx]);checked++;
      if(result.problems.length)issues.push({block:bIdx,kind:b.kind,variant,...result});
    }
    delete state.blocks[bIdx];
    document.querySelectorAll('.gcheat-block')[bIdx].outerHTML=gCheatBlock(unit,b,bIdx);
  }
  if(JSON.stringify(P)!==before)throw Error('Previewing summary changed saved progress');
  return {checked,issues};
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--site', type=Path, default=Path('site'))
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--screenshots', action='store_true')
    parser.add_argument('--light-only', action='store_true', help='Local diagnostic only; CI runs both themes')
    parser.add_argument('--initial-only', action='store_true', help='Quick local diagnostic; CI checks all variants')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    server, url = serve(args.site)
    report = {'widths':list(WIDTHS), 'checks':[], 'failures':[], 'screenshots':[], 'variantChecks':0, 'variantFailures':[]}
    try:
        with sync_playwright() as pw:
            options = {'headless': True}
            if os.environ.get('ECD_CHROME'):
                options['executable_path'] = os.environ['ECD_CHROME']
            browser = pw.chromium.launch(**options)
            for theme in (('light',) if args.light_only else ('light','dark')):
                context = browser.new_context(viewport={'width':320,'height':900}, color_scheme=theme, reduced_motion='reduce',device_scale_factor=1)
                page = context.new_page(); errors=[]
                page.on('pageerror', lambda err: errors.append(str(err)))
                start(page,url)
                numbers = page.evaluate(PREPARE)
                assert len(numbers)==len(set(numbers)) and numbers, numbers
                # This number is derived from the real loaded course, not a fixture.
                for width in WIDTHS:
                    page.set_viewport_size({'width':width,'height':900})
                    for number in numbers:
                        page.evaluate(OPEN,number)
                        for recall in (False, True):
                            if recall:
                                page.locator('[data-gcheat-recall]').evaluate('button=>button.click()')
                            result = page.evaluate(MEASURE)
                            item={'unit':number,'width':width,'theme':theme,'recall':recall,**result}
                            report['checks'].append({k:v for k,v in item.items() if k!='problems'})
                            if result['problems']:
                                report['failures'].append(item)
                            if args.screenshots and not recall and number in REPRESENTATIVES and width in (320,390,979,980,981,1440,1920):
                                filename=f'{theme}-{width}-{number:03}.png'
                                page.screenshot(path=str(args.output/filename),animations='disabled')
                                report['screenshots'].append(filename)
                            if not args.initial_only:
                                variants = page.evaluate(VARIANTS)
                                report['variantChecks'] += variants['checked']
                                report['variantFailures'].extend({'unit':number,'width':width,'theme':theme,'recall':recall,**v} for v in variants['issues'])
                    print(theme,width,'checked',len(numbers)*2,'states; total failures',len(report['failures']), 'variants',report['variantChecks'],'variant failures',len(report['variantFailures']),flush=True)
                assert not errors,errors
                context.close()
            browser.close()
    finally:
        server.shutdown()
        (args.output/'verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'checks':len(report['checks']),'failures':len(report['failures']), 'variantChecks':report['variantChecks'], 'variantFailures':len(report['variantFailures']), 'problemKinds':dict(Counter(p['kind'] for item in report['failures']+report['variantFailures'] for p in item['problems']))},ensure_ascii=False))
    if report['failures'] or report['variantFailures']:
        raise SystemExit(1)


if __name__=='__main__':
    main()
