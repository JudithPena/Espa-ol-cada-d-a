"""Deployment contract: identical teaching data, bounded shell, immutable assets."""
import copy
import hashlib
import json
from pathlib import Path

import pytest

from espanol.course import load_course
from espanol.site import build_site, site_data
from espanol.site_assets import Resources, split_site, study_video_series, study_videos
from espanol.site_budget import check_budget
from espanol.wordcards import load_cards


@pytest.fixture(scope='module')
def deployed(tmp_path_factory):
    out = tmp_path_factory.mktemp('deployment')
    course, cards = load_course('content/site'), load_cards('content')
    from espanol.videos import load_videos
    videos = load_videos('content', course)
    build_site(course, cards, out / 'index.html', videos=videos)
    page = (out / 'index.html').read_text()
    shell = json.loads(page.split('const COURSE = ', 1)[1].split(';\n', 1)[0].replace('<\\/', '</'))
    return out, shell, site_data(course, cards, videos=videos)


def read(out, ref):
    path = out / ref['url']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == path.stem
    return json.loads(path.read_text())


def expected_book_audio(books, out):
    for book in books:
        for text in book['chapters'] + ([book['story']] if book.get('story') else []):
            for block in text.get('blocks', []):
                source = block.pop('_audio_source', None)
                if source:
                    audio = Path(source).read_bytes()
                    digest = hashlib.sha256(audio).hexdigest()
                    relative = f'a/books/{digest}{Path(source).suffix.lower()}'
                    assert (out / relative).read_bytes() == audio
                    block['audio'] = relative


def test_deployment_budgets_and_lazy_catalogs(deployed):
    out, shell, full = deployed
    assert {L['id']: L['check'] for L in shell['lessons'] if 'check' in L} == {
        L['id']: L['check'] for L in full['lessons'] if L['check']
    }
    report = check_budget(out)
    assert report['html_bytes'] <= report['limits']['html_bytes']
    assert set(shell['resources']['levels']) == {u['level'] for u in full['units']}
    assert all('blocks' not in L and 'quiz' not in L for L in shell['lessons'])
    assert all('questions' not in g for u in shell['grammar'] for g in u['exercises'])
    assert shell['books'] == []
    assert shell['grammarReference'] == {'available': True}
    assert len(read(out, shell['resources']['reference'])['cards']) == 14
    assert all('blocks' not in t for b in read(out, shell['resources']['books']) for t in b['chapters'] + ([b['story']] if b.get('story') else []))
    assert 'data:image' not in (out / 'index.html').read_text()
    assert 'immutable' in (out / '_headers').read_text()
    for path in (out / 'd').rglob('*.json'):
        assert 'data:image' not in path.read_text()


def test_hydration_preserves_every_field_and_answer(deployed):
    out, original_shell, full = deployed
    shell = copy.deepcopy(original_shell)
    shell['books'] = read(out, shell['resources']['books'])
    shell['grammarReference'] = read(out, shell['resources']['reference'])
    shell['lessons'] = [
        lesson
        for unit in shell['units']
        for lesson in read(out, shell['resources']['units'][str(unit['number'])])['lessons']
    ]
    for u in shell['grammar']:
        data = read(out, u['_data']); u.clear(); u.update(data)
    for v in shell['videos']:
        data = read(out, v['_data']); v.clear(); v.update(data)
    for b in shell['books']:
        for text in b['chapters'] + ([b['story']] if b.get('story') else []):
            data = read(out, text['_data']); text.clear(); text.update(data)
    common = read(out, shell.pop('resources')['common'])
    for key in ('avatars', 'audio', 'forms', 'meanings'):
        shell[key] = common[key]
    # Same external URLs for byte-identical images (including existing g/ art).
    from espanol.grammar import write_theory_illustrations
    write_theory_illustrations(full['grammar'], out)
    expected = Resources(out).images(full)
    expected_book_audio(expected['books'], out)
    reference_audio = {}
    for lesson in expected['lessons']:
        reference_audio.update(lesson.get('recordedAudio', {}))
    for unit in expected['grammar']:
        audio_root = Path('content/grammar/audio')
        recording = audio_root / f'{unit["id"]}.mp3'
        if recording.is_file():
            source = recording.read_bytes()
            digest = hashlib.sha256(source).hexdigest()
            unit['reviewAudio'] = f'a/grammar/{digest}.mp3'
            assert (out / unit['reviewAudio']).read_bytes() == source
        clips = audio_root / unit['id']
        index = clips / 'index.json'
        if index.is_file():
            manifest = json.loads(index.read_text(encoding='utf-8'))
            unit['recordedAudio'] = {}
            for phrase, filename in manifest['phrases'].items():
                source = (clips / filename).read_bytes()
                digest = hashlib.sha256(source).hexdigest()
                unit['recordedAudio'][phrase] = digest
                assert (out / 'a' / f'{digest}.mp3').read_bytes() == source
            unit['recordedQuestions'] = manifest['questions']
            unit['recordedPreviews'] = manifest['previews']
            reference_audio.update(unit['recordedAudio'])
    from espanol.grammar_reference import reference_audio_texts
    displayed = reference_audio_texts(expected['grammarReference'], include_curated=True)
    expected['grammarReference']['audio'] = {key: value for key, value in reference_audio.items() if key in displayed}
    lessons = Path('content/video_lessons')
    study = study_videos(lessons, Resources(out))
    expected['videoSeries'] = study_video_series(lessons / 'series', study)
    expected['videos'] = study
    expected.setdefault('audio', {})
    assert shell == expected
    assert common['words'] == [L['words'] for L in shell['lessons']]


