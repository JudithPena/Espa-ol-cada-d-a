# Курс B2 на сайте: журнал

Живой журнал работы над уровнем B2. С него начинается продолжение в новой сессии. Задача автора (22 декабря 2026): разработать темы 68–97 по
[плану](b2_course_plan.md); план утверждён целиком.

- **Ветка:** `claude/magical-wozniak-g5cyjn`. Предпросмотр (все уроки открыты): <https://claude-magical-wozniak-g5cyj.espanolcadadia.pages.dev>
  (Cloudflare обрезает имя ветки до 28 знаков; вход — через Cloudflare Access)
- **На основном сайте** B2 открыт с 24 декабря 2026 по слову автора (`site_open_units: null` в `content/site/course.yaml`).
- **Слова:** [карта](b2_vocab_map.md) — какая запись справочника в какой теме; `b2_vocab_coverage.json` — в каком уроке она введена на деле.
- **Герои:** [site_characters.md](site_characters.md), раздел «Герои B2».

## Сейчас

- Готово тем: **30 из 30**. Уроков B2: **645**, новых слов и выражений: **1286**.
- Все темы уровня готовы.

## Темы

| № | Тема | Что в ней | Уроков | Слов | Статус |
|---|---|---|---|---|---|
| 68 | La herencia | `haya` + причастие: оценка и сомнение; `-avo` | 20 | 32 | ✅ готово |
| 69 | Algo se ha caído arriba | `se me cayó`, `se le olvidó`; `por poco` | 21 | 39 | ✅ готово |
| 70 | Por mucho que nieve | `aunque`, `por mucho que`, `por muy… que` | 22 | 41 | ✅ готово |
| 71 | El retrato del comedor | imperfecto de subjuntivo: формы на `-ra` | 22 | 42 | ✅ готово |
| 72 | Alguien que supiera de todo | `me gustaría que`; формы на `-se`; `sería mejor que` | 22 | 42 | ✅ готово |
| 73 | Con tal de que firmen | `con tal de que`, `a menos que`, `siempre que`; `horas extra` | 22 | 35 | ✅ готово |
| 74 | Si tuviéramos dinero | условие II типа; futuro perfecto для срока | 23 | 50 | ✅ готово |
| 75 | Color hueso | место прилагательного; `hora punta`, `comida basura`, `anti-` | 21 | 48 | ✅ готово |
| 76 | Como si fuera nuevo | `como si` + imperfecto de subjuntivo | 23 | 54 | ✅ готово |
| 77 | Nada más amanecer | `nada más`, `de tanto`, `puestos a` + инфинитив | 23 | 57 | ✅ готово |
| 78 | Fue Pilar quien contestó | выделение `fue… quien / donde / cuando` | 21 | 43 | ✅ готово |
| 79 | Llevaba cuatro años esperando | `llevaba… esperando`, `hacía… que`; запятые в `que`-придаточных | 20 | 32 | ✅ готово |
| 80 | Ha sido restaurado | пассив с `ser` во всех временах; `uno / una` | 22 | 42 | ✅ готово |
| 81 | Que empiece la fiesta | согласование subjuntivo с прошедшим | 22 | 54 | ✅ готово |
| 82 | ¡Qué de gente! | `¡Qué de gente!`, `¿Cómo es que…?`; `mogollón de`, `de miedo` | 20 | 34 | ✅ готово |
| 83 | Han de saber ustedes | `haber de`, `deber de`; вежливая и официальная просьба | 22 | 57 | ✅ готово |
| 84 | Es un listo | `es listo — es un listo`; устойчивые сравнения | 21 | 40 | ✅ готово |
| 85 | Por no haber avisado | сложный инфинитив: `por haber…`, `sin haber…` | 21 | 38 | ✅ готово |
| 86 | Estamos quemados | `llega agotada`; `tengo ahorrados mil euros` | 21 | 35 | ✅ готово |
| 87 | Cuanto más subimos | `cuanto más… más`, `a medida que`; `mientras` + subjuntivo | 23 | 56 | ✅ готово |
| 88 | Flechazo | сильные сочетания и отрицания: `soltero empedernido`, `en absoluto` | 23 | 36 | ✅ готово |
| 89 | Si la carta hubiera llegado | условие III типа; `de haberlo sabido` | 21 | 39 | ✅ готово |
| 90 | Apenas hubo amanecido | настоящее историческое; pretérito anterior (узнавание); `el frente — la frente` | 23 | 60 | ✅ готово |
| 91 | Números rojos | десять значений `por`; артикль с числами и предлогами | 20 | 31 | ✅ готово |
| 92 | El pueblo se vacía | тенденции: `viene creciendo`; `el hecho de que`, `no porque…` | 20 | 31 | ✅ готово |
| 93 | El valle opina | связки спора; `de` + инфинитив как условие; `-dad`, `-izar` | 24 | 62 | ✅ готово |
| 94 | Si hubiera estudiado antes | смешанное условие; обзор трёх типов | 23 | 58 | ✅ готово |
| 95 | Hacerse viral | полное согласование времён; пассив новостей; артикль в заголовках | 22 | 56 | ✅ готово |
| 96 | Como si nada hubiera pasado | `como si` + pluscuamperfecto; повтор всего уровня | 22 | 42 | ✅ готово |
| 97 | Итог B2 | повторение, проект, экзамен | 15 | 0 | ✅ готово |

