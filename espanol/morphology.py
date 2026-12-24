"""Морфология испанского языка уровня A0–A2.

Модуль умеет образовывать формы слов, которые нужны валидатору словаря:
множественное число существительных, род и число прилагательных,
спряжение глаголов в настоящем времени (включая отклоняющиеся),
герундий и причастие, для A2 — pretérito indefinido, pretérito imperfecto
и утвердительный императив, для B1 — futuro, subjuntivo и местоимения, слитые с глаголом. Правила покрывают лексику курса; для редких
исключений в словаре можно указать формы явно.
"""

from __future__ import annotations

import re

VOWELS = "aeiouáéíóúü"
ACCENTED = {"á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u"}

PERSONS = (
    "yo",
    "tú",
    "él/ella/usted",
    "nosotros/-as",
    "vosotros/-as",
    "ellos/ellas/ustedes",
)

ENDINGS = {
    "ar": ("o", "as", "a", "amos", "áis", "an"),
    "er": ("o", "es", "e", "emos", "éis", "en"),
    "ir": ("o", "es", "e", "imos", "ís", "en"),
}

# Лица, в которых меняется корень у глаголов типа querer/poder/pedir.
STEM_PERSONS = (0, 1, 2, 5)

REFLEXIVE_PRONOUNS = ("me", "te", "se", "nos", "os")


def _v(**kw) -> dict:
    for key in ("present", "preterite", "imperfect"):
        if key in kw:
            kw[key] = kw[key].split()
    return kw