def test_only_extra_is_published_in_the_site_video_catalog(deployed):
    out, shell, _ = deployed
    assert [video['id'] for video in shell['videos']] == ['lesson-extra-01']
    assert [series['id'] for series in shell['videoSeries']] == ['extra-espanol']
    assert {path.name for path in (out / 'd/videos').iterdir()} == {'lesson-extra-01'}
    for suffix in ('mp4', 'webp'):
        demo = Path(f'content/video_lessons/llaves.{suffix}').read_bytes()
        assert not (out / 'v' / f'{hashlib.sha256(demo).hexdigest()}.{suffix}').exists()


def test_video_series_publishes_only_the_available_episode(deployed):
    out, shell, _ = deployed
    series = next(item for item in shell['videoSeries'] if item['id'] == 'extra-espanol')
    assert series['level'] == 'A2'
    assert len(series['episodes']) == 13
    first, *planned = series['episodes']
    assert first == {'title': 'La llegada de Sam', 'video': 'lesson-extra-01'}
    assert all(episode['title'] and episode['video'] is None for episode in planned)
    assert next(video for video in shell['videos'] if video['id'] == first['video'])['_data']
    assert not (out / 'd/videos/lesson-extra-02').exists()


def test_extra_episode_includes_its_study_captions_in_public_site_data(deployed):
    out, shell, _ = deployed
    video = next(v for v in shell['videos'] if v['id'] == 'lesson-extra-01')
    assert video['interactive'] and 'player' not in video
    player = read(out, video['_data'])['player']
    assert player['src'] == '/media/extra-01.mp4?v=2' and 'youtube' not in player
    cues = player['cues']
    assert len(cues) >= 350
    assert all(cue['spans'] for cue in cues)
    first = {surface: (lemma, gloss) for surface, lemma, gloss, _ in cues[0]['spans']}
    assert first['Lola'] == ('Lola', 'Лолы')
    assert first['Ana'] == ('Ana', 'Аны')
    assert first['comparten'] == ('compartir', 'делят')
    receiving = next(cue for cue in cues if 'Lola recibe una carta' in cue['es'])
    assert receiving['ru'].endswith('пока Лола не получила письмо из Америки.')
    assert [span[:3] for span in receiving['spans'] if span[0] in {'recibe', 'una', 'carta'}] == [
        ['recibe', 'recibir', 'получает'],
        ['una', 'una', 'неопределённый артикль'],
        ['carta', 'la carta', 'письмо'],
    ]
    sleeping = next(cue for cue in cues if 'dormir contigo' in cue['es'])
    assert [span[:3] for span in sleeping['spans'][-2:]] == [
        ['dormir', 'dormir', 'спать'],
        ['contigo', 'contigo', 'с тобой'],
    ]
    spans = [span for cue in cues for span in cue['spans']]
    assert ['España', 'España', 'Испания', 'nombre propio'] in spans
    assert any(span[:3] == ['Está claro', 'estar claro', 'Ясно'] for span in spans)
    assert any(span[0] == 'bebecito' and span[2] == 'малышка' for span in spans)
    assert any(span[0] == 'flatmate' and span[2] == 'соседка по квартире' for span in spans)
    assert {span[0].casefold() for span in spans if len(span[0].split()) > 1} == {
        'a que sí', 'a ver', 'ahora mismo', 'algo de comer', 'all right', 'así están las cosas',
        'así que', 'at least', 'ay, dios mío', 'cuarto de baño', 'cómo estás', 'de verdad',
        'de vuelta', 'el caso es que', 'está claro', 'estás de suerte', 'fuera de moda',
        'going to', 'hasta que', 'igual que', 'lo que', 'lo siento', 'madre mía', 'me gustaría',
        'ni hablar', 'no me importa', 'no te lo pierdas', 'no tengo ni idea', 'por favor',
        'por qué', 'por supuesto', 'quiere decir', 'quieres decir', 'qué os contáis', 'qué tal',
        'room service', 'se acabó', 'sobre todo', 'tenemos que', 'tienes hambre', 'un poco',
        'un poco de', 'va de compras', 'van de compras', 'ya está bien',
    }
    assert not any('flut' in cue['es'].lower() or 'bebé fito' in cue['es'].lower() for cue in cues)
    assert player['cues'][-1]['end'] <= player['duration']


