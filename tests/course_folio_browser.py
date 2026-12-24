"""Stage 7.3: local-only browser inventory, geometry matrix, gallery and asset proof.

Run against two real `python -m espanol site --preview` builds. The visual
matrix uses synthetic progress and a seeded shuffle, not a real account.
It jumps between initial slides; it is not a claim of completing every lesson.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import sys
import threading
from urllib.parse import urlsplit

WIDTHS = [320, 390, 480, 600, 768, 900, 979, 980, 981, 1024, 1100, 1280, 1440, 1920]
THEMES = ["light", "dark"]
TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'self'"


def serve(args):
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(args.site), **kw)

        def log_message(self, *a):
            pass

        def end_headers(self):
            self.send_header('Content-Security-Policy', CSP)
            self.send_header('Cache-Control', 'no-store' if urlsplit(self.path).path in ('/','/index.html','/before.html','/gallery.html','/verification.json') else 'public, max-age=3600')
            super().end_headers()

        def do_POST(self):
            self.send_error(405)

        def do_GET(self):
            path = urlsplit(self.path).path
            if path in ('/', '/index.html', '/before.html'):
                source = args.baseline if path == '/before.html' else args.site
                html = (source / 'index.html').read_text(encoding='utf-8')
                if args.fonts:
                    html = re.sub(r'<link[^>]+https://fonts\.(?:googleapis|gstatic)\.com[^>]*>\n?', '', html)
                    fonts = "@font-face{font-family:Manrope;src:url('/fonts/Manrope.ttf');font-weight:400 800;font-display:swap}@font-face{font-family:Unbounded;src:url('/fonts/Unbounded.ttf');font-weight:500 700;font-display:swap}"
                    html = html.replace('</style>', fonts + '</style>', 1)
                body = html.encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif path.startswith('/fonts/') and args.fonts and path.split('/')[-1] in ('Manrope.ttf', 'Unbounded.ttf'):
                self.directory = str(args.fonts)
                super().do_GET()
            elif path.startswith('/screenshots/') or path in ('/gallery.html', '/gallery.json', '/verification.json', '/inventory.json', '/assets.json', '/report.md'):
                self.directory = str(args.output)
                super().do_GET()
            elif path.startswith('/api/'):
                self.send_error(404)
            else:
                super().do_GET()

    class Server(ThreadingHTTPServer):
        request_queue_size = 128
        def handle_error(self, request, address):
            # Closing a browser context cancels outstanding image requests.
            if not isinstance(sys.exc_info()[1], (ConnectionResetError, ConnectionAbortedError, BrokenPipeError)):
                super().handle_error(request, address)

    return Server(('127.0.0.1', args.port), Handler)


def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')


def asset_check(args):
    def files(root):
        return {p.relative_to(root).as_posix(): sha256(p.read_bytes()).hexdigest()
                for p in root.rglob('*') if p.is_file() and p.relative_to(root).as_posix() != 'index.html'}
    def embedded(root):
        html=(root/'index.html').read_bytes().decode('utf-8')
        start=html.index('const COURSE = ')+len('const COURSE = ')
        _,length=json.JSONDecoder().raw_decode(html[start:])
        return html[start:start+length].encode('utf-8')
    before, after = files(args.baseline), files(args.site)
    before_data,after_data=embedded(args.baseline),embedded(args.site)
    data=json.loads(after_data)
    counts = Counter(p.split('/')[0] for p in after)
    delta = sorted(k for k in before.keys() | after.keys() if before.get(k) != after.get(k))
    result = {'baseline': len(before), 'candidate': len(after), 'counts': dict(counts), 'different': delta,
              'embeddedDataEqual':before_data==after_data,'embeddedDataSha256':sha256(after_data).hexdigest(),
              'embeddedLessons':len(data.get('lessons',[])),'embeddedGrammarUnits':len(data.get('grammar',[]))}
    dump(args.output / 'assets.json', result)
    return result


SETUP = '''async()=>{
  await Promise.all([...new Map(LESSONS.filter((_,i)=>['A0','A1'].includes(levelOf(i))).map(L=>[L._data?.url,L._data])).values()].filter(Boolean).map(dataLoad));
  return LESSONS.map((L,i)=>({i,id:L.id,n:L.n,unit:L.unit,level:levelOf(i),kind:L.kind,check:L.check||'',title:L.title})).filter(L=>['A0','A1'].includes(L.level));
}'''

START = '''i=>{
  clearTimeout(autoTimer); stopSpeech(); S=null; ownerAccess=false; COURSE.preview=true; P=fresh(); P.autoDlg=false; P.sound=false;
  LESSONS.slice(0,i).forEach(L=>P.done[L.id]={stars:3,acc:100});
  let seed=71+i; Math.random=()=>((seed=(seed*16807)%2147483647)/2147483647);
  startLesson(i); clearTimeout(autoTimer); stopSpeech();
  return S.steps.map(st=>({type:st.type,mode:st.mode||'',listen:!!st.say||st.type==='mf',source:st.src!=null,art:!!st.word?.img||!!st.img,
    artKind:st.type==='word'?(!st.word.img?'blank':!st.word.imgBig&&['noun','adj','word','num'].includes(st.word.pos)&&st.word.es.length<=20?'compact':'big'):'',
    tableArt:(st.blocks||st.lead||[]).some(b=>b.t==='table'&&b.rowpics&&Object.keys(b.rowpics).length),
    details:!!st.word?.noteMore?.length,blocks:(st.blocks||st.lead||[]).map(b=>b.t),chat:!!st.chat,review:!!st.review}));
}'''

JUMP = '''i=>{clearTimeout(autoTimer);stopSpeech();S.at=i;S.state=null;renderView()}'''

METRIC = '''async()=>{
 const visible=e=>{const r=e.getBoundingClientRect();return e.isConnected&&r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('dialog:not([open])')};
 let imgs=[...document.images].filter(visible); await Promise.all(imgs.map(im=>im.decode().catch(()=>{})));
 // The normal audio hydration callbacks can re-render a slide while images decode.
 // Measure the current connected images, never stale detached DOM references.
 const current=[...document.images].filter(visible);
 if(current.some(im=>!imgs.includes(im)))await Promise.all(current.map(im=>im.decode().catch(()=>{})));
 imgs=current.filter(visible);
 const outer=[document.documentElement,...document.querySelectorAll('.pbody,.pfoot,.ptop,.wcard,.theory,.prompt,.opts,.match,.bank,.sgroups,.result,.course-folio-map,.hero,.unit-head,.path,.step')].filter(visible);
 const overflow=outer.filter(e=>e.scrollWidth-e.clientWidth>1).map(e=>[typeof e.className==='string'?e.className:e.tagName,e.scrollWidth-e.clientWidth]);
 const outside=[...document.querySelectorAll('.player *, .result *, .course-folio-map *')].filter(visible).filter(e=>{const r=e.getBoundingClientRect();return (r.right>innerWidth+1||r.left< -1)&&!e.closest('.tbl')}).slice(0,10).map(e=>String(e.className||e.tagName));
 const controls=[...document.querySelectorAll('.player button:not(:disabled), .player input:not(:disabled), .player textarea:not(:disabled), .player summary, .course-folio-map button:not(:disabled)')].filter(visible);
 const clipped=controls.filter(e=>{const r=e.getBoundingClientRect();let p=e.parentElement;while(p&&p!==document.body){const s=getComputedStyle(p);if(['hidden','clip'].includes(s.overflowX)){const b=p.getBoundingClientRect();if(r.left<b.left-1||r.right>b.right+1)return true;}p=p.parentElement;}return false;}).slice(0,10).map(e=>String(e.className||e.tagName));
 const wrap=document.querySelector('.pbody .wrap'), cs=wrap&&getComputedStyle(wrap), art=document.querySelector('.folio-art-big');
 return {overflow,outside,clipped,missing:imgs.filter(e=>!e.naturalWidth).map(e=>e.getAttribute('src')),available:wrap?Math.round(wrap.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)):null,art:art?Math.round(art.getBoundingClientRect().width):null,scope:!!document.querySelector('.course-folio'),visibleImages:imgs.length,controls:controls.length};
}'''

SCAN = '''async(steps)=>{
 const go=JUMP_FUNC, measure=METRIC_FUNC;const issues=[];let images=0,controls=0;
 for(let i=0;i<steps;i++){go(i);const m=await measure();images+=m.visibleImages;controls+=m.controls;if(!m.scope||m.overflow.length||m.outside.length||m.clipped.length||m.missing.length)issues.push({slide:i+1,...m});}
 return {issues,images,controls};
}'''.replace('JUMP_FUNC', JUMP).replace('METRIC_FUNC', METRIC)


def page_open(browser, args, mode, width, theme):
    ctx = browser.new_context(viewport={'width': width, 'height': 860}, color_scheme=theme, reduced_motion='reduce', locale='ru-RU')
    url = f'http://127.0.0.1:{args.port}/'
    external, errors = [], []
    ctx.route('**/*', lambda route: route.continue_() if route.request.url.startswith((url, 'data:', 'blob:')) else (external.append(route.request.url), route.abort()))
    page = ctx.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url + ('before.html' if mode == 'before' else ''), wait_until='domcontentloaded')
    page.wait_for_function("()=>typeof LESSONS!=='undefined' && !!document.querySelector('.top') && (!COURSE.resources || dataLoaded.has(COURSE.resources.common.url))", timeout=30000)
    page.evaluate('()=>document.fonts.ready')
    lessons = page.evaluate(SETUP)
    return ctx, page, lessons, external, errors


def launch(p, args):
    kw = {'headless': True}
    if args.chrome:
        kw['executable_path'] = str(args.chrome)
    return p.chromium.launch(**kw)


def matrix_job(args, width, theme):
    from playwright.sync_api import sync_playwright
    result = {'width': width, 'theme': theme, 'lessons': 0, 'slides': 0, 'images': 0, 'controls': 0, 'issues': [], 'maps': []}
    with sync_playwright() as p:
        browser = launch(p, args)
        ctx, page, lessons, external, errors = page_open(browser,args,'after',width,theme)
        try:
            for lesson in lessons:
                steps = page.evaluate(START, lesson['i'])
                scan = page.evaluate(SCAN, len(steps))
                result['issues'].extend({'id':lesson['id'], **m} for m in scan['issues'])
                result['slides'] += len(steps)
                result['lessons'] += 1
                result['images'] += scan['images']
                result['controls'] += scan['controls']
            # All-map states are separate from initial slide matrix.
            for level in ['A0','A1']:
                for state in ['fresh','partial','complete','closed','owner','outdated','noaudio']:
                    page.evaluate(MAP, {'level':level,'state':state})
                    m = page.evaluate(METRIC)
                    result['maps'].append({'level':level,'state':state,**m})
            result['errors'], result['external'] = errors, sorted(set(external))
        finally:
            ctx.close(); browser.close()
    print(f"matrix {width} {theme}: {result['lessons']} lessons / {result['slides']} slides, {len(result['issues'])} issues", flush=True)
    return result


MAP = '''({level,state})=>{
  clearTimeout(autoTimer);stopSpeech();S=null;G=null;P=fresh();P.sound=false;P.autoDlg=false;
  COURSE.preview=false;ownerAccess=state==='owner';COURSE.openUnits=COURSE.units.map(u=>u.number);
  const ids=LESSONS.map((L,i)=>levelOf(i)===level?i:-1).filter(i=>i>=0);
  const complete=L=>{P.done[L.id]={stars:3,acc:100};P.ver[L.id]={v:L.version||1,stars:3,acc:100}};
  if(['partial','outdated','noaudio'].includes(state))LESSONS.slice(0,ids[2]).forEach(complete);
  if(state==='complete')ids.forEach(i=>complete(LESSONS[i]));
  if(state==='closed')COURSE.openUnits=COURSE.units.filter(u=>u.level!==level).map(u=>u.number);
  if(state==='outdated')P.ver[LESSONS[ids[0]].id]={v:0};
  if(state==='noaudio')P.ver[LESSONS[ids[0]].id]={v:LESSONS[ids[0]].version||1,noaudio:true};
  view.tab='course';view.level=level;renderView();window.scrollTo(0,0);
}'''


def inventory(args):
    from playwright.sync_api import sync_playwright
    rows = {}
    with sync_playwright() as p:
        browser = launch(p, args)
        for mode in ['before','after']:
            ctx,page,lessons,external,errors = page_open(browser,args,mode,390,'light')
            rows[mode] = [{**lesson, 'steps':page.evaluate(START,lesson['i'])} for lesson in lessons]
            ctx.close()
        browser.close()
    counts = {}
    for level in ['A0','A1']:
        ls = [L for L in rows['after'] if L['level']==level]
        steps = [s for L in ls for s in L['steps']]
        counts[level] = {'lessons':len(ls), 'slides':len(steps), 'types':dict(Counter(s['type'] for s in steps)), 'theory':dict(Counter(b for s in steps for b in s['blocks'])), 'listening':sum(s['listen'] for s in steps), 'source':sum(s['source'] for s in steps), 'lessonKinds':dict(Counter(L['kind'] for L in ls)), 'checks':dict(Counter(L['check'] for L in ls))}
    result={'counts':counts,'sameRuntimeInventory':rows['before']==rows['after'],'lessons':rows['after']}
    dump(args.output/'inventory.json',result)
    print(json.dumps(counts, ensure_ascii=False),flush=True)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--site', type=Path, required=True)
    parser.add_argument('--baseline', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--fonts', type=Path)
    parser.add_argument('--chrome', type=Path)
    parser.add_argument('--axe', type=Path)
    parser.add_argument('--port', type=int, default=8769)
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--widths', nargs='+', type=int, default=WIDTHS)
    parser.add_argument('--themes', nargs='+', choices=THEMES, default=THEMES)
    parser.add_argument('--serve', action='store_true')
    parser.add_argument('--inventory-only', action='store_true')
    args = parser.parse_args()
    for name in ['site','baseline','output','fonts','chrome','axe']:
        value=getattr(args,name)
        if value is not None: setattr(args,name,value.resolve())
    args.output.mkdir(parents=True, exist_ok=True)
    if args.serve:
        print(f'http://127.0.0.1:{args.port}/',flush=True);serve(args).serve_forever();return
    server=serve(args);threading.Thread(target=server.serve_forever,daemon=True).start()
    assets=asset_check(args); inv=inventory(args)
    if args.inventory_only:
        server.shutdown()
        if assets['different'] or not assets['embeddedDataEqual'] or not inv['sameRuntimeInventory']:raise SystemExit(1)
        return
    verification={'assets':assets,'inventory':inv['counts'],'sameRuntimeInventory':inv['sameRuntimeInventory'],'requested':[[w,t] for w in args.widths for t in args.themes],'matrix':[],'failedJobs':[]}
    try:
        with ThreadPoolExecutor(max_workers=args.workers) as executor:
            jobs={executor.submit(matrix_job,args,w,t):(w,t) for w in args.widths for t in args.themes}
            for job in as_completed(jobs):
                try: verification['matrix'].append(job.result())
                except Exception as exc: verification['failedJobs'].append({'job':jobs[job],'error':repr(exc)});print(jobs[job],repr(exc),flush=True)
                dump(args.output/'verification.json',verification)
    finally:
        server.shutdown()
    if verification['failedJobs'] or any(row['issues'] or row['errors'] or any(m['overflow'] or m['outside'] or m['clipped'] or m['missing'] for m in row['maps']) for row in verification['matrix']) or assets['different'] or not assets['embeddedDataEqual'] or not inv['sameRuntimeInventory']:
        raise SystemExit(1)


if __name__=='__main__':
    main()