# Неправильные и отклоняющиеся глаголы. Для возвратных глаголов
# (levantarse, acostarse) ищется основа без -se.
VERBS: dict[str, dict] = {
    # полностью неправильные в настоящем времени
    "ser": _v(present="soy eres es somos sois son", gerund="siendo", participle="sido"),
    "estar": _v(present="estoy estás está estamos estáis están"),
    "ir": _v(present="voy vas va vamos vais van", gerund="yendo", participle="ido"),
    "haber": _v(present="he has ha hemos habéis han"),
    "dar": _v(present="doy das da damos dais dan"),
    "ver": _v(present="veo ves ve vemos veis ven", participle="visto"),
    "oír": _v(present="oigo oyes oye oímos oís oyen", gerund="oyendo", participle="oído"),
    "reír": _v(present="río ríes ríe reímos reís ríen", gerund="riendo", participle="reído"),
    "sonreír": _v(present="sonrío sonríes sonríe sonreímos sonreís sonríen", gerund="sonriendo", participle="sonreído"),
    "freír": _v(present="frío fríes fríe freímos freís fríen", gerund="friendo", participle="frito"),
    # неправильная только форма yo
    "saber": _v(yo="sé"),
    "conocer": _v(yo="conozco"),
    "reconocer": _v(yo="reconozco"),
    "nacer": _v(yo="nazco"),
    "crecer": _v(yo="crezco"),
    "agradecer": _v(yo="agradezco"),
    "desaparecer": _v(yo="desaparezco"),
    "parecer": _v(yo="parezco"),
    "conducir": _v(yo="conduzco"),
    "traducir": _v(yo="traduzco"),
    "ofrecer": _v(yo="ofrezco"),
    "hacer": _v(yo="hago", participle="hecho"),
    "poner": _v(yo="pongo", participle="puesto"),
    "salir": _v(yo="salgo"),
    "traer": _v(yo="traigo"),
    "caer": _v(yo="caigo"),
    "coger": _v(yo="cojo"),
    # изменение корня + неправильная форма yo
    "tener": _v(stem="ie", yo="tengo"),
    "venir": _v(stem="ie", yo="vengo"),
    "decir": _v(stem="i", yo="digo", participle="dicho"),
    "seguir": _v(stem="i", yo="sigo"),
    "elegir": _v(stem="i", yo="elijo"),
    # e > ie
    **{
        v: _v(stem="ie")
        for v in (
            "fregar querer pensar empezar comenzar cerrar entender perder preferir sentir "
            "despertar sentar nevar merendar recomendar mentir divertir calentar "
            "confesar negar acertar apretar atravesar encerrar enterrar helar temblar regar gobernar tropezar "
            "tender defender atender encender extender descender convertir sugerir referir digerir herir hervir advertir"
        ).split()
    },
    # o > ue, u > ue
    **{
        v: _v(stem="ue")
        for v in (
            "soler sonar remover conmover promover dormir costar contar encontrar recordar probar acostar llover doler "
            "soñar mover almorzar jugar volar mostrar "
            "morder soltar colgar descolgar demostrar aprobar comprobar renovar forzar esforzar apostar tronar rodar"
        ).split()
    },
    "poder": _v(stem="ue", gerund="pudiendo"),
    "volver": _v(stem="ue", participle="vuelto"),
    "devolver": _v(stem="ue", participle="devuelto"),
    "envolver": _v(stem="ue", participle="envuelto"),
    "resolver": _v(stem="ue", participle="resuelto"),
    "torcer": _v(stem="ue", yo="tuerzo"),
    "cocer": _v(stem="ue", yo="cuezo"),
    "oler": _v(present="huelo hueles huele olemos oléis huelen", stem="ue"),
    "avergonzar": _v(present="avergüenzo avergüenzas avergüenza avergonzamos avergonzáis avergüenzan", stem="ue"),
    "morir": _v(stem="ue", participle="muerto"),
    # e > i
    **{v: _v(stem="i") for v in "pedir repetir servir vestir despedir impedir medir competir reñir teñir".split()},
    **{v: _v(stem="i", yo=yo) for v, yo in (("conseguir", "consigo"), ("perseguir", "persigo"), ("corregir", "corrijo"))},
    # знак ударения в корне: envío, sitúo, reúno, prohíbo
    **{v: _v(accent="i") for v in "enviar vaciar ampliar confiar fiar guiar esquiar enfriar variar".split()},
    **{v: _v(accent="u") for v in "actuar continuar situar graduar evaluar".split()},
    "reunir": _v(present="reúno reúnes reúne reunimos reunís reúnen"),
    "prohibir": _v(present="prohíbo prohíbes prohíbe prohibimos prohibís prohíben"),
    "caber": _v(yo="quepo"),
    "valer": _v(yo="valgo"),
    # неправильные причастия
    "escribir": _v(participle="escrito"),
    "abrir": _v(participle="abierto"),
    "romper": _v(participle="roto"),
    "descubrir": _v(participle="descubierto"),
    "cubrir": _v(participle="cubierto"),
    "imprimir": _v(participle="impreso"),
}

_VERB_RE = re.compile(r"^[a-záéíóúñü]*(ar|er|ir|ír)(se)?$")  # * — чтобы «ir» тоже был глаголом
# Слова на -ar/-er/-ir, которые не являются глаголами.
NOT_VERBS = {
    "ayer", "mujer", "mayor", "mejor", "peor", "menor", "lugar", "bar", "mar",
    "hogar", "señor", "color", "favor", "por", "par", "azúcar", "suéter",
    "placer", "alfiler", "taller", "chófer", "póster", "máster", "cráter",
}


def strip_accents(word: str) -> str:
    return "".join(ACCENTED.get(ch, ch) for ch in word)


def _vowel_groups(word: str) -> list[tuple[int, int]]:
    """Границы групп гласных (грубое приближение к слогам)."""
    groups, start = [], None
    for i, ch in enumerate(word.lower()):
        if ch in VOWELS:
            if start is None:
                start = i
        elif start is not None:
            groups.append((start, i))
            start = None
    if start is not None:
        groups.append((start, len(word)))
    return groups


def syllable_count(word: str) -> int:
    return max(1, len(_vowel_groups(word)))


def _final_accent_index(word: str) -> int | None:
    """Индекс ударной гласной со знаком ударения, если она в последнем слоге."""
    groups = _vowel_groups(word)
    if not groups:
        return None
    start, end = groups[-1]
    for i in range(start, end):
        if word[i] in ACCENTED:
            return i
    return None


