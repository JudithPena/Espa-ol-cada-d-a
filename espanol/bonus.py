"""Private, manual bonus preview. No channel publisher or shared progress."""
import json
import os
import re
import time
from pathlib import Path
from html import escape as e
from . import cards, tts

def fold(q, a):
    return f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>'

def compose(m, j, p, words, history):
    code = f"Б{m['n']:02}.{j:02}"
    heading = f"Бонус {code} · {m['level']}"
    title = p['title'].removeprefix('🎧 ')
    group = [words[i] for i in p['ids']]
    h = [f'<p>🇪🇸 <b>Доп. занятие · {heading}</b> · {e(m["name"])}</p>', f'<h2>{e(p["title"])}</h2>', f'<p>{e(p["lead"])}</p>']
    if group:
        h.append('<h3>🆕 Palabras</h3>')
        for w in group:
            mark = ''
            if w['src']:
                reason = 'есть в материалах видео' if '_' in w['src'] and '/' not in w['src'] else ('встречается в финальном чтении' if w['src'].startswith('final/') else 'встречалось в тексте урока')
                mark = f' · 🔎 возможный повтор ({reason})'
            h.append(f'<p>{w["icon"]} <b>{e(w["es"])}</b> [{e(w["pron"])}] — {e(w["ru"])}{mark}</p>')
    h.append('[[audio]]')
    heard = ' / '.join(p['es'])
    if p['title'].startswith('🎧'):
        h.append(fold('Открыть текст после прослушивания', heard))
    else:
        h.extend(f'<p><b>{e(t)}</b></p>' for t in p['es'])
    h.append(fold('Перевод', ' / '.join(p['ru'])))
    if p['title'].startswith('🎧'):
        h.append(fold('💡 Разбор после прослушивания',p['note']))
    else:
        h.append('<h3>💡 Разберёмся</h3><p>'+e(p['note'])+'</p>')
    h.append('<h3>✍️ Ваша очередь</h3><p>'+e(p['q'])+'</p>'+fold('Проверить себя',p['ans']))
    # Rebuild the same review sequence even when a batch starts mid-course.
    due = {}
    for step, added in enumerate(history, 1):
        for i in added:
            due[i] = (step, 0)
        chosen = sorted((i for i in due if due[i][0] <= step),
                        key=lambda i: (due[i][1], due[i][0], i))[:4]
        for i in chosen:
            count = due[i][1]
            due[i] = (step + (3, 7, 14, 30, 60)[min(count,4)], count+1)
    picks = [words[i] for i in chosen] if history else []
    if picks:
        h.append('<h3>🔁 Repaso</h3>')
        for k,w in enumerate(picks):
            h.append(fold(w['ru'],w['es']) if k != 1 else fold(w['es'],w['ru']))
    h.append(f'<p>#бонус #Б{m["n"]:02} #{m["level"]}</p>')
    return code,heading,title,group,''.join(h)

def sound(p, group):
    parts = []
    for w in group:
        x = w['es'].replace(' / ','. ')
        if x.endswith('/a'):
            x = x[:-2]+'. '+x[:-3]+'a'
        parts.append(x.rstrip('.'))
    segs = []
    if parts:
        segs.append(('f1','. '.join(parts)+'.'))
    roles = p.get('roles','')
    if roles:
        assert len(roles)==len(p['es'])
        segs.extend(({'a':'f1','b':'m1','c':'f2'}[r],t) for r,t in zip(roles,p['es']))
    else:
        segs.append(('m1' if parts else 'f1',' '.join(p['es'])))
    for attempt in range(3):
        try:
            audio=tts.synthesize(segs,rate='-12%',pauses=True)
            if len(audio)>1500:
                return audio
        except Exception:
            if attempt==2:
                raise RuntimeError('Audio synthesis failed') from None
        time.sleep(2)
    raise RuntimeError('Empty audio')

def load():
    return json.loads(Path(__file__).with_name('bonus.json').read_text(encoding='utf8'))

def send(args, settings):
    from .telegram import TelegramAPI
    match=re.fullmatch(r'bonus:(\d+)-(\d+)',args.ref)
    target=os.environ.get('TELEGRAM_REVIEW_CHAT_ID','').strip()
    if not (match and args.chat=='auto' and args.rich and not args.edit and re.fullmatch('[1-9][0-9]+',target)):
        raise ValueError('Only private review allowed')
    first,last=map(int,match.groups())
    modules,words=load()
    assert 1<=first<=last<=sum(1+len(m['posts']) for m in modules)
    api=TelegramAPI(settings.token,retries=1)
    print("Checking bot identity",flush=True)
    if api.get_me()['username'].lower()!='eduardo_maestro_bot':
        raise ValueError('Review bot mismatch')
    print("Checking private target",flush=True)
    chat=api.call('getChat',{'chat_id':target})
    if chat['type']!='private' or str(chat['id'])!=target:
        raise ValueError('Not a personal review chat')
    history=[]
    n=0
    def receipt(result,label):
        if not result.get('message_id') or str(result['chat']['id'])!=target:
            raise ValueError('Missing receipt')
        print(f'RECEIPT {n} {label} private',flush=True)
        time.sleep(1.15)
    for m in modules:
        n+=1
        if first<=n<=last:
            sep=f"🇪🇸 <b>БОНУС · МОДУЛЬ Б{m['n']:02} · {m['level']}</b>\n━━━━━━━━━━━━━━\n<b>{e(m['name'])}</b>\n{e(m['goal'])}.\n\nДополнительные занятия · {len(m['posts'])} постов\nОтдельная серия Español cada día"
            receipt(api.send_message(target,sep,silent=True),'separator')
        for j,p in enumerate(m['posts'],1):
            n+=1
            if first<=n<=last:
                code,heading,title,group,h=compose(m,j,p,words,history)
                print(f'PREPARING {n} {code}',flush=True)
                audio=sound(p,group)
                pics=[cards.cover(heading,title,m['name'],'🇪🇸')]+[cards.word_card(w['es'],w['ru'],w['icon'],w['pron']) for w in group]
                media=[(f'p{i}',{'type':'photo'}) for i in range(len(pics))]
                files={f'p{i}':(f'p{i}.png',pic,'image/png') for i,pic in enumerate(pics)}
                media.append(('a1',{'type':'audio','title':code+' · '+title,'performer':'Español cada día','duration':tts.duration(audio)}))
                files['a1']=('a1.mp3',audio,'audio/mpeg')
                photos=[f'<img src="tg://photo?id=p{i}"/>' for i in range(len(pics))]
                gallery='<tg-slideshow>'+''.join(photos[1:])+'</tg-slideshow>' if len(group)>1 else ('<figure>'+photos[1]+'</figure>' if group else '')
                h='<figure>'+photos[0]+'</figure>'+h.replace('[[audio]]',gallery+'<figure><audio src="tg://audio?id=a1"></audio><figcaption>🎧 Escucha y repite</figcaption></figure>')
                receipt(api.send_rich_message(target,h,media,files,silent=True),code+' audio cards='+str(len(group)))
            history.append(p['ids'])
    return 0
