#!/usr/bin/env python3
"""Сценарий озвучки курса на сайте для ElevenLabs: какие фразы, чьим голосом и в какой очереди записывать.

  python tools/voice_script.py ПАПКА [--canal ElevenLabs-151-400-roles.txt]

В папке: 00-Голоса.txt, файлы по очередям важности (роли и текст, как в файлах канала), папка «дорожки» (чистый текст
каждой дорожки) и index.json — по нему дорожки режем на записи сайта. Повторов нет: одна фраза одним голосом — один раз.
--canal — файл ролей уроков канала: общие с ним фразы не записываем второй раз, они вынесены в отдельный список.
"""
from __future__ import annotations

import argparse
import copy
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from espanol.course import load_course  # noqa: E402
from espanol.site import site_data  # noqa: E402
from espanol.site_audio import _gender, audio_texts, copy_recordings  # noqa: E402
from espanol.wordcards import load_cards  # noqa: E402

# Голос → (какой нужен, персонажи). Собеседники одного разговора всегда получают разные голоса (проверяет main).
ROLES = {
    "d1": ("диктор, женский: чёткий, спокойный, нейтральный — слова, примеры, задания", ""),
    "d2": ("диктор, мужской: чёткий, спокойный, нейтральный — чередуется с d1", ""),
    "f1": ("30–35 лет, тёплый, уверенный", "Lucía"),
    "f2": ("около 25 лет, живой, быстрый", "Ana"),
    "f3": ("около 30 лет, мягкий, чуть медленнее", "Irina"),
    "f4": ("65+ лет, с характером", "Señora, Señora López, Abuela, Carmen, Madre"),
    "f5": ("около 45 лет, деловой: врач, учитель, регистратура", "Recepcionista, Dependienta, Profesora, Secretaria, Directora, Médica, "
           "Doctora, Jefa, Farmacéutica, Policía, Locutora, Megafonía, Guía"),
    "f6": ("20–30 лет, звонкий", "Olga, Marina, Vecina, Laura, Natalia, Clara, Karina, María, Elena, Sara, Sofía, Clienta, Raquel"),
    "m1": ("25–30 лет, лёгкий, ироничный", "Pablo"),
    "m2": ("около 30 лет, дружелюбный", "Diego"),
    "m3": ("около 30 лет, энергичный, немного растерянный", "Tom"),
    "m4": ("около 40 лет, спокойный, низкий", "Li"),
    "m5": ("65+ лет, хрипловатый", "Vecino, Señor García, Antonio, Joaquín, Casero, Paco, Médico, Inspector, Raúl, Profesor"),
    "m6": ("35–40 лет, обычный: официант, служащий, мастер", "Carlos, Álex, Hugo, Empleado, Camarero, Cliente, Dependiente, Fontanero, "
           "Farmacéutico, Marco, Iván, Sergio, Locutor, Turista, Jefe, Javier, Andrés, Víctor, Mecánico, Periodista"),
    "m7": ("мальчик 8–10 лет", ""),
}
# В темах 58 и 61 Уго — ребёнок; в остальных так зовут взрослых.
BY_UNIT = {("Hugo", 58): "m7", ("Hugo", 61): "m7"}
ROLE_OF = {name.strip(): role for role, (_, names) in ROLES.items() for name in names.split(",") if name.strip()}
# Тексты для чтения от первого лица — голосом того, кто пишет; остальные читает диктор (d1 и d2 по очереди).
READERS = {
    "paises/lectura": "Iván", "paises/reading_paises": "Olga", "cosas/reading_cosas": "Pablo", "familia/lectura": "Álex",
    "familia/reading_familia": "Carlos", "descripcion/reading_descripcion": "Elena", "ser_estar/reading_ser_estar": "Lucía",
    "rutina/lectura": "Carlos", "rutina/reading_rutina": "Carlos", "planes/lectura": "Natalia", "final/lectura": "Natalia",
    "final/examen": "Laura", "ayer/lectura": "Irina", "hoy_y_ayer/lectura": "Lucía", "mercado/control": "Olga", "de_pequeno/lectura": "Olga",
    "como_era/lectura": "Li", "por_la_ciudad/lectura": "Olga", "por_la_ciudad/control": "Diego", "mi_trabajo/lectura": "Olga",
    "mundo_hispano/lectura": "Diego", "fin_de_nivel/examen": "Olga", "reencuentro/carta": "Natalia", "que_tiempo_hara/radio": "Locutora",
    "mudanza/primera_semana": "Pablo", "mudanza/vocab_casa": "Pablo", "averias/control_1": "Pablo", "que_te_mejores/vocab_forma": "Ana",
    "me_alegro/llamadas": "Locutora", "me_alegro/carta": "Irina", "al_volante/atasco": "Diego", "de_mesa_en_mesa/control_2": "Ana",
    "cuando_llegues/diario": "Tom", "aprender/control_3": "Tom", "aprender/examen_peor": "Irina", "erase_una_vez/excursion": "Guía",
    "erase_una_vez/control_4": "Irina", "recta_final/pasado": "Pablo", "recta_final/lectura": "Señora", "recta_final/examen": "Marina",
}
FEMALE_TEXTS = {"trabajo/lectura", "familia/repaso", "casa/lectura", "gustos/lectura", "me_encuentro_mal/lectura", "que_tiempo_hara/vocab_desastres"}
MALE_TEXTS = {"ciudad/lectura", "salud/reading_salud", "como_has_cambiado/barberia"}
QUEUES = {
    1: "Диалоги и тексты", 2: "Слова и примеры", 3: "Фразы заданий и правил", 4: "Отдельные слова, формы и варианты ответа",
}
MAX_LINES, MAX_CHARS = 40, 2500   # дорожка короче предела одного запроса и удобна для разрезки