def drop_final_accent(word: str) -> str:
    """canción → cancion, inglés → ingles (перед окончанием -es / -a)."""
    i = _final_accent_index(word)
    if i is None:
        return word
    return word[:i] + ACCENTED[word[i]] + word[i + 1:]


def plural(word: str) -> str:
    """Множественное число существительного или прилагательного."""
    if " " in word:
        # fin de semana → fines de semana, café con leche → cafés con leche
        head, rest = word.split(" ", 1)
        return plural(head) + " " + rest
    last = word[-1]
    if last in "aeiouáéó":
        return word + "s"
    if last in "íú":
        return word + "s"
    if last == "z":
        return word[:-1] + "ces"
    if last in "sx":
        if syllable_count(word) > 1 and _final_accent_index(word) is None:
            return word  # el lunes → los lunes
        return drop_final_accent(word) + "es"
    return drop_final_accent(word) + "es"


def adjective_forms(spec: str) -> list[str]:
    """«alto/a» → [alto, alta]; «inglés/a» → [inglés, inglesa]; «grande» → [grande]."""
    if "/" not in spec:
        return [spec]
    masc, suffix = (part.strip() for part in spec.split("/", 1))
    if suffix != "a":
        return [masc, suffix]  # полная форма: «joven/jóvenes» не используется
    if masc.endswith("o"):
        return [masc, masc[:-1] + "a"]
    if masc[-1] in VOWELS:
        return [masc, masc + "a"]
    return [masc, drop_final_accent(masc) + "a"]


def is_verb(word: str) -> bool:
    return bool(_VERB_RE.match(word)) and word not in NOT_VERBS


def split_verb(infinitive: str) -> tuple[str, str, str, bool]:
    """Возвращает (основа без -se, спряжение ar/er/ir, корень, возвратный ли)."""
    reflexive = infinitive.endswith("se") and is_verb(infinitive[:-2])
    base = infinitive[:-2] if reflexive else infinitive
    conj = base[-2:].replace("í", "i")
    return base, conj, base[:-2], reflexive


# Производные спрягаются как основной глагол: mantener → mantengo, mantuve, mantendré; suponer → supongo, supuse.
_COMPOUND_ROOTS = ("tener", "poner", "venir", "hacer", "decir", "traer", "ducir")


def compound_root(base: str) -> tuple[str, str] | None:
    """mantener → («man», «tener»); introducir → («intro», «ducir»); сами tener, poner … — None."""
    root = next((r for r in _COMPOUND_ROOTS if base.endswith(r) and base != r), None)
    if root is None or base in VERBS and root != "ducir":
        return None
    return base[: -len(root)], root


def verb_info(infinitive: str) -> dict:
    base, conj, stem, _ = split_verb(infinitive)
    if base in VERBS:
        return VERBS[base]
    if (comp := compound_root(base)) and comp[1] != "ducir":
        info = dict(VERBS[comp[1]])
        return {k: comp[0] + v if k in ("yo", "participle") else v for k, v in info.items()}
    if base.endswith("cer") or base.endswith("cir"):
        # aparecer → aparezco, reducir → reduzco; vencer, convencer → venzo
        return {"yo": base[:-3] + ("zco" if base[-4:-3] in tuple("aeiou") else "zo")}
    if base.endswith(("ger", "gir")):
        return {"yo": base[:-3] + "jo"}       # proteger → protejo
    if base.endswith("guir"):
        return {"yo": base[:-3] + "o"}        # distinguir → distingo
    if base.endswith("uir"):                  # construir → construyo, construimos
        return {"present": [stem + e for e in ("yo", "yes", "ye", "imos", "ís", "yen")]}
    return {}


def apply_stem_change(stem: str, change: str) -> str:
    if change == "ue":
        i = stem.rfind("o")
        if i < 0:  # jugar → juego
            i = stem.rfind("u")
        return stem[:i] + "ue" + stem[i + 1:]
    i = stem.rfind("e")
    if i < 0:
        return stem
    return stem[:i] + ("ie" if change == "ie" else "i") + stem[i + 1:]


