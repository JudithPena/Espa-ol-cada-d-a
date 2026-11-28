# Инструкции для агентов

Общие правила проекта находятся в [CLAUDE.md](CLAUDE.md). Соблюдай их, включая сохранность секретов и прогресса, обновление рабочей ветки и обязательные проверки перед коммитом.

Специализированные инструкции выбирай по смыслу задачи согласно разделу «Маршрутизация инструкций» в [CLAUDE.md](CLAUDE.md), в том числе при работе с общими компонентами сайта.

## ECD Design 2.0

Для задач по дизайну интерфейса используй [контекст ECD](.better-web-ui.md) и [инструкцию подключения better-web-ui](docs/design/better-web-ui.md). Перед первым использованием установи проверенную версию навыков в рамках проекта: `python tools/install_better_web_ui.py`. Для аудита выбирай `audit` и `critique`; исправления, прототипы и применение варианта дизайна — только по отдельному запросу автора. Правила ECD и специализированные методические гайды имеют приоритет над рекомендациями библиотеки.

## Отдельный раздел грамматики

При работе с интерактивным разделом испанской грамматики применяй [content/grammar/AGENTS.md](content/grammar/AGENTS.md). Эти инструкции относятся также к задачам грамматики в общих компонентах (`espanol/grammar_player.js`, `espanol/site_src/styles/grammar.css`, `espanol/site_src/js/grammar_core.js`, `espanol/site_template.html`, загрузчике, тестах и документации), а не только к файлам юнитов.

**Новый юнит по странице учебника:** перед работой обязательно прочитай **оба** документа: [гайд переноса юнита](docs/grammar/GRAMMAR_UNIT_GUIDE.md) (порядок работы, действующая схема данных и проверки) и [универсальный методический стандарт](content/grammar/CODEX_GUIDE_SPANISH_GRAMMAR.md) (качество теории, упражнений, обратной связи и финальная визуальная памятка).

**Для создания или существенной переработки любого грамматического юнита** читай [CODEX_GUIDE_SPANISH_GRAMMAR.md](content/grammar/CODEX_GUIDE_SPANISH_GRAMMAR.md) целиком. Новый юнит также требует [GRAMMAR_UNIT_GUIDE.md](docs/grammar/GRAMMAR_UNIT_GUIDE.md); текущий формат данных и маршрут создания определяет специализированный гайд, методические требования универсального стандарта обязательны. Шаблон задания — [START_CODEX_NEXT_UNIT.md](content/grammar/START_CODEX_NEXT_UNIT.md); номер задаёт пользователь.

Область этих дополнительных правил — самостоятельный раздел грамматики (количество юнитов определяется текущими файлами курса). Не распространяй их на основной курс A0/A1 и другие разделы без запроса пользователя. Размещение инструкций само по себе не является заданием на переработку юнитов или изменение существующего оценивания. Актуальная утверждённая механика: **мягкий режим без жизней и блокировок** — после ошибки сразу показать правильный ответ и объяснение без списания жизней и остановки прохождения; ученик доходит до конца упражнения, видит итог и разбор ошибок и при желании нажимает «Отработать ошибки» только по ошибочным вопросам. Простое переписывание показанного ответа не даёт бесплатный зачёт. **Последний учебный экран каждого нового или существенно переработанного юнита — адаптивная тематическая карта-памятка** в `summary`, с проверкой на разных ширинах и скриншотами; подробности — в `content/grammar/AGENTS.md` и §7, §9.2 универсального гайда.

При создании/изменении грамматических юнитов обязательны `content/grammar/schema.json` и `python -m espanol grammar-lint NN`; методические сигналы оцениваются вручную, технические ошибки блокируют публикацию. Справочники: `docs/grammar_fields.md`, `docs/grammar_lint_guide.md`.

## Модульная архитектура сайта и быстрые проверки (НЕ гоняй все тесты подряд)

Клиентский код сайта разделён на модули в `espanol/site_src/` (автоматически собирается в `espanol/site_template.html` через `espanol/site_template.py` / `tools/site_template.cjs` или `python -m espanol build-template`). **Вноси правки в профильный модуль в `espanol/site_src/`, а не в собранный `espanol/site_template.html`:**

- Стили: `styles/base.css` (тема, типографика), `styles/books_videos.css` (книги и видео), `styles/layout.css` (шапка, вкладки, карта курса), `styles/lesson.css` (плеер урока A0–A2), `styles/grammar.css` (раздел грамматики).
- Скрипты: `js/core.js` (утилиты, прогресс, Telegram-вход, TTS, диалоги), `js/course_engine.js` (шаги, сценарий и ход урока A0–A2), `js/home.js` (главная и шапка), `js/grammar_core.js` (`grammarResult`, диакритика, таблицы грамматики), `js/books_videos.js` (каталог и чтение книг, видео), `js/course_views.js` (экраны курса, повторения, слов, статистики и плеера), `js/app.js` (роутер, подгрузка статики, перевод слова по клику, события DOM).

Локально запускай **только целевые проверки затронутого раздела** (занимают 1–15 секунд; полный прогон всех тестов выполняется в GitHub Actions при пуше):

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