def role(name: str, unit: int = -1) -> str:
    return BY_UNIT.get((name, unit)) or ROLE_OF.get(name) or ("f6" if _gender(name) == "f" else "m6")


def clean(text) -> str:
    return " ".join(str(text or "").split())


CYR = "а-яА-ЯёЁ"


def spoken(text: str) -> str:
    """Как строка звучит вслух: без разметки, русских пояснений и косых черт. Пусто — читать нечего."""
    t = text.replace("*", "").replace("C/ ", "calle ")
    t = re.sub(rf"\s*\([^()]*[{CYR}][^()]*\)", "", t)
    t = re.sub(rf"\s+—\s+[{CYR}][^A-Za-z]*$", "", t)
    if re.search(rf"[{CYR}]|_{{2,}}", t):
        return ""
    t = re.sub(r"\b(el|un) ?/ ?(la|una) (\w+)", r"\1 \3, \2 \3", t)
    t = re.sub(r"\b(\w+)o/a\b", r"\1o, \1a", t)
    t = re.sub(r"\b(\w+r)/a\b", r"\1, \1a", t)
    t = re.sub(r"(?<=[.!?»])\s*(?:→|/)\s*", " ", t)
    return re.sub(r"\s*(?:→|/)\s*", ", ", t).strip()


def bare(text: str) -> str:
    """Одно слово (плитка фразы) — без обрывков знаков: «María!», «¿Cómo», «días,». Целые «¿No?» и «¡Vale!» — как есть."""
    if " " in text or re.fullmatch(r"¿[^¿?]+\?|¡[^¡!]+!", text):
        return text
    return text.strip("¡!¿?.,;:«»()\"—") or text


def sound(text: str) -> str:
    """Ключ «звучит одинаково»: регистр и точка или запятая в конце не слышны."""
    return bare(clean(text)).lower().rstrip(" .,;:…")


def speech(lesson: dict):
    """Реплики персонажей урока по блокам: (вид, [(имя, текст), …])."""
    for b in lesson["blocks"]:
        if b["t"] == "dialogue":
            yield "диалог", [(x[0], clean(x[3])) for x in b["lines"]]
        elif b["t"] == "chat":
            yield "разговор", [(b["who"], clean(x[3])) for x in [i["line"] for i in b["items"]] + b["end"]]
        elif b["t"] == "choose":
            for it in b["items"]:
                if it.get("lines"):
                    yield "реплики", [(x[0], clean(x[3])) for x in it["lines"]]


def main_forms(lesson: dict) -> dict:
    """Урок без запасных вариантов ответа: то, что ученик слышит почти всегда."""
    out = copy.deepcopy(lesson)
    for b in out["blocks"]:
        for it in b.get("items") or []:
            if isinstance(it, dict):
                it.pop("alt", None)
                if b["t"] in ("write", "chat") and isinstance(it.get("a"), list):
                    it["a"] = it["a"][:1]
    return out


def canal_lines(path: Path | None) -> dict[str, str]:
    found, track = {}, ""
    for line in path.read_text(encoding="utf-8").splitlines() if path else []:
        if m := re.match(r"Lección (\d+) · (a\d+)", line):
            track = f"{m[1]}/{m[2]}"
        elif (m := re.match(r"([fm]\d+)\s+(.*)", line)) and track:
            found.setdefault(sound(m[2]), f"{track} {m[1]}")
    return found


