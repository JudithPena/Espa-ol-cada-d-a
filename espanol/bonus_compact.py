"""Manual review edition, isolated from the channel and its schedule."""
import json, os, re, time
from pathlib import Path
from html import escape
from copy import copy
from . import cards, tts
from .course import Unit, parse_lesson
from .rich import RichRenderer, RichMedia, details
from .render import Renderer, LABELS, KIND_ES


def load():
    return json.loads(Path(__file__).with_name('bonus_compact.json').read_text(encoding='utf8'))

class Labels:
    _voice = Renderer._voice
    def __init__(self,course):
        self.course=course
    def _label(self,key,lesson):
        return LABELS[key][int(lesson.level=='A1')].replace('🇷🇺', '🌐')

def render_all():
    from .__main__ import build,load_settings
    course,_,_=build(load_settings())
    rr=RichRenderer(Labels(course),images=True)
    pending=[]
    old=[]
    number=150
    for m in load():
        u=Unit('bonus'+str(m['n']),23+m['n'],m['level'],m['name'],[m['goal']])
        for j,p in enumerate(m['posts']):
            l=parse_lesson(p,u,p['id'])
            code=p['id']
            number+=1
            title=f"Lección {number} · {l.level} · Tema {u.number}"
            media=[RichMedia('cover','photo',draw=lambda l=l,title=title:cards.cover(title,l.title,l.unit.title,l.kind_emoji))]
            kind=KIND_ES.get(l.kind,l.kind_label) if l.level=='A1' else l.kind_label
            out=['<figure><img src="tg://photo?id=cover"/></figure>',
                 f'<p>🇪🇸 <b>Lección {number}</b> · {l.level} · Tema {u.number}. {u.title}</p>',
                 f'<h2>{l.kind_emoji} {kind} · {l.title}</h2>']
            if not j:
                out.append('<h3>🎯 В этой теме вы научитесь:</h3><ul><li>'+m['goal'][0].lower()+m['goal'][1:]+'</li></ul>')
            offset=0
            for b in l.blocks:
                part=copy(l)
                start=len(media)
                if b.type=='words':
                    part.vocab=l.vocab[offset:] if offset else l.vocab[:p.get('split')]
                html=rr._block(b,part,media,{})
                if b.type=='words':
                    for pos,item in enumerate(media[start:],1):
                        if item.kind=='photo':
                            new_id='card'+str(pos+offset)
                            html=html.replace('?id='+item.id+'"','?id='+new_id+'"')
                            item.id=new_id
                    offset+=len(part.vocab)
                for item in media[start:]:
                    if item.kind=='audio':
                        item.title=title+' · '+l.title
                out.append(html)
            if code=='Б11.03':
                pending.extend(l.vocab)
            if old:
                out.append('<h3>🔁 '+('Вспомним' if l.level=='A0' else 'Repaso')+'</h3>')
                picks=pending[:8]
                del pending[:len(picks)]
                for w in old[len(old)%7::max(1,len(old)//7)]:
                    if len(picks)>=8:break
                    if all(x.es!=w.es for x in picks):picks.append(w)
                for k,w in enumerate(picks):
                    es='<i>'+escape(w.es)+'</i>'
                    ru=escape(w.ru)
                    out.append(details(es if k%2 else ru,'<p>'+(ru if k%2 else es)+'</p>'))
            if code!='Б11.03':pending.extend(l.vocab)
            old.extend(l.vocab)
            out.append(f'<p>#EspañolCadaDía #{l.level} #{l.kind_tag.lstrip("#")}</p>')
            yield m,j,code,''.join(out),media

def send(args, settings):
    from .telegram import TelegramAPI
    match=re.fullmatch(r'compact:(\d+)-(\d+)',args.ref)
    target=os.environ.get('TELEGRAM_REVIEW_CHAT_ID','').strip()
    if not (match and args.chat=='auto' and args.rich and not args.edit and re.fullmatch('[1-9][0-9]+',target)):
        raise ValueError('Only private review allowed')
    first,last=map(int,match.groups())
    modules=load()
    assert 1<=first<=last<=sum(1+len(m['posts']) for m in modules)
    api=TelegramAPI(settings.token,retries=1)
    print("Checking bot identity",flush=True)
    if api.get_me()['username'].lower()!='eduardo_maestro_bot':
        raise ValueError('Review bot mismatch')
    print("Checking private target",flush=True)
    chat=api.call('getChat',{'chat_id':target})
    if chat['type']!='private' or str(chat['id'])!=target:
        raise ValueError('Not a personal review chat')
    n=0
    def receipt(result,label):
        if not result.get('message_id') or str(result['chat']['id'])!=target:
            raise ValueError('Missing receipt')
        print(f'RECEIPT {n} {label} private',flush=True)
        time.sleep(1.15)
    for m,j,code,html,items in render_all():
        if j==0:
            n+=1
            if first<=n<=last:
                sep=f"🇪🇸 <b>Tema {23+m['n']} · {m['level']}</b>\n<b>{m['name']}</b>\n{m['goal']}."
                receipt(api.send_message(target,sep,silent=True),'separator')
        n+=1
        if not first<=n<=last:continue
        files={}
        media=[]
        for item in items:
            if item.kind=='photo':
                files[item.id]=(item.id+'.png',item.draw(),'image/png')
                media.append((item.id,{'type':'photo'}))
            else:
                data=tts.synthesize(item.segments,pauses=item.pauses,rate='-12%')
                files[item.id]=(item.id+'.mp3',data,'audio/mpeg')
                media.append((item.id,dict(type='audio',title=item.title,performer='Español cada día',duration=tts.duration(data))))
        receipt(api.send_rich_message(target,html,media,files,silent=True),code)
    return 0
