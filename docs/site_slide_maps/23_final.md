# Тема 23 «Финал» · A1 — карта экранов

Цели темы: повторить весь курс; прочитать связный текст на испанском без словаря; проверить себя в итоговом тесте.

Карта собрана из сценария уроков (`node tools/site_map_gen.cjs --unit 23 --write`): для A2 порядок шагов
проектируется в `docs/a2_c2_curriculum_map.md` (первая тема — в `docs/a2_pilot_blueprint.md`), карта фиксирует результат.
Обозначения — `docs/site_slide_maps/README.md`.

## Урок `final/repaso` — «Большое повторение A1: неделя в Севилье»

- **Цель:** провести неделю в испанском городе — от гостиницы до звонка домой — на материале всего курса.
- **Длина:** 36 шагов, около 17 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 15, ввод 8, сборка 1; на слух и с голосом собеседника — 4. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Вы на финишной прямой! Новых слов нет: всё, что нужно, вы уже знаете. Проведите неделю в … | — |
| 2 | T: mission | Гостиница | — |
| 3 | C: выбор | Вас зовут Марта Лопес. → Me llamo Marta López. | `hotel` |
| 4 | C: выбор | Какая у вас комната? → № 12 на третьем этаже | `hotel` |
| 5 | C: выбор | ¿Qué tal el viaje? → Bien, pero estoy muy cansada. | `hotel` |
| 6 | T: mission | В номере | — |
| 7 | I: ввод | Recepcionista: ¿Todo bien en la habitación? — Скажите: «В н… → En la habitación no hay tele | `habitacion` |
| 8 | T: mission | Завтрак | — |
| 9 | C: выбор | Buenos días. ¿Qué quiere desayunar? → Quiero un café con leche y una tostada. | `desayuno` |
| 10 | T: mission | Дорога в музей | — |
| 11 | B: сборка | Perdone, ¿dónde está el museo? | `camino` |
| 12 | C~: выбор на слух | на слух «Todo recto y la segunda calle a la izqu…» → прямо и вторая улица налево, это близко | `camino` |
| 13 | T: mission | Когда закрывается музей? | — |
| 14 | C~: выбор на слух | на слух «Hoy el museo cierra a las ocho y media.…» → в 20:30 | `horario` |
| 15 | T: mission | Новая знакомая | — |
| 16 | C: выбор | Me encanta Sevilla. ¿Y a ti? → ¡A mí también! | `raquel` |
| 17 | C~: выбор на слух | на слух «Mi hermano es alto y rubio, y tiene los…» → высокий блондин с голубыми глазами | `raquel` |
| 18 | I: ввод | Raquel: ¿Qué te gusta hacer en tu tiempo libre? — Ответьте:… → A mí me gusta leer y viajar | `raquel` |
| 19 | T: mission | Обед в баре | — |
| 20 | C: выбор | Вы хотите пить и есть: сок и бутерброд с хамоном. → Un zumo y un bocadillo de jamón, por fa… | `comida` |
| 21 | I: ввод | Вы поели. Попросите счёт. → La cuenta, por favor | `comida` |
| 22 | T: mission | Магазин | — |
| 23 | C: выбор | ¿Qué busca? → Busco una camiseta para mi hermano. | `tienda` |
| 24 | C~: выбор на слух | на слух «Esta cuesta veinticinco euros.» → 25 € | `tienda` |
| 25 | T: mission | Рюкзак в автобусе | — |
| 26 | I: ввод | Empleado: ¿Cómo es su mochila? — Ответьте: «Он большой и кр… → Mi mochila es grande y roja | `mochila` |
| 27 | T: mission | Аптека | — |
| 28 | I: ввод | Скажите: «У меня болит голова». → Me duele la cabeza | `farmacia` |
| 29 | C: выбор | Tome una pastilla dos veces al día. ¡Que se mejore! → Muchas gracias. | `farmacia` |
| 30 | T: mission | Звонок домой | — |
| 31 | C: выбор | ¿Qué has hecho esta semana? → He visitado un museo y he comprado una … | `llamada` |
| 32 | C: выбор | ¿Y qué estás haciendo ahora? → Estoy descansando en el hotel. | `llamada` |
| 33 | C: выбор | ¿Qué tiempo hace en Sevilla? → Hace mucho calor y sol. | `llamada` |
| 34 | I: ввод | Madre: ¿Y mañana? — «Завтра я поеду в Мадрид на поезде». → Mañana voy a ir a Madrid en tren | `llamada` |
| 35 | I: ввод | Madre: ¿A qué hora te levantas en el hotel? — «Я встаю в во… → Yo me levanto a las ocho y luego me duc… | `llamada` |
| 36 | I: ввод | Madre: ¿Cuándo vuelves a casa? — «Двадцатого июня». → Vuelvo el veinte de junio | `llamada` |