def test_books_stage_is_lossless(deployed, tmp_path):
    _, _, full = deployed
    shell = split_site(full, tmp_path, books_only=True)
    for b in shell['books']:
        for text in b['chapters'] + ([b['story']] if b.get('story') else []):
            data = read(tmp_path, text['_data']); text.clear(); text.update(data)
    expected = Resources(tmp_path).images(full)
    expected_book_audio(expected['books'], tmp_path)
    assert shell == expected


def test_hashes_change_only_for_changed_resources(tmp_path):
    writer = Resources(tmp_path)
    first = writer.json('d/test', {'text': 'one'}, 'text')
    assert first == writer.json('d/test', {'text': 'one'}, 'text')
    assert first != writer.json('d/test', {'text': 'two'}, 'text')
    assert read(tmp_path, first) == {'text': 'one'}


def test_future_levels_use_same_contract(deployed, tmp_path):
    _, _, original = deployed
    sample = copy.deepcopy(original)
    sample['units'][0]['level'] = 'C2'
    shell = split_site(sample, tmp_path)
    assert 'C2' in shell['resources']['levels']
    expected_ids = [L['id'] for L in sample['lessons'] if L['unit'] == sample['units'][0]['number']]
    assert [L['id'] for L in read(tmp_path, shell['resources']['levels']['C2'])['lessons']] == expected_ids


def test_default_html_budget_accepts_exactly_two_mb(tmp_path):
    page = tmp_path / 'index.html'
    page.write_bytes(b'x' * 2_000_000)
    assert check_budget(tmp_path)['html_bytes'] == 2_000_000
    with page.open('ab') as stream:
        stream.write(b'x')
    with pytest.raises(ValueError, match='HTML 2000001 > 2000000 bytes'):
        check_budget(tmp_path)


def test_all_three_budget_limits_block_upload(tmp_path):
    (tmp_path / 'index.html').write_text('12345')
    with pytest.raises(ValueError, match='HTML'):
        check_budget(tmp_path, html_limit=4)
    with pytest.raises(ValueError, match='Asset'):
        check_budget(tmp_path, asset_limit=4)
    with pytest.raises(ValueError, match='Files'):
        check_budget(tmp_path, file_limit=0)
    assert check_budget(tmp_path)['file_count'] == 1


def test_recorded_audio_map_stays_in_common_data(deployed, tmp_path):
    _, _, original = deployed
    sample = copy.deepcopy(original)
    sample['audio'] = {'hola': 'a/existing.mp3', '@voice|hola': 'a/dialogue.mp3'}
    shell = split_site(sample, tmp_path)
    assert shell['audio'] == {}
    assert read(tmp_path, shell['resources']['common'])['audio'] == sample['audio']


