"""Static, content-addressed learning resources. Source content is never modified."""
from __future__ import annotations

import base64
import copy
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

IMAGE = re.compile(r'data:image/(webp|png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)')
LEVELS = ('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')


class Resources:
    def __init__(self, output: Path):
        self.output = output

    def write(self, folder: str, data: bytes, suffix: str) -> str:
        relative = f'{folder}/{hashlib.sha256(data).hexdigest()}.{suffix}'
        target = self.output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            target.write_bytes(data)
        return relative

    def images(self, value):
        if isinstance(value, dict):
            return {k: self.images(v) for k, v in value.items()}
        if isinstance(value, list):
            return [self.images(v) for v in value]
        if isinstance(value, str):
            return IMAGE.sub(lambda m: self.write('i', base64.b64decode(m[2], validate=True),
                                                  'jpg' if m[1] == 'jpeg' else m[1]), value)
        return value

    def json(self, folder: str, value, kind: str) -> dict:
        data = json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        return {'url': self.write(folder, data, 'json'), 'kind': kind}


def _write_book_audio(text: dict, resources: Resources) -> None:
    for block in text.get('blocks', []):
        source_path = block.pop('_audio_source', None)
        if source_path:
            src = Path(source_path)
            block['audio'] = resources.write('a/books', src.read_bytes(), src.suffix.lstrip('.').lower())


def split_books(site: dict, resources: Resources) -> None:
    """Retain navigation metadata; each published text has an independent resource."""
    for book in site['books']:
        for chapter in book['chapters']:
            _write_book_audio(chapter, resources)
            ref = resources.json(f'd/books/{book["id"]}', chapter, 'text')
            meta = {k: v for k, v in chapter.items() if k not in ('blocks', 'exercises')}
            chapter.clear()
            chapter.update(meta, _data=ref)
        if book.get('story'):
            text = book['story']
            _write_book_audio(text, resources)
            ref = resources.json(f'd/books/{book["id"]}', text, 'text')
            book['story'] = {k: v for k, v in text.items() if k not in ('blocks', 'exercises')}
            book['story']['_data'] = ref


def _valid_caption_spans(es: str, spans: list) -> bool:
    """Require ordered, complete coverage of the words and numbers in a cue."""
    if not isinstance(spans, list) or not spans:
        return False
    position = 0
    for span in spans:
        if not isinstance(span, list) or len(span) != 4 or not all(
            isinstance(text, str) and text.strip() for text in span
        ):
            return False
        surface = span[0]
        start = es.find(surface, position)
        end = start + len(surface)
        if (
            start < 0 or not re.search(r'[^\W_]', surface)
            or re.search(r'[^\W_]', es[position:start])
            or (start > 0 and es[start - 1].isalnum())
            or (end < len(es) and es[end].isalnum())
        ):
            return False
        position = end
    return not re.search(r'[^\W_]', es[position:])


def study_videos(directory: Path, resources: Resources) -> list[dict]:
    """Publish video lessons independently from the Telegram video roundups."""
    videos = []
    for path in sorted(directory.glob('*.json')):
        lesson = json.loads(path.read_text(encoding='utf-8'))
        if lesson.get('published') is False:
            continue
        if not re.fullmatch(r'[a-z0-9-]+', path.stem) or not lesson['title'].strip() or lesson['level'] not in LEVELS:
            raise ValueError(f'{path}: неверное имя, заголовок или уровень')
        cues = lesson['cues']
        if not cues:
            raise ValueError(f'{path}: отсутствуют субтитры')
        previous_end = 0
        for cue in cues:
            start, end = cue['start'], cue['end']
            if not previous_end <= start < end < float('inf'):
                raise ValueError(f'{path}: неверный интервал субтитров {start}–{end}')
            previous_end = end
            if 'spans' in cue:
                if not cue['ru'].strip() or not _valid_caption_spans(cue['es'], cue['spans']):
                    raise ValueError(f'{path}: неполный разбор реплики {cue["es"]!r}')
                continue
            terms = set(re.findall(r'[^\W\d_]+', cue['es'].lower()))
            words = cue['words']
            if not terms or not cue['ru'].strip() or set(words) != terms or any(
                not isinstance(info, list) or len(info) != 3 or
                not all(isinstance(text, str) and text.strip() for text in info)
                for info in words.values()
            ):
                raise ValueError(f'{path}: неполный разбор реплики {cue["es"]!r}')
        player = {'cues': cues}
        youtube, src = lesson.get('youtube'), lesson.get('source')
        duration = lesson.get('duration')
        if duration is not None:
            if not isinstance(duration, (int, float)) or not previous_end <= duration < float('inf'):
                raise ValueError(f'{path}: длительность должна покрывать все субтитры')
            player['duration'] = duration
        if youtube is not None:
            if (src or not isinstance(youtube, str) or not re.fullmatch(r'[A-Za-z0-9_-]{11}', youtube)
                    or duration is None):
                raise ValueError(f'{path}: для YouTube укажите ID и длительность, покрывающую все субтитры')
            player['youtube'] = youtube
        else:
            if src:
                url = urlsplit(src)
                if not (re.fullmatch(r'/media/[a-z0-9-]+\.mp4(?:\?v=[0-9]+)?', src)
                        or (url.scheme == 'https' and url.hostname)):
                    raise ValueError(f'{path}: source должен быть прямой HTTPS-ссылкой или маршрутом /media/*.mp4')
            else:
                src = resources.write('v', path.with_suffix('.mp4').read_bytes(), 'mp4')
            player['src'] = src
        if lesson.get('automatic') is True:
            player['automatic'] = True
        poster = path.with_suffix('.webp')
        if poster.is_file():
            player['poster'] = resources.write('v', poster.read_bytes(), 'webp')
        videos.append({'id': f'lesson-{path.stem}', 'title': lesson['title'], 'level': lesson['level'],
                       'interactive': True, 'segments': [], 'player': player,
                       **({'minutes': max(1, round(duration / 60))} if duration else {})})
    return videos