def main() -> int:
    parser = argparse.ArgumentParser(description="Сценарий озвучки курса для ElevenLabs.")
    parser.add_argument("out", type=Path)
    parser.add_argument("--canal", type=Path)
    args = parser.parse_args()
    lessons = site_data(load_course(str(ROOT / "content/site")), load_cards(str(ROOT / "content")), include_library=False)["lessons"]
    args.out.mkdir(parents=True, exist_ok=True)
    tmp = args.out / ".tmp"
    copy_recordings(lessons, tmp, ROOT / "content/audio")
    for f in (tmp / "a").glob("*"):
        f.unlink()
    (tmp / "a").rmdir(), tmp.rmdir()

    canal = canal_lines(args.canal)
    clips: dict[tuple[str, str], dict] = {}    # (голос, как звучит) → запись
    plain_of: dict[str, dict] = {}             # как звучит → запись, которая годится и без имени персонажа
    tracks: dict[int, list] = defaultdict(list)
    recorded, from_canal, silent, clash, per = [], [], [], [], Counter()

    def clip(voice: str, who: str, text: str, say: str = "") -> dict | None:
        """Новая запись; None — такая уже есть (к ней добавлен ещё один текст сайта) или читать нечего."""
        say = say or spoken(text)
        if not say:
            silent.append(text)
            return None
        say = bare(say)
        if old := clips.get((voice, sound(say))):
            if text not in old["site"]:
                old["site"].append(text)
            return None
        new = clips[voice, sound(say)] = {"voice": voice, "who": who, "text": say, "site": [text]}
        plain_of.setdefault(sound(say), new)
        return new

    def track(queue: int, unit: int, kind: str, where: list, lines: list):
        if lines:
            tracks[queue].append((unit, kind, list(dict.fromkeys(where)), lines))

    units = {}
    for L in lessons:
        units[L["unit"]] = (L["id"].split("/")[0], L["level"])
    # Первая очередь: персонажи и тексты для чтения.
    heard: set[str] = set()
    for n, L in enumerate(lessons):
        plain = {k.split("|", 1)[-1] for k in L.get("recordedAudio") or {}}
        u, small = L["unit"], []
        for kind, lines in speech(L):
            names = {name for name, _ in lines}
            if len({role(x, u) for x in names}) < len(names):
                clash.append((L["id"], sorted(names)))
            fresh = []
            for name, text in lines:
                per[role(name, u), name] += 1
                if not text:
                    continue
                if text in plain:
                    if (role(name, u), sound(spoken(text))) not in clips:
                        recorded.append((L["id"], name, text))
                        heard.add(text)
                elif c := clip(role(name, u), name, text):
                    fresh.append(c)
            if kind == "реплики":
                small += fresh
            else:
                track(1, u, kind, [L["id"]], fresh)
        track(1, u, "реплики", [L["id"]], small)
        for b in L["blocks"]:
            text = clean(b.get("say")) if b["t"] == "reading" else ""
            if text and text in plain:
                recorded.append((L["id"], "текст", text))
                heard.add(text)
            elif text:
                name = READERS.get(L["id"], "")
                who = role(name) if name else "d1" if L["id"] in FEMALE_TEXTS else "d2" if L["id"] in MALE_TEXTS else ("d1", "d2")[n % 2]
                say = "\n\n".join(x for x in (clean(spoken(p)) for p in re.split(r"\n\s*\n", b["say"])) if x)
                if c := clip(who, name or "диктор", text, say):
                    track(1, u, "текст", [L["id"]], [c])

    # Остальное читает диктор: слова с примерами, затем фразы, затем одиночные слова и запасные ответы.
    # Фраза попадает в самую важную очередь, даже если раньше встретилась в менее важной. Дорожки — по темам.
    parts = []
    for L in lessons:
        words = {clean(t) for w in L["words"] for t in [w.get("say"), *(ex[0] for ex in w.get("ex") or [])]}
        usual = {k for k in audio_texts({"lessons": [main_forms(L)]}) if not k.startswith("@")}
        parts.append((L, L.get("recordedAudio") or {}, words, usual, [k for k in audio_texts({"lessons": [L]}) if not k.startswith("@")]))
    turn = 0
    for queue, kind_name in ((2, "слова"), (3, "фразы"), (4, "формы")):
        lines, where = [], []

        def flush(unit):
            nonlocal lines, where, turn
            track(queue, unit, kind_name, where, lines)
            turn += bool(lines)
            lines, where = [], []
        for k, (L, own, words, usual, every) in enumerate(parts):
            for text in every:
                if (2 if text in words else 3 if text in usual and " " in text else 4) != queue or text in heard:
                    continue
                heard.add(text)
                say = sound(spoken(text))
                if say in plain_of:                       # уже звучит у персонажа, в тексте или у диктора
                    if text not in plain_of[say]["site"]:
                        plain_of[say]["site"].append(text)
                elif text in own:
                    recorded.append((L["id"], "диктор", text))
                elif say in canal:
                    from_canal.append((L["id"], text, canal[say]))
                elif c := clip(("d1", "d2")[turn % 2], "диктор", text):
                    if len(lines) >= MAX_LINES or sum(len(x["text"]) for x in lines) + len(say) > MAX_CHARS:
                        flush(L["unit"])
                        c["voice"] = ("d1", "d2")[turn % 2]
                    lines.append(c)
                    where.append(L["id"])
            if k + 1 == len(parts) or parts[k + 1][0]["unit"] != L["unit"]:
                flush(L["unit"])

    if clash:
        print("Одинаковые голоса у собеседников:", clash)
    index, summary = [], []
    folder = args.out / "дорожки"
    for queue, title in QUEUES.items():
        head = [f"Курс на сайте · очередь {queue}: {title}", "",
                "f — женский голос, m — мужской, d — диктор; кто есть кто — в файле «00-Голоса». Заголовки, коды голосов и имена не озвучивайте.",
                "Один блок — одна дорожка: строки в том же порядке, между строками пауза около секунды, чтобы дорожку можно было разрезать.", ""]
        level, serial, by = "", Counter(), Counter()
        (folder / f"{queue}").mkdir(parents=True, exist_ok=True)
        for unit, kind, where, lines in tracks[queue]:
            slug, lv = units[unit]
            if lv != level:
                level = lv
                head += [f"=================  УРОВЕНЬ {level}  =================", ""]
            serial[unit] += 1
            name = f"{unit:02d}-{slug}-{queue}-{serial[unit]:02d}"
            head.append(f"{name}.mp3 · {level}, тема {unit}, {kind} · {', '.join(where)}")
            head += [f"{c['voice']} {c['who']}   {c['text']}" if c["who"] != "диктор" else f"{c['voice']}   {c['text']}" for c in lines] + [""]
            (folder / f"{queue}" / f"{name}.txt").write_text("\n".join(c["text"] for c in lines) + "\n", encoding="utf-8")
            index.append({"file": f"{name}.mp3", "queue": queue, "lessons": where, "kind": kind, "clips": lines})
            by[level] += sum(len(c["text"]) for c in lines)
        (args.out / f"{queue}-{title}.txt").write_text("\n".join(head), encoding="utf-8")
        summary.append((queue, title, len(tracks[queue]), sum(len(x[3]) for x in tracks[queue]), sum(by.values()), dict(by)))
    (args.out / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")

    use = Counter()
    for item in index:
        for c in item["clips"]:
            use[c["voice"], "n"] += 1
            use[c["voice"], "c"] += len(c["text"])
    voices = ["Голоса курса на сайте", "", "Все голоса — испанский Испании (es-ES). У собеседников одного разговора голоса всегда разные.", ""]
    for r, (what, names) in ROLES.items():
        cast_line = ", ".join(f"{who} ({k})" for (v, who), k in per.most_common() if v == r) or "слова, примеры, задания, тексты без автора"
        voices += [f"{r} — {what}", f"     {cast_line}", f"     фраз {use[r, 'n']}, знаков {use[r, 'c']}", "     голос в ElevenLabs: ____________________", ""]
    voices += ["", "Очереди", ""] + [f"{q}. {t}: дорожек {k}, фраз {n}, знаков {c} ({', '.join(f'{a} {b}' for a, b in by.items())})" for q, t, k, n, c, by in summary]
    (args.out / "00-Голоса.txt").write_text("\n".join(voices) + "\n", encoding="utf-8")
    if from_canal:
        (args.out / "5-Возьмём из записей канала.txt").write_text("Эти фразы есть в уроках канала: отдельно не озвучиваем, вырежем из готовых дорожек.\n\n"
            + "\n".join(f"{src}   {t}" for _, t, src in from_canal) + "\n", encoding="utf-8")
    (args.out / "6-Уже записано.txt").write_text("Эти фразы в указанных уроках уже звучат вашими записями.\n\n"
        + "\n".join(f"{i} · {who}   {t}" for i, who, t in recorded) + "\n", encoding="utf-8")
    if silent:
        (args.out / "7-Не озвучиваем.txt").write_text("Русские слова внутри фразы или пропуск вместо ответа: испанскому голосу их читать нельзя.\n\n"
            + "\n".join(dict.fromkeys(silent)) + "\n", encoding="utf-8")
    print("\n".join(voices[-6:]))
    print("из канала:", len(from_canal), sum(len(t) for _, t, _ in from_canal), "· уже записано:", len(recorded), sum(len(t) for *_, t in recorded))
    print("без голоса в списке:", [n for _, n in per if n not in ROLE_OF], "· вслух не читаем:", len(set(silent)))
    # Полнота: каждая фраза сайта есть в одном из списков.
    have = {s for t in index for c in t["clips"] for s in c["site"]} | set(silent) | {t for _, t, _ in from_canal} | {t for *_, t in recorded}
    lost = [t for t, _ in audio_texts({"lessons": lessons}).values() if t not in have]
    print("потеряно фраз:", len(lost), lost[:5])
    return 1 if lost or clash else 0


if __name__ == "__main__":
    raise SystemExit(main())
