"""Озвучка сайта заранее: каждое испанское слово и фразу сайта записываем нейроголосом (edge-tts).

Встроенные голоса телефонов звучат по-разному, а на телефоне без испанского голоса испанский текст
читается русским голосом. Поэтому сайт проигрывает готовые MP3 из папки `a/` рядом со страницей,
а встроенный голос остаётся запасным — для того, чего нет в записи.

Голоса — только Испания (курс учит испанский Испании): две женщины и мужчина. Слово всегда звучит одним
и тем же голосом (выбор по хешу текста). В диалогах у каждого персонажа свой постоянный голос (`CAST`):
голосов Испании у edge-tts всего три, поэтому персонажей одного пола различаем ещё и высотой тона —
голос записывается как «es-ES-AlvaroNeural@-14Hz».
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import re
import shutil
from pathlib import Path

log = logging.getLogger(__name__)

VOICES = ["es-ES-ElviraNeural", "es-ES-AlvaroNeural", "es-ES-XimenaNeural"]
F1, F2, M = "es-ES-ElviraNeural", "es-ES-XimenaNeural", "es-ES-AlvaroNeural"
ROOT = Path(__file__).resolve().parent.parent
GRAMMAR_TASKS = ROOT / "docs/voice/gramatica/index.json"
THEORY_VOICES = {"d1": F1, "d2": M}   # вместо дикторов Lydia и Emilio
# Персонаж → (пол, голос@тон, аватар). Один и тот же персонаж во всех диалогах звучит и выглядит одинаково,
# а собеседники одного диалога — всегда по-разному (проверяет tests/test_site.py). Аватар — файл
# content/art/avatars/<аватар>.webp (иллюстрация из нейросети, см. docs/avatars_guide.md); пока файла нет,
# на сайте нейтральная иконка. Новый персонаж без строки здесь получит голос по полу и нейтральную иконку.
CAST: dict[str, tuple[str, str, str]] = {
    "Lucía": ("f", F1, "lucia"),
    "Ana": ("f", F2, "ana"),
    "Elena": ("f", F2 + "@-6Hz", "elena"),
    "Clara": ("f", F1 + "@+6Hz", "clara"),
    "Irina": ("f", F1 + "@+6Hz", "irina"),
    "Olga": ("f", F2 + "@+6Hz", "olga"),
    "Karina": ("f", F2 + "@+10Hz", "karina"),
    "Profesora": ("f", F1 + "@-8Hz", "profesora"),
    "Recepcionista": ("f", F1 + "@-4Hz", "recepcionista"),
    "Secretaria": ("f", F2 + "@-4Hz", "secretaria"),
    "Carmen": ("f", F2 + "@-10Hz", "carmen"),
    "Megafonía": ("f", F1 + "@-10Hz", "megafonia"),
    "Abuela": ("f", F1 + "@-18Hz", "abuela"),
    "Dependienta": ("f", F2, "dependienta"),
    "Médica": ("f", F2 + "@-8Hz", "medica"),
    "Madre": ("f", F1 + "@-12Hz", "madre"),
    "Señora": ("f", F1 + "@-14Hz", "senora"),
    "Señora López": ("f", F2 + "@-12Hz", "senora_lopez"),
    "Pablo": ("m", M, "pablo"),
    "Diego": ("m", M + "@+8Hz", "diego"),
    "Iván": ("m", M + "@+6Hz", "ivan"),
    "Carlos": ("m", M + "@+4Hz", "carlos"),
    "Tom": ("m", M + "@+10Hz", "tom"),
    "Marco": ("m", M + "@-4Hz", "marco"),
    "Li": ("m", M + "@-10Hz", "li"),
    "Turista": ("m", M + "@-2Hz", "turista"),
    "Médico": ("m", M + "@-12Hz", "medico"),
    "Farmacéutico": ("m", M + "@+2Hz", "farmaceutico"),
    "Dependiente": ("m", M + "@-6Hz", "dependiente"),
    "Hugo": ("m", M + "@+6Hz", "hugo"),
    "Sergio": ("m", M + "@-4Hz", "sergio"),
    "Camarero": ("m", M + "@-14Hz", "camarero"),
    "Empleado": ("m", M + "@-8Hz", "empleado"),
    "Señor García": ("m", M + "@-16Hz", "senor_garcia"),
    # B1 (темы 43–67): портретов пока нет — на сайте нейтральная иконка
    "María": ("f", F1 + "@+3Hz", "maria"),
    "Natalia": ("f", F1 + "@+9Hz", "natalia"),
    "Laura": ("f", F2 + "@+8Hz", "laura"),
    "Sofía": ("f", F2 + "@-2Hz", "sofia"),
    "Marina": ("f", F1 + "@+4Hz", "marina"),
    "Sara": ("f", F2 + "@+12Hz", "sara"),
    "Jefa": ("f", F1 + "@-7Hz", "jefa"),
    "Vecina": ("f", F2 + "@-9Hz", "vecina"),
    "Locutora": ("f", F1 + "@-2Hz", "locutora"),
    "Directora": ("f", F2 + "@-7Hz", "directora"),
    "Guía": ("f", F1 + "@+2Hz", "guia"),
    "Policía": ("f", F2 + "@-3Hz", "policia"),
    "Clienta": ("f", F2 + "@+4Hz", "clienta"),
    "Doctora": ("f", F1 + "@-9Hz", "doctora"),
    "Antonio": ("m", M + "@-18Hz", "antonio"),
    "Raúl": ("m", M + "@-3Hz", "raul"),
    "Andrés": ("m", M + "@+3Hz", "andres"),
    "Javier": ("m", M + "@-7Hz", "javier"),
    "Álex": ("m", M + "@+12Hz", "alex"),
    "Vecino": ("m", M + "@-13Hz", "vecino"),
    "Jefe": ("m", M + "@-11Hz", "jefe"),
    "Fontanero": ("m", M + "@-9Hz", "fontanero"),
    "Locutor": ("m", M + "@-5Hz", "locutor"),
    "Inspector": ("m", M + "@-15Hz", "inspector"),
    "Casero": ("m", M + "@-17Hz", "casero"),
    "Profesor": ("m", M + "@-1Hz", "profesor"),
    "Víctor": ("m", M + "@+1Hz", "victor"),
    "Paco": ("m", M + "@-19Hz", "paco"),
    "Cliente": ("m", M + "@+5Hz", "cliente"),
    "Periodista": ("m", M + "@+7Hz", "periodista"),
    "Mecánico": ("m", M + "@-20Hz", "mecanico"),
    "Joaquín": ("m", M + "@-21Hz", "joaquin"),
    "Farmacéutica": ("f", F1 + "@+5Hz", "farmaceutica"),
    # B2 (темы 68–97), отель «Универсо»: временные голоса edge-tts, портретов пока нет
    "Nuria": ("f", F1 + "@+1Hz", "nuria"),
    "Teresa": ("f", F2 + "@-11Hz", "teresa"),
    "Pilar": ("f", F1 + "@-16Hz", "pilar"),
    "Daryna": ("f", F2 + "@+2Hz", "daryna"),
    "Valeria": ("f", F2 + "@+7Hz", "valeria"),
    "Amparo": ("f", F2 + "@-13Hz", "amparo"),
    "Don Vicente": ("m", M + "@-22Hz", "don_vicente"),
    "Reme": ("f", F1 + "@-13Hz", "reme"),
    "Don Antonio": ("m", M + "@-12Hz", "don_antonio"),
    "Operadora": ("f", F1 + "@-5Hz", "operadora"),
    "Nico": ("m", M + "@+8Hz", "nico"),
    "Alba": ("f", F2 + "@+5Hz", "alba"),
    "Rubén": ("m", M + "@+4Hz", "ruben"),
    "Berta": ("f", F2 + "@-15Hz", "berta"),
    "Noa": ("f", F2 + "@+13Hz", "noa"),
    "Rocío": ("f", F1 + "@+7Hz", "rocio"),
    "Emilio": ("m", M + "@-25Hz", "emilio"),
    "Doña Luz": ("f", F1 + "@-17Hz", "dona_luz"),
    "Inés": ("f", F1 + "@+3Hz", "ines"),
    "Óscar": ("m", M + "@-9Hz", "oscar"),
    "Adela": ("f", F1 + "@-3Hz", "adela"),
    "Mateo": ("m", M + "@+11Hz", "mateo"),
    "Martín": ("m", M + "@+9Hz", "martin"),
    "Ignacio": ("m", M + "@-22Hz", "ignacio"),
    "Ferrer": ("m", M + "@-23Hz", "ferrer"),
    "Anselmo": ("m", M + "@-24Hz", "anselmo"),
}
_SPARE = {"f": [F1, F2, F1 + "@-8Hz", F2 + "@+6Hz", F1 + "@+6Hz", F2 + "@-8Hz"],
          "m": [M, M + "@-14Hz", M + "@+8Hz", M + "@-6Hz", M + "@+14Hz"]}


def _gender(name: str) -> str:
    """Пол незнакомого персонажа по имени: «-a» — женский (Marta, Profesora), иначе мужской."""
    word = name.split()[-1].lower()
    return "f" if word.endswith(("a", "á")) or name.lower().startswith(("señora", "doña")) else "m"


def cast(speakers: list[str]) -> dict[str, dict]:
    """Голоса собеседников одного диалога: {имя: {v: голос, g: пол, a: аватар}}; одинаковых голосов нет."""
    out: dict[str, dict] = {}
    for name in speakers:
        g, v, a = CAST.get(name) or (_gender(name), "", "")
        used = {c["v"] for c in out.values()}
        if not v or v in used:
            v = next((x for x in _SPARE[g] if x not in used), _SPARE[g][0])
        out[name] = {"v": v, "g": g, "a": a}
    return out
RATE = "-5%"
AUDIO_DIR = "a"
# Сколько допустимых ответов ввода озвучиваем: шаблон ответа разворачивается в десятки вариантов,
# записи нужны только самым частым (первым); остальные после проверки не звучат.
MAX_SPOKEN = 16      # обычный перечень ответов — все
MANY_SPOKEN = 6      # перечень длиннее MAX_SPOKEN (шаблон) — только первые


_LONE_Y = re.compile(r"[\W_]*[yY][\W_]*")   # «y», «Y», «¿Y», «y,», «¿Y?»


def _spoken(answers: list) -> list:
    return answers if len(answers) <= MAX_SPOKEN else answers[:MANY_SPOKEN]


def _clean(text) -> str:
    return " ".join(str(text or "").split())


def _voice(text: str) -> str:
    return VOICES[int(hashlib.sha1(text.encode()).hexdigest(), 16) % len(VOICES)]


def _synth_text(text: str) -> str:
    """Что отдать синтезатору: одиночное «y» он читает названием буквы («i griega»), а на сайте это союз [i].

    Ключ для страницы остаётся «y». Буква в алфавите записана словами «i griega» и «ye», её это не касается.
    """
    if _LONE_Y.fullmatch(text):
        return text.replace("y", "i").replace("Y", "I")
    return re.sub(r"\bsiglo X\b", "siglo diez", text)   # одиночную римскую X можно прочитать буквой


def _spanish(text: str) -> bool:
    """Испанский вариант ответа (озвучиваем): есть латиница и нет кириллицы."""
    return any("a" <= ch.lower() <= "z" or ch in "áéíóúüñÁÉÍÓÚÜÑ" for ch in text) and not any("а" <= ch.lower() <= "я" or ch in "ёЁ" for ch in text)


def file_id(text: str, voice: str) -> str:
    return hashlib.sha1(f"{voice}|{RATE}|{text}".encode()).hexdigest()[:16]


def copy_recordings(lessons: list[dict], out_dir: Path, recordings: Path) -> None:
    by_id = {lesson["id"]: lesson for lesson in lessons}
    target = out_dir / AUDIO_DIR
    for index in sorted(recordings.glob("*/*/site.json")):
        folder = index.parent.resolve()
        for lesson_id, clips in json.loads(index.read_text(encoding="utf-8")).items():
            if lesson_id not in by_id:
                continue
            lesson = by_id[lesson_id]
            overrides = lesson.setdefault("recordedAudio", {})
            for key, relative in clips.items():
                source = (folder / relative).resolve()
                if not source.is_relative_to(folder) or source.suffix.lower() != ".mp3":
                    raise ValueError(f"{index}: неверный путь к записи {relative}")
                data = source.read_bytes()
                if not data or key != _clean(key):
                    raise ValueError(f"{index}: неверная запись для {key!r}")
                name = hashlib.sha256(data).hexdigest()[:24]
                if overrides.setdefault(key, name) != name:
                    raise ValueError(f"{index}: повторная запись для {lesson_id} / {key}")
                target.mkdir(parents=True, exist_ok=True)
                (target / f"{name}.mp3").write_bytes(data)


# За кого отвечает ученик, если собеседник обращается к нему по имени или «señor»: ответ звучит голосом того же пола.
# Урок → (голос, ответы). Здесь только ответы, которые иначе звучали бы голосом другого пола.
LEARNER_VOICES: dict[str, tuple[str, tuple[str, ...]]] = {
    "saludos/dialogue": (M, ("No pasa nada.",)),          # Пабло
    "presentarse/chat_fiesta": (M, ("Me llamo Pablo", "Hola, soy Pablo", "Igualmente, Ana.", "Muy bien, gracias",
                                    "Muy bien", "Bien, gracias")),   # Пабло
    "presentarse/chat_hotel": (M, ("Bien, gracias. ¿Y usted?", "Me llamo Carlos López", "Carlos López")),
    "ser_estar/practica": (F1, ("Estoy en Barcelona.",)),  # Лусия
}


def learner_lines(lesson: dict) -> dict[str, str]:
    """Ответ ученика → голос для урока из LEARNER_VOICES."""
    voice, texts = LEARNER_VOICES.get(lesson.get("id"), ("", ()))
    return dict.fromkeys(texts, voice)


def apply_learner_voices(lessons: list[dict], audio: dict[str, str]) -> None:
    """Подставляет эти записи в урок. Нет записи — остаётся прежний звук."""
    for lesson in lessons:
        for text, voice in learner_lines(lesson).items():
            if name := audio.get(f"@{voice}|{text}"):
                lesson.setdefault("recordedAudio", {})[text] = name


def grammar_voices(unit: dict) -> dict[str, tuple[str, str]]:
    """Голосовые реплики юнита грамматики: текст → (ключ записи, голос собеседника)."""
    from .grammar_practice import voiced_lines
    out = {}
    for text, who in voiced_lines(unit).items():
        voice = cast([who])[who]["v"] if who else _voice(text)
        out[text] = (f"@{voice}|{text}" if who else text, voice)
    return out


def theory_voices(unit: dict) -> dict[str, tuple[str, str, str]]:
    """Теория и шпаргалка юнита, пока у него нет записей дикторов: фраза на экране → (ключ записи, голос, что читать).

    Фразы и голоса берём из задания для ElevenLabs (`docs/voice/gramatica/index.json`): d1 — Elvira, d2 — Alvaro.
    Когда записи дикторов появятся в `content/grammar/audio/<юнит>`, временные голоса отключатся сами.
    """
    unit_id = unit.get("id")
    if not unit_id or (ROOT / "content/grammar/audio" / unit_id / "index.json").exists() or not GRAMMAR_TASKS.exists():
        return {}
    tasks = json.loads(GRAMMAR_TASKS.read_text(encoding="utf-8"))
    lines = [(key, say, entry["voice"]) for entry in tasks.get(unit_id, [])
             for key, say in zip(entry["keys"], entry["prompt"].split("\n\n"), strict=True)]
    lines += [(key, key, "d1") for key in tasks.get("reuse", {}).get(unit_id, {})]
    return {key: (f"@{THEORY_VOICES[who]}|{key}", THEORY_VOICES[who], say) for key, say, who in lines}


def audio_texts(data: dict) -> dict[str, tuple[str, str]]:
    """Ключ для страницы → (текст, голос). Ключ — сам текст; реплика диалога — «@голос|текст»."""
    out: dict[str, tuple[str, str]] = {}

    def add(text, voice=None, key=None):
        text = _clean(text)
        # Только то, в чём есть латиница: русская плитка «пиво» из «¿Cómo se dice «пиво»…?» испанским голосом не читается.
        if text and any("a" <= ch.lower() <= "z" or ch in "áéíóúüñÁÉÍÓÚÜÑ" for ch in text):
            out.setdefault(key or text, (_synth_text(text), voice or _voice(text)))

    def cards(items):
        for c in items or []:
            for ex in c.get("ex") or []:
                add(ex[1])
            for pair in c.get("pairs") or []:
                add(pair[1])

    for lesson in data.get("lessons", []):
        for text, voice in learner_lines(lesson).items():
            add(text, voice, key=f"@{voice}|{text}")
        for w in lesson.get("words", []):
            add(w.get("say"))
            for ex in w.get("ex") or []:
                add(ex[0])
        for b in lesson.get("blocks", []):
            t = b.get("t")
            if t == "examples":
                for item in b["items"]:
                    add(item[2])
            elif t == "dialogue":
                for line in b["lines"]:
                    voice = b["cast"][line[0]]["v"]
                    add(line[3], voice, key=f"@{voice}|{_clean(line[3])}")
                    add(line[3])
            elif t == "reading":
                add(b.get("say"))
            elif t == "recap":   # «Мастер фраз» блока recap звучит на слух
                add(b.get("phrase"))
            elif t == "conjugation":
                for f in b.get("forms", []):
                    add(f)
            cards(b.get("cards"))
            if t == "compare":
                for c in b["cards"]:
                    add(c.get("say"))
            elif t == "choose":   # вопрос на слух, реплики-контекст, испанские варианты (звучат после ответа)
                for it in b["items"]:
                    add(it.get("say"))
                    for line in it.get("lines") or []:
                        voice = it["cast"][line[0]]["v"]
                        add(line[3], voice, key=f"@{voice}|{_clean(line[3])}")
                    if it["o"] and _spanish(it["o"][0][1]):   # верный вариант звучит после ответа
                        add(it["o"][0][1])
            elif t == "write":
                for it in b["items"]:
                    add(it.get("say"))
                    for a in _spoken(it["a"]):          # звучит тот ответ, который ученик ввёл
                        if _spanish(a):
                            add(a)
            elif t == "compose":
                for it in b["items"]:
                    add(it.get("sample"))
                    add(it.get("simple"))
            elif t == "chat":   # реплики собеседника — его голосом; ответы ученика звучат после проверки
                voice = b["cast"][b["who"]]["v"]
                for line in [it["line"] for it in b["items"]] + b["end"]:
                    add(line[3], voice, key=f"@{voice}|{_clean(line[3])}")
                for it in b["items"]:
                    if it["kind"] == "build":
                        for es in [it["es"], *it.get("alt", [])]:
                            add(es)
                            for tok in es.split(" "):
                                add(tok)
                    elif it["kind"] == "write":
                        for a in _spoken(it["a"]):
                            if _spanish(a):
                                add(a)
                    elif it["kind"] == "choose":
                        if _spanish(it["o"][0][1]):
                            add(it["o"][0][1])
                    else:
                        add(it.get("sample"))
            elif t == "match":
                for left, right, say_l, say_r in b["pairs"]:
                    add(say_l)
                    add(say_r)
            elif t == "sort":
                for _, items in b["groups"]:
                    for _, say in items:
                        add(say)
            elif t == "build":
                for it in b["items"]:
                    for es in [it["es"], *it.get("alt", [])]:
                        add(es)
                    for es in [it["es"], *it.get("alt", [])]:   # плитка звучит словом своего порядка
                        for tok in es.split(" "):
                            add(tok)
            if t not in ("choose", "write"):
                cards([x for x in b.get("items") or [] if isinstance(x, dict)])
            cards(b.get("steps") if t == "list" else None)
        for es, _ in lesson.get("sentences", []):
            add(es)
            for tok in es.split(" "):  # «Соберите фразу» озвучивает каждое угаданное слово
                add(tok)
    for video in data.get("videos", []):
        for seg in video.get("segments", []):
            add(seg.get("es"))
            for w in seg.get("words", []):
                add(w.get("say"))
    for unit in data.get("grammar") or []:
        for text, (key, voice) in grammar_voices(unit).items():
            add(text, voice, key=key)
        for key, voice, say in theory_voices(unit).values():
            add(say, voice, key=key)
    from .grammar_reference import reference_audio_texts
    for text in sorted(reference_audio_texts(data.get("grammarReference"))):
        if _spanish(text):
            add(text)
    return out


async def _synth(text: str, voice: str, path: Path, sem: asyncio.Semaphore) -> bool:
    import edge_tts

    async with sem:
        for attempt in range(4):
            try:
                tmp = path.with_suffix(".part")
                name, _, pitch = voice.partition("@")
                await edge_tts.Communicate(text, name, rate=RATE, pitch=pitch or "+0Hz").save(str(tmp))
                if tmp.stat().st_size < 500:
                    raise RuntimeError("пустая запись")
                tmp.replace(path)
                return True
            except Exception as err:  # сеть, лимиты сервиса — пробуем ещё раз
                log.warning("озвучка %r (%s), попытка %d: %s", text, voice, attempt + 1, err)
                await asyncio.sleep(2 * (attempt + 1))
    return False


MANIFEST_FILE = "manifest.json"
PROVIDER_EDGE = "edge-tts"
PROVIDER_ELEVENLABS = "elevenlabs"


def load_manifest(cache_dir: str | Path) -> dict[str, dict]:
    """Читает реестр провайдеров озвучки (edge-tts / elevenlabs) из cache_dir/manifest.json."""
    path = Path(cache_dir) / MANIFEST_FILE
    if not path.is_file():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def save_manifest(cache_dir: str | Path, manifest: dict[str, dict]) -> None:
    path = Path(cache_dir) / MANIFEST_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True), encoding="utf-8")
    tmp.replace(path)


def pending_elevenlabs(cache_dir: str | Path) -> list[dict]:
    """Возвращает список дорожек в кеше, записанных временным провайдером (не ElevenLabs)."""
    cache = Path(cache_dir)
    manifest = load_manifest(cache)
    out = []
    for fid, meta in sorted(manifest.items()):
        if meta.get("provider") != PROVIDER_ELEVENLABS and (cache / f"{fid}.mp3").exists():
            out.append({"id": fid, **meta})
    return out


def _from_storage(missing: dict, cache: Path) -> dict:
    """Кэша нет или он неполный — берём готовые записи из R2. Хранилище недоступно — запишем заново, как раньше."""
    try:
        from tools.site_audio_r2 import fetch
        print(f"Озвучка сайта: взял из R2 {fetch(sorted(missing), cache)} из {len(missing)} недостающих.", flush=True)
    except Exception as err:
        print(f"::warning::Озвучка сайта: R2 недоступен ({type(err).__name__}), записываю заново.", flush=True)
    return {i: tv for i, tv in missing.items() if not (cache / f"{i}.mp3").exists()}


def record(data: dict, out_dir: str | Path, cache_dir: str | Path, concurrency: int = 8) -> dict[str, str]:
    """Записывает недостающее в cache_dir, копирует нужное в out_dir/a и возвращает карту ключ → id файла."""
    from .tts import available

    texts = audio_texts(data)
    cache, target = Path(cache_dir), Path(out_dir) / AUDIO_DIR
    cache.mkdir(parents=True, exist_ok=True)
    target.mkdir(parents=True, exist_ok=True)
    manifest = load_manifest(cache)
    manifest_dirty = False
    jobs = {file_id(t, v): (t, v) for t, v in texts.values()}
    missing = {i: tv for i, tv in jobs.items() if not (cache / f"{i}.mp3").exists()}
    if missing and os.environ.get("SITE_AUDIO_R2"):
        missing = _from_storage(missing, cache)
    if missing and available():
        print(f"Озвучка сайта: записываю {len(missing)} из {len(jobs)}…", flush=True)
        from .tts import _trust_extra_ca
        _trust_extra_ca()

        async def run():
            sem = asyncio.Semaphore(concurrency)
            await asyncio.gather(*(_synth(t, v, cache / f"{i}.mp3", sem) for i, (t, v) in missing.items()))
        asyncio.run(run())
    elif missing:
        print(f"Озвучка сайта: edge-tts не установлен, {len(missing)} записей не будет (сработает голос телефона).")
    result = {}
    for key, (t, v) in texts.items():
        i = file_id(t, v)
        src = cache / f"{i}.mp3"
        if src.exists():
            if i not in manifest:
                manifest[i] = {"text": t, "voice": v, "provider": PROVIDER_EDGE, "rate": RATE}
                manifest_dirty = True
            dst = target / f"{i}.mp3"
            if not dst.exists():
                shutil.copyfile(src, dst)
            result[key] = i
    if manifest_dirty:
        save_manifest(cache, manifest)
    print(f"Озвучка сайта: {len(result)} из {len(texts)} фраз с записью.")
    return result
