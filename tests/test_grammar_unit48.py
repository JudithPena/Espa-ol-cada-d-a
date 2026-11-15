"""Юнит 48: покрытие источника, контракт данных, сохранность предыдущих юнитов."""
import hashlib
import json
import re
from pathlib import Path

from espanol.grammar import GRAMMAR, load_grammar

NUMBER = 48
# Сколько пунктов в каждом упражнении страницы-источника: NN.1, NN.2, …
SOURCE_ITEMS = [4, 12, 6]
# Пункты источника, которые не стали вопросами: причина из реестра в отчёте юнита.
NOT_TRANSFERRED = {"48.3.1": "заполненный образец ¿Ves algo? показан на вступительном экране"}
PLAIN_TEXT = ("prompt", "context", "explain", "translation", "answerHint")


def unit():
    return next(u for u in load_grammar() if u["number"] == NUMBER)


def questions():
    return [q for g in unit()["exercises"] for q in g["questions"]]


def by_ref(ref):
    return next(q for q in questions() if q["sourceRef"] == ref)


def test_previous_units_are_untouched():
    before = json.loads(Path(f"tests/data/grammar_before_unit{NUMBER}.json").read_text(encoding="utf-8"))
    assert len(before) == len([p for p in GRAMMAR.glob("[0-9]*.json") if int(p.name[:3]) < NUMBER])
    for name, digest in before.items():
        data = (GRAMMAR / name).read_bytes().replace(b"\r\n", b"\n")
        assert hashlib.sha256(data).hexdigest() == digest, name


def test_every_source_item_is_accounted_for():
    refs = [q["sourceRef"] for q in questions()]
    assert all(refs), "у каждого вопроса упражнения есть sourceRef"
    used = [r for r in refs if r != "extra"]
    assert len(used) == len(set(used)), "один пункт источника не переносится дважды"
    covered = {re.sub(r"[a-z]$", "", r) for r in used}
    expected = {f"{NUMBER}.{g}.{i}" for g, count in enumerate(SOURCE_ITEMS, 1) for i in range(1, count + 1)}
    assert not covered & set(NOT_TRANSFERRED)
    assert covered | set(NOT_TRANSFERRED) == expected
    assert all(len(reason) >= 15 for reason in NOT_TRANSFERRED.values())


def test_unit_contract():
    u = unit()
    assert u["id"] == next(GRAMMAR.glob(f"{NUMBER:03d}_*.json")).stem
    assert u["learningOrder"][-1] == "summary"
    for index, section in enumerate(u["sections"]):
        check = section["check"]
        assert check["title"] == "Мини-проверка"
        if index == 0:
            assert check["instruction"] == ""
        else:
            assert check["instruction"].strip()
        assert len(check["questions"]) == 3 and "inputFormat" not in check
        for q in check["questions"]:
            assert len(q.get("options", [])) >= 2 and set(q["options"]) - set(q["answers"]), q["prompt"]
    for group in [s["check"] for s in u["sections"]] + u["exercises"]:
        for q in group["questions"]:
            assert q.get("context") and q.get("learningAction")
            for field in PLAIN_TEXT:
                assert "`" not in q.get(field, "") and "**" not in q.get(field, ""), (group["id"], field)
            if q.get("options"):
                assert 2 <= len(q["options"]) <= 6
            typed = not q.get("options") and not q.get("tiles") and not q.get("guidedGaps")
            if typed:
                fmt = q.get("inputFormat") or group.get("inputFormat")
                assert fmt and fmt["instruction"] and fmt["placeholder"], group["id"]
                assert "".join(q["inputChars"]) == "áéíóúüñ"
                assert q.get("accentPolicy") or group.get("accentPolicy"), "режим ударений задан явно"
    for group in u["exercises"]:
        assert group["theorySections"] and 3 <= len(group["questions"]) <= 15
        assert group["title"].startswith(group["id"] + " · ")


def test_verb_forms_are_strict_and_full_paradigms_are_shown():
    u = unit()
    assert all(g["accentPolicy"] == "strict" for g in u["exercises"])
    forms = {row[1] for row in u["sections"][0]["table"]["rows"]}
    assert forms == {"trabajo", "trabajas", "trabaja", "trabajamos", "trabajáis", "trabajan"}
    rows = u["sections"][1]["table"]["rows"]
    assert {r[1] for r in rows} == {"como", "comes", "come", "comemos", "coméis", "comen"}
    assert {r[2] for r in rows} == {"vivo", "vives", "vive", "vivimos", "vivís", "viven"}
    notes = " ".join(u["sections"][1]["notes"])
    assert "veo" in notes and "veis" in notes and "véis" not in json.dumps(u, ensure_ascii=False)


