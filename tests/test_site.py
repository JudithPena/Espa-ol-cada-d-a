import json
from pathlib import Path

from espanol.course import load_course
from espanol.site import BUILD_MAX, BUILD_MIN, build_site, parse_units, site_data
from espanol.wordcards import load_cards

CONTENT = Path(__file__).resolve().parent.parent / "content"


def test_parse_units():
    assert parse_units(None) is None
    assert parse_units("0-2,5") == {0, 1, 2, 5}


def test_site_data_covers_course(course):
    data = site_data(course, load_cards(CONTENT))
    assert len(data["lessons"]) == len(course.lessons) - 1
    assert [lesson["n"] for lesson in data["lessons"]] == list(range(1, len(course.lessons)))
    json.dumps(data, ensure_ascii=False)


def test_lesson_content(course):
    data = site_data(course, load_cards(CONTENT), units={1})
    assert {lesson["unit"] for lesson in data["lessons"]} == {1}
    vocab = data["lessons"][0]
    hola = next(w for w in vocab["words"] if w["es"] == "buenos días")
    assert hola["ru"].startswith("доброе утро") and hola["pron"] and hola["ex"]
    assert all(b["t"] != "words" for lesson in data["lessons"] for b in lesson["blocks"])
    exercise = next(b for b in vocab["blocks"] if b["t"] == "exercise")
    assert exercise["items"][0]["ap"] == "¡Buenos días!"
    for lesson in data["lessons"]:
        for es, ru in lesson["sentences"]:
            assert BUILD_MIN <= len(es.split()) <= BUILD_MAX and ru


def test_cards_from_repaso(course):
    data = site_data(course, load_cards(CONTENT), units={0})
    # Вводного урока о канале на сайте нет, его «¡Hola!» — первое слово следующего урока.
    first = data["lessons"][0]
    assert first["kind"] != "intro" and first["n"] == 1
    hola = first["words"][0]
    assert hola["es"] == "¡Hola!" and hola["meaning"] and hola["trap"]


def test_build_site(course, tmp_path):
    out = build_site(course, load_cards(CONTENT), tmp_path / "index.html", units={0})
    page = out.read_text(encoding="utf-8")
    assert page.startswith("<!doctype html>") and "/*__DATA__*/" not in page
    assert "/*__GRAMMAR_PLAYER__*/" not in page and "function gPlayerView(" in page
    shell, _ = json.JSONDecoder().raw_decode(page.split("const COURSE = ", 1)[1])
    assert shell["title"] == "Español cada día"
    assert 'if(document.documentElement.dataset.siteAccount)' in page
    assert f'l.href={json.dumps(shell["resources"]["common"]["url"])}' in page.split("const COURSE = ", 1)[0]
    fragment = build_site(course, load_cards(CONTENT), tmp_path / "f.html", units={0}, fragment=True)
    assert fragment.read_text(encoding="utf-8").startswith("<title>")
    assert 'l.rel="preload"' not in fragment.read_text(encoding="utf-8")


def test_theory_art_is_served_on_demand_but_fragments_remain_portable(course, tmp_path):
    import base64
    from espanol.grammar import load_grammar

    art = [s["illustration"] for u in load_grammar() for s in u["sections"] if s.get("illustration")]
    assert len(art) >= 45
    out = build_site(course, load_cards(CONTENT), tmp_path / "index.html", units={0})
    page = out.read_text(encoding="utf-8")
    assets = {p.read_bytes(): p.relative_to(tmp_path).as_posix()
              for p in (tmp_path / "g").iterdir()
              if p.suffix in {".webp", ".svg"} and not p.name.startswith("comic-")}
    # Grammar scenes are externalized, and unit 12 has one separately bundled
    # distance diagram. Check the exact assets rather than a stale total count.
    expected = {base64.b64decode(scene["image"].split(",", 1)[1]) for scene in art}
    expected.add((CONTENT / "art" / "grammar" / "unit12_distance_triptych.webp").read_bytes())
    assert set(assets) == expected
    for scene in art:
        data = base64.b64decode(scene["image"].split(",", 1)[1])
        resources = "\n".join(p.read_text() for p in (tmp_path / "d" / "grammar").rglob("*.json"))
        assert assets[data] in resources
        assert scene["image"] not in page

    fragment = build_site(course, load_cards(CONTENT), tmp_path / "embed.html", units={0}, fragment=True)
    embedded = fragment.read_text(encoding="utf-8")
    assert all(scene["image"] in embedded for scene in art)