def present(infinitive: str, info: dict | None = None) -> list[str]:
    """Шесть форм настоящего времени: yo, tú, él, nosotros, vosotros, ellos."""
    info = verb_info(infinitive) if info is None else info
    if info.get("present"):
        return list(info["present"])
    _, conj, stem, _ = split_verb(infinitive)
    change = info.get("stem")
    forms = []
    for person, ending in enumerate(ENDINGS[conj]):
        s = apply_stem_change(stem, change) if change and person in STEM_PERSONS else stem
        if info.get("accent") and person in STEM_PERSONS:
            s = s[:-1] + {"i": "í", "u": "ú"}[s[-1]]   # enviar → envío, situar → sitúo
        forms.append(s + ending)
    if info.get("yo"):
        forms[0] = info["yo"]
    return forms


def present_group(infinitive: str, info: dict | None = None) -> str:
    """К какой грамматической теме относится спряжение глагола в настоящем времени.

    regular_ar / regular_er_ir — правильные (в том числе с особой формой yo),
    stem — с чередованием в корне, irregular — полностью неправильные.
    """
    info = verb_info(infinitive) if info is None else info
    if info.get("present"):
        return "irregular"
    if info.get("stem"):
        return "stem"
    _, conj, _, _ = split_verb(infinitive)
    return "regular_ar" if conj == "ar" else "regular_er_ir"


def gerund(infinitive: str, info: dict | None = None) -> str:
    info = verb_info(infinitive) if info is None else info
    if info.get("gerund"):
        return info["gerund"]
    _, conj, stem, _ = split_verb(infinitive)
    if conj == "ar":
        return stem + "ando"
    if stem and stem[-1] in "aeiou" and not stem.endswith(("gu", "qu")):
        return stem + "yendo"  # leer → leyendo; но distinguir → distinguiendo
    change = info.get("stem")
    if conj == "ir" and change in ("ie", "i"):
        i = stem.rfind("e")
        stem = stem[:i] + "i" + stem[i + 1:]  # pedir → pidiendo
    elif conj == "ir" and change == "ue":
        i = stem.rfind("o")
        stem = stem[:i] + "u" + stem[i + 1:]  # dormir → durmiendo
    return stem + ("endo" if stem.endswith("ñ") else "iendo")


def participle(infinitive: str, info: dict | None = None) -> str:
    info = verb_info(infinitive) if info is None else info
    if info.get("participle"):
        return info["participle"]
    _, conj, stem, _ = split_verb(infinitive)
    if conj == "ar":
        return stem + "ado"
    if stem and stem[-1] in "aeo":
        return stem + "ído"  # leer → leído
    return stem + "ido"


def reflexive_infinitives(infinitive: str) -> list[str]:
    """levantarse → levantarme, levantarte, levantarse, levantarnos, levantaros."""
    base, _, _, reflexive = split_verb(infinitive)
    if not reflexive:
        return []
    return [base + p for p in REFLEXIVE_PRONOUNS]


# ---------------------------------------------------------------- A2: прошедшие времена и императив

PRETERITE_ENDINGS = {
    "ar": ("é", "aste", "ó", "amos", "asteis", "aron"),
    "er": ("í", "iste", "ió", "imos", "isteis", "ieron"),
    "ir": ("í", "iste", "ió", "imos", "isteis", "ieron"),
}
# Особые основы indefinido (тема preterite_irregular): окончания -e, -iste, -o, -imos, -isteis, -ieron без ударений.
PRETERITE_STEMS = {
    "estar": "estuv", "tener": "tuv", "poder": "pud", "poner": "pus", "saber": "sup", "andar": "anduv",
    "venir": "vin", "querer": "quis", "hacer": "hic", "haber": "hub", "caber": "cup",
    "decir": "dij", "traer": "traj", "conducir": "conduj", "traducir": "traduj", "producir": "produj",
}
PRETERITE_FULL = {
    "ser": "fui fuiste fue fuimos fuisteis fueron".split(),
    "ir": "fui fuiste fue fuimos fuisteis fueron".split(),
    "dar": "di diste dio dimos disteis dieron".split(),
    "ver": "vi viste vio vimos visteis vieron".split(),
}
IMPERFECT_FULL = {
    "ser": "era eras era éramos erais eran".split(),
    "ir": "iba ibas iba íbamos ibais iban".split(),
    "ver": "veía veías veía veíamos veíais veían".split(),
}
IMPERATIVE_TU = {
    "decir": "di", "hacer": "haz", "ir": "ve", "poner": "pon", "salir": "sal", "ser": "sé", "tener": "ten", "venir": "ven",
}


