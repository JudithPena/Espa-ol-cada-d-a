"""Visual gallery and representative interaction/regression checks for Stage 7.3."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from html import escape
from hashlib import sha256
import json
from pathlib import Path
import threading

from course_folio_browser import serve, dump, page_open, launch, START, JUMP, MAP, METRIC, TAGS, WIDTHS, THEMES


def representative(inventory):
    out = {}
    for L in inventory['lessons']:
        for i, st in enumerate(L['steps']):
            key = st['type']
            record = {'id':L['id'],'i':L['i'],'n':L['n'],'level':L['level'],'title':L['title'],'slide':i+1}
            out.setdefault(key,record)
            if st['art']:
                out.setdefault(key+'-art',record)
            if st.get('artKind'):
                out.setdefault('word-'+st['artKind'],record)
            if st.get('details'):
                out.setdefault('word-details',record)
            if st.get('tableArt'):
                out.setdefault('theory-table-art',record)
            if L['id']=='saludos/vocab1' and i==1:
                out.setdefault('pilot-A0-5',record)
            if st['listen']:
                out.setdefault(key+'-listen',record)
            if st['source']:
                out.setdefault(key+'-source',record)
            for block in st['blocks']:
                out.setdefault('theory-'+block,record)
    # One photograph per unique real screen; retain every representative category.
    by_screen = {}
    for kind,row in out.items():
        entry=by_screen.setdefault((row['id'],row['slide']),{**row,'types':[]})
        entry['types'].append(kind)
    return list(by_screen.values())


def axe(page, root):
    return page.evaluate('''([root,tags])=>axe.run(document.querySelector(root),{runOnly:{type:'tag',values:tags}}).then(r=>r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,detail:n.failureSummary}))})))''',[root,TAGS])


def axe_job(args, theme, lessons):
    from playwright.sync_api import sync_playwright
    out={'theme':theme,'lessons':len(lessons),'slides':0,'failures':[]}
    with sync_playwright() as p:
        browser=launch(p,args);ctx,page,ls,external,errors=page_open(browser,args,'after',390,theme)
        page.add_script_tag(path=str(args.axe))
        try:
            for row in lessons:
                steps=page.evaluate(START,row['i'])
                for i in range(len(steps)):
                    page.evaluate(JUMP,i);a=axe(page,'.player');out['slides']+=1
                    if a:out['failures'].append({'id':row['id'],'slide':i+1,'violations':a})
            out['errors']=errors;out['external']=sorted(set(external))
        finally:ctx.close();browser.close()
    print('axe',theme,lessons[0]['id'],len(lessons),out['slides'],len(out['failures']),flush=True)
    return out


def axe_all(args, inv):
    result={'width':390,'tags':TAGS,'jobs':[],'errors':[]}
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        jobs=[pool.submit(axe_job,args,theme,inv['lessons'][i:i+26]) for theme in ['light','dark'] for i in range(0,len(inv['lessons']),26)]
        for job in as_completed(jobs):
            try:result['jobs'].append(job.result())
            except Exception as exc:result['errors'].append(repr(exc))
            dump(args.output/'axe-all.json',result)
    return result


def gallery(args, reps):
    from playwright.sync_api import sync_playwright
    shots=args.output/'screenshots';shots.mkdir(exist_ok=True)
    records=[]; problems=[]; axe_records=[]
    with sync_playwright() as p:
        browser=launch(p,args)
        for mode in ['before','after']:
            for theme in ['light','dark']:
                for width in [390,768,1440]:
                    ctx,page,lessons,external,errors=page_open(browser,args,mode,width,theme)
                    if args.axe and width==390:page.add_script_tag(path=str(args.axe))
                    for number, row in enumerate(reps):
                        page.evaluate(START,row['i']);page.evaluate(JUMP,row['slide']-1)
                        page.evaluate(METRIC)
                        f=f'{mode}-{theme}-{width}-{number:02}.png'
                        page.screenshot(path=str(shots/f),animations='disabled')
                        records.append({**row,'mode':mode,'theme':theme,'width':width,'file':f})
                        if args.axe and width==390:
                            a=axe(page,'.player');axe_records.append({'mode':mode,'theme':theme,'id':row['id'],'slide':row['slide'],'violations':a})
                    for level in ['A0','A1']:
                        for state in ['fresh','partial','closed','complete','outdated','noaudio','owner']:
                            page.evaluate(MAP,{'level':level,'state':state});page.evaluate(METRIC)
                            f=f'{mode}-{theme}-{width}-map-{level}-{state}.png'
                            page.screenshot(path=str(shots/f),animations='disabled')
                            records.append({'id':f'map-{level}-{state}','level':level,'title':f'Карта {level}: {state}','slide':0,'types':['map',state],'mode':mode,'theme':theme,'width':width,'file':f})
                            if args.axe and width==390:
                                a=axe(page,'main');axe_records.append({'mode':mode,'theme':theme,'id':f'map-{level}-{state}','slide':0,'violations':a})
                        page.evaluate(MAP,{'level':level,'state':'partial'})
                        page.locator('.unit').first.evaluate("e=>e.scrollIntoView({block:'start'})")
                        f=f'{mode}-{theme}-{width}-map-{level}-route.png';page.screenshot(path=str(shots/f),animations='disabled')
                        records.append({'id':f'map-{level}-route','level':level,'title':f'Карта {level}: маршрут и уроки','slide':0,'types':['map','route'],'mode':mode,'theme':theme,'width':width,'file':f})
                    # Real feedback and result states, through normal click handlers.
                    for id,wrong,kind in [('saludos/vocab1',False,'result-pass'),('familia/repaso',True,'result-fail'),('final/examen',False,'result-A1')]:
                        L=next(L for L in lessons if L['id']==id)
                        def result_shot():
                            f=f'{mode}-{theme}-{width}-{kind}.png';page.screenshot(path=str(shots/f),animations='disabled',full_page=True)
                            records.append({'id':f'{id}-{kind}','level':L['level'],'title':f"{L['title']} · {'Пройден' if not wrong else 'Не сдан'}",'slide':0,'types':['result',kind],'mode':mode,'theme':theme,'width':width,'file':f})
                            if args.axe and width==390:axe_records.append({'mode':mode,'theme':theme,'id':f'{id}-{kind}','slide':0,'violations':axe(page,'.result')})
                        play_flow(page,L,wrong,result_shot)
                        if args.axe and width==390:page.add_script_tag(path=str(args.axe))
                    # Feedback for a real choice, revealed by the real click.
                    L=next(L for L in lessons if L['id']=='saludos/vocab1')
                    for wrong in [False,True]:
                        page.evaluate(START,L['i']);page.evaluate(JUMP,page.evaluate("()=>S.steps.findIndex(s=>s.type==='mc'&&!s.say)"));page.evaluate(PLAY,wrong)
                        f=f'{mode}-{theme}-{width}-feedback-{wrong}.png';page.screenshot(path=str(shots/f),animations='disabled')
                        records.append({'id':f'feedback-{wrong}','level':L['level'],'title':'Правильный ответ' if not wrong else 'Обратная связь при ошибке','slide':0,'types':['feedback'],'mode':mode,'theme':theme,'width':width,'file':f})
                        if args.axe and width==390:axe_records.append({'mode':mode,'theme':theme,'id':f'feedback-{wrong}','slide':0,'violations':axe(page,'.player')})
                    problems.append({'mode':mode,'width':width,'theme':theme,'errors':errors,'external':sorted(set(external))})
                    ctx.close()
                    print('gallery',mode,theme,width,len(reps)+21,flush=True)
                    dump(args.output/'gallery.json',records);dump(args.output/'axe.json',axe_records)
        browser.close()
    write_gallery(args,records)
    return {'screenshots':len(records),'representatives':len(reps),'axe':axe_records,'errors':problems}


def write_gallery(args, records):
    groups={}
    for r in records:
        key=(r['id'],r['slide'],r['theme'],r['width'])
        groups.setdefault(key,{})[r['mode']]=r
    cards=[]
    for (id, slide, theme, width), pair in groups.items():
        if set(pair)!={'before','after'}:continue
        b,a=pair['before'],pair['after']
        title=escape(f"{a['level']} · {a['title']}"+(f" · слайд {slide}" if slide else ''))
        kinds=' · '.join(a['types'])
        cards.append(f'''<article data-width="{width}" data-theme="{theme}" data-types="{escape(' '.join(a['types']))}"><h2>{title}</h2><p>{width}px · {theme} · {escape(kinds)}</p><div class="pair"><figure><figcaption>До (после PR #93)</figcaption><a href="screenshots/{b['file']}" target="_blank"><img src="screenshots/{b['file']}" loading="lazy" alt="До: {title}"></a></figure><figure><figcaption>После · 7.3</figcaption><a href="screenshots/{a['file']}" target="_blank"><img src="screenshots/{a['file']}" loading="lazy" alt="После: {title}"></a></figure></div></article>''')
    categories=sorted({t for r in records for t in r['types']})
    options=''.join(f'<option>{escape(t)}</option>' for t in categories)
    html='''<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ECD 2.0 · галерея этапа 7.3</title><style>body{font:16px system-ui;background:#f5f5ef;color:#172342;margin:0}header{background:#2346c4;color:white;padding:28px max(16px,calc((100% - 1080px)/2));position:sticky;top:0;z-index:2}header h1{font-size:24px;margin:0 0 10px}header a{color:white}nav{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px}select{font:inherit;padding:8px;border-radius:8px}main{max-width:1200px;margin:auto;padding:20px}article{padding:16px 0 32px;border-bottom:1px solid #d1daed}h2{font-size:20px;margin:0}p{color:#485473}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0;min-width:0}figcaption{font-weight:800;padding:8px}img{max-width:100%;display:block;border:1px solid #c6cfe4;border-radius:8px;background:white}a:focus-visible,select:focus-visible{outline:3px solid #e59a0c;outline-offset:3px}@media(max-width:660px){.pair{grid-template-columns:1fr}header{position:static}}</style><header><h1>ECD Design 2.0 · этап 7.3</h1><div>Черновик, не опубликован · <a href="/">новый сайт</a> · <a href="/before.html">исходный сайт</a> · <a href="/verification.json">матрица</a></div><nav><label>Ширина <select id="w"><option>390</option><option>768</option><option>1440</option><option value="">Все</option></select></label><label>Тема <select id="t"><option>light</option><option>dark</option><option value="">Обе</option></select></label><label>Формат <select id="k"><option value="">Все</option>OPTIONS</select></label></nav></header><main>CARDS</main><script>const filter=()=>{for(const a of document.querySelectorAll('article'))a.hidden=!!((w.value&&a.dataset.width!==w.value)||(t.value&&a.dataset.theme!==t.value)||(k.value&&!a.dataset.types.split(' ').includes(k.value)))};for(const e of document.querySelectorAll('select'))e.addEventListener('change',filter);filter()</script>'''
    (args.output/'gallery.html').write_text(html.replace('OPTIONS',options).replace('CARDS',''.join(cards)),encoding='utf-8')


PLAY = '''wrong=>{
 if(S.kind==='result')return 'result';const st=S.steps[S.at],s=S.state;
 const click=sel=>{const el=document.querySelector(sel);if(!el)throw Error('missing '+sel);el.click()};
 if(s.result){click('[data-next]');return 'feedback';}
 if(st.say&&!st.noaudioUsed&&document.querySelector('[data-noaudio]')){click('[data-noaudio]');return 'noaudio';}
 if(['intro','word','theory','task','deferred','chatlog'].includes(st.type)){click('[data-primary]');return st.type;}
 if(st.type==='mc'){click(`[data-opt="${wrong?(st.correct+1)%st.options.length:st.correct}"]`);return 'mc';}
 if(st.type==='write'){const f=document.querySelector('#wans');if(!f){click('[data-noaudio]');return 'noaudio'}f.value=wrong?'xxx':st.a[0];f.dispatchEvent(new Event('input',{bubbles:true}));click('[data-primary]');return 'write';}
 if(st.type==='match'){const k=st.pairs.findIndex((_,i)=>!s.done.includes(i));click(`[data-m="l:${k}"]`);const target=wrong?st.pairs.findIndex((_,i)=>i!==k&&!s.done.includes(i)):k;click(`[data-m="r:${target<0?k:target}"]`);return 'match';}
 if(st.type==='build'){const target=(s.cands?.[0]||tokens(st))[s.n];const good=s.tiles.findIndex((t,k)=>!s.used[k]&&tileKey(t)===tileKey(target));const bad=s.tiles.findIndex((t,k)=>!s.used[k]&&k!==good);click(`[data-pick="${wrong&&bad>=0?bad:good}"]`);return 'build';}
 if(st.type==='sort'){const right=s.order[s.k][1];const n=st.groups.length;click(`[data-sg="${wrong?(right+1)%n:right}"]`);return 'sort';}
 if(st.type==='compose'){click('[data-cosample]');return 'compose-sample';}
 throw Error(st.type);
}'''


def play_flow(page, L, wrong, on_result=None):
    page.evaluate(START,L['i'])
    actions=Counter();wronged=set();seen=set()
    for _ in range(900):
        state=page.evaluate("()=>({kind:S.kind,at:S.at,type:S.steps?.[S.at]?.type,result:S.state?.result})")
        if state['kind']=='result':break
        seen.add(state['at'])
        bad=wrong and state['type'] in ['mc','write','match','sort','build'] and not state['result'] and state['at'] not in wronged
        action=page.evaluate(PLAY,bad);actions[action]+=1
        if bad and action in ['mc','write','match','sort','build']:wronged.add(state['at'])
        page.wait_for_timeout(10)
    else:raise RuntimeError(f"did not finish {L['id']}: {dict(actions)}")
    result=page.evaluate('''()=>{
      const id=LESSONS[S.li].id, preview=COURSE.preview, units=COURSE.openUnits;
      COURSE.preview=false;COURSE.openUnits=COURSE.units.map(u=>u.number);
      const nextOpen=S.li+1<LESSONS.length?isOpen(S.li+1):null;
      COURSE.preview=preview;COURSE.openUnits=units;
      return {score:S.score,graded:S.graded,passed:S.passed,noaudio:S.noaudio,xp:S.xp,stars:S.stars,done:P.done[id]||null,version:P.ver[id]||null,control:P.ctl[id]||null,nextOpen,learned:S.learned.map(w=>w.es)};
    }''')
    if on_result:on_result()
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function("()=>typeof LESSONS!=='undefined' && !!document.querySelector('.top')")
    result['persisted']=page.evaluate('id=>!!P.done[id]',L['id'])
    page.evaluate('()=>Promise.all([...new Map(LESSONS.filter((_,i)=>["A0","A1"].includes(levelOf(i))).map(L=>[L._data?.url,L._data])).values()].filter(Boolean).map(dataLoad))')
    return {'id':L['id'],'wrong':wrong,'seen':len(seen),'actions':dict(actions),'result':result}


def response_matrix(args, inv):
    """Check live response states, not fabricated score/state objects."""
    from playwright.sync_api import sync_playwright
    reps={}
    for L in inv['lessons']:
        for i,st in enumerate(L['steps']):
            if st['type'] in ['mc','write','match','build','sort','compose'] and not st['listen']:
                reps.setdefault(st['type'],(L,i))
    rows=[];results=[];errors=[]
    with sync_playwright() as p:
        b=launch(p,args);ctx,page,ls,external,page_errors=page_open(b,args,'after',390,'light')
        if args.axe:page.add_script_tag(path=str(args.axe))
        for kind,(L,index) in reps.items():
            for wrong in ([False] if kind=='compose' else [False,True]):
                for theme in THEMES:
                    page.emulate_media(color_scheme=theme)
                    for width in WIDTHS:
                        page.set_viewport_size({'width':width,'height':860})
                        page.evaluate(START,L['i']);page.evaluate(JUMP,index)
                        if wrong:
                            page.evaluate(PLAY,True)
                        else:
                            for _ in range(100):
                                page.evaluate(PLAY,False)
                                if page.evaluate('()=>!!S.state?.result'):break
                            else:raise RuntimeError(f'no result {kind} {L["id"]}')
                        state=page.evaluate('()=>({result:S.state.result||null,err:S.state.err||0,tries:S.state.tries||0})')
                        m=page.evaluate(METRIC)
                        a=axe(page,'.player') if args.axe and width==390 else []
                        rows.append({'type':kind,'id':L['id'],'slide':index+1,'wrong':wrong,'state':state,'theme':theme,'width':width,'axe':a,**m})
        for id,wrong in [('saludos/vocab1',False),('familia/repaso',True),('final/examen',False)]:
            L=next(L for L in ls if L['id']==id)
            def inspect_result():
                for theme in THEMES:
                    page.emulate_media(color_scheme=theme)
                    for width in WIDTHS:
                        page.set_viewport_size({'width':width,'height':860})
                        m=page.evaluate(METRIC);a=axe(page,'.result') if args.axe and width==390 else []
                        results.append({'id':id,'wrong':wrong,'theme':theme,'width':width,'axe':a,**m})
            play_flow(page,L,wrong,inspect_result)
            if args.axe:page.add_script_tag(path=str(args.axe))
        errors=page_errors;ctx.close();b.close()
    report={'responses':rows,'results':results,'errors':errors,'external':sorted(set(external))}
    dump(args.output/'response-matrix.json',report)
    return report


def interaction_checks(args, inv):
    from playwright.sync_api import sync_playwright
    out={}; selected=[]
    for key in ['saludos/vocab1','sort','build','compose','control','final/examen','final/fin']:
        L=next((L for L in inv['lessons'] if L['id']==key or L['check']==key or any(s['type']==key for s in L['steps'])),None)
        if L and L not in selected:selected.append(L)
    with sync_playwright() as p:
        b=launch(p,args)
        for mode in ['before','after']:
            out[mode]={'flows':[],'regression':{},'interactions':{}}
            for L in selected:
                for wrong in [False,True]:
                    ctx,page,ls,external,errors=page_open(b,args,mode,390,'light')
                    try:out[mode]['flows'].append(play_flow(page,L,wrong))
                    except Exception as exc:out[mode]['flows'].append({'id':L['id'],'wrong':wrong,'error':repr(exc)})
                    finally:ctx.close()
                    print('flow',mode,L['id'],wrong,json.dumps(out[mode]['flows'][-1].get('result',out[mode]['flows'][-1].get('error')),ensure_ascii=True),flush=True)
            ctx,page,ls,external,errors=page_open(b,args,mode,390,'light')
            try:
                L=next(L for L in ls if L['id']=='saludos/vocab1');page.evaluate(START,L['i']);page.evaluate(JUMP,1)
                media={}
                if page.locator('.aud button').count():
                    for index,key in [(0,'wordAudio'),(1,'slowAudio')]:
                        page.locator('.aud button').nth(index).click();page.wait_for_timeout(500)
                        media[key]=page.evaluate("()=>({time:player?.currentTime,ready:player?.readyState,rate:player?.playbackRate,error:player?.error?.code})")
                page.evaluate("()=>{P.autoDlg=true;S.at=S.steps.findIndex(st=>st.blocks?.some(b=>b.t==='dialogue'));S.state=null;render();}");page.wait_for_timeout(950)
                media['autoplay']=page.evaluate("()=>({on:document.querySelectorAll('.msg.on').length,mode:DLG.mode,time:player?.currentTime,ready:player?.readyState,at:S.at})")
                page.wait_for_timeout(600);media['autoplay']['after']=page.evaluate('()=>S.at')
                if page.locator('[data-dlg-rate="0.75"]').count():
                    page.locator('[data-dlg-rate="0.75"]').click();media['dialogueSpeed']=page.locator('[data-dlg-rate="0.75"]').get_attribute('aria-pressed')
                    page.locator('[data-dlg-tr]').first.click();media['dialogueTranslation']=page.locator('[data-dlg-tr]').first.get_attribute('aria-pressed')
                media['listening']=[]
                for slide in [16,18]:
                    for wrong in [False,True]:
                        page.evaluate(START,L['i']);page.evaluate(JUMP,slide)
                        if page.locator('.listen [data-say]').count():
                            page.locator('.listen [data-say]').first.click();page.wait_for_timeout(400)
                        status=page.evaluate("()=>({canSay:!!canSay(S.steps[S.at].say),time:player?.currentTime,ready:player?.readyState,hasAnswer:!!document.querySelector('[data-opt]'),fallback:!!document.querySelector('[data-noaudio]')})")
                        if not status['hasAnswer'] and status['fallback']:page.locator('[data-noaudio]').click()
                        if page.locator('[data-opt]').count():
                            page.evaluate("wrong=>document.querySelector(`[data-opt='${wrong?(S.steps[S.at].correct+1)%S.steps[S.at].options.length:S.steps[S.at].correct}']`).click()",wrong)
                            status['feedback']=page.evaluate('()=>S.state.result')
                        media['listening'].append({'slide':slide+1,'wrong':wrong,**status})
                out[mode]['interactions']['media']=media
                page.evaluate(START,L['i']);page.evaluate(JUMP,5);out[mode]['interactions']['unfinishedBefore']=page.evaluate('()=>S.at')
                page.reload(wait_until='domcontentloaded');page.wait_for_function("()=>typeof LESSONS!=='undefined'&&!!document.querySelector('.top')&&dataLoaded.has(COURSE.resources.common.url)")
                out[mode]['interactions']['unfinishedAfter']=page.evaluate('()=>S?.at??null')
                page.evaluate('()=>Promise.all([...new Map(LESSONS.filter((_,i)=>["A0","A1"].includes(levelOf(i))).map(L=>[L._data?.url,L._data])).values()].filter(Boolean).map(dataLoad))')
                page.evaluate(START,L['i']);page.evaluate(JUMP,1)
                if mode=='after':
                    art=page.locator('[data-folio-art]').first;art.focus();art.press('Enter');page.wait_for_selector('dialog[open]');page.keyboard.press('Escape');page.wait_for_function("()=>!document.querySelector('dialog[open]')&&document.activeElement.hasAttribute('data-folio-art')")
                    out[mode]['interactions']['zoomEscapeFocus']=True
                    art.click();page.locator('[data-folio-art-close]').click();page.wait_for_function("()=>document.activeElement.hasAttribute('data-folio-art')");out[mode]['interactions']['zoomCloseFocus']=True
                    for w in [746,747,1440]:
                        page.set_viewport_size({'width':w,'height':860});m=page.evaluate(METRIC);out[mode]['interactions'][f'container-{w}']=m
                    page.evaluate("()=>document.querySelector('.player').style.width='640px'");out[mode]['interactions']['narrow']=page.evaluate(METRIC)
                    page.evaluate("()=>document.querySelector('.player').style.width=''")
                    page.set_viewport_size({'width':390,'height':860})
                    page.evaluate(START,L['i']);page.evaluate(JUMP,page.evaluate("()=>S.steps.findIndex(st=>st.type==='mc'&&!st.say)"));page.evaluate(PLAY,True)
                    page.emulate_media(reduced_motion='no-preference');out[mode]['interactions']['motion']=page.evaluate("()=>getComputedStyle(document.querySelector('.fb h3')).animationName")
                    page.emulate_media(reduced_motion='reduce');out[mode]['interactions']['reducedMotion']=page.evaluate("()=>getComputedStyle(document.querySelector('.fb h3')).animationName")
                    page.evaluate(MAP,{'level':'A1','state':'partial'});page.locator('.map-topics summary').click();page.locator('[data-topic-jump]').last.click();out[mode]['interactions']['topicFocus']=page.evaluate("()=>document.activeElement.id.startsWith('unit-')")
                    # Exercise art is enlargeable without disclosing the answer in its accessible name.
                    for id,slide in [('en_clase/vocab1',5),('cosas/vocab1',15)]:
                        item=next(x for x in ls if x['id']==id);page.evaluate(START,item['i']);page.evaluate(JUMP,slide-1)
                        qart=page.locator('.folio-art-qpic').first;name=qart.get_attribute('aria-label');src=qart.locator('img').get_attribute('src');qart.click();page.wait_for_selector('dialog[open]')
                        out[mode]['interactions'][f'zoom-{id}']={'noAnswerInName':name=='Увеличить иллюстрацию','sameImage':page.locator('dialog[open] img').get_attribute('src').endswith(src)}
                        page.keyboard.press('Escape');page.wait_for_function("()=>!document.querySelector('dialog[open]')&&document.activeElement.hasAttribute('data-folio-art')")
                    finale=next(x for x in ls if x['id']=='final/fin');page.evaluate(START,finale['i']);page.evaluate(JUMP,4)
                    content=page.locator('.pbody');content.focus();content.press('PageDown');page.wait_for_timeout(250);out[mode]['interactions']['scrollKeyboard']=page.evaluate("()=>document.activeElement.classList.contains('pbody')&&document.querySelector('.pbody').scrollTop>0")
                # Actual map handlers: an unopened A1 lesson stays unopened; A0 can be opened and exited.
                page.evaluate(MAP,{'level':'A1','state':'fresh'});page.locator('.step').first.click()
                out[mode]['interactions']['lockedA1']=page.evaluate('()=>S===null')
                page.evaluate(MAP,{'level':'A0','state':'fresh'});page.locator('.step').first.click();page.wait_for_selector('.player')
                out[mode]['interactions']['openedA0']=page.evaluate('()=>S?.kind==="lesson"&&levelOf(S.li)==="A0"');page.locator('[data-quit]').click();page.wait_for_selector('.path')
                out[mode]['interactions']['returnedMap']=page.evaluate('()=>S===null&&view.tab==="course"&&view.level==="A0"')
                # Same DOM for untouched surfaces, with fresh synthetic progress.
                for view in ['home','grammar','books','words','review','stats','A2']:
                    dom=page.evaluate('''async t=>{S=null;G=null;P=fresh();ownerAccess=false;COURSE.preview=true;view.tab=t==='A2'?'course':t;view.level=t==='A2'?'A2':null;if(t==='books')await dataLoad(COURSE.resources.books);renderView();return app.innerHTML}''',view)
                    out[mode]['regression'][view]=sha256(dom.encode()).hexdigest()
                dom=page.evaluate('''async()=>{const i=LESSONS.findIndex((_,i)=>levelOf(i)==='A2');await dataLoad(LESSONS[i]._data);P=fresh();startLesson(i);clearTimeout(autoTimer);stopSpeech();return app.innerHTML}''')
                out[mode]['regression']['A2-lesson']=sha256(dom.encode()).hexdigest()
            except Exception as exc:out[mode]['interactionError']=repr(exc)
            finally:ctx.close()
        b.close()
    out['regressionEqual']=out['before']['regression']==out['after']['regression']
    out['flowEqual']=[]
    for x,y in zip(out['before']['flows'],out['after']['flows']):
        # Completion timestamps are not a design invariant; compare outcome values.
        keys=['score','graded','passed','noaudio','xp','stars','persisted','nextOpen','learned']
        def without_date(value):return {k:v for k,v in value.items() if k!='at'} if value else value
        same='result' in x and 'result' in y and all(x['result'].get(k)==y['result'].get(k) for k in keys) and all(without_date(x['result'].get(k))==without_date(y['result'].get(k)) for k in ['done','version','control'])
        out['flowEqual'].append({'id':x['id'],'wrong':x['wrong'],'equal':same})
    dump(args.output/'interactions.json',out)
    return out


def main():
    ap=argparse.ArgumentParser()
    for field in ['site','baseline','output','fonts','chrome','axe']:
        ap.add_argument('--'+field,type=Path,required=field in ['site','baseline','output'])
    ap.add_argument('--port',type=int,default=8770)
    ap.add_argument('--mode',choices=['gallery','interaction','axe','response','both'],default='both')
    ap.add_argument('--workers',type=int,default=4)
    args=ap.parse_args()
    for f in ['site','baseline','output','fonts','chrome','axe']:
        val=getattr(args,f)
        if val:setattr(args,f,val.resolve())
    inv=json.loads((args.output/'inventory.json').read_text(encoding='utf-8'))
    server=serve(args);threading.Thread(target=server.serve_forever,daemon=True).start()
    failed=False
    try:
        if args.mode in ['gallery','both']:
            g=gallery(args,representative(inv));dump(args.output/'gallery-check.json',g)
            failed |= any(r['violations'] for r in g['axe'] if r['mode']=='after') or any(r['errors'] or r['external'] for r in g['errors'])
        if args.mode in ['interaction','both']:
            i=interaction_checks(args,inv)
            failed |= not i['regressionEqual'] or not all(row['equal'] for row in i['flowEqual']) or any(i[m].get('interactionError') for m in ['before','after'])
        if args.mode=='axe':
            a=axe_all(args,inv);failed |= bool(a['errors']) or any(j['failures'] or j['errors'] or j['external'] for j in a['jobs']) or sum(j['slides'] for j in a['jobs'])!=2*sum(len(L['steps']) for L in inv['lessons'])
        if args.mode=='response':
            r=response_matrix(args,inv);failed |= bool(r['errors'] or r['external']) or any(m['overflow'] or m['outside'] or m['clipped'] or m['missing'] or m['axe'] or not m['scope'] for m in r['responses']+r['results'])
    finally:server.shutdown()
    if failed:raise SystemExit(1)


if __name__=='__main__':main()