def test_word_forms(course):
    from espanol.site import word_forms

    forms = word_forms(course)
    assert forms["tengo"] == "tener" and forms["soy"] == "ser"
    assert forms["casas"] == "la casa" and forms["alta"] == "alto/a"
    assert "la" not in forms and "de" not in forms  # артикли и предлоги из фраз не открывают фразу


def test_no_transcription_choice(course):
    """Выбор транскрипции на сайте не задаём, произношение проверяется на слух."""
    data = site_data(course, load_cards(CONTENT), units={0})
    exercises = [it for lesson in data["lessons"] for b in lesson["blocks"] if b["t"] == "exercise" for it in b["items"]]
    assert exercises and not any("[" in it["ap"] for it in exercises)
    assert any(it["qp"] == "la plaza" and it["ap"] == "площадь" for it in exercises)  # перевод остаётся
    questions = [q["q"] for lesson in data["lessons"] for q in lesson["quiz"]]
    assert "Как читается «queso»?" not in questions and "Как читается «vino»?" not in questions
    assert "Где ударение в слове «hotel»?" in questions  # правила ударения остаются


def test_stress_questions(course):
    """Где ударение видно по значку ´, не спрашиваем; варианты — то же слово с ударением на разных слогах."""
    from espanol.site import stress_options

    assert stress_options("ho-TEL") == ["HO-tel", "ho-TEL"]
    assert stress_options("la casa") is None
    data = site_data(course, load_cards(CONTENT), units={0})
    questions = [q["q"] for lesson in data["lessons"] for q in lesson["quiz"]]
    assert not any("café" in q or "música" in q for q in questions)
    stress = {it["qp"]: it for lesson in data["lessons"] for b in lesson["blocks"] if b["t"] == "exercise"
              for it in b["items"] if "opts" in it}
    assert set(stress) == {"la casa", "el hotel", "el taxi"}
    assert stress["la casa"]["opts"] == ["CA-sa", "ca-SA"]


def test_without_telegram():
    """На сайте нет спойлеров, опросов и комментариев: такие предложения и задания убираются."""
    from espanol.site import without_telegram

    assert without_telegram("Давайте проверим, как вы освоили чтение. Ответ спрятан под спойлером.") == (
        "Давайте проверим, как вы освоили чтение.")
    assert without_telegram("Спасибо, что учились с нами! Напишите в комментариях, что понравилось. "
                            "Можно начать так: _Me ha encantado..._") == "Спасибо, что учились с нами!"
    assert "вопрос" in without_telegram("Задайте вопрос **¿Cómo estás?** другу, а потом ответьте сами.")


def test_no_comment_tasks(course):
    data = site_data(course, load_cards(CONTENT))
    texts = [b.get("html", "") for lesson in data["lessons"] for b in lesson["blocks"]]
    assert not any("комментари" in t or "спойлер" in t for t in texts)


def test_word_phrases(course):
    """Фразы курса ищутся целиком, длинные раньше коротких; фразы с пропуском не ищем."""
    from espanol.site import word_phrases

    phrases = {" ".join(words): es for words, es in word_phrases(course)}
    assert phrases["buenos días"] == "buenos días" and phrases["qué tal"] == "¿Qué tal?"
    assert phrases["cómo está usted"] == "¿Cómo está usted?"
    assert not any("dice en" in p for p in phrases)  # «¿Cómo se dice... en español?»
    lengths = [len(" ".join(w)) for w, _ in word_phrases(course)]
    assert lengths == sorted(lengths, reverse=True)


def test_videos_on_site(course):
    """Разборы видео попадают на сайт: ссылка, фразы с новыми словами и переводом."""
    from espanol.videos import load_videos

    videos = load_videos(CONTENT, course)
    data = site_data(course, load_cards(CONTENT), units={0}, videos=videos)
    assert len(data["videos"]) == len(videos) >= 1
    first = data["videos"][0]
    assert first["url"].startswith("http") and first["segments"]
    seg = first["segments"][0]
    assert seg["es"] and seg["ru"] and seg["words"] and {"es", "ru", "say"} <= set(seg["words"][0])
    assert site_data(course, load_cards(CONTENT), units={0})["videos"] == []


def test_site_api(course):
    """Сайт знает адрес бота для входа через Telegram."""
    data = site_data(course, load_cards(CONTENT), units={0})
    assert data["api"].startswith("https://") and data["api"].endswith(".workers.dev")


