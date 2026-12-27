"""Задания на озвучку теории грамматики в ElevenLabs: python tools/voice_gramatica.py 58,59,61-66 [--list]

Берёт всё, у чего на экране теории и шпаргалки есть (или появится с записью) кнопка ▶, и аудиозадания без живой записи.
Пишет docs/voice/gramatica/Gramatica-NN.txt и дополняет index.json: порция → голос, текст и ключи кнопок (`keys`);
`reuse` — фразы, которые уже записаны для курса и в задание не входят. Не пересобирайте юнит, пока идёт запись.

python tools/voice_gramatica.py 58 --montar ПАПКА — раскладывает нарезку voice_cut.py (clips.json, порции юнита по порядку)
в content/grammar/audio/<юнит>/; прежние записи юнита остаются.
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
OUT, VOCES = ROOT / "docs/voice/gramatica", ROOT / "content/audio/voces"
LIMIT = 1450   # знаков в одной порции
VOICES = {
    "d1": ("SDVJaMLoJa7wc3s2sn7d", "Lydia - Warm, Energetic and Confident (женский)"),
    "d2": ("ZCh4e9eZSUf41K4cmCEL", "Emilio - Warm, Solid and Convincing (второе название: Emilio - Warm and Professional) (мужской)"),
}
# Говорящий о себе: слово выдаёт пол, поэтому диктора не чередуем.
FEMALE = re.compile(r"\b(nosotras|pequeña|(?:estaba|era|estoy|me sentía|he estado) (?:muy )?(?:cansada|contenta|nerviosa|sola|enferma|joven y guapa))\b", re.I)
MALE = re.compile(r"\b(De pequeño|Cuando era pequeño|(?:estaba|estoy|me sentía) (?:muy )?(?:cansado|contento|nervioso|solo|enfermo))\b", re.I)
# Токены теории, которые не фразы: ряды форм, обороты без сказуемого.
FRAGMENT = re.compile(r"[→+…]|^(él|pretérito|hace un|de pequeño /)|^[^,]+(, [^ ]+){3,}$|^El domingo$|^En mi vida$", re.I)


def units(spec):
    for part in spec.split(","):
        a, _, b = part.partition("-")
        yield from range(int(a), int(b or a) + 1)


def recorded():
    """Фраза курса → запись диктора или персонажа."""
    out = {}
    for site in sorted(VOCES.glob("*/site.json")):
        for phrases in json.loads(site.read_text(encoding="utf-8")).values():
            for key, clip in phrases.items():
                out.setdefault(key.split("|")[-1], str((site.parent / clip).relative_to(ROOT)))
    return out


def phrases(unit):
    """[(ключ кнопки, что читать, голос или None)] в порядке экрана."""
    from espanol.grammar_practice import voiced_lines
    out = {}

    def add(key, say=None, voice=None):
        key = " ".join(key.replace("**", "").split())
        say = (say or key).lstrip("— ")
        item = out.setdefault(key, [key, say, "d1" if FEMALE.search(say) else "d2" if MALE.search(say) else None])
        item[2] = voice or item[2]   # в диалоге вопрос и ответ читают разные дикторы

    for section in unit["sections"]:
        for text in section["paragraphs"]:
            for token in re.findall(r"`([^`]+)`", text):
                first = token.lstrip("—¿¡ ")[:1]
                if " " in token and first.isupper() and not FRAGMENT.search(token):
                    add(token if token[-1] in ".?!" else token + ".")
        for dialogue in section.get("dialogues", []):
            lines = [es.replace("**", "") for es, _ in dialogue["lines"]]
            flip = any(FEMALE.search(t) if i % 2 else MALE.search(t) for i, t in enumerate(lines))
            for i, text in enumerate(lines):
                add(text, None, ("d1", "d2")[(i + flip) % 2])
        for es, _ in section.get("examples", []):
            add(es)
    for block in unit["summary"].get("cheatSheet", {}).get("blocks", []):
        for item in block.get("groups", []) + block.get("sides", []) + [b for n in block.get("nodes", []) for b in n["branches"]]:
            for es, *_ in item.get("examples", []):
                add(es)
        for model in block.get("models", []):
            for a, b, *_ in model["pairs"]:
                add(f"{a}, {b}", re.sub(r"\s*[/·(]\s*", ", ", f"{a}, {b}").replace(")", "") + ".")
        if block["kind"] in ("scale", "shift", "ellipsis"):
            raise SystemExit(f"юнит {unit['number']}: блок {block['kind']} пока не разбирается")
    task = {}
    for text, who in voiced_lines(unit).items():
        task[text] = [text, text, "d1" if who and who.endswith("a") or who == "Carmen" else "d2" if who else None]
    return out, task


def split(items):
    """Порции не длиннее LIMIT, примерно равные."""
    total = sum(len(x[1]) + 2 for x in items)
    count = -(-total // LIMIT)
    parts = [[]]
    for item in items:
        if parts[-1] and len(parts) < count and sum(len(x[1]) + 2 for x in parts[-1]) + len(item[1]) / 2 > total / count:
            parts.append([])
        parts[-1].append(item)
    return parts


def assemble(number, folder):
    path = next((ROOT / "content/grammar").glob(f"{number:03d}_*.json"))
    index = json.loads((OUT / "index.json").read_text(encoding="utf-8"))
    pairs = [(key, text) for e in index[path.stem] for key, text in zip(e["keys"], e["prompt"].split("\n\n"), strict=True)]
    clips = json.loads((folder / "clips.json").read_text(encoding="utf-8"))
    if [c["text"] for c in clips] != [text for _, text in pairs]:
        raise SystemExit(f"юнит {number}: нарезка не совпала с заданием")
    target = ROOT / "content/grammar/audio" / path.stem
    target.mkdir(parents=True, exist_ok=True)
    manifest_path = target / "index.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {"phrases": {}, "questions": {}, "previews": {}}
    sources = [(key, folder / clip["file"]) for (key, _), clip in zip(pairs, clips)]
    sources += [(key, ROOT / clip) for key, clip in index.get("reuse", {}).get(path.stem, {}).items()]
    last = max((int(p.stem) for p in target.glob("[0-9]*.mp3")), default=0)
    for key, source in sources:
        name = manifest["phrases"].get(key)
        if not name:
            last += 1
            name = manifest["phrases"][key] = f"{last:03d}.mp3"
        shutil.copyfile(source, target / name)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(number, "записей", len(manifest["phrases"]))


def main():
    if "--montar" in sys.argv:
        return assemble(int(sys.argv[1]), Path(sys.argv[sys.argv.index("--montar") + 1]))
    numbers, listing, clips = list(units(sys.argv[1])), "--list" in sys.argv, recorded()
    index_path = OUT / "index.json"
    index = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else {}
    grand = 0
    for number in numbers:
        path = next((ROOT / "content/grammar").glob(f"{number:03d}_*.json"))
        unit = json.loads(path.read_text(encoding="utf-8"))
        own_path = ROOT / "content/grammar/audio" / unit["id"] / "index.json"
        own = json.loads(own_path.read_text(encoding="utf-8"))["phrases"] if own_path.exists() else {}
        theory, task = phrases(unit)
        reuse = {k: clips[k] for k in theory if k not in own and k in clips}
        items = [x for k, x in theory.items() if k not in own and k not in clips]
        items += [x for k, x in task.items() if k not in own and k not in clips and k not in theory]
        size = dict.fromkeys(VOICES, 0)
        for fixed in (True, False):
            for x in items:
                if fixed == bool(x[2]):
                    x[2] = x[2] or min(size, key=size.get)
                    size[x[2]] += len(x[1]) + 2
        portions = [(v, part) for v in VOICES for part in split([x for x in items if x[2] == v]) if part]
        entries, blocks = [], []
        for i, (voice, part) in enumerate(portions, 1):
            prompt, file = "\n\n".join(x[1] for x in part), f"gramatica-{number}-{i}.mp3"
            code, name = VOICES[voice]
            entries.append({"file": file, "voice": voice, "voice_id": code, "prompt": prompt, "keys": [x[0] for x in part]})
            blocks.append(f"===== ПОРЦИЯ {i} · файл {file} · голос {name}, ID {code} · {len(prompt)} знаков, фраз {len(part)} =====\n\n{prompt}")
        total = sum(len(e["prompt"]) for e in entries)
        grand += total
        print(number, unit["title"], "порций", len(entries), [len(e["prompt"]) for e in entries], "фраз", len(items), "знаков", total,
              "| уже есть в курсе", len(reuse), "| своих записей", len(own))
        if listing:
            for x in items:
                print("  ", x[2], x[1], "" if x[0] == x[1] else f"   [{x[0]}]")
            continue
        rules = (OUT / "instruccion.txt").read_text(encoding="utf-8").replace("{TOTAL}", str(total))
        head = (f"Задание для Claude в браузере: озвучка в ElevenLabs, грамматика, юнит {number}\n"
                f"Порции 1–{len(entries)}, всего {total} знаков, это примерно {total} кредитов.\n\n")
        (OUT / f"Gramatica-{number}.txt").write_text(head + rules + "\n" + "\n\n".join(blocks) + "\n", encoding="utf-8")
        index[unit["id"]] = entries
        if reuse:
            index.setdefault("reuse", {})[unit["id"]] = reuse
    print("всего знаков", grand)
    if not listing:
        index_path.write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
