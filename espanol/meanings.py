"""Равнозначные выражения в проверке свободного письма (compose): content/site/meanings.yaml.

Признак письма — «есть просьба», «названа причина» — задан в теме одной-двумя фразами урока. Поле `mean` добавляет
к ним общие списки по смыслу, `also` — выражения только для этого задания. Верный ответ, который выбрал другие
слова, проходит, а правило автора (any, starts, re) остаётся первым вариантом. При сборке признак превращается в одно
регулярное выражение, где список записан именем в скобках: `{motivo}`. Сами списки страница получает один раз
(COURSE.meanings) и подставляет перед проверкой; `{имя}` можно писать и в re, и в also, и внутри другого списка.
"""
from __future__ import annotations

import re
from pathlib import Path

import yaml

FILE = "meanings.yaml"
_NO_ACCENTS = str.maketrans("áéíóúÁÉÍÓÚ", "aeiouAEIOU")
WORD = "[a-zñü0-9]"          # \w в браузере не знает ñ и ü
NAME = re.compile(r"\{([a-z_]+)\}")
_STAR = re.compile(r"(?<![)\]\\])(?<!\\w)\*")


class MeaningError(ValueError):
    pass


def fragment(text: str) -> str:
    """Запись «repit* | (una|otra) vez» — кусок регулярного выражения: * — любое окончание слова."""
    text = " ".join(str(text).split()).replace("( |$)", r"(?!\w)")   # конец слова внутри записи
    # Пробелы у черты лишние, но «(lo |la )?» — слово вместе с пробелом: выносим его за скобку, «((lo|la) )?».
    text = re.sub(r"\(([^()]*\w \|[^()]*\w) \)", r"((\1) )", text)
    text = re.sub(r"\s*\|\s*", "|", text).translate(_NO_ACCENTS)
    text = _STAR.sub(lambda _: r"\w*", text).replace(r"\w", WORD)
    if text != text.lower() or re.search(r"[¿¡!;:«»\"“”'…—–]", re.sub(r"\(\?[:!=]", "", text)):
        raise MeaningError(f"пишите строчными и без знаков препинания: «{text[:60]}»")
    probe = NAME.sub("(?:x)", text)
    try:
        re.compile(probe)
    except re.error as exc:
        raise MeaningError(f"ошибка в записи «{text[:60]}»: {exc}") from exc
    if re.search(rf"^(?:{probe})$", ""):
        raise MeaningError(f"запись совпадает с пустым текстом: «{text[:60]}»")
    return text


def phrases(items) -> str:
    """Выражение по целым словам: границы — пробелы, потому что \\b в браузере рвёт слово на ñ («mañana»)."""
    return "(?:^| )(?:" + "|".join(items) + ")(?= |$)"


def expand(text: str, meanings: dict[str, str], seen: tuple[str, ...] = ()) -> str:
    """Подставляет списки вместо {имя}: так же делает страница (reMeanings в course_engine.js)."""
    def one(m):
        if m[1] not in meanings:
            raise MeaningError(f"в {FILE} нет смысла {m[1]}")
        if m[1] in seen:
            raise MeaningError(f"{FILE}: список {m[1]} ссылается сам на себя")
        return "(?:" + expand(meanings[m[1]], meanings, (*seen, m[1])) + ")"
    return NAME.sub(one, text)


def load_meanings(content_dir: str | Path) -> dict[str, str]:
    """Смысл → кусок регулярного выражения; ссылки {имя} на другие списки остаются, их раскрывает expand."""
    path = Path(content_dir) / FILE
    if not path.is_file():
        return {}
    out = {}
    for name, lines in (yaml.safe_load(path.read_text(encoding="utf-8")) or {}).items():
        if not isinstance(name, str) or not re.fullmatch(r"[a-z_]+", name) or not isinstance(lines, list) or not lines:
            raise MeaningError(f"{FILE}: у «{name}» нужно имя латиницей и список выражений")
        try:
            out[name] = "|".join(fragment(x) for x in lines)
        except MeaningError as exc:
            raise MeaningError(f"{FILE}: {name}: {exc}") from exc
    for name, text in out.items():
        expand(text, out, (name,))          # опечатка в имени или ссылка по кругу
    return out


def widen(check: dict, meanings: dict[str, str]) -> None:
    """Дописывает в признак выражения из mean и also: признак выполнен, если подходит своё правило или любое из них.
    times — сколько раз смысл должен встретиться («дайте две причины»). re — полное правило, page_re — для страницы."""
    names, own, times = check.pop("mean", []), check.pop("also", []), check.pop("times", 1)
    try:
        if names or own:
            if check["all"] or sum(bool(check[k]) for k in ("any", "starts", "re")) > 1:
                raise MeaningError("mean и also ставят к одному правилу — any, starts или re")
            # Сами смыслы и фразы урока — вместе: «две причины» может назвать и парой «porque … ya que».
            plain = [fragment(x.lower()) for x in check["any"]]
            more = [*plain, *(f"{{{n}}}" for n in names), *(fragment(x) for x in own)]
            alt = ".*".join([phrases(more)] * times)
            base = check["re"] or ("^(?:" + "|".join(fragment(x.lower()) for x in check["starts"]) + ")(?= |$)" if check["starts"] else "")
            check["re"] = f"(?:{base})|(?:{alt})" if base else alt
            check["any"], check["starts"] = [], []
        if NAME.search(check["re"]):
            check["page_re"], check["re"] = check["re"], expand(check["re"], meanings)
    except MeaningError as exc:
        raise MeaningError(f"признак «{check['label']}»: {exc}") from exc