## Порядок работы над темой

Как в B1 ([b1_build_progress.md](b1_build_progress.md), там же формат черновика): черновик → `python tools/site_draft.py ЧЕРНОВИК` →
`python -m espanol validate --site` → `python tools/site_ids_snapshot.py`, `node tools/site_map_gen.cjs --unit NN --write` → тесты
(`python -m pytest -q tests/test_site_b2.py tests/test_scenario.py tests/test_site.py`, `node --test tests/site_course.test.cjs`) →
проход в браузере `node tools/site_walk.mjs --unit NN` (обычный, `--mistakes`, `--noaudio`) → `python tools/progreso.py --b2 "Тема NN …"`.

## Чем B2 отличается от B1

- **Задания и вопросы — по-испански.** Сборщик берёт испанские формулировки для уровня B2 сам (`ES_TEXTS` в `tools/site_draft.py`). Переводы на
  карточках, в «Диктанте» и в пропусках остаются как опора. Подписи кнопок, цели уроков и названия тренировок — по-русски.
- **Правило — по-испански, перевод по нажатию:** под `[note]`, `[tip]`, `[table]` или `[compare]` ставим блок `[ru]`. Он свёрнут, а после ошибки показывается вместе с правилом.
- **Слова из формулировок** (`relaciona`, `significa`) и термины (`verbo`, `duda`) вводит словарик в первых уроках темы 68: строка `: forms …`.
  В `meta_words` их не добавляем: это ослабило бы проверку A0–B1.
- **Регистр:** в карточке поле ` = r:разговорное` (ещё `сленг`, `грубое`, `книжное`, `официальное`) — пометка под словом.
- **Письмо:** два образца. В `[compose]` после образца и перевода можно добавить ещё два поля — образец попроще и его перевод. Знак `¶` в образце — новый абзац.
- **Номера добавки** (`Д1`) в карточке пишутся так же, как номера справочника: `+Д1 🏠 …`.
- **Формы на `-se`** (`hubiese`) известны с темы 72: `unlocks: [imperfect_subjunctive_se]`.
- **Обложка темы** — слово из `content/art` в `ACADEMY_ART` (`espanol/site.py`), добавляется вместе с темой.
- **Открытые задания:** не меньше 20 на тему — письма и ходы разговора, где ученик строит ответ. Выбор варианта в разговоре не считается (`tests/test_site_b2.py`).
- **Что пока временное:** картина уровня B2 (повтор ночной картины главной) и голоса героев (edge-tts). Голоса ElevenLabs и картину выбирает автор.

