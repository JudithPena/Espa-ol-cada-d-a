"""Модульная сборка шаблона сайта (espanol/site_src/ -> espanol/site_template.html).

Исходники стилей и клиентского JS разделены по доменам в `espanol/site_src/`:
- `styles/base.css`         — переменные темы, типографика, базовые карточки
- `styles/books_videos.css` — стили раздела книг и видеоразборов
- `styles/book_popover.css` — общая подсказка к слову в книжном разделе
- `styles/layout.css`       — верхняя панель, нижние вкладки, кнопки, главная, карта курса
- `styles/lesson.css`       — плеер урока, карточка слова, теория, диалог, упражнения
- `styles/lesson_stage.css` — вид урока: «Сцена» на телефоне и планшете, «Карточка» на компьютере
- `styles/grammar.css`      — самостоятельный раздел грамматики, схемы дистанции, комиксы, карты-памятки
- `js/core.js`              — утилиты, прогресс в localStorage, вход через Telegram, TTS озвучка, диалоги
- `js/course_engine.js`     — генерация шагов, сценарий урока, навыки SRS, звук в заданиях, ход урока
- `js/answer_forms.js`      — равноценные записи ответа ученика: что ещё считать верным при вводе
- `js/home.js`              — шапка, панель вкладок, главный экран выбора разделов
- `js/grammar_core.js`      — проверка ответов грамматики (`grammarResult`), политика диакритики, таблицы
- `js/grammar_forms.js`     — поиск форм прошедших времён и ошибок в них в свободном тексте (`grammarForms`)
- `js/grammar_practice.js`  — переписка, история, сортировка, ответ своими словами, пояснения под ошибку
- `js/books_videos.js`      — каталог и чтение книг (`booksView`..`bookView`), раздел видео
- `js/course_views.js`      — экраны курса, повторения, словаря, статистики и плеера урока
- `js/app.js`               — подключение `grammar_player.js`, подгрузка статики, роутер, словарь по клику, события DOM
"""

from __future__ import annotations

from pathlib import Path

SITE_SRC_DIR = Path(__file__).with_name("site_src")
TEMPLATE_PATH = Path(__file__).with_name("site_template.html")

CSS_MODULES: tuple[str, ...] = (
    "styles/base.css",
    "styles/books_videos.css",
    "styles/book_popover.css",
    "styles/layout.css",
    "styles/lesson.css",
    "styles/lesson_stage.css",
    "styles/grammar.css",
    "styles/grammar_reference.css",
)

JS_MODULES: tuple[str, ...] = (
    "js/core.js",
    "js/course_engine.js",
    "js/answer_forms.js",
    "js/home.js",
    "js/grammar_core.js",
    "js/grammar_forms.js",
    "js/grammar_practice.js",
    "js/grammar_reference.js",
    "js/books_videos.js",
    "js/course_views.js",
    "js/app.js",
)


def _read_module(path: Path) -> str:
    text = path.read_text(encoding="utf-8")
    return text[:-1] if text.endswith("\n") else text


def site_module_paths(src_dir: Path = SITE_SRC_DIR) -> list[Path]:
    return [src_dir / "shell.html", *(src_dir / rel for rel in (*CSS_MODULES, *JS_MODULES))]


def assemble_site_template(src_dir: Path = SITE_SRC_DIR) -> str:
    """Собирает полный текст `espanol/site_template.html` из модулей `espanol/site_src/`."""
    shell = (src_dir / "shell.html").read_text(encoding="utf-8")
    css = "\n".join(_read_module(src_dir / rel) for rel in CSS_MODULES)
    js = "\n".join(_read_module(src_dir / rel) for rel in JS_MODULES)
    return shell.replace("/*__SITE_CSS__*/", css).replace("/*__SITE_JS__*/", js)


def ensure_site_template(
    *,
    src_dir: Path = SITE_SRC_DIR,
    template_path: Path = TEMPLATE_PATH,
    force: bool = False,
) -> Path:
    """Синхронизирует `site_template.html` с исходными модулями по содержимому."""
    if not src_dir.is_dir():
        return template_path
    modules = site_module_paths(src_dir)
    if not all(p.is_file() for p in modules):
        return template_path
    # Git checkouts assign fresh mtimes to both sources and generated files.
    # Compare the assembled content so an older checked-in template cannot win.
    assembled = assemble_site_template(src_dir)
    current = template_path.read_text(encoding="utf-8") if template_path.is_file() else None
    if current != assembled:
        template_path.write_text(assembled, encoding="utf-8")
    return template_path
