# Español cada día — инструкции для агентов

Telegram-курс испанского с нуля до B1: канал **@espanol_cada_dia**, бот **@Eduardo_maestro_bot**, сайт
espanolcadadia.pages.dev. Устройство проекта и команды — в `README.md`. Общаемся с автором по-русски.

Это общий файл для всех агентов: Claude Code читает его через `CLAUDE.md`, Gemini — через `GEMINI.md`.
Общие правила меняй только здесь, чтобы копии не расходились.

## Что прочитать перед работой

Гайды большие, поэтому выбирай по смыслу задачи (не только по пути файла) и открывай только её раздел.
Исключение — новый юнит грамматики или его существенная переработка: тут оба гайда грамматики нужны целиком, потому что
формат данных описан в одном, а методика — в другом. Правила `content/grammar/AGENTS.md` действуют и тогда, когда грамматика
меняется в общем коде сайта, но на остальные разделы не распространяются.

| Задача / раздел | Что прочитать перед работой |
|---|---|
| **Разбор книг** (`content/books/**`, интерфейс чтения) | [BOOK_ANALYSIS_GUIDE.md](docs/books/BOOK_ANALYSIS_GUIDE.md) (или [ENGLISH_BOOK_ANALYSIS_GUIDE.md](docs/books/ENGLISH_BOOK_ANALYSIS_GUIDE.md) для английских) + [правила публикации и порога](docs/claude/books.md) |
| **Канал, боты, публикация и видео** (`content/units/**`, `content/videos/**`, `test-send.yml`) | [Публикация, боты, видео и правила контента](docs/claude/publishing_and_channel.md) (+ [video_guide.md](docs/video_guide.md), [bot_guide.md](docs/bot_guide.md)) |
| **Личные колоды и карточки слов** (`content/mis_palabras/**`, `content/repaso/**`) | [Личные колоды и /repaso](docs/claude/decks_and_repaso.md) (+ [mis_palabras_guide.md](docs/mis_palabras_guide.md), [repaso_guide.md](docs/repaso_guide.md)) |
| **Курс на сайте A0–A2** (`content/site/**`, движок, диалоги, озвучка, картинки слов) | [Сайт курса (A0–A2)](docs/claude/site_course.md) + [site_lessons_guide.md](docs/site_lessons_guide.md) |
| **Грамматика на сайте** (`content/grammar/**`, плеер, теория, упражнения) | [content/grammar/AGENTS.md](content/grammar/AGENTS.md) + [GRAMMAR_UNIT_GUIDE.md](docs/grammar/GRAMMAR_UNIT_GUIDE.md) + [CODEX_GUIDE_SPANISH_GRAMMAR.md](content/grammar/CODEX_GUIDE_SPANISH_GRAMMAR.md) + [заметки раздела](docs/claude/site_grammar.md); если переписываешь теорию, ещё [GRAMMAR_THEORY_REWRITE_GUIDE.md](docs/grammar/GRAMMAR_THEORY_REWRITE_GUIDE.md) |
| **UX и дизайн сайта (ECD Design 2.0)** | [.better-web-ui.md](.better-web-ui.md) + [better-web-ui.md](docs/design/better-web-ui.md) |

## Безопасность

- Токен бота живёт только в GitHub Secrets (`TELEGRAM_BOT_TOKEN`) и в локальном `.env` (он в `.gitignore`): репозиторий
  и логи публичные. Не проси прислать токен, не записывай его в файлы и не повторяй. Если автор прислал его сам,
  посоветуй отозвать через @BotFather (`/revoke`) и вписать новый в Secrets.
- `state/state.json` меняет только workflow публикации: по нему бот решает, какой урок выпустить следующим,
  и ошибка здесь повторит или пропустит пост в канале. По той же причине не меняй `id` вышедших уроков.
- Push в `ccr-f4c9bfd6-txio5n` сразу выкладывает сайт и бота и меняет то, что выйдет в канал.

## Порядок работы