Сигнатура: `T(text) T(mission) C@hotel×3 T(mission) I@habitacion T(mission) C@desayuno T(mission) B C~@camino T(mission) C~@horario T(mission) C@raquel C~@raquel I@raquel T(mission) C@comida I@comida T(mission) C@tienda C~@tienda T(mission) I@mochila T(mission) I@farmacia C@farmacia T(mission) C@llamada×3 I@llamada×3`

## Урок `final/lectura` — «Неделя в Мадриде»

- **Цель:** прочитать связный текст без словаря и найти в нём всё, что вы прошли.
- **Длина:** 13 шагов, около 6 минут. **Новая лексика:** la cosa, pasear.
- **Интерактив:** выбор 9, группы 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: la cosa — вещь, дело | — |
| 2 | W | новое слово: pasear — гулять | — |
| 3 | T: text + reading + more | Итоговый текст курса: в нём собрано почти всё, что вы прошли. | — |
| 4 | C: выбор | ¿Por qué están ahora en el hotel? → Porque hace mucho calor. | `madrid` |
| 5 | C: выбор | Что значит «Esta semana hemos visto muchas cosas»? → На этой неделе мы видели много всего. | `madrid` |
| 6 | C: выбор | ¿Qué ha visitado Natalia esta semana? → El museo del Prado y el parque del Reti… | `madrid` |
| 7 | C: выбор | ¿Qué tiempo hace hoy? → Hace mucho calor: treinta y ocho grados. | `madrid` |
| 8 | C: выбор | ¿Qué van a hacer mañana? → Van a ir a Toledo en tren. | `madrid` |
| 9 | S: группы | Найдите в тексте всё, что вы …: ⚡ ahora (estar + герундий) / ✅ esta semana (haber) / 🔜 planes (ir a) / ❗ tener que | `madrid` |
| 10 | C~: выбор на слух | на слух «Mañana vamos a ir a Toledo.» → Завтра мы поедем в Толедо. | — |
| 11 | C~: выбор на слух | на слух «Hoy hace mucho calor.» → Сегодня очень жарко. | — |
| 12 | Q: тест | ¿Qué le encanta a Natalia? → la comida española | `madrid` |
| 13 | Q: тест | ¿A qué hora cena la gente en Madrid? → a las diez o a las once | `madrid` |

**Действующий маршрут · 16 шагов.** Практика карточек по шагам — 3 · Найдите пары по памяти; 4 · Напишите по-испански с артиклем; 5 · Напишите по-испански. Число шагов и порядок определяет сигнатура ниже. Исходная методическая карта выше сохранена для сравнения.

Сигнатура: `W×2 M I×2 T(text+reading+more) C@madrid×5 S C~×2 Q@madrid×2`

## Урок `final/escucha_lectura` — «На слух · Встреча в парке»

- **Цель:** понять реплики на тему «Встреча в парке».
- **Длина:** 2 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Tengo una cosa para ti.» → У меня есть для тебя одна вещь. | — |
| 2 | C~: выбор на слух | на слух «Vamos a pasear.» → Пойдём прогуляемся. | — |

**Действующий маршрут · 2 шагов.** Переработанные задания на слух доступны также без звука. Число шагов и порядок определяет сигнатура ниже. Исходная методическая карта выше сохранена для сравнения.

Сигнатура: `C~ I~`

## Урок `final/uso_planes_vocab_verbos_clase` — «Работа в паре»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 6 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 6; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Tengo que ___ tres preguntas. (отвечать (на вопрос)) → contestar a | — |
| 2 | I: ввод | Hay que ___ la frase. (заполнять, дополнять) → completar | — |
| 3 | I: ввод | ¿Puedes ___ este ejemplo? (объяснять) → explicar | — |
| 4 | I: ввод | Leo despacio para ___ la pregunta. (понимать) → comprender | — |
| 5 | I: ввод | No sé qué ___. (отвечать, откликаться) → responder | — |
| 6 | I: ввод | ¿Qué puede ___ esta palabra? (означать, значить) → significar | — |

Сигнатура: `I×6`

## Урок `final/repaso_experiencias_1` — «Вспоминаем · сегодня утром · первый»

- **Цель:** использовать знакомые слова темы «Что вы сделали сегодня?».
- **Длина:** 5 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 5; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Сегодня утром я поздно позавтракал. ___ he desayunado tarde. → Esta mañana | — |
| 2 | I: ввод | На этой неделе я много работал. ___ he trabajado mucho. → Esta semana | — |
| 3 | I: ввод | Я был в Мадриде один раз. He estado en Madrid ___. → una vez | — |
| 4 | I: ввод | Хочу попробовать этот суп. Quiero ___ esta sopa. → probar | — |
| 5 | I: ввод | мой первый год mi ___ año → primer | — |