def is_preterite_irregular(infinitive: str) -> bool:
    base = split_verb(infinitive)[0]
    return base in PRETERITE_STEMS or base in PRETERITE_FULL or compound_root(base) is not None


def _spell_e(stem: str) -> str:
    """Основа перед -e / -é: busc → busqu, lleg → llegu, empez → empec, averigu → averigü."""
    if stem.endswith("c"):
        return stem[:-1] + "qu"
    if stem.endswith("gu"):
        return stem[:-2] + "gü"
    if stem.endswith("g"):
        return stem + "u"
    if stem.endswith("z"):
        return stem[:-1] + "c"
    return stem


def _third_stem(stem: str, conj: str, change: str | None) -> str:
    """Основа 3-го лица indefinido у глаголов на -ir с чередованием: pedir → pid-, dormir → durm-."""
    if conj != "ir" or not change:
        return stem
    if change in ("ie", "i"):
        i = stem.rfind("e")
        return stem if i < 0 else stem[:i] + "i" + stem[i + 1:]
    i = stem.rfind("o")
    return stem if i < 0 else stem[:i] + "u" + stem[i + 1:]


def preterite(infinitive: str, info: dict | None = None) -> list[str]:
    """Шесть форм pretérito indefinido."""
    info = verb_info(infinitive) if info is None else info
    base, conj, stem, _ = split_verb(infinitive)
    if base in PRETERITE_FULL:
        return list(PRETERITE_FULL[base])
    comp = compound_root(base)
    if base in PRETERITE_STEMS or comp:
        if base in PRETERITE_STEMS:
            st = PRETERITE_STEMS[base]
        else:
            st = comp[0] + ("duj" if comp[1] == "ducir" else PRETERITE_STEMS[comp[1]])
        third = st[:-1] + "zo" if base.endswith("hacer") else st + "o"
        plural3 = st + ("eron" if st.endswith("j") else "ieron")
        return [st + "e", st + "iste", third, st + "imos", st + "isteis", plural3]
    if base in ("reír", "sonreír", "freír"):
        pre = base[:-4]
        return [pre + f for f in ("reí", "reíste", "rio", "reímos", "reísteis", "rieron")]
    if conj == "ar":
        forms = [stem + e for e in PRETERITE_ENDINGS["ar"]]
        forms[0] = _spell_e(stem) + "é"
        return forms
    if stem and stem[-1] in "aeoí" or base in ("oír",) or (stem.endswith("u") and not stem.endswith(("gu", "qu"))):
        # leer → leí, leíste, leyó, leímos, leísteis, leyeron; construir → construyó
        s0 = stem.rstrip("í") if base == "oír" else stem
        strong = s0[-1] in "aeo"
        return [s0 + "í", s0 + ("íste" if strong else "iste"), s0 + "yó", s0 + ("ímos" if strong else "imos"),
                s0 + ("ísteis" if strong else "isteis"), s0 + "yeron"]
    third = _third_stem(stem, conj, info.get("stem"))
    ends = PRETERITE_ENDINGS[conj]
    if stem.endswith("ñ"):   # teñir → tiñó, tiñeron
        return [stem + ends[0], stem + ends[1], third + "ó", stem + ends[3], stem + ends[4], third + "eron"]
    return [stem + ends[0], stem + ends[1], third + ends[2], stem + ends[3], stem + ends[4], third + ends[5]]