def study_video_series(directory: Path, videos: list[dict]) -> list[dict]:
    """Build the series catalog from published lessons and planned episodes."""
    available = {video['id'] for video in videos}
    series = []
    episode_ids = set()
    for path in sorted(directory.glob('*.json')):
        catalog = json.loads(path.read_text(encoding='utf-8'))
        title, level, entries = catalog['title'].strip(), catalog['level'], catalog['episodes']
        if not re.fullmatch(r'[a-z0-9-]+', path.stem) or not title or level not in LEVELS or not entries:
            raise ValueError(f'{path}: неверное имя, заголовок, уровень или список серий')
        episodes = []
        for entry in entries:
            lesson, episode_title = entry['lesson'], entry['title'].strip()
            if not re.fullmatch(r'[a-z0-9-]+', lesson) or not episode_title or lesson in episode_ids:
                raise ValueError(f'{path}: неверный или повторяющийся идентификатор серии {lesson!r}')
            episode_ids.add(lesson)
            video = f'lesson-{lesson}'
            episodes.append({'title': episode_title, 'video': video if video in available else None})
        description = catalog.get('description', '').strip()
        series.append({'id': path.stem, 'title': title, 'level': level, 'episodes': episodes,
                       **({'description': description} if description else {})})
    return series


def split_site(site: dict, output: Path, *, books_only: bool = False, video_lessons: Path | None = None) -> dict:
    """Create deployment resources from the already validated in-memory course.

    Level files are discovered from metadata, so A2–C2 require no loader changes.
    books_only is also used to measure/verify the first implementation stage.
    """
    resources = Resources(output)
    shell = resources.images(copy.deepcopy(site))
    split_books(shell, resources)
    if books_only:
        return shell
    common = {'words': [lesson['words'] for lesson in shell['lessons']],
              'avatars': shell.get('avatars', {}), 'audio': shell.get('audio', {}),
              # Формы слов нужны только внутри урока: в оболочке они занимали бы сотни килобайт.
              # Там же списки равнозначных выражений для проверки письма (meanings.yaml).
              'forms': shell.get('forms', {}), 'meanings': shell.get('meanings', {})}
    shell['resources'] = {'common': resources.json('d/common', common, 'common'),
                          'books': resources.json('d/books-catalog', shell['books'], 'books'), 'levels': {}}
    shell['books'] = []
    shell['avatars'], shell['audio'], shell['forms'], shell['meanings'] = {}, {}, {}, {}
    by_unit = {}
    units = {unit['number']: unit['level'] for unit in shell['units']}
    for lesson in shell['lessons']:
        level = units[lesson['unit']]
        if level not in LEVELS:
            raise ValueError(f'Unknown course level: {level}')
        by_unit.setdefault(lesson['unit'], []).append(copy.deepcopy(lesson))
    shell['resources']['units'] = {}
    for unit_num, lessons in by_unit.items():
        level = units[unit_num]
        ref = resources.json(f'd/levels/{level.lower()}', {'lessons': lessons}, 'level')
        shell['resources']['units'][str(unit_num)] = ref
        shell['resources']['levels'].setdefault(level, ref)
    reference_audio = {}
    for lesson in shell['lessons']:
        lesson['_data'] = shell['resources']['units'][str(lesson['unit'])]
        lesson['words'] = []
        # Список записей живых голосов нужен только внутри урока: он уже лежит в файле темы.
        reference_audio.update(lesson.pop('recordedAudio', {}))
        # Карте нужны только непустые отметки soft/control. В файле темы остаётся полный урок.
        if lesson.get('check') == '':
            del lesson['check']
        for key in ('blocks', 'quiz', 'sentences'):
            lesson.pop(key)
    grammar_audio = Path(__file__).resolve().parent.parent / 'content' / 'grammar' / 'audio'
    if reference_audio:   # странице до загрузки урока достаточно знать, что записи есть
        shell['resources']['recorded'] = True
    from .site_audio import grammar_voices, theory_voices
    lesson_audio, audio = dict(reference_audio), site.get('audio') or {}
    any_voice = {}   # та же фраза у любого персонажа курса: ключ «@голос|текст» → текст
    for key, clip in lesson_audio.items():
        if key.startswith('@'):
            any_voice.setdefault(key.split('|', 1)[1], clip)
    for unit in shell['grammar']:
        recording = grammar_audio / f'{unit["id"]}.mp3'
        if recording.is_file():
            unit['reviewAudio'] = resources.write('a/grammar', recording.read_bytes(), 'mp3')
        clips_dir = grammar_audio / unit['id']
        index = clips_dir / 'index.json'
        if index.is_file():
            manifest = json.loads(index.read_text(encoding='utf-8'))
            recordings = {}
            for phrase, filename in manifest['phrases'].items():
                source = (clips_dir / filename).resolve()
                if not source.is_relative_to(clips_dir.resolve()) or source.suffix.lower() != '.mp3':
                    raise ValueError(f'{index}: неверный путь к записи {filename}')
                if not source.is_file() or not phrase.strip():
                    raise ValueError(f'{index}: неполная запись {phrase!r}')
                relative = resources.write('a', source.read_bytes(), 'mp3')
                recordings[phrase] = Path(relative).stem
            for mapping in (manifest['questions'], manifest['previews']):
                for value in mapping.values():   # None — у вопроса нет записи диктора
                    if any(phrase is not None and phrase not in recordings for phrase in (value if isinstance(value, list) else [value])):
                        raise ValueError(f'{index}: отсутствует запись для задания')
            unit.update(recordedAudio=recordings, recordedQuestions=manifest['questions'],
                        recordedPreviews=manifest['previews'])
            reference_audio.update(recordings)
        # Голосовые реплики упражнений: сначала готовая запись живого голоса из курса, потом нейроголос.
        # Имя кириллицей не привязано к голосу, поэтому подойдёт запись любого персонажа.
        # Теория и шпаргалка без записей дикторов звучат так же.
        spoken = {**theory_voices(unit), **grammar_voices(unit)}
        clips = {text: clip for text, (key, *_) in spoken.items()
                 if (clip := lesson_audio.get(key) or lesson_audio.get(text) or (key == text and any_voice.get(text)) or audio.get(key))}
        if clips:
            unit['voiceAudio'] = clips
        ref = resources.json(f'd/grammar/{unit["id"]}', unit, 'grammar')
        # Completion badges use only routes and group IDs, never question content.
        meta = {k: unit[k] for k in ('id', 'number', 'title', 'subtitle', 'learningOrder', 'revision') if k in unit}
        meta['sections'] = [{} for _ in unit['sections']]
        meta['exercises'] = [{'id': g['id']} for g in unit['exercises']]
        unit.clear()
        unit.update(meta, _data=ref)
    if shell.get('grammarReference'):
        from .grammar_reference import reference_audio_texts
        displayed = reference_audio_texts(shell['grammarReference'], include_curated=True)
        shell['grammarReference']['audio'] = {key: value for key, value in reference_audio.items() if key in displayed}
        shell['resources']['reference'] = resources.json('d/reference', shell['grammarReference'], 'reference')
        shell['grammarReference'] = {'available': True}
    if video_lessons is not None:
        interactive_videos = study_videos(video_lessons, resources)
        shell['videoSeries'] = study_video_series(video_lessons / 'series', interactive_videos)
        shell['videos'] = interactive_videos + shell['videos']
    for video in shell['videos']:
        ref = resources.json(f'd/videos/{video["id"]}', video, 'video')
        meta = {k: v for k, v in video.items() if k not in ('segments', 'player')}
        meta['segments'] = [None] * len(video['segments'])
        video.clear()
        video.update(meta, _data=ref)
    return shell
