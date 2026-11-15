# Инструкции для агентов Gemini (Antigravity / Gemini CLI / Jules)

Общаемся с автором проекта по-русски. Все общие правила безопасности, работы с веткой `ccr-f4c9bfd6-txio5n` (перед началом работы всегда `git pull`, `state/state.json` руками не менять, секреты не раскрывать) и детальные гайды описаны в [AGENTS.md](AGENTS.md) и [CLAUDE.md](CLAUDE.md).

## Маршрутизация инструкций по задаче

Открывай только гайд, относящийся к текущей задаче (не читай гайды несвязанных разделов):
- **Разбор книг (`content/books/**`, интерфейс книг):** [docs/books/BOOK_ANALYSIS_GUIDE.md](docs/books/BOOK_ANALYSIS_GUIDE.md)
- **Самостоятельный раздел грамматики (`content/grammar/**`, плеер грамматики):** [content/grammar/AGENTS.md](content/grammar/AGENTS.md), [docs/grammar/GRAMMAR_UNIT_GUIDE.md](docs/grammar/GRAMMAR_UNIT_GUIDE.md) и [content/grammar/CODEX_GUIDE_SPANISH_GRAMMAR.md](content/grammar/CODEX_GUIDE_SPANISH_GRAMMAR.md)
- **Уроки основного курса на сайте (`content/site/**`):** [docs/site_lessons_guide.md](docs/site_lessons_guide.md)
- **Личные колоды слов (`content/mis_palabras/**`):** [docs/mis_palabras_guide.md](docs/mis_palabras_guide.md)
- **Карточки слов курса (`content/repaso/**`):** [docs/repaso_guide.md](docs/repaso_guide.md)
- **Разборы видео (`content/videos/**`):** [docs/video_guide.md](docs/video_guide.md)

## Модульная архитектура клиентской части сайта (`espanol/site_src/`)

Клиентский интерфейс сайта разделён на небольшие модули по доменам в `espanol/site_src/` и автоматически собирается в `espanol/site_template.html` (через `espanol/site_template.py`, `tools/site_template.cjs` или команду `python -m espanol build-template`).
**Всегда редактируй нужный модуль в `espanol/site_src/`, а не монолитный `espanol/site_template.html`:**

- `espanol/site_src/styles/base.css` — переменные темы (`:root`), типографика, базовые карточки меню
- `espanol/site_src/styles/books_videos.css` — стили раздела книг (`.book-*`) и разборов видео (`.vseg`)
- `espanol/site_src/styles/layout.css` — шапка, нижние вкладки, кнопки, главный экран и карта курса
- `espanol/site_src/styles/lesson.css` — плеер урока A0–A2, карточка слова, теория, диалог, упражнения, итоги
- `espanol/site_src/styles/grammar.css` — раздел грамматики, схемы дистанции Unit 12, комиксы Unit 48, карты-памятки
- `espanol/site_src/js/core.js` — утилиты, прогресс `localStorage`, вход через Telegram и синхронизация, TTS озвучка, диалоги (`DLG`)
- `espanol/site_src/js/course_engine.js` — генерация шагов, сценарий урока (`scenarioSteps`), навыки SRS, задания на слух, ход урока (`startLesson`, `answer`, `finish`)
- `espanol/site_src/js/home.js` — верхняя панель (`topBar`), вкладки (`tabsBar`), главный экран (`homeView`)
- `espanol/site_src/js/grammar_core.js` — проверка ответов грамматики (`grammarResult`), политика диакритики (`grammarAccentPolicy`), таблицы и схемы
- `espanol/site_src/js/books_videos.js` — каталог и чтение книг (`booksView`..`bookView`, `bookLexicon`, `bookOriginal`), раздел видео
- `espanol/site_src/js/course_views.js` — экраны курса, повторения, словаря, статистики и отрисовка шагов урока
- `espanol/site_src/js/app.js` — подключение `grammar_player.js`, подгрузка статики (`dataRefs`), роутер истории (`render`, `navSync`), перевод по нажатию (`lookup`), события DOM

## Целевые проверки перед коммитом (НЕ запускай полный набор тестов на мелких правках)

Локально запускай **только быстрые проверки изменённого модуля** (1–15 секунд; полный прогон всех тестов автоматически выполняет GitHub Actions при пуше):

| Что менялось | Обязательные локальные проверки перед коммитом |
|---|---|
| Точечная правка в `content/grammar/NNN_*.json` | `python tools/grammar_unit_snapshots.py NN --write --rework` + `python -m espanol grammar-lint NN` + `python -m pytest -q tests/test_grammar_unitNN.py tests/test_grammar_redesign.py tests/test_grammar_theory_dedup.py` |
| Новый юнит `content/grammar/NNN_*.json` | `python tools/grammar_unit_snapshots.py NN --write` + `python -m espanol grammar-lint NN --strict-warnings` + `python -m pytest -q tests/test_grammar_unitNN.py tests/test_grammar_redesign.py tests/test_grammar_theory_dedup.py` + `node --test tests/site_grammar.test.cjs` |
| Плеер и стили грамматики (`espanol/grammar_player.js`, `espanol/site_src/styles/grammar.css`, `espanol/site_src/js/grammar_core.js`, `espanol/grammar*.py`) | `node --test tests/site_grammar.test.cjs tests/site_grammar_policy.test.cjs` + `python -m pytest -q tests/test_grammar_redesign.py tests/test_grammar_error_limit.py tests/test_grammar_input_formats.py` |
| Уроки, сценарии и движок курса (`content/site/**`, `espanol/site_src/styles/lesson.css`, `espanol/site_src/js/course_engine.js`, `espanol/site_src/js/course_views.js`) | `python -m espanol validate --site` + `node --test tests/site_course.test.cjs` (для A2 также `python -m pytest -q tests/test_site_a2.py`) |
| Разбор книг и интерфейс чтения (`content/books/**`, `espanol/site_src/styles/books_videos.css`, `espanol/site_src/js/books_videos.js`) | `node --test tests/site_books.test.cjs` + `python -m pytest -q tests/test_books.py` |
| Личные колоды и карточки слов (`content/mis_palabras/**`, `content/repaso/**`) | `python -m espanol validate --decks` |
| Разборы видео (`content/videos/**`) | `python -m espanol validate --videos` |
| Уроки канала (`content/units/**`) | `python -m espanol validate --channel` |
| Общие модули сайта или загрузчики (`espanol/site.py`, `espanol/site_src/js/core.js`, `espanol/site_src/js/app.js`, `espanol/course.py`) | `python -m espanol validate --site` + `python -m pytest -q tests/test_site.py` + `node --test tests/site_course.test.cjs` |