def imperfect(infinitive: str) -> list[str]:
    """Шесть форм pretérito imperfecto."""
    base, conj, stem, _ = split_verb(infinitive)
    if base in IMPERFECT_FULL:
        return list(IMPERFECT_FULL[base])
    if conj == "ar":
        return [stem + e for e in ("aba", "abas", "aba", "ábamos", "abais", "aban")]
    if base in ("oír", "reír", "sonreír", "freír"):
        stem = base[:-2]
    return [stem + e for e in ("ía", "ías", "ía", "íamos", "íais", "ían")]


def superlative(adjective: str) -> list[str]:
    """Абсолютная степень на -ísimo: caro → carísimo, rico → riquísimo, largo → larguísimo, feliz → felicísimo,
    fácil → facilísimo, amable → amabilísimo. Четыре формы: -ísimo, -ísima, -ísimos, -ísimas."""
    word = strip_accents(adjective.lower())
    if word.endswith("ble"):
        stem = word[:-3] + "bil"
    else:
        stem = word[:-1] if word[-1:] in "aeo" else word
        if stem.endswith("c"):
            stem = stem[:-1] + "qu"
        elif stem.endswith("g"):
            stem = stem[:-1] + "gu"
        elif stem.endswith("z"):
            stem = stem[:-1] + "c"
    return [stem + e for e in ("ísimo", "ísima", "ísimos", "ísimas")]


# Основы condicional, отличные от инфинитива (те же, что у будущего времени).
CONDITIONAL_STEMS = {"tener": "tendr", "poder": "podr", "querer": "querr", "saber": "sabr", "poner": "pondr",
                     "salir": "saldr", "venir": "vendr", "decir": "dir", "hacer": "har", "haber": "habr",
                     "caber": "cabr", "valer": "valdr"}
# Производные с той же особой основой: proponer → propondría, mantener → mantendría, deshacer → desharía.
_CONDITIONAL_COMPOUNDS = ("poner", "tener", "venir", "hacer", "salir")


def future_stem(infinitive: str) -> str:
    """Общая основа futuro и condicional: hablar-, tendr-, propondr-, oir-."""
    base = split_verb(infinitive)[0]
    stem = CONDITIONAL_STEMS.get(base)
    if stem is None:
        root = next((r for r in _CONDITIONAL_COMPOUNDS if base.endswith(r) and base != r), None)
        stem = base[: -len(root)] + CONDITIONAL_STEMS[root] if root else base.replace("ír", "ir")
    return stem


def conditional(infinitive: str) -> list[str]:
    """Шесть форм condicional simple: hablaría, comería, podría, tendría, oiría."""
    return [future_stem(infinitive) + e for e in ("ía", "ías", "ía", "íamos", "íais", "ían")]


# ---------------------------------------------------------------- B1: futuro, subjuntivo, слитные местоимения

def future(infinitive: str) -> list[str]:
    """Шесть форм futuro simple: hablaré, comerás, tendrá, haremos, diréis, podrán."""
    return [future_stem(infinitive) + e for e in ("é", "ás", "á", "emos", "éis", "án")]


SUBJUNCTIVE_FULL = {
    "ser": "sea seas sea seamos seáis sean".split(), "ir": "vaya vayas vaya vayamos vayáis vayan".split(),
    "estar": "esté estés esté estemos estéis estén".split(), "dar": "dé des dé demos deis den".split(),
    "saber": "sepa sepas sepa sepamos sepáis sepan".split(), "haber": "haya hayas haya hayamos hayáis hayan".split(),
    "ver": "vea veas vea veamos veáis vean".split(),
    "reír": "ría rías ría riamos riais rían".split(), "sonreír": "sonría sonrías sonría sonriamos sonriais sonrían".split(),
    "freír": "fría frías fría friamos friais frían".split(),
}


