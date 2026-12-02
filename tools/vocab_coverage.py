#!/usr/bin/env python3
"""Нормализация словаря учебников (A0–A2) и трекер покрытия курса на сайте.

Читает справочник `espanol_vocabulario_y_gramatica_por_nivel.md`, очищает
заголовки/дубли/пометы частей речи, сверяет очищенные леммы со словами текущего
курса (`content/site/`) и строит отчёт покрытия и дефицита по уровням A0–A2.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from espanol.course import load_course  # noqa: E402

DEFAULT_SOURCES = [
    ROOT / "docs" / "espanol_vocabulario_y_gramatica_por_nivel.md",
    Path("/home/antigravity/espanol_vocabulario_y_gramatica_por_nivel.md"),
]

TARGET_LEVELS = ("A0", "A1", "A2")

# Заголовки грамматических тем и мета-записи, попавшие в таблицы лексики.
NOISE_PATTERNS = [
    re.compile(r'^los verbos\b', re.I),
    re.compile(r'^(estar|ser|ir|tener)\s*\(\d+\)\s*:?$', re.I),
    re.compile(r'^[«"“]ser[»"”]\s+y\s+[«"“]estar[»"”]$', re.I),
    re.compile(r'^ir\s*\(formas\)$', re.I),
    re.compile(r'^\w+\s*\(formas del\b', re.I),
    re.compile(r'^-[a-záéíóú]+', re.I),
    re.compile(r'^[a-záéíóú]+-$', re.I),
    re.compile(r'^\w+\s*[–—-]\s*\w+(?:ando|iendo)\s*[–—-]', re.I),
    re.compile(r'^plural de$', re.I),
    re.compile(r'^etc\.?(?:\s*\(etcétera\))?$', re.I),
]

# Имена собственные и города, не являющиеся словарными леммами.
PROPER_NAMES = {
    "juan", "maría", "ramón", "lucía", "el señor garcía", "la señora garcía",
    "madrid", "londres", "parís", "pekín", "tokio", "washington", "plaza mayor",
    "la plaza mayor", "(la) plaza mayor", "don quijote",
}

# Глагольные пометы и пометы частей речи в конце строки.
POS_SUFFIX_RE = re.compile(
    r'(?:\s+(?:loc\.\s*adv\.?|m\s+pl|f\s+pl|adj\s*/\s*[mf]|vi,\s*vt|vt,\s*vi|'
    r'm|f|vt|vi|vr|v|adj|adv|prep|pron|num|conj|interj|pl)\b)+(?:\s*\([^)]*\))?\s*\.?$',
    re.I,
)
POS_INLINE_RE = re.compile(r'\s+(?:m|f|vt|vi|vr|v|adj|prep|pron|num|pl)(?=[,;:/]|\s|$)', re.I)

ARTICLE_PREFIX_RE = re.compile(
    r'^(?:\((?:el|la|los|las|un|una|unos|unas)\)|(?:el|la|los|las|un|una|unos|unas))\s+',
    re.I,
)


def strip_accents(s: str) -> str:
    # Сохраняем ñ, снимаем только диакритику ударения для нечёткого сопоставления.
    out = []
    for ch in s:
        if ch in ("ñ", "Ñ"):
            out.append(ch)
        else:
            decomp = unicodedata.normalize("NFD", ch)
            out.append("".join(c for c in decomp if unicodedata.category(c) != "Mn"))
    return "".join(out)


def clean_display(raw: str) -> str:
    """Очищает сырую запись из таблицы для показа и нормализации."""
    s = " ".join(raw.strip().split())
    s = s.rstrip(":").strip()
    # Убираем пометы частей речи в конце и после запятых (`abuelo m, abuela f`).
    s = re.sub(r';\s*(?:adj|adv|m|f|vt|vi|vr|v|prep|pron|num|pl)\b.*$', '', s, flags=re.I).strip()
    s = POS_SUFFIX_RE.sub("", s).strip()
    s = re.sub(r'\b(m|f)\s*,', ',', s)
    s = re.sub(r'\s+(?:m|f|vt|vi|vr|v|adj|prep|pron|num)\s*$', '', s, flags=re.I).strip()
    s = re.sub(r'\s+/\s+', ' / ', s)
    s = re.sub(r'\s+,', ',', s)
    return s.strip()


def norm_key(s: str) -> str:
    """Ключ дедупликации и сопоставления (нижний регистр, без артиклей и знаков)."""
    s = clean_display(s).lower()
    s = s.replace("¡", "").replace("!", "").replace("¿", "").replace("?", "")
    s = s.replace("…", "...").replace("“", '"').replace("”", '"').replace('"', '')
    # `valer = costar` -> `valer`, `probar(se)` -> `probarse`
    s = re.sub(r'\s*=\s*.*$', '', s).strip()
    s = s.replace("(se)", "se")
    # Убираем любые пояснения/синонимы/грамматические пометы в скобках.
    s = re.sub(r'\([^)]*\)', ' ', s).strip()
    # Убираем встроенные словарные пометы (`contestar vt a` -> `contestar a`, `agua f mineral` -> `agua mineral`).
    s = re.sub(r'\s+(?:vt|vi|vr|f|m|adj|adv|loc\.|pl)(?=\s+[a-záéíóúüñ+]|$)', '', s).strip()
    # Убираем грамматические шаблоны `+ infinitivo`, `+ gerundio`, `+ inf`.
    s = re.sub(r'\s*\+\s*(?:infinitivo|gerundio|inf\.?)\b', '', s).strip()
    if "," in s and not s.startswith("no,"):
        s = s.split(",", 1)[0].strip()
    if " / " in s:
        s = s.split(" / ", 1)[0].strip()
    if "/" in s and not s.startswith("http"):
        left, right = s.split("/", 1)
        if right in ("a", "as", "os", "es") or len(right) <= len(left) + 2:
            s = left.strip()
    s = ARTICLE_PREFIX_RE.sub("", s).strip()
    s = re.sub(r'\s+', ' ', s).strip(" .,:;")
    return s


def is_noise(raw: str) -> str | None:
    s = " ".join(raw.strip().split())
    for pat in NOISE_PATTERNS:
        if pat.match(s):
            return "grammar_heading"
    low = clean_display(s).lower()
    if low in PROPER_NAMES or norm_key(s) in PROPER_NAMES:
        return "proper_name"
    return None


def parse_markdown(path: Path) -> tuple[dict[str, list[dict]], dict[str, list[dict]]]:
    """Парсит таблицы слов и грамматических тем по уровням из Markdown."""
    vocab_by_level: dict[str, list[dict]] = defaultdict(list)
    grammar_by_level: dict[str, list[dict]] = defaultdict(list)

    section = None  # ("vocab", "A0") | ("grammar", "A0")
    for line in path.read_text(encoding="utf-8").splitlines():
        m_v = re.match(r'^##\s+Уровень\s+(A0|A1|A2|B1|B2|C1)\b', line)
        if m_v:
            section = ("vocab", m_v.group(1))
            continue
        m_g = re.match(r'^##\s+Грамматика:\s+Уровень\s+(A0|A1|A2|B1|B2|C1)\b', line)
        if m_g:
            section = ("grammar", m_g.group(1))
            continue
        if not section or not line.startswith("|"):
            continue
        parts = [p.strip() for p in line.strip().strip("|").split("|")]
        if len(parts) < 3 or not parts[0].isdigit():
            continue
        kind, lvl = section
        if kind == "vocab":
            vocab_by_level[lvl].append({"num": int(parts[0]), "raw": parts[1], "ru": parts[2]})
        else:
            title = parts[1].strip("* ")
            grammar_by_level[lvl].append({"num": int(parts[0]), "title": title, "summary": parts[2]})
    return vocab_by_level, grammar_by_level


def expand_course_variants(es: str) -> set[str]:
    """Разворачивает словарные записи курса (`el profesor / la profesora`, `encantado/a`) в ключи."""
    keys: set[str] = set()
    raw = " ".join(str(es or "").strip().split())
    if not raw:
        return keys
    keys.add(norm_key(raw))
    keys.add(strip_accents(norm_key(raw)))
    # Разбиваем варианты через ` / ` и `, `
    for chunk in re.split(r'\s+/\s+|,\s+', raw):
        k = norm_key(chunk)
        if k:
            keys.add(k)
            keys.add(strip_accents(k))
            # Также без конечного -s для существительных мн. ч. (`los zapatos` -> `zapato`)
            if k.endswith("es") and len(k) > 4:
                keys.add(k[:-2])
            if k.endswith("s") and len(k) > 3:
                keys.add(k[:-1])
    return {k for k in keys if k}


def collect_course_vocab() -> tuple[dict[str, set[str]], set[str]]:
    """Собирает словарь текущего курса сайта (включая морфологические формы) по уровням и целиком."""
    from espanol import lexicon

    course = load_course(ROOT / "content" / "site")
    by_level: dict[str, set[str]] = defaultdict(set)
    all_keys: set[str] = set()
    for unit in course.units:
        lvl = unit.level
        for lesson in unit.lessons:
            for w in lesson.vocab:
                variants = expand_course_variants(w.es)
                by_level[lvl].update(variants)
                all_keys.update(variants)
    lex = lexicon.Lexicon(course)
    for form, lesson in lex.first_seen.items():
        lvl = lesson.unit.level
        by_level[lvl].add(form)
        by_level[lvl].add(strip_accents(form))
        all_keys.add(form)
        all_keys.add(strip_accents(form))
    return by_level, all_keys


def analyze(source: Path, levels: tuple[str, ...] = TARGET_LEVELS) -> dict:
    vocab_raw, grammar_raw = parse_markdown(source)
    course_by_level, course_all = collect_course_vocab()

    seen_global: dict[str, str] = {}  # key -> first level where seen
    report = {
        "source": str(source),
        "levels": {},
        "totals": {},
    }

    tot_raw = tot_noise = tot_dups = tot_clean = tot_covered = tot_missing = tot_grammar = 0

    for lvl in levels:
        entries = vocab_raw.get(lvl, [])
        noise_items = []
        dup_items = []
        clean_items = []

        for item in entries:
            reason = is_noise(item["raw"])
            if reason:
                noise_items.append({**item, "reason": reason})
                continue
            key = norm_key(item["raw"])
            if not key:
                noise_items.append({**item, "reason": "empty"})
                continue
            if key in seen_global:
                dup_items.append({**item, "key": key, "first_level": seen_global[key]})
                continue
            seen_global[key] = lvl

            # Проверка покрытия: точное совпадение, без ударения, ед./мн. ч., или все слова шаблонной фразы уже в курсе
            candidates = {key, strip_accents(key)}
            if key.endswith("es") and len(key) > 4:
                candidates.add(key[:-2])
            if key.endswith("s") and len(key) > 3:
                candidates.add(key[:-1])
            covered = bool(candidates & course_all)
            if not covered and (" " in key or "(" in item["raw"]):
                tokens = re.findall(r"[a-záéíóúüñ]+", key)
                if len(tokens) >= 2 and all(t in course_all or strip_accents(t) in course_all for t in tokens):
                    covered = True
            covered_in_level = bool(candidates & course_by_level.get(lvl, set()))

            clean_items.append({
                "num": item["num"],
                "es": clean_display(item["raw"]),
                "raw": item["raw"],
                "ru": item["ru"],
                "key": key,
                "covered": covered,
                "covered_in_level": covered_in_level,
            })

        covered_cnt = sum(1 for x in clean_items if x["covered"])
        missing_items = [x for x in clean_items if not x["covered"]]
        grammar_items = grammar_raw.get(lvl, [])

        report["levels"][lvl] = {
            "raw_count": len(entries),
            "noise_count": len(noise_items),
            "duplicate_count": len(dup_items),
            "clean_count": len(clean_items),
            "covered_count": covered_cnt,
            "missing_count": len(missing_items),
            "coverage_pct": round(100.0 * covered_cnt / max(1, len(clean_items)), 1),
            "grammar_count": len(grammar_items),
            "missing": missing_items,
            "noise": noise_items,
            "grammar": grammar_items,
        }

        tot_raw += len(entries)
        tot_noise += len(noise_items)
        tot_dups += len(dup_items)
        tot_clean += len(clean_items)
        tot_covered += covered_cnt
        tot_missing += len(missing_items)
        tot_grammar += len(grammar_items)

    report["totals"] = {
        "raw_count": tot_raw,
        "noise_count": tot_noise,
        "duplicate_count": tot_dups,
        "clean_count": tot_clean,
        "covered_count": tot_covered,
        "missing_count": tot_missing,
        "coverage_pct": round(100.0 * tot_covered / max(1, tot_clean), 1),
        "grammar_count": tot_grammar,
    }
    return report


def format_markdown(report: dict) -> str:
    lines = [
        "# Отчёт покрытия словаря и грамматики A0–A2",
        "",
        "Сгенерировано `tools/vocab_coverage.py`.",
        "",
        "| Уровень | Сырых записей | Отфильтровано (шум/имена) | Дубли | Чистых лемм | Уже в курсе | Дефицит (добавить) | Покрытие | Грам. тем |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for lvl, data in report["levels"].items():
        lines.append(
            f"| **{lvl}** | {data['raw_count']} | {data['noise_count']} | {data['duplicate_count']} "
            f"| {data['clean_count']} | {data['covered_count']} | **{data['missing_count']}** "
            f"| {data['coverage_pct']}% | {data['grammar_count']} |"
        )
    t = report["totals"]
    lines.append(
        f"| **ИТОГО** | {t['raw_count']} | {t['noise_count']} | {t['duplicate_count']} "
        f"| {t['clean_count']} | {t['covered_count']} | **{t['missing_count']}** "
        f"| **{t['coverage_pct']}%** | {t['grammar_count']} |"
    )
    lines.append("")
    for lvl, data in report["levels"].items():
        lines.append(f"## Дефицит лексики {lvl} ({data['missing_count']} слов)")
        lines.append("")
        lines.append("| № | Испанский | Перевод |")
        lines.append("|---:|---|---|")
        for idx, item in enumerate(data["missing"], 1):
            lines.append(f"| {idx} | {item['es']} | {item['ru']} |")
        lines.append("")
    return "\n".join(lines)


def find_source(explicit: str | None) -> Path:
    if explicit:
        p = Path(explicit)
        if not p.is_file():
            raise FileNotFoundError(f"Файл справочника не найден: {p}")
        return p
    for p in DEFAULT_SOURCES:
        if p.is_file():
            return p
    raise FileNotFoundError("Не найден espanol_vocabulario_y_gramatica_por_nivel.md (передайте --source)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Аудит покрытия словаря A0–A2 на сайте.")
    parser.add_argument("--source", help="Путь к espanol_vocabulario_y_gramatica_por_nivel.md")
    parser.add_argument("--json", dest="json_out", help="Сохранить полный отчёт в JSON")
    parser.add_argument("--md", dest="md_out", help="Сохранить отчёт дефицита в Markdown")
    parser.add_argument("--check", action="store_true", help="Короткий вывод для проверки после темы")
    args = parser.parse_args()

    source = find_source(args.source)
    report = analyze(source)

    for lvl, data in report["levels"].items():
        print(
            f"{lvl}: сырых={data['raw_count']}, шум={data['noise_count']}, дубли={data['duplicate_count']}, "
            f"чистых={data['clean_count']} | в курсе={data['covered_count']} ({data['coverage_pct']}%), "
            f"дефицит={data['missing_count']} | грамматика={data['grammar_count']} тем"
        )
    t = report["totals"]
    print(
        f"ИТОГО A0–A2: чистых={t['clean_count']} | в курсе={t['covered_count']} ({t['coverage_pct']}%), "
        f"дефицит={t['missing_count']} | грамматика={t['grammar_count']} тем"
    )

    if args.json_out:
        out = Path(args.json_out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"JSON сохранён: {out}")
    if args.md_out:
        out = Path(args.md_out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(format_markdown(report), encoding="utf-8")
        print(f"Markdown сохранён: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
