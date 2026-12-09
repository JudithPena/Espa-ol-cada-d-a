# Español cada día — инструкции для агента

Telegram-курс испанского с нуля до A1: канал **@espanol_cada_dia**, бот **@Eduardo_maestro_bot**.
Устройство проекта, формат уроков и команды — в `README.md`. Общаемся с автором по-русски.

## Маршрутизация инструкций (открывай только нужное задаче)

Выбирай инструкции по смыслу задачи, а не только по пути файла. Не читай гайды несвязанных разделов.

| Задача / раздел | Что прочитать перед работой |
|---|---|
| **Разбор книг** (`content/books/**`, интерфейс чтения) | [BOOK_ANALYSIS_GUIDE.md](docs/books/BOOK_ANALYSIS_GUIDE.md) (или [ENGLISH_BOOK_ANALYSIS_GUIDE.md](docs/books/ENGLISH_BOOK_ANALYSIS_GUIDE.md) для английских) + [правила публикации и порога](docs/claude/books.md) |
| **Канал, боты, публикация и видео** (`content/units/**`, `content/videos/**`, `test-send.yml`) | [Публикация, боты, видео и правила контента](docs/claude/publishing_and_channel.md) (+ [video_guide.md](docs/video_guide.md), [bot_guide.md](docs/bot_guide.md)) |
| **Личные колоды и карточки слов** (`content/mis_palabras/**`, `content/repaso/**`) | [Личные колоды и /repaso](docs/claude/decks_and_repaso.md) (+ [mis_palabras_guide.md](docs/mis_palabras_guide.md), [repaso_guide.md](docs/repaso_guide.md)) |
| **Курс на сайте A0–A2** (`content/site/**`, движок, диалоги, озвучка, картинки слов) | [Сайт курса (A0–A2)](docs/claude/site_course.md) + [site_lessons_guide.md](docs/site_lessons_guide.md) |
| **Грамматика на сайте** (`content/grammar/**`, плеер, теория, мини-проверки) | [content/grammar/AGENTS.md](content/grammar/AGENTS.md) + [GRAMMAR_UNIT_GUIDE.md](docs/grammar/GRAMMAR_UNIT_GUIDE.md) + [CODEX_GUIDE_SPANISH_GRAMMAR.md](content/grammar/CODEX_GUIDE_SPANISH_GRAMMAR.md) + [заметки раздела](docs/claude/site_grammar.md) |
| **UX и дизайн сайта (ECD Design 2.0)** | [.better-web-ui.md](.better-web-ui.md) + [better-web-ui.md](docs/design/better-web-ui.md) |

## ECD Design 2.0

- Сначала прочитай [контекст дизайна](.better-web-ui.md), затем подходящие локальные навыки `better-web-ui` (установка — в [инструкции](docs/design/better-web-ui.md); не подключай непроверенные версии или внешние компоненты автоматически).
- Сохраняй существующий стек (Python-сборка, HTML, CSS, JS), методику, контент, логику упражнений, звук, состояние и прогресс.
- Этап 1 — только инструменты и конфигурация; этап 2 — отдельный аудит без правок интерфейса. Будущие изменения внешнего вида согласовывай с автором; для ECD Design 2.0 не выполняй merge, публикацию или деплой без явного согласия.

## Безопасность

- Токен бота хранится только в GitHub Secrets (`TELEGRAM_BOT_TOKEN`) и, при локальном запуске, в `.env`
  (он в `.gitignore`). Никогда не просите прислать токен в чат или на скриншоте, не записывайте его в файлы
  репозитория и не повторяйте его, даже если автор пришлёт его сам: тогда посоветуйте отозвать его через
  @BotFather (`/revoke`) и вписать новый в Secrets.

## Базовые правила работы

- Перед началом работы всегда выполняй `git pull` в рабочей ветке `ccr-f4c9bfd6-txio5n`.
- `state/state.json` руками не меняй — им управляют workflow публикации.
- **Модели** (`.claude/settings.json`): основная модель Sonnet, советник Opus (`advisorModel`) — Opus зовут на развилках и перед тем, как объявить задачу готовой. Сменить: `/model`, `/advisor`; выключить: `/advisor off`.

## Перед коммитом (выборочные проверки по изменённому разделу)

Локально запускай **только быстрые целевые проверки затронутого раздела** (полный прогон всех тестов выполняет GitHub Actions при пуше). Таблица проверок также продублирована в `AGENTS.md` и `GEMINI.md`:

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
