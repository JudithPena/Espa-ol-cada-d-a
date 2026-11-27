from pathlib import Path
import json, os, subprocess, sys

from espanol.config import load_settings
from espanol.telegram import TelegramAPI

targets=json.loads(Path('.github/a0-telegram-targets.json').read_text(encoding='utf-8'))
selected={int(number) for number in sys.argv[1].split(',')}
matches=sorted(((name,spec) for name,spec in targets.items() if spec['number'] in selected),
               key=lambda entry:entry[1]['number'])
assert len(matches)==len(selected),'Requested lessons do not match this release.'
settings=load_settings()
assert settings.chat_id
api=TelegramAPI(settings.token)
chat=settings.chat_id
for name,spec in matches:
    print(f"Editing lesson {spec['number']}, existing channel message {spec['id']}",flush=True)
    if spec['mode']=='rich':
        subprocess.run([sys.executable,'-m','espanol','send',str(spec['number']),'--rich','--edit',str(spec['id'])],check=True)
        continue
    assert spec['mode']=='media'
    path=Path('content/audio')/name/'legacy.mp3'
    data=path.read_bytes()
    assert len(data)>1000
    title = f"Урок {spec['number']} · " + ("Произношение" if name.startswith("start/") else "Лексика")
    media={'type':'audio','media':'attach://audio','title':title,'performer':'Español cada día','caption':spec['caption']}
    result=api.call('editMessageMedia',{'chat_id':chat,'message_id':spec['id'],'media':media},
                    files={'audio':(f"{spec['number']}.mp3",data,'audio/mpeg')})
    assert result['message_id']==spec['id']
    audio=result['audio']
    assert audio.get('title')==title and audio.get('duration',0)>0
    print(f"Updated {result['message_id']}: {audio['title']} ({audio['duration']} s)",flush=True)