Сигнатура: `I×5`

## Урок `final/drill_final_a1` — «Разминка перед экзаменом: грамматика A1»

- **Цель:** повторить главные контрасты A1 (ser/estar, hay/está, gustar, времена) перед итоговым тестом.
- **Длина:** 9 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 4, ввод 2, сборка 2; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Перед финальным экзаменом проверим главные грамматические опоры уровня A1. | — |
| 2 | C: выбор | Mi hermana ___ médica, pero hoy ___ en casa porque ___ enfe… → es / está / está | — |
| 3 | C: выбор | En mi barrio ___ dos farmacias, y la farmacia grande ___ al… → hay / está | — |
| 4 | C: выбор | Normalmente ___ en casa, pero hoy ___ en un restaurante. → como / estoy comiendo | — |
| 5 | C: выбор | Esta semana ___ un museo y mañana ___ visitar el teatro. → hemos visitado / vamos a | — |
| 6 | I: ввод | Мне очень нравятся испанские фильмы. → Me gustan mucho las películas españolas | — |
| 7 | I: ввод | Я встаю в семь, а завтра собираюсь отдыхать. → Me levanto a las siete y mañana voy a d… | — |
| 8 | B: сборка | Este año he aprendido mucho español. | — |
| 9 | B: сборка | Me duele la cabeza y tengo que descansar. | — |

Сигнатура: `T(text) C×4 I×2 B×2`

## Урок `final/writing_final_a1` — «Итоговое письмо A1: всё о себе»

- **Цель:** написать связный рассказ о себе, своём дне, опыте и планах на уровне A1.
- **Длина:** 2 шага, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** письмо 1; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 1 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Попробуйте соединить всё, чему вы научились на уровне A1, в одном небольшом письме другу … | — |
| 2 | O: письмо по признакам | Напишите 4–5 фраз о себе: кто вы и где живёте, что любите д…; образец: Hola, me llamo Elena y vivo en Kiev. Me… | — |

Сигнатура: `T(text) O`

## Урок `final/uso_experiencias_hecho_visto` — «Сообщаем новости»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 2 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 2; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Ты уже приехал? ¿Has llegado ___? (уже) → ya | — |
| 2 | I: ввод | ¿Has comido? No, ___. (ещё не) → todavía no | — |

Сигнатура: `I×2`

## Урок `final/chat_final_a1` — «Финальный диалог A1: встреча с другом»

- **Цель:** свободно поддержать разговор на темы всего уровня A1 (самочувствие, планы, опыт).
- **Длина:** 5 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 1, ввод 1, сборка 1; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: mission | Встреча в кафе | — |
| 2 | H: ход разговора (ввод) | Ana: ¡Hola! ¡Cuánto tiempo! ¿Cómo estás hoy? → написать: Estoy muy bien | — |
| 3 | H: ход разговора (сборка) | Ana: ¿Qué has hecho esta semana en Madrid? → собрать: He visitado un museo y he probado tapas. | — |
| 4 | H: ход разговора (выбор) | Ana: ¡Qué bien! ¿Y qué vas a hacer mañana? → выбрать: Mañana voy a ir al parque y luego al te… | — |
| 5 | HL: лента разговора | весь разговор «С Аной»; Ana: ¡Estupendo! ¡Mucha suerte en el examen de A1! | — |

Сигнатура: `T(mission) HI HB HC HL`

## Урок `final/examen` — «Итоговый тест A1»