- Начинай от свежей `ccr-f4c9bfd6-txio5n` (`git pull` или `git fetch`): workflow каждый день коммитит в неё прогресс.
- Делай то, о чём просили. Другие найденные проблемы перечисли в конце и не исправляй без просьбы.
- Клиентский код сайта правь в модулях `espanol/site_src/`, а не в `espanol/site_template.html`: этот файл
  собирается из них командой `python -m espanol build-template`, и правка в нём пропадёт.
- Дизайн (ECD Design 2.0): стек, методику, контент, проверку ответов и прогресс сохраняем. Аудит — без правок
  интерфейса; внешний вид, merge и публикацию согласовывай с автором. Сторонние навыки ставит
  `python tools/install_better_web_ui.py` (закреплённая версия), другие не подключай.

## Проверки перед коммитом

Запусти проверки затронутого раздела один раз. Полный набор идёт в GitHub Actions при каждом push (браузерные проверки
грамматики — при её изменениях и раз в сутки, см. `tools/ci_plan.py`), локально он нужен только при правке общего кода (`course.py`, `publisher.py`, `rich.py`, `site.py`) или рискованном переносе данных.
Не перезапускай то, что уже прошло, и не делай замеров, если о них не просили.

| Что менялось | Обязательные локальные проверки перед коммитом |
|---|---|
| Точечная правка в `content/grammar/NNN_*.json` | `python tools/grammar_unit_snapshots.py NN --write --rework` + `python -m espanol grammar-lint NN` + `python -m pytest -q tests/test_grammar_unitNN.py tests/test_grammar_redesign.py tests/test_grammar_theory_dedup.py` |
| Новый юнит `content/grammar/NNN_*.json` | `python tools/grammar_unit_snapshots.py NN --write` + `python -m espanol grammar-lint NN --strict-warnings` + `python -m pytest -q tests/test_grammar_unitNN.py tests/test_grammar_redesign.py tests/test_grammar_theory_dedup.py` + `node --test tests/site_grammar.test.cjs` |
| Плеер и стили грамматики (`espanol/grammar_player.js`, `espanol/site_src/styles/grammar.css`, `espanol/site_src/js/grammar_*.js`, `espanol/grammar*.py`) | `node --test tests/site_grammar.test.cjs tests/site_grammar_policy.test.cjs tests/grammar_forms.test.cjs tests/grammar_practice.test.cjs` + `python -m pytest -q tests/test_grammar_practice.py tests/test_grammar_redesign.py tests/test_grammar_error_limit.py tests/test_grammar_input_formats.py` |
| Уроки, сценарии и движок курса (`content/site/**`, `espanol/site_src/styles/lesson.css`, `espanol/site_src/styles/lesson_stage.css`, `espanol/site_src/js/course_engine.js`, `espanol/site_src/js/course_views.js`) | `python -m espanol validate --site` + `node --test tests/site_course.test.cjs` (для A2 также `python -m pytest -q tests/test_site_a2.py`) |
| Разбор книг и интерфейс чтения (`content/books/**`, `espanol/site_src/styles/books_videos.css`, `espanol/site_src/js/books_videos.js`) | `node --test tests/site_books.test.cjs` + `python -m pytest -q tests/test_books.py` |
| Личные колоды и карточки слов (`content/mis_palabras/**`, `content/repaso/**`) | `python -m espanol validate --decks` |
| Разборы видео (`content/videos/**`) | `python -m espanol validate --videos` |
| Уроки канала (`content/units/**`) | `python -m espanol validate --channel` |
| Общие модули сайта или загрузчики (`espanol/site.py`, `espanol/site_src/js/core.js`, `espanol/site_src/js/app.js`, `espanol/course.py`) | `python -m espanol validate --site` + `python -m pytest -q tests/test_site.py` + `node --test tests/site_course.test.cjs` |
| Публикация и уроки после курса (`espanol/publisher.py`, `espanol/rich.py`, `espanol/bonus_*`) | `python -m espanol validate --channel` + `python -m pytest -q tests/test_publisher.py tests/test_extra_lessons.py` (для постов B1 также `python tools/channel_draft.py check`) |