## Журнал

| Дата | Что сделано |
|---|---|
| 22.12.2026 | Движок и инструменты под B2: закрыты темы с 68-й, список записей живых голосов убран из страницы в файлы тем, формы на `-se`, тексты до 500 слов, пометка регистра, второй образец письма, испанские формулировки в сборщике, имя уровня, тест B2. |
| 23.12.2026 | Тема 68 «La herencia»: 20 уроков, 32 слова, haya + причастие и доли на -avo. Слово Д6 заменено на «el inventario» («a nombre de» уже есть в теме 28). Автоматические задания B2 — на испанском, образцы писем показываются абзацами. Ждём отзыва автора перед темой 69. |
| 23.12.2026 | Тема 69 «Algo se ha caído arriba»: 21 урок, 39 слов, se me cayó, por poco и oí caer. Проход в браузере 63/63 в трёх режимах. |
| 23.12.2026 | Тема 70 «Por mucho que nieve»: 22 урока, 41 слово; проход в браузере 66/66 в трёх режимах. |
| 23.12.2026 | Тема 71 «El retrato del comedor»: 22 урока, 42 слова; проход в браузере 66/66 в трёх режимах. |
| 23.12.2026 | Тема 72 «Alguien que supiera de todo»: 22 урока, 42 слова; проход в браузере 66/66 в трёх режимах. |
| 23.12.2026 | Тема 73 «Con tal de que firmen» и контрольная точка 1: 22 урока, 35 слов; проход в браузере 66/66 в трёх режимах. |
| 23.12.2026 | Тема 74 «Si tuviéramos dinero»: 23 урока, 50 слов; условие II типа, разговорное me lo compraba, futuro perfecto для срока |
| 23.12.2026 | Тема 75 «Color hueso»: 21 урок, 48 слов (8 — только узнавать); место прилагательного, слова-пары и anti-, оттенки |
| 23.12.2026 | Тема 76 «Como si fuera nuevo»: 23 урока, 54 слова (3 — только узнавать); como si + -ra, como un / como, ткани, одежда по мерке |
| 23.12.2026 | Тема 77 «Nada más amanecer»: 23 урока, 57 слов (2 — только узнавать); nada más / de tanto / puestos a / de + инфинитив, огород, рынок, кухня |
| 23.12.2026 | Тема 78 «Fue Pilar quien contestó»: 21 урок, 43 слова (8 — только узнавать); fue… quien / donde / cuando, повтор для усиления, почта и телефон |
| 23.12.2026 | Тема 79 «Llevaba cuatro años esperando»: 20 уроков, 32 слова; llevaba + герундий, hacía… que, запятые в придаточных с que, обращение в ведомство |
| 23.12.2026 | Тема 80 «Ha sido restaurado»: 21 урок и контрольная точка 2, 42 слова; ser + причастие и его отличие от estar и se, uno / una, заметка в газету, приёмка работы |
| 23.12.2026 | Тема 81 «Que empiece la fiesta»: 22 урока, 54 слова; согласование времён с subjuntivo (me alegró que vinieras), ¡que + subjuntivo!, речь на одну минуту |
| 23.12.2026 | Тема 82 «¡Qué de gente!»: 20 уроков, 34 слова (9 — только узнавать); восклицания qué de / lo… que / la de… que, ¿cómo es que…?, con lo que…, усилители, сленг и его нейтральная замена, одна ночь другу и начальнику |
| 23.12.2026 | Тема 83 «Han de saber ustedes»: 22 урока, 57 слов (1 — только узнавать); haber de, deber и deber de, вежливая жалоба (tendría la bondad de, le ruego que), отзыв об отеле и ответ на жалобу, спорт и парикмахерская |
| 23.12.2026 | Тема 84 «Es un listo»: 21 урок, 40 слов; характер и прозвища, un listo / listo, un frío que…, сравнения, уличная речь для узнавания |
| 23.12.2026 | Тема 85 «Por no haber avisado»: 21 урок, 38 слов; por haber…, siento haber / que hayas, упрёк ¡Haber avisado!, вызов скорой и рассказ врачу (код юнита desmayo: salud занят темой 20) |
| 23.12.2026 | Тема 86 «Estamos quemados»: 21 урок, 35 слов; прилагательное при глаголе, tener / llevar / dejar + причастие, письмо тому, кто на пределе. |
| 23.12.2026 | Тема 87 «Cuanto más subimos»: 23 урока, 56 слов; cuanto más… más, a medida que, mientras + subjuntivo, описание маршрута и подсказки по телефону. |
| 23.12.2026 | Тема 88 «Flechazo»: 21 урок, тест и контрольная точка 3, 36 слов; soltero empedernido и другие сильные пары, ni idea / en absoluto / lo más mínimo, рубрика советов, поддержка друга. |
| 23.12.2026 | Тема 89 «Si la carta hubiera llegado»: 21 урок, 39 слов; письма Аделы, признание Пилар, условие III типа, ojalá + hubiera, de haberlo sabido |
| 23.12.2026 | Тема 90 «Apenas hubo amanecido»: 23 урока, 60 слов; историческое настоящее, книжное apenas hubo и haber de, пары el orden — la orden, расспросить свидетеля |
| 23.12.2026 | Тема 91 «Números rojos»: 20 уроков, 31 слово; десять значений por, артикль с числами и датами, слова о деньгах и банке; письмо-отчёт и сделка в банке |
| 23.12.2026 | Тема 92 «El pueblo se vacía»: 20 уроков, 31 слово; va llegando / viene creciendo / sigue siendo, el hecho de que + subjuntivo, no porque… sino porque; три версии одного лета, текст о месте с цифрами |
| 23.12.2026 | Тема 93 «El valle opina»: 24 урока, 62 слова; связки спора, de + инфинитив как условие, aunque в споре, слова на -dad и -ización, миссия «Tres minutos y un cencerro» |
| 23.12.2026 | Тема 94 «Si hubiera estudiado antes»: 23 урока, 58 слов; смешанное условие в обе стороны, обзор типов si, трудный разговор с близким, мотивационное письмо, миссия «El pan de Alba» |
| 23.12.2026 | Тема 95 «Hacerse viral»: 21 урок и контрольная точка 4, 56 слов; dijo que со всеми временами, язык новостей и заголовков, проверка и опровержение слуха, миссия «Las sábanas de doña Luz» |
| 23.12.2026 | Тема 96 «Como si nada hubiera pasado»: 22 урока, 42 слова; como si + pluscuamperfecto, глаголы на -ecer, одна история с двумя линиями времени, спасательные слова и просьбы; последнее письмо Аделы, миссия «Veintitrés personas y un canario» |
| 23.12.2026 | Тема 97 «Итог B2»: 15 уроков, без новых слов; книга гостей — шесть линий повторения, проект «Mi página» на 220–250 слов, пробный тест (16) и экзамен (30 заданий, порог 80 %); уровень собран: 30 тем, 645 уроков, 1286 слов |
| 23.12.2026 | Правки после итоговой проверки: испанские этажи по-русски на один больше во всех темах сайта (23–93), в теме 28 правило в заметке; тема 82 — восклицания с предлогом (¡Por dónde nos llevan!); сводка /progreso считает «сегодня» по тому же поясу, что и занятие; в финале B1 строка «Дальше — B2». |
| 24.12.2026 | B2 открыт на основном сайте по слову автора; на главной пять плиток уровней: в один ряд на компьютере, на телефоне B2 — широкой плиткой в последнем ряду |