def test_lesson_recordings_stay_out_of_the_page(deployed, tmp_path):
    sample = copy.deepcopy(deployed[2])
    sample['lessons'][0]['recordedAudio'] = {'¡Hola!': 'clip'}
    shell = split_site(sample, tmp_path)
    assert shell['resources']['recorded'] is True
    assert not any('recordedAudio' in lesson for lesson in shell['lessons'])
    first = shell['lessons'][0]
    assert read(tmp_path, first['_data'])['lessons'][0]['recordedAudio'] == {'¡Hola!': 'clip'}

def test_unit63_recorded_audio_covers_theory_and_checked_questions(deployed):
    out, shell, _ = deployed
    meta = next(u for u in shell['grammar'] if u['number'] == 63)
    unit = read(out, meta['_data'])
    recordings = unit['recordedAudio']
    assert len(recordings) == 96
    for section in unit['sections']:
        for phrase, _ in section.get('examples', []):
            assert phrase in recordings
        for dialogue in section.get('dialogues', []):
            for phrase, _ in dialogue['lines']:
                assert phrase.replace('**', '') in recordings
    for group in unit['exercises']:
        phrases = unit['recordedQuestions'][group['id']]
        assert len(phrases) == len(group['questions'])
        # None — у нового вопроса нет записи диктора; у остальных запись дословно совпадает с готовой фразой.
        assert all(phrase is None or phrase in recordings for phrase in phrases)
        assert sum(phrase is not None for phrase in phrases) >= 5
    assert all((out / 'a' / f'{clip}.mp3').stat().st_size > 500 for clip in recordings.values())


def test_grammar_voice_messages_prefer_a_live_recording(deployed, tmp_path):
    from espanol.site_audio import grammar_voices
    sample = copy.deepcopy(deployed[2])
    for lesson in sample['lessons']:
        lesson.pop('recordedAudio', None)
    unit = next(u for u in sample['grammar'] if u['number'] == 66)
    (nina, (own, _)), (pablo, (other, _)) = grammar_voices(unit).items()

    def clips(recorded, neural=()):
        sample['lessons'][0]['recordedAudio'], sample['audio'] = dict(recorded), dict(neural)
        meta = next(u for u in split_site(copy.deepcopy(sample), tmp_path)['grammar'] if u['number'] == 66)
        return read(tmp_path, meta['_data']).get('voiceAudio')

    assert clips({own: 'nina', nina: 'anyone'}, {own: 'neural', other: 'neural'}) == {nina: 'nina', pablo: 'neural'}
    assert clips({nina: 'anyone', '@es-MX|' + pablo: 'stranger'}) == {nina: 'anyone'}, 'у Пабло свой голос, чужой не подойдёт'
    assert clips({}) is None
    for quote in unit['exercises'][1]['questions'][1]['quotes']:
        quote['who'] = 'Подруга'
    assert clips({'@es-MX|' + pablo: 'stranger'}) == {pablo: 'stranger'}, 'имя кириллицей не привязано к голосу'


@pytest.mark.parametrize('number', [59, 61])
def test_theory_without_studio_recordings_speaks_with_free_voices(deployed, tmp_path, number):
    """Пока нет записей дикторов, каждую фразу теории и шпаргалки 59 и 61 читают Elvira и Alvaro."""
    import sys
    sys.path.insert(0, 'tools')
    from voice_gramatica import phrases

    from espanol.site_audio import THEORY_VOICES, audio_texts, file_id, theory_voices
    sample = copy.deepcopy(deployed[2])
    unit = next(u for u in sample['grammar'] if u['number'] == number)
    voices, texts = theory_voices(unit), audio_texts(sample)
    shown = phrases(unit)[0]
    assert set(shown) <= set(voices)
    assert {voice for _, voice, _ in voices.values()} == set(THEORY_VOICES.values())
    for phrase, (_, say, _) in shown.items():
        key, voice, spoken = voices[phrase]
        assert spoken == say and texts[key] == (say.replace('siglo X', 'siglo diez'), voice)
    sample['audio'] = {key: file_id(*value) for key, value in texts.items()}
    meta = next(u for u in split_site(sample, tmp_path)['grammar'] if u['number'] == number)
    assert set(shown) <= set(read(tmp_path, meta['_data'])['voiceAudio'])


def test_studio_recordings_switch_the_free_voices_off(deployed):
    from espanol.site_audio import theory_voices
    assert theory_voices(next(u for u in deployed[2]['grammar'] if u['number'] == 60)) == {}