- **Цель:** показать всё, что умеете на уровне A1, — на слух, в чтении и своими словами.
- **Длина:** 32 шага, около 16 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 16, ввод 12, сборка 2; на слух и с голосом собеседника — 6. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 14 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | 🏁 Итоговый тест A1. Чтобы завершить уровень, наберите 80 %. | — |
| 2 | C~: выбор на слух | на слух «Hoy no voy al trabajo: voy al médico y …» → к врачу, потом в аптеку | — |
| 3 | I: ввод | Ana: ¿Adónde vas? — Ответьте: вы идёте в банк, а потом — в … → Yo primero voy al banco y luego voy al … | — |
| 4 | C: выбор | — ¿___ un banco por aquí? — Sí, ___ al lado de la estación. → Hay / está | — |
| 5 | C: выбор | Ella ___ ucraniana, pero ahora ___ en Madrid. → es / está | — |
| 6 | C: выбор | Tengo dos camisetas ___. → blancas | — |
| 7 | I: ввод | Ana: ¿Dónde está el museo? — Ответьте: музей рядом с парком. → El museo está al lado del parque | — |
| 8 | B: сборка | Mis hermanas son altas y muy simpáticas. | — |
| 9 | I: ввод | Исправьте ошибку: «Mi hermano es cansado hoy.» → Mi hermano está cansado hoy | — |
| 10 | C~: выбор на слух | на слух «La clase empieza a las diez menos cuart…» → 9:45 | — |
| 11 | C: выбор | Mis padres ___ en Sevilla y ___ mucho pescado. → viven / comen | — |
| 12 | C: выбор | A mis padres ___ mucho viajar. → les gusta | — |
| 13 | C: выбор | En verano yo no ___ dormir bien. → puedo | — |
| 14 | I: ввод | Ana: ¿Te gusta el fútbol? — Ответьте: нет, но вам нравится … → No, pero a mí me gusta el baloncesto | — |
| 15 | I: ввод | Ana: ¿A qué hora vuelves a casa? — Ответьте: вы возвращаете… → Yo vuelvo a casa a las siete | — |
| 16 | I: ввод | Перескажите о себе: «Mi hermano se levanta a las seis y se … → Yo me levanto a las seis y me afeito | — |
| 17 | I~: диктант | на слух «Estos zapatos cuestan ciento ochenta y …» → 185 | — |
| 18 | I: ввод | Ana: ¿Cuánto cuesta tu abrigo? — Ответьте полной фразой: па… → Mi abrigo cuesta ciento cincuenta euros | — |
| 19 | C~: выбор на слух | на слух «Hoy es el tres de marzo. Hace frío y ll…» → 3 марта, холодно, идёт дождь | — |
| 20 | I: ввод | Друг из Киева спрашивает: ¿Qué tiempo hace hoy en Madrid? —… → Hoy es el cinco de mayo y hace sol y ha… | — |
| 21 | C~: выбор на слух | на слух «Esta noche no puedo ir al cine: tengo q…» → сегодня — учиться, в субботу — ужин в р… | — |
| 22 | B: сборка | Hoy tengo que trabajar, pero mañana voy a descansar. | — |
| 23 | C: выбор | ¿Qué te pasa? → Me duelen los pies y tengo sed. | — |
| 24 | C: выбор | ¿Qué estás haciendo? → Estoy leyendo. Ya he terminado el traba… | — |
| 25 | I: ввод | Médica: ¿Qué le pasa? — Ответьте: у вас болит горло и темпе… → A mí me duele la garganta y también ten… | — |
| 26 | I~: диктант | на слух «Mi número de teléfono es el seis, cuatr…» → 648207193 | — |
| 27 | I: ввод | Dirección: — вы живёте на улице Алькала, дом 20. → Calle de Alcalá, número 20 | — |
| 28 | T: reading | Laura escribe a Sara | — |
| 29 | C: выбор | ¿Qué hace Laura por la tarde? → Lee o aprende inglés. | `mensaje` |
| 30 | C: выбор | ¿A qué hora sale Laura de casa? → A las ocho y media. | `mensaje` |
| 31 | C: выбор | ¿Qué hace Laura después de levantarse? → Se ducha y desayuna. | `mensaje` |
| 32 | C: выбор | ¿Qué está haciendo Laura ahora? → Está esperando el autobús. | `mensaje` |

Сигнатура: `T(text) C~ I C×3 I B I C~ C×3 I×3 I~ I C~ I C~ B C×2 I I~ I T(reading) C@mensaje×4`

## Урок `final/fin` — «¡Enhorabuena!»

- **Цель:** увидеть, чему вы научились за курс, и выбрать, что делать дальше.
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** ¡Enhorabuena!, ¡Mucha suerte!.
- **Интерактив:** выбор 4; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | ¡Enhorabuena! Вы прошли путь от первого ¡Hola! до уровня A1: больше шестисот слов и выраж… | — |
| 2 | W | новое слово: ¡Enhorabuena! — поздравляю! поздравляем! | — |
| 3 | W | новое слово: ¡Mucha suerte! — удачи! | — |
| 4 | T: cando |  | — |
| 5 | T: header + list | Что дальше? | — |
| 6 | C: выбор | ¡Enhorabuena! Ya has terminado las lecciones de A1. → ¡Muchas gracias! | — |
| 7 | C: выбор | Как пожелать другу удачи? → ¡Mucha suerte! | — |
| 8 | C~: выбор на слух | на слух «¡Enhorabuena!» → Поздравляю! | — |
| 9 | C~: выбор на слух | на слух «¡Mucha suerte!» → Удачи! | — |

**Действующий маршрут · 12 шагов.** Практика карточек по шагам — 4 · Найдите пары по памяти; 8 · Вставьте выражение из карточки · удачи!; 9 · Напишите по-испански. Число шагов и порядок определяет сигнатура ниже. Исходная методическая карта выше сохранена для сравнения.

Сигнатура: `T(text) W×2 M T(cando) T(header+list) C I×2 C C~×2`