def subjunctive(infinitive: str, info: dict | None = None) -> list[str]:
    """Шесть форм presente de subjuntivo: hable, comas, tenga, durmamos, pidáis, busquen."""
    info = verb_info(infinitive) if info is None else info
    base, conj, stem, _ = split_verb(infinitive)
    if base in SUBJUNCTIVE_FULL:
        return list(SUBJUNCTIVE_FULL[base])
    yo = present(base, info)[0]
    root = yo[:-1] if yo.endswith("o") else stem
    if info.get("yo") and base not in ("torcer", "cocer"):
        weak = root                                              # tengamos, conozcamos, sigamos
    elif base == "oír" or base.endswith("uir") and info.get("present"):
        weak = root                                              # oigamos, construyamos
    else:
        weak = _third_stem(stem, conj, info.get("stem"))         # pensemos, podamos; durmamos, pidamos
        if base in ("torcer", "cocer"):
            weak = stem[:-1] + "z"                               # torzamos
    if conj == "ar":
        strong_e, weak_e = _spell_e(root), _spell_e(weak)
        if base == "avergonzar":
            strong_e = "avergüenc"
        return [strong_e + "e", strong_e + "es", strong_e + "e", weak_e + "emos", weak_e + "éis", strong_e + "en"]
    return [root + "a", root + "as", root + "a", weak + "amos", weak + "áis", root + "an"]


def imperfect_subjunctive(infinitive: str, info: dict | None = None) -> list[str]:
    """Шесть форм imperfecto de subjuntivo на -ra: hablara, pudieras, fuera, viéramos."""
    third = preterite(infinitive, info)[5][:-3]                  # hablaron → habla-, pudieron → pudie-
    accented = third[:-1] + {"a": "á", "e": "é"}[third[-1]]
    return [third + "ra", third + "ras", third + "ra", accented + "ramos", third + "rais", third + "ran"]


def imperfect_subjunctive_se(infinitive: str, info: dict | None = None) -> list[str]:
    """То же время с окончанием -se: hablase, pudieses, fuese, viésemos."""
    return [form[::-1].replace(end[::-1], new[::-1], 1)[::-1]
            for form, end, new in zip(imperfect_subjunctive(infinitive, info), ("ra", "ras", "ra", "ramos", "rais", "ran"),
                                      ("se", "ses", "se", "semos", "seis", "sen"))]


def split_clitics(word: str) -> list[str]:
    """Глагол без слитых местоимений и без знаков ударения: contarte → contar, dímelo → di, diciéndole → diciendo.

    Возвращает все возможные разборы; годится ли разбор, решает тот, кто знает формы (форма должна быть
    инфинитивом, герундием или утвердительным императивом пройденного глагола).
    """
    low, out = word.lower(), []
    for tail in ("", "me", "te", "se", "nos", "os"):
        for last in ("me", "te", "se", "nos", "os", "lo", "la", "los", "las", "le", "les"):
            end = tail + last
            if low.endswith(end) and len(low) - len(end) >= 2 and (not tail or last[0] == "l"):
                verb = strip_accents(low[: -len(end)])
                if verb not in out:
                    out.append(verb)
                if end in ("nos",) and verb + "s" not in out:
                    out.append(verb + "s")                       # vámonos ← vamos
                if end == "os" and verb[-1:] in "aei" and verb + "d" not in out:
                    out.append(verb + "d")                       # levantaos ← levantad
    return out


def imperative(infinitive: str, info: dict | None = None) -> list[str]:
    """Утвердительный императив: tú, usted, vosotros, ustedes."""
    info = verb_info(infinitive) if info is None else info
    base, conj, stem, _ = split_verb(infinitive)
    pres = present(base, info)
    tu = IMPERATIVE_TU.get(base, pres[2])
    if (comp := compound_root(base)) and comp[1] in ("tener", "poner", "venir"):
        tu = comp[0] + {"tener": "tén", "poner": "pón", "venir": "vén"}[comp[1]]   # mantén, propón
    subj = subjunctive(base, info)
    usted, ustedes = subj[2], subj[5]
    vosotros = base[:-1] + "d"
    return [tu, usted, vosotros, ustedes]