def test_site_icons(course, tmp_path):
    """Рядом со страницей лежат иконки и манифест для установки на главный экран."""
    from espanol.site import build_site

    out = build_site(course, load_cards(CONTENT), tmp_path / "index.html", units={0})
    html = out.read_text(encoding="utf-8")
    assert 'rel="apple-touch-icon"' in html and 'rel="manifest"' in html
    for name in ("apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "manifest.webmanifest"):
        assert (tmp_path / name).is_file(), name


def test_row_art(course):
    """Картинки к объяснению стоят в своей строке таблицы, рядом с поясняемой буквой."""
    from espanol.site import ROW_ART

    data = site_data(course, load_cards(CONTENT), units={0})
    lessons = {x["id"]: x for x in data["lessons"]}
    for lesson_id, by_cell in ROW_ART.items():
        table = next(b for b in lessons[lesson_id]["blocks"] if b["t"] == "table")
        assert len(table["rowpics"]) == len(by_cell)
        assert all(u.startswith("data:image/webp") for u in table["rowpics"].values())


def test_audio_texts(course):
    """Озвучка сайта: слова, примеры, реплики диалогов своим голосом, слова «Соберите фразу», разборы видео."""
    from espanol.site_audio import M, VOICES, audio_texts, file_id
    from espanol.videos import load_videos

    data = site_data(course, load_cards(CONTENT), videos=load_videos(CONTENT, course))
    texts = audio_texts(data)
    assert texts["la casa"][0] == "la casa" and texts["la casa"][1] in VOICES
    assert {v.partition("@")[0] for _, v in texts.values()} == set(VOICES)  # и женские, и мужской голос
    dialogue = [k for k in texts if k.startswith("@")]
    assert dialogue and all(k.startswith(f"@{texts[k][1]}|") for k in dialogue)   # ключ «@голос|текст»
    pablo = next(b for x in data["lessons"] for b in x["blocks"] if b["t"] == "dialogue" and "Pablo" in b["cast"])
    line = next(ln for ln in pablo["lines"] if ln[0] == "Pablo")
    assert texts[f"@{M}|{line[3]}"] == (line[3], M)
    sentence = next(x["sentences"][0][0] for x in data["lessons"] if x["sentences"])
    assert all(tok in texts for tok in sentence.split(" ") if any(ch.isalpha() for ch in tok))
    seg = data["videos"][0]["segments"][0]
    assert seg["es"] in texts
    assert all(not k.startswith(" ") and "  " not in k for k in texts)  # ключи — как clean() на странице
    assert file_id("la casa", VOICES[0]) != file_id("la casa", VOICES[1])
    assert file_id("la casa", M) != file_id("la casa", M + "@-14Hz")


def test_lone_y_is_recorded_as_conjunction():
    """Плитка «y» звучит союзом [i], а не «i griega»; ключ на странице прежний, фразы и названия букв не меняются."""
    from espanol.site_audio import _voice, audio_texts

    tiles = {"y": "i", "Y": "I", "¿Y": "¿I", "¿y": "¿i", "¡Y": "¡I", "«Y": "«I", "y,": "i,", "Y,": "I,"}
    same = ["i griega", "ye", "Ana y Pablo", "¿Y tú?", "ya", "e", "o"]
    texts = audio_texts({"lessons": [{"words": [{"say": t} for t in [*tiles, *same]], "blocks": []}]})
    assert {k: t for k, (t, _) in texts.items()} == {**tiles, **{t: t for t in same}}
    assert all(v == _voice(k) for k, (_, v) in texts.items())


def test_dialogue_cast():
    """У персонажа один голос во всех диалогах сайта, собеседники одного диалога звучат по-разному, мужчины — мужским голосом."""
    from espanol.site_audio import CAST, M, cast

    site = load_course(CONTENT / "site")
    seen: dict[str, str] = {}
    for lesson in site.lessons:
        for block in lesson.blocks:
            if block.type != "dialogue":
                continue
            names = list(dict.fromkeys(s for s, _, _ in block.data["lines"]))
            voices = cast(names)
            assert len({c["v"] for c in voices.values()}) == len(names), (lesson.id, names)
            for name, c in voices.items():
                assert name in CAST, f"{lesson.id}: у персонажа {name} нет голоса в site_audio.CAST"
                assert seen.setdefault(name, c["v"]) == c["v"]
                assert (c["g"] == "m") == c["v"].startswith(M)
    assert cast(["Marta", "Jorge", "Rosa"])["Jorge"]["v"].startswith(M)
    slugs = [a for _, _, a in CAST.values()]
    assert len(set(slugs)) == len(slugs) and all(slugs)          # у каждого персонажа свой аватар
    assert cast(["Lucía"])["Lucía"]["a"] == "lucia" and cast(["Marta"])["Marta"]["a"] == ""
    assert len({c["v"] for c in cast(["Marta", "Rosa"]).values()}) == 2


def test_site_note_drops_unknown_and_offtopic():
    from espanol.site import site_note

    unknown = lambda text: [w for w in ("caza", "tomar") if w in text]
    assert site_note("c перед a читается как «к». Не путайте с caza (с z) — «охота».", unknown) == "c перед a читается как «к»."
    assert site_note("x между гласными — «кс». В Латинской Америке «взять такси» — tomar un taxi 🌎.", unknown) == "x между гласными — «кс»."
    assert site_note("Не путайте с caza.", unknown) is None


def test_theory_italic_chips_pairs_and_steps():
    from espanol.course import Block
    from espanol.site import _block, _card, _italic_examples

    ex = _italic_examples("_¡Hola, buenos días!_, _¡Hola, buenas tardes!_")
    assert [e[1] for e in ex] == ["¡Hola, buenos días!", "¡Hola, buenas tardes!"]   # запятая внутри фразы не делит
    assert [e[1] for e in _italic_examples("_el libro, el cuaderno_")] == ["el libro", "el cuaderno"]
    assert _italic_examples("_Escucha, Pablo_ («Послушай, Пабло»)")[0][3] == "Послушай, Пабло"

    card, = _card("Поэтому _hasta luego_ дословно означает «до потом», то есть «до встречи», "
                  "а _hasta mañana_ означает «до завтра»: _¡Hasta luego, Pablo!_, _¡Hasta mañana, Carmen!_")
    assert [(p[1], p[3]) for p in card["pairs"]] == [("hasta luego", "до потом"), ("hasta mañana", "до завтра")]
    assert "до встречи" in card["pairs"][0][4] and len(card["ex"]) == 2 and card["html"] == ""

    lst = _block(Block("list", ["☀️ Утром говорят **buenos días**: _¡Buenos días!_, _¡Buenos días, María!_"]))
    assert lst["steps"][0]["icon"] == "☀️" and len(lst["steps"][0]["ex"]) == 2

    num = _block(Block("text", "1. Слово **hay** не меняется. _Hay un libro._ _Hay dos libros._\n2. Перед **hay** нет артикля."))
    assert len(num["items"]) == 2 and len(num["items"][0]["ex"]) == 2


def test_compare_block():
    from espanol.course import parse_block
    from espanol.site import _block

    b = parse_block({"compare": {"style": "small", "join": True, "cards": [
        {"head": "tú", "label": "«ты»", "ex": ["¿Y tú? — А ты?"]}, {"head": "¿ … ?", "label": "Вопрос"}]}}, "тест")
    d = _block(b)
    assert d["join"] and d["style"] == "small"
    assert d["cards"][0]["say"] == "tú" and d["cards"][1]["say"] == ""   # знаки без букв не озвучиваем
    assert d["cards"][0]["ex"][0][1:] == ["¿Y tú?", "", "А ты?"]


def test_word_note_levels():
    """Карточка слова: важное — «На заметку», остальное — «Подробнее», очевидное (род при артикле) — не показываем."""
    from espanol.site import note_levels

    assert note_levels("la mesa", "Женского рода: la mesa.", None, None) == (None, [])
    main, more = note_levels("la cerveza", "v читается как b: «сэрбэса», а не «сэрвэса».", "θ", None)
    assert main and more == [["Произношение", "θ"]]
    main, more = note_levels("trabajar", "Кем работаете — de: Trabajo de camarero.", None, None)
    assert main is None and more[0][0] == "Нюанс"


def test_site_template_modular_sources():
    """Шаблон сайта собирается детерминированно из модулей в espanol/site_src/."""
    from espanol.site_template import (
        CSS_MODULES,
        JS_MODULES,
        SITE_SRC_DIR,
        TEMPLATE_PATH,
        assemble_site_template,
        ensure_site_template,
        site_module_paths,
    )

    assert len(CSS_MODULES) == 8
    assert CSS_MODULES.index("styles/lesson_stage.css") == CSS_MODULES.index("styles/lesson.css") + 1
    assert "styles/book_popover.css" in CSS_MODULES
    assert len(JS_MODULES) == 11
    # Живая практика грамматики: движку нужны ядро и разбор форм, а приложению — она сама.
    order = [JS_MODULES.index(f"js/{name}.js") for name in ("grammar_core", "grammar_forms", "grammar_practice", "app")]
    assert order == sorted(order)
    assert "styles/grammar_reference.css" in CSS_MODULES and "js/grammar_reference.js" in JS_MODULES
    for module_path in site_module_paths(SITE_SRC_DIR):
        assert module_path.is_file(), f"Отсутствует модуль шаблона: {module_path}"
        assert module_path.stat().st_size > 0
    ensure_site_template()
    assert TEMPLATE_PATH.read_text(encoding="utf-8") == assemble_site_template(SITE_SRC_DIR)


def test_site_audio_provider_manifest(tmp_path):
    """Кеш озвучки ведёт manifest.json провайдеров и отличает временный edge-tts от ElevenLabs."""
    from espanol.site_audio import (
        PROVIDER_EDGE,
        PROVIDER_ELEVENLABS,
        file_id,
        load_manifest,
        pending_elevenlabs,
        record,
        save_manifest,
    )

    cache = tmp_path / "cache"
    out = tmp_path / "out"
    cache.mkdir()
    data = {"lessons": [{"words": [{"say": "hola"}, {"say": "adiós"}], "blocks": [], "sentences": []}]}
    from espanol.site_audio import audio_texts

    texts = audio_texts(data)
    ids = {k: file_id(t, v) for k, (t, v) in texts.items()}
    for fid in ids.values():
        (cache / f"{fid}.mp3").write_bytes(b"\xff\xf3" + b"\x00" * 600)
    # Один клип уже переведён на ElevenLabs — record() обязан его сохранить.
    el_id = ids["hola"]
    save_manifest(cache, {el_id: {"text": "hola", "voice": texts["hola"][1], "provider": PROVIDER_ELEVENLABS}})

    record(data, out, cache)
    manifest = load_manifest(cache)
    assert manifest[el_id]["provider"] == PROVIDER_ELEVENLABS
    assert manifest[ids["adiós"]]["provider"] == PROVIDER_EDGE
    pending = pending_elevenlabs(cache)
    assert [p["id"] for p in pending] == [ids["adiós"]]




def test_word_art_placeholders_turn_into_pictures_when_replaced(tmp_path, monkeypatch):
    """Серая заглушка — это ещё не картинка слова; заменённый файл с тем же именем подхватывается сам."""
    from espanol import site as module

    names = list(module.PLACEHOLDERS.values())
    folder = CONTENT / "art" / "zaglushki"
    assert len(names) == len(set(names))
    assert {f"{n}.webp" for n in names} == {f.name for f in folder.glob("*.webp")}
    (tmp_path / "zaglushki").mkdir()
    (tmp_path / "zaglushka.webp").write_bytes(b"blank")
    (tmp_path / "zaglushki" / "b1_1_x.webp").write_bytes(b"blank")
    monkeypatch.setattr(module, "ART", tmp_path)
    monkeypatch.setattr(module, "PLACEHOLDERS", {"x": "b1_1_x"})
    module._blank_art.cache_clear()
    module._art_file.cache_clear()
    try:
        assert module.placeholder("x") == "b1_1_x" and module.art_uri("x") is None
        (tmp_path / "zaglushki" / "b1_1_x.webp").write_bytes(b"picture")
        assert module.placeholder("x") is None and module.art_uri("x").startswith("data:image/webp;base64,")
    finally:
        module._blank_art.cache_clear()
        module._art_file.cache_clear()


def test_learner_voice_matches_the_name():
    """Собеседник обращается к ученику «Pablo» или «señor» — ответ звучит мужским голосом, «Lucía» — женским."""
    from espanol.site_audio import F1, LEARNER_VOICES, apply_learner_voices, audio_texts

    data = site_data(load_course(CONTENT / "site"), load_cards(CONTENT))
    lessons = {L["id"]: L for L in data["lessons"]}
    texts = audio_texts(data)
    for lesson_id, (voice, lines) in LEARNER_VOICES.items():
        content = json.dumps(lessons[lesson_id], ensure_ascii=False)
        for line in lines:
            assert line in content, f"{lesson_id}: ответа «{line}» в уроке больше нет"
            assert texts[f"@{voice}|{line}"] == (line, voice)
    lesson = {"id": "ser_estar/practica", "recordedAudio": {"Estoy en Barcelona.": "male"}}
    apply_learner_voices([lesson], {})          # нет записи — прежний звук остаётся
    assert lesson["recordedAudio"]["Estoy en Barcelona."] == "male"
    apply_learner_voices([lesson], {f"@{F1}|Estoy en Barcelona.": "female"})
    assert lesson["recordedAudio"]["Estoy en Barcelona."] == "female"