def test_negative_forms_and_all_four_uses_are_practised():
    assert by_ref("48.1.3")["answers"] == ["Vivo trabajo estudio"]
    assert by_ref("48.1.3")["gapWordCounts"] == [1, 1, 1]
    assert "No " in by_ref("48.1.3")["prompt"]
    assert by_ref("48.2.8")["answers"] == ["no viajamos"]
    assert by_ref("48.1.4")["answers"] == ["vivimos trabajo trabaja estudia"]
    assert by_ref("48.1.4")["gapWordCounts"] == [1, 1, 1, 1]
    assert "Ana no " in by_ref("48.1.4")["prompt"]
    titles = [s["title"] for s in unit()["sections"]]
    assert "привычк" in titles[2] and "верно всегда" in titles[3] and "сейчас" in titles[3]
    assert {g["id"] for g in unit()["exercises"] if 3 in g["theorySections"]} == {"48.3"}


def test_exercise_48_1_keeps_full_textbook_table_and_four_numbered_sentences():
    ex1 = unit()["exercises"][0]
    assert ex1["id"] == "48.1" and ex1["revision"] >= 3
    table = ex1["referenceTable"]
    assert len(table["rows"]) == 3
    assert table["rows"][0]["header"] is True
    assert [c["es"] for c in table["rows"][0]["cells"]] == ["Arturo", "José y Pilar", "María y Ana", "Pedro"]
    assert [c["group"] for c in table["rows"][0]["cells"]] == ["arturo", "jose_pilar", "maria_ana", "pedro"]
    assert [q["sourceRef"] for q in ex1["questions"]] == ["48.1.1", "48.1.2", "48.1.3", "48.1.4"]
    assert [q["tableGroup"] for q in ex1["questions"]] == ["arturo", "jose_pilar", "pedro", "maria_ana"]
    assert all(q.get("gapParts") and q.get("gapWordCounts") and not q.get("translation") for q in ex1["questions"])


def test_report_exists():
    assert Path(f"docs/grammar_units/{NUMBER:02d}.md").exists()


def test_present_tense_says_which_endings_verbs_have():
    """В темах 48–52 не оставляем сокращений «глагол на -ir» без объяснения."""
    for number in range(48, 53):
        path = next(GRAMMAR.glob(f"{number:03d}_*.json"))
        data = json.loads(path.read_text(encoding="utf-8"))
        def strings(value):
            if isinstance(value, str):
                yield value
            elif isinstance(value, dict):
                for item in value.values():
                    yield from strings(item)
            elif isinstance(value, list):
                for item in value:
                    yield from strings(item)
        for phrase in strings(data):
            assert not re.search(r"глагол[а-яё]*\s+на\s+-(?:ar|er|ir)\b", phrase, re.I), (number, phrase)
            assert not re.fullmatch(r"На\s+-(?:ar|er|ir)", phrase), (number, phrase)
    s48 = next(GRAMMAR.glob("048_*.json"))
    data = json.loads(s48.read_text(encoding="utf-8"))
    assert "которые заканчиваются на **-er** и **-ir**" in data["sections"][1]["paragraphs"][0]
    assert "com + **o / es / e / emos / éis / en**" in data["sections"][1]["formulas"][0]

def test_exercise_48_3_recreates_the_book_comic_with_six_real_scenes():
    u = unit()
    g = next(group for group in u["exercises"] if group["id"] == "48.3")
    assert g["revision"] >= 3
    assert [q["sourceRef"] for q in g["questions"][:5]] == ["48.3.2", "48.3.3", "48.3.4", "48.3.5", "48.3.6"]
    assert all(q.get("sourceRef") == "extra" for q in g["questions"][5:])
    assert g["comicVerbs"] == ["beber", "comer", "llevar", "llevar", "pasar"]
    assert g["comicPreview"]["speech"] == "¿Ves algo?"
    assert g["comicPreview"]["scene"] == "see"
    scenes = {
        "48.3.2": ("eat", "comes", "comer"),
        "48.3.3": ("emergency", "pasa", "pasar"),
        "48.3.4": ("hat", "Lleva", "llevar"),
        "48.3.5": ("drink", "bebes", "beber"),
        "48.3.6": ("headwear", "llevas", "llevar"),
    }
    for source, (scene, answer, verb) in scenes.items():
        q = next(q for q in g["questions"] if q.get("sourceRef") == source)
        assert q["comicScene"] == scene and q["comicVerb"] == verb
        assert q["comicAlt"] and q["answers"] == [answer]
        assert not q.get("options"), "в комиксе нужен самостоятельный ввод формы"
        assert not q.get("clues"), "смысл ученик определяет по рисунку и рамке глаголов"
    art = GRAMMAR / "art" / "048"
    from PIL import Image
    for scene in ("see", "eat", "emergency", "hat", "drink", "headwear"):
        image = art / f"comic-{scene}.webp"
        binary = image.read_bytes()
        assert binary[:4] == b"RIFF" and binary[8:12] == b"WEBP", scene
        assert 40_000 < len(binary) < 400_000, (scene, len(binary))
        with Image.open(image) as im:
            assert im.size == (1200, 800), (scene, im.size)
    assert len({q["comicVerb"] for q in g["questions"] if q.get("comicVerb")}) == 4
    assert sum(q.get("comicVerb") == "llevar" for q in g["questions"]) == 2


