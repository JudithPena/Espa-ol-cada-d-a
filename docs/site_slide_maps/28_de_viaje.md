# Тема 28 «De viaje — в поездке» · A2 — карта экранов

Цели темы: купить билет на поезд и понять расписание; понять объявление на вокзале и в аэропорту; заселиться в гостиницу и решить небольшую проблему; не повторять слово: lo, la, los, las.

Карта собрана из сценария уроков (`node tools/site_map_gen.cjs --unit 28 --write`): для A2 порядок шагов
проектируется в `docs/a2_c2_curriculum_map.md` (первая тема — в `docs/a2_pilot_blueprint.md`), карта фиксирует результат.
Обозначения — `docs/site_slide_maps/README.md`.

## Урок `de_viaje/estacion` — «Un billete para Sevilla»

- **Цель:** купить билет на поезд и понять расписание.
- **Длина:** 35 шагов, около 17 минут. **Новая лексика:** el billete, de ida y vuelta, el andén, el horario, la salida, la llegada, el minuto, ¡Buen viaje!.
- **Интерактив:** выбор 11, ввод 8, сборка 1, пары 5; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Ирина покупает билет на вокзале в Мадриде. Послушайте разговор два раза: текста пока нет. | — |
| 2 | C: выбор | ¿Adónde va Irina? → A Sevilla. | `taquilla` |
| 3 | C: выбор | ¿Cuándo viaja? → Mañana por la mañana. | `taquilla` |
| 4 | W | новое слово: el billete — билет (на транспорт) | — |
| 5 | W | новое слово: de ida y vuelta — туда и обратно | — |
| 6 | M: пары | Найдите пары по памяти: 2 пар (el billete — билет (на транспорт)…) | — |
| 7 | W | новое слово: el andén — платформа, перрон | — |
| 8 | W | новое слово: ¡Buen viaje! — счастливого пути! | — |
| 9 | M: пары | Найдите пары по памяти: 3 пар (el andén — платформа, перрон…) | — |
| 10 | I: ввод | билет (на транспорт) → el billete | — |
| 11 | C: выбор | ¿A qué hora sale su tren? → A las diez. | `taquilla` |
| 12 | C: выбор | ¿Qué billete compra? → De ida y vuelta. | `taquilla` |
| 13 | C: выбор | ¿Cuánto cuesta el billete? → Setenta y cuatro euros. | `taquilla` |
| 14 | C: выбор | ¿De qué andén sale el tren? → Del cinco. | `taquilla` |
| 15 | W | новое слово: el horario — расписание | — |
| 16 | W | новое слово: la salida — отправление; выход | — |
| 17 | M: пары | Найдите пары по памяти: 3 пар (el horario — расписание…) | — |
| 18 | I: ввод | счастливого пути! → ¡Buen viaje! | — |
| 19 | I: ввод | платформа, перрон → el andén | — |
| 20 | W | новое слово: la llegada — прибытие | — |
| 21 | W | новое слово: el minuto — минута | — |
| 22 | M: пары | Найдите пары по памяти: 3 пар (la llegada — прибытие…) | — |
| 23 | I~: диктант | на слух «el horario» → el horario | — |
| 24 | I: ввод | отправление; выход → la salida | — |
| 25 | M: пары | Соедините пары: 6 пар (la salida — отправление…) | — |
| 26 | T: text + table | Вот расписание утренних поездов из Мадрида. | — |
| 27 | C: выбор | ¿A qué hora llega a Sevilla el tren de las diez? → 12:35 | — |
| 28 | I: ввод | минута → el minuto | — |
| 29 | C: выбор | ¿De qué andén sale el tren para Valencia? → Del siete. | — |
| 30 | C: выбор | Son las nueve y media. ¿Qué tren sale en diez minutos? → El de Barcelona. | — |
| 31 | I~: диктант | на слух «Un billete de ida y vuelta, por favor.» → Un billete de ida y vuelta, por favor | — |
| 32 | C: выбор | Вам нужен билет только туда. → De ida, por favor. | — |
| 33 | C: выбор | Поблагодарите. → Muchas gracias. | — |
| 34 | B: сборка | ¿De qué andén sale el tren para Sevilla? | — |
| 35 | I: ввод | Во сколько отправляется поезд на Валенсию? → ¿A qué hora sale el tren para Valencia? | — |

Сигнатура: `T(text+dialogue) C@taquilla×2 W×2 M W×2 M I C@taquilla×4 W×2 M I×2 W×2 M I~ I M T(text+table) C I C×2 I~ C×2 B I`

## Урок `de_viaje/lo_la` — «Lo, la, los, las»

- **Цель:** заменить уже названную вещь коротким словом — lo tengo, no la encuentro.
- **Длина:** 31 шаг, около 14 минут. **Новая лексика:** la maleta, el pasaporte, encontrar, dejar, el bolso.
- **Интерактив:** выбор 7, ввод 12, сборка 2, пары 2, группы 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 14 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Лусия и Пабло собираются в поездку. Какими короткими словами они заменяют вещи, чтобы не … | — |
| 2 | W | новое слово: la maleta — чемодан | — |
| 3 | W | новое слово: el pasaporte — паспорт | — |
| 4 | W | новое слово: encontrar — находить | — |
| 5 | M: пары | Найдите пары по памяти: 3 пар (la maleta — чемодан…) | — |
| 6 | W | новое слово: dejar — оставлять; давать на время | — |
| 7 | W | новое слово: el bolso — сумка | — |
| 8 | M: пары | Найдите пары по памяти: 3 пар (dejar — оставлять; давать на вре……) | — |
| 9 | I: ввод | чемодан → la maleta | — |
| 10 | I: ввод | паспорт → el pasaporte | — |
| 11 | I~: диктант | на слух «dejar» → dejar | — |
| 12 | I: ввод | находить → encontrar | — |
| 13 | C: выбор | ¿Dónde están los billetes? → En la mochila. | `maletas` |
| 14 | C: выбор | ¿Dónde ha dejado Pablo el pasaporte? → En la mesa. | `maletas` |
| 15 | T: compare + more | Вместо названной вещи | — |
| 16 | S: группы | Каким словом заменить?: lo / la / los / las | — |
| 17 | I: ввод | — ¿Tienes la maleta? — Sí, ___ tengo. → la | — |
| 18 | I: ввод | — ¿Has comprado los billetes? — Sí, ___ he comprado. → los | — |
| 19 | I: ввод | — ¿Ves el andén? — No, no ___ veo. → lo | — |
| 20 | I: ввод | — ¿Dónde están las llaves? — No ___ encuentro. → las | — |
| 21 | I: ввод | — ¿Conoces a mis padres? — No, no ___ conozco. → los | — |
| 22 | I: ввод | — ¿Conoces a Carmen? — Sí, ___ conozco. → la | — |
| 23 | C: выбор | Какая фраза правильная? → No lo tengo. | — |
| 24 | C~: выбор на слух | на слух «No la encuentro.» → Я не могу её найти. | — |
| 25 | C: выбор | Вы видели его на диване. → Sí, lo he visto en el sofá. | — |
| 26 | B: сборка | No encuentro mi pasaporte. | — |
| 27 | B: сборка | ¿Dónde lo has dejado? | — |
| 28 | I: ввод | О билетах: «Я купил их вчера». → Los compré ayer | — |
| 29 | I: ввод | О чемодане (la maleta): «Я его не вижу». → No la veo | — |
| 30 | Q: тест | — ¿Tienes las llaves? — Sí, ___ tengo en el bolso. → las | — |
| 31 | Q: тест | — ¿Has dejado el pasaporte en el hotel? — No, ___ en la mal… → lo tengo | — |

Сигнатура: `T(text+dialogue) W×3 M W×2 M I×2 I~ I C@maletas×2 T(compare+more) S I×6 C C~ C B×2 I×2 Q×2`

## Урок `de_viaje/aeropuerto` — «En el aeropuerto»

- **Цель:** понять объявление о рейсе и зарегистрироваться на рейс.
- **Длина:** 35 шагов, около 16 минут. **Новая лексика:** el vuelo, el destino, el equipaje, facturar, la tarjeta de embarque, la puerta de embarque, el retraso, cancelado/a.
- **Интерактив:** выбор 14, ввод 6, пары 4; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el vuelo — рейс; полёт | — |
| 2 | W | новое слово: el destino — место назначения | — |
| 3 | W | новое слово: la puerta de embarque — выход на посадку | — |
| 4 | M: пары | Найдите пары по памяти: 3 пар (el vuelo — рейс; полёт…) | — |
| 5 | W | новое слово: el retraso — опоздание, задержка | — |
| 6 | W | новое слово: cancelado/a — отменённый | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (el retraso — опоздание, задержка…) | — |
| 8 | I~: диктант | на слух «el destino» → el destino | — |
| 9 | I: ввод | рейс; полёт → el vuelo | — |
| 10 | T: text + table | Табло вылетов в аэропорту Валенсии. | — |
| 11 | C: выбор | ¿De qué puerta sale el vuelo con destino a Madrid? → De la B12. | — |
| 12 | C: выбор | ¿Qué vuelo está cancelado? → El de Sevilla. | — |
| 13 | T: text + dialogue | А теперь объявления. Послушайте их два раза: текста нет. | — |
| 14 | C: выбор | ¿Cuánto retraso tiene el vuelo a Barcelona? → Una hora. | `avisos` |
| 15 | C: выбор | ¿Qué pasa con el vuelo a Sevilla? → Está cancelado. | `avisos` |
| 16 | C: выбор | Su vuelo sale a las 11:05 y tiene una hora de retraso. ¿A q… → A las doce y cinco. | `avisos` |
| 17 | W | новое слово: el equipaje — багаж | — |
| 18 | W | новое слово: facturar — сдавать в багаж; регистрировать | — |
| 19 | W | новое слово: la tarjeta de embarque — посадочный талон | — |
| 20 | M: пары | Найдите пары по памяти: 3 пар (el equipaje — багаж…) | — |
| 21 | C: выбор |  → cancelado/a | — |
| 22 | I: ввод | выход на посадку → la puerta de embarque | — |
| 23 | I: ввод | багаж → el equipaje | — |
| 24 | T: dialogue | Регистрация на рейс | — |
| 25 | C: выбор | ¿Qué equipaje factura Irina? → Una maleta. | `mostrador` |
| 26 | C: выбор | ¿Tiene retraso su vuelo? → No, sale a su hora. | `mostrador` |
| 27 | C~: выбор на слух | на слух «el vuelo» → рейс | — |
| 28 | C~: выбор на слух | на слух «el retraso» → задержка | — |
| 29 | M: пары | Соедините пары: 6 пар (el vuelo — рейс…) | — |
| 30 | C: выбор | У вас только сумка, сдавать нечего. → No, solo llevo un bolso. | — |
| 31 | C: выбор | Дайте паспорт. → Aquí lo tiene. | — |
| 32 | I: ввод | Я хочу сдать в багаж один чемодан. → Quiero facturar una maleta | — |
| 33 | I: ввод | Спросите: «Какой выход на посадку?» → ¿Cuál es la puerta de embarque? | — |
| 34 | Q: тест | El vuelo tiene dos horas de ___. → retraso | — |
| 35 | Q: тест | Что такое «la tarjeta de embarque»? → посадочный талон | — |

Сигнатура: `W×3 M W×2 M I~ I T(text+table) C×2 T(text+dialogue) C@avisos×3 W×3 M V I×2 T(dialogue) C@mostrador×2 C~×2 M C×2 I×2 Q×2`

## Урок `de_viaje/uso_espanol_y_yo_vocab_acciones_estudio` — «Проверяем тетрадь»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 8; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Voy a ___ el teléfono. (записывать, помечать) → apuntar | — |
| 2 | I: ввод | Tengo que ___ los verbos. (повторять, проверять) → repasar | — |
| 3 | I: ввод | ¿Puedes ___ mi texto? (исправлять) → corregir | — |
| 4 | I: ввод | Quiero ___ esta palabra. (стирать, удалять) → borrar | — |
| 5 | I: ввод | Hay que ___ la frase en la libreta. (копировать, списывать) → copiar | — |
| 6 | I: ввод | ¿Puede ___ la página? (указывать, показывать) → indicar | — |
| 7 | I: ввод | Я покажу тебе мой рисунок. Te voy a ___ mi dibujo. (показыв… → mostrar | — |
| 8 | I: ввод | No quiero ___ a clase. (отсутствовать (faltar a); не хватат… → faltar | — |

Сигнатура: `I×8`

## Урок `de_viaje/ir_irse` — «Voy, me voy: ir, irse и предлоги пути»

- **Цель:** сказать, куда вы едете, откуда, на чём и когда уезжаете.
- **Длина:** 30 шагов, около 13 минут. **Новая лексика:** irse, pasar por, el avión, directo/a.
- **Интерактив:** выбор 9, ввод 11, сборка 2, пары 1, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 14 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: compare | Ехать или уезжать? | — |
| 2 | W | новое слово: irse — уходить, уезжать | — |
| 3 | I: ввод | уходить, уезжать → irse | — |
| 4 | C: выбор | Es muy tarde. ¡___! → Me voy | — |
| 5 | C: выбор | Este verano ___ a Italia. → voy | — |
| 6 | C: выбор | — ¿Dónde está Carlos? — ___ hace una hora. → Se fue | — |
| 7 | C~: выбор на слух | на слух «¿Ya te vas?» → Ты уже уходишь? | — |
| 8 | T: table | Предлоги пути | — |
| 9 | W | новое слово: pasar por — проезжать через; заходить | — |
| 10 | W | новое слово: directo/a — прямой | — |
| 11 | W | новое слово: el avión — самолёт | — |
| 12 | M: пары | Найдите пары по памяти: 3 пар (pasar por — проезжать через; заходить…) | — |
| 13 | I: ввод | Mañana voy ___ Sevilla. → a | — |
| 14 | I: ввод | Salgo ___ Madrid a las diez. → de | — |
| 15 | I: ввод | Siempre viajo ___ tren. → en | — |
| 16 | C: выбор |  → directo/a | — |
| 17 | I: ввод | самолёт → el avión | — |
| 18 | I: ввод | проезжать через; заходить → pasar por | — |
| 19 | I: ввод | El tren no es directo: pasa ___ Córdoba. → por | — |
| 20 | I: ввод | ¿A qué hora sale el tren ___ Valencia? → para | — |
| 21 | I: ввод | Ahora estamos ___ el aeropuerto. → en | — |
| 22 | C~: выбор на слух | на слух «Se fueron ayer por la mañana.» → Они уехали вчера утром. | — |
| 23 | C: выбор | ¿El vuelo es directo? — No, ___ Madrid. → pasa por | — |
| 24 | B: сборка | Mañana me voy a Sevilla en tren. | — |
| 25 | B: сборка | Este vuelo no pasa por Madrid: es directo. | — |
| 26 | I: ввод | Я уезжаю завтра. → Me voy mañana | — |
| 27 | I: ввод | Мы едем в Валенсию на машине. → Vamos a Valencia en coche | — |
| 28 | O: письмо по признакам | ¿Cómo vas al trabajo o a clase? Напишите две фразы: на чём …; образец: Voy al trabajo en metro. Salgo de casa … | — |
| 29 | Q: тест | Viajamos ___ avión. → en | — |
| 30 | Q: тест | — ¿Te quedas? — No, ___: mañana trabajo. → me voy | — |

Сигнатура: `T(compare) W I C×3 C~ T(table) W×3 M I×3 V I×5 C~ C B×2 I×2 O Q×2`

## Урок `de_viaje/hotel` — «En el hotel»

- **Цель:** заселиться в гостиницу и сказать, что что-то не работает.
- **Длина:** 37 шагов, около 18 минут. **Новая лексика:** la reserva, a nombre de, individual / doble, incluido/a, la planta, el ascensor, funcionar, cambiar.
- **Интерактив:** выбор 11, ввод 6, сборка 3, пары 5; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Ирина приехала в Севилью и заселяется в гостиницу. | — |
| 2 | W | новое слово: la reserva — бронь, бронирование | — |
| 3 | W | новое слово: a nombre de — на имя | — |
| 4 | W | новое слово: individual / doble — одноместный / двухместный | — |
| 5 | M: пары | Найдите пары по памяти: 3 пар (la reserva — бронь, бронирование…) | — |
| 6 | M: пары | Проверьте первую группу слов: 3 пар (la reserva — бронь, бронирование…) | — |
| 7 | W | новое слово: incluido/a — включённый (в цену) | — |
| 8 | W | новое слово: la planta — этаж | — |
| 9 | W | новое слово: el ascensor — лифт | — |
| 10 | M: пары | Найдите пары по памяти: 3 пар (incluido/a — включённый (в цену)…) | — |
| 11 | B: сборка | a nombre de | — |
| 12 | I: ввод | бронь, бронирование → la reserva | — |
| 13 | C: выбор | ¿Para cuántas noches es la reserva? → Para dos noches. | `recepcion` |
| 14 | C: выбор | ¿Dónde es el desayuno? → En la planta baja. | `recepcion` |
| 15 | C: выбор | ¿Qué número tiene la habitación? → 305 | `recepcion` |
| 16 | C: выбор | ¿Qué le piden a Irina? → El pasaporte. | `recepcion` |
| 17 | T: note | Этажи считают порядковыми словами: la primera planta, la segunda, la tercera, la cuarta, … | — |
| 18 | C: выбор | У вас бронь на имя Олега Коваля. → Sí, a nombre de Oleg Koval. | — |
| 19 | C~: выбор на слух | на слух «Su habitación está en la segunda planta.» → Ваш номер на третьем этаже. | — |
| 20 | C: выбор | Вас двое. Какой номер вы попросите? → Una habitación doble. | — |
| 21 | T: text | Через час Ирина снова у стойки. | — |
| 22 | T: dialogue | Проблема | — |
| 23 | W | новое слово: funcionar — работать (о технике) | — |
| 24 | W | новое слово: cambiar — менять | — |
| 25 | M: пары | Найдите пары по памяти: 3 пар (funcionar — работать (о технике)…) | — |
| 26 | I: ввод | лифт → el ascensor | — |
| 27 | I: ввод | этаж → la planta | — |
| 28 | I: ввод | ¿Puedo ___ de habitación?Можно поменять номер? → cambiar | — |
| 29 | C: выбор | ¿Qué problema tiene Irina? → La ducha no funciona. | `problema` |
| 30 | C: выбор | ¿Qué habitación tiene ahora? → La 207. | `problema` |
| 31 | M: пары | Соедините пары: 6 пар (la reserva — бронь…) | — |
| 32 | B: сборка | Tengo una reserva a nombre de Ana López. | — |
| 33 | B: сборка | ¿El desayuno está incluido? | — |
| 34 | I: ввод | Телевизор не работает. → La tele no funciona | — |
| 35 | I: ввод | Спросите: «Можно поменять номер?» → ¿Puedo cambiar de habitación? | — |
| 36 | Q: тест | Tengo una reserva ___ Carlos Ruiz. → a nombre de | — |
| 37 | Q: тест | El ascensor no ___: tenemos que subir a pie. → funciona | — |

Сигнатура: `T(text+dialogue) W×3 M×2 W×3 M B I C@recepcion×4 T(note) C C~ C T(text) T(dialogue) W×2 M I×3 C@problema×2 M B×2 I×2 Q×2`

## Урок `de_viaje/repaso_una_vida_2` — «Вспоминаем · писать красками · двести»

- **Цель:** использовать знакомые слова темы «Una vida — рассказ о жизни».
- **Длина:** 6 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 4; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «ciento veinte» → сто двадцать | — |
| 2 | C~: выбор на слух | на слух «doscientos euros» → двести евро | — |
| 3 | I: ввод | Он написал много картин. ___ muchos cuadros. → Pintó | — |
| 4 | I: ввод | Это картина Пикассо. Es un ___ de Picasso. → cuadro | — |
| 5 | I: ввод | Это очень известная художница. Es una pintora muy ___. → famosa | — |
| 6 | I: ввод | сто двадцать ___ veinte → ciento | — |

Сигнатура: `C~×2 I×4`

## Урок `de_viaje/uso_ayer_vocab_diversion` — «На празднике»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 8; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Pablo cuenta un ___. (анекдот) → chiste | — |
| 2 | I: ввод | Это была шутка, такого на самом деле не случилось. Era una … → broma | — |
| 3 | I: ввод | Я услышал её смех из кухни. Oí su ___ desde la cocina. (сме… → risa | — |
| 4 | I: ввод | С ним невозможно не смеяться. Es imposible no ___ con él. (… → reírse | — |
| 5 | I: ввод | La foto me hace ___. (улыбаться) → sonreír | — |
| 6 | I: ввод | Tiene una ___ muy bonita. (улыбка) → sonrisa | — |
| 7 | I: ввод | Los niños vienen para ___. (веселиться, хорошо проводить вр… → divertirse | — |
| 8 | I: ввод | ¡Una tarde de ___ para todos! (развлечение, веселье) → diversión | — |

Сигнатура: `I×8`

## Урок `de_viaje/lectura` — «Opiniones: dos hoteles»

- **Цель:** понять отзывы о гостиницах и написать свой.
- **Длина:** 29 шагов, около 17 минут. **Новая лексика:** limpio/a, sucio/a, el ruido, amable, recomendar, el/la recepcionista, la opinión.
- **Интерактив:** выбор 9, ввод 6, пары 4, группы 1, письмо 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 7 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: limpio/a — чистый | — |
| 2 | W | новое слово: sucio/a — грязный | — |
| 3 | M: пары | Найдите пары по памяти: 2 пар (limpio/a — чистый…) | — |
| 4 | W | новое слово: el ruido — шум | — |
| 5 | W | новое слово: amable — любезный, приветливый | — |
| 6 | M: пары | Найдите пары по памяти: 3 пар (el ruido — шум…) | — |
| 7 | C: выбор |  → limpio/a | — |
| 8 | M: пары | Соедините пары: 4 пар (limpio — чистый…) | — |
| 9 | W | новое слово: recomendar — советовать, рекомендовать | — |
| 10 | W | новое слово: el/la recepcionista — администратор гостиницы | — |
| 11 | W | новое слово: la opinión — мнение; отзыв | — |
| 12 | M: пары | Найдите пары по памяти: 3 пар (recomendar — советовать, рекомендовать…) | — |
| 13 | I: ввод | El camarero es muy ___.Официант очень любезный. → amable | — |
| 14 | I: ввод | шум → el ruido | — |
| 15 | C: выбор | — ¿Conoces un buen hotel en Sevilla? — Sí, te ___ el Hotel … → recomiendo | — |
| 16 | C: выбор | He leído muchas ___ de este hotel: a todos les gusta. → opiniones | — |
| 17 | I: ввод | советовать, рекомендовать → recomendar | — |
| 18 | I: ввод | мнение; отзыв → la opinión | — |
| 19 | T: text + reading | Перед поездкой Ирина читает отзывы о двух гостиницах Севильи. | — |
| 20 | S: группы | О какой гостинице это сказано?: Hotel Sol / Hotel Luna | `opiniones` |
| 21 | C: выбор | ¿Cuántas noches estuvo Olga en el hotel? → Tres. | `opiniones` |
| 22 | C: выбор | ¿Qué hizo la recepcionista del Hotel Sol? → Recomendó un restaurante. | `opiniones` |
| 23 | C: выбор | ¿Por qué Tom no pudo dormir? → Porque hubo mucho ruido en la calle. | `opiniones` |
| 24 | C: выбор | ¿Quién recomienda su hotel? → Olga. | `opiniones` |
| 25 | I: ввод | ¿Cuánto cuesta el desayuno en el Hotel Luna? → Ocho euros | `opiniones` |
| 26 | I: ввод | Как Ольга пишет «Рекомендую (эту гостиницу)!»? → Lo recomiendo | `opiniones` |
| 27 | C~: выбор на слух | на слух «La habitación es pequeña, pero muy limp…» → Номер маленький, но очень чистый. | — |
| 28 | C: выбор | El baño está muy ___: quiero cambiar de habitación. → sucio | — |
| 29 | O: письмо по признакам | Напишите отзыв о гостинице или квартире, где вы останавлива…; образец: Estuve dos noches en el Hotel Sol de Se… | — |

Сигнатура: `W×2 M W×2 M V M W×3 M I×2 C×2 I×2 T(text+reading) S C@opiniones×4 I@opiniones×2 C~ C O`

## Урок `de_viaje/mision` — «Билет и заселение»

- **Цель:** купить билет на вокзале и заселиться в гостиницу.
- **Длина:** 19 шагов, около 12 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 6, сборка 1, письмо 1; на слух и с голосом собеседника — 11. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Ayer limpié el polvo y hoy he llenado l…» → вчера вытер пыль, сегодня загрузил стир… | — |
| 2 | C: выбор | Что нужно для глажки рубашки? → la plancha | — |
| 3 | T: mission | На вокзале | — |
| 4 | H: ход разговора (ввод) | Empleado: Buenos días. ¿Adónde viaja? → написать: A Valencia | — |
| 5 | H: ход разговора (ввод) | Empleado: ¿Para cuándo? → написать: Para mañana por la mañana | — |
| 6 | H: ход разговора (выбор) | Empleado: Hay un tren a las nueve y cuarto y otro a las onc… → выбрать: El de las nueve y cuarto. | — |
| 7 | H: ход разговора (сборка) | Empleado: ¿De ida o de ida y vuelta? → собрать: De ida y vuelta, por favor. | — |
| 8 | H: ход разговора (ввод) | Empleado: Son cuarenta y dos euros. → написать: ¿De qué andén sale el tren? | — |
| 9 | HL: лента разговора | весь разговор «В кассе»; Empleado: Del andén tres. ¡Buen viaje! | — |
| 10 | T: text + dialogue | Вы уже на вокзале. Звучит объявление. Послушайте его два раза: текста нет. | — |
| 11 | C: выбор | ¿Qué pasa con el tren a Valencia? → Tiene veinte minutos de retraso. | `aviso` |
| 12 | C: выбор | ¿De qué andén sale ahora? → Del siete. | `aviso` |
| 13 | T: mission | В гостинице | — |
| 14 | H: ход разговора (ввод) | Recepcionista: Buenas noches. ¿Tiene una reserva? → написать: Sí, a nombre de Oleg Koval | — |
| 15 | H: ход разговора (ввод) | Recepcionista: Una habitación doble para tres noches, ¿verdad? → написать: No, individual para dos noches | — |
| 16 | H: ход разговора (выбор) | Recepcionista: Perdone. Aquí está: individual, dos noches. ¿Me d… → выбрать: Sí, aquí lo tiene. | — |
| 17 | H: ход разговора (ввод) | Recepcionista: Gracias. Su habitación es la 412, en la cuarta pl… → написать: ¿El desayuno está incluido? | — |
| 18 | H: ход разговора (письмо) | Recepcionista: Sí, es de siete a diez, en la planta baja. → ответить от себя; образец: ¿Hay ascensor? | — |
| 19 | HL: лента разговора | весь разговор «Заселение»; Recepcionista: Claro. ¡Buenas noches! | — |

Сигнатура: `R×2 T(mission) HI×2 HC HB HI HL T(text+dialogue) C@aviso×2 T(mission) HI×2 HC HI HO HL`

## Урок `de_viaje/repaso_una_vida_4` — «Вспоминаем · век · свадьба»

- **Цель:** использовать знакомые слова темы «Una vida — рассказ о жизни».
- **Длина:** 5 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 5; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Пикассо — художник двадцатого века. Picasso es un pintor de… → siglo | — |
| 2 | I: ввод | Я вырос в деревне. ___ en un pueblo. → Crecí | — |
| 3 | I: ввод | Я переехал в Мадрид в 2020 году. Me ___ a Madrid en 2020. → mudé | — |
| 4 | I: ввод | Мои родители поженились в 1988 году. Mis padres se ___ en 1… → casaron | — |
| 5 | I: ввод | Это была очень красивая свадьба. Fue una ___ muy bonita. → boda | — |

Сигнатура: `I×5`

## Урок `de_viaje/uso_una_vida_vocab_decisiones` — «Собеседование»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 8; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Hoy tengo que ___ qué estudiar. (решать) → decidir | — |
| 2 | I: ввод | Espero ___ el trabajo. (добиваться, получать) → conseguir | — |
| 3 | I: ввод | Я могу выбрать один из двух курсов. Puedo ___ entre dos cur… → elegir | — |
| 4 | I: ввод | Я выберу дату собеседования. Voy a ___ la fecha de la entre… → escoger | — |
| 5 | I: ввод | Voy a ___ aprender otro idioma. (пытаться, пробовать) → intentar | — |
| 6 | I: ввод | Quiere ___ a la música. (заниматься (профессией), посвящать… → dedicarse | — |
| 7 | I: ввод | Hay que ___ a las nueve. (являться (на экзамен), представля… → presentarse | — |
| 8 | I: ввод | Мне нужно послать письмо сегодня. Tengo que ___ mi carta ho… → mandar | — |

Сигнатура: `I×8`

## Урок `de_viaje/vocab_alojamiento` — «Жильё, бронь и билеты (hostal, albergue, agencia, visado, taquilla)»

- **Цель:** выбрать жильё, оформить визу и купить билеты (hostal, albergue, alojamiento, camping, agencia, visado, taquilla, disponible).
- **Длина:** 26 шагов, около 12 минут. **Новая лексика:** el hostal, el albergue, el alojamiento, el camping, la agencia, el visado, la taquilla, disponible.
- **Интерактив:** выбор 3, ввод 9, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el hostal — недорогая гостиница, хостал | — |
| 2 | W | новое слово: el albergue — хостел, турбаза | — |
| 3 | M: пары | Найдите пары по памяти: 2 пар (el hostal — недорогая гостиница, хос……) | — |
| 4 | W | новое слово: el alojamiento — жильё, размещение | — |
| 5 | W | новое слово: el camping — кемпинг | — |
| 6 | M: пары | Найдите пары по памяти: 3 пар (el alojamiento — жильё, размещение…) | — |
| 7 | I: ввод | недорогая гостиница, хостал → el hostal | — |
| 8 | I: ввод | хостел, турбаза → el albergue | — |
| 9 | T: tip | Купить билеты на поезд, в музей или театр в Испании часто говорят с глаголом sacar: sacar… | — |
| 10 | W | новое слово: la agencia — агентство | — |
| 11 | W | новое слово: el visado — виза | — |
| 12 | M: пары | Найдите пары по памяти: 3 пар (la agencia — агентство…) | — |
| 13 | I: ввод | кемпинг → el camping | — |
| 14 | I: ввод | жильё, размещение → el alojamiento | — |
| 15 | W | новое слово: la taquilla — билетная касса | — |
| 16 | W | новое слово: disponible — доступный, свободный | — |
| 17 | M: пары | Найдите пары по памяти: 3 пар (la taquilla — билетная касса…) | — |
| 18 | I~: диктант | на слух «la agencia» → la agencia | — |
| 19 | C~: выбор на слух | на слух «Buscamos alojamiento disponible en un h…» → свободное жильё в хостале или кемпинге | — |
| 20 | C~: выбор на слух | на слух «Saqué los billetes en la taquilla porqu…» → в билетной кассе | — |
| 21 | C: выбор | Что нужно для въезда в некоторые страны? → el visado | — |
| 22 | I: ввод | ¿Tiene una habitación doble ___?У вас есть свободный двухме… → disponible | — |
| 23 | M: пары | Соедините пары: 6 пар (el hostal — недорогая гостиница…) | — |
| 24 | I: ввод | кемпинг → el camping | — |
| 25 | I: ввод | доступный, свободный → disponible | — |
| 26 | I: ввод | виза → el visado | — |

Сигнатура: `W×2 M W×2 M I×2 T(tip) W×2 M I×2 W×2 M I~ C~×2 C I M I×3`

## Урок `de_viaje/vocab_carretera` — «В дороге: шоссе, транспорт и дорога (carretera, puerto)»

- **Цель:** говорить о дороге на машине, поезде и самолёте (aparcamiento, puerto, carretera, gasolina, gasolinera, velocidad, tranvía, rueda).
- **Длина:** 23 шага, около 11 минут. **Новая лексика:** el aparcamiento, el puerto, la carretera, la gasolina, la gasolinera, la velocidad, el tranvía, la rueda.
- **Интерактив:** выбор 3, ввод 8, пары 4; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el aparcamiento — парковка | — |
| 2 | W | новое слово: el puerto — порт | — |
| 3 | W | новое слово: la carretera — шоссе, автодорога | — |
| 4 | M: пары | Найдите пары по памяти: 3 пар (el aparcamiento — парковка…) | — |
| 5 | W | новое слово: la gasolina — бензин | — |
| 6 | W | новое слово: la gasolinera — заправка (АЗС) | — |
| 7 | W | новое слово: la velocidad — скорость | — |
| 8 | M: пары | Найдите пары по памяти: 3 пар (la gasolina — бензин…) | — |
| 9 | I: ввод | парковка → el aparcamiento | — |
| 10 | I: ввод | порт → el puerto | — |
| 11 | W | новое слово: el tranvía — трамвай | — |
| 12 | W | новое слово: la rueda — колесо | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (el tranvía — трамвай…) | — |
| 14 | I~: диктант | на слух «la gasolinera» → la gasolinera | — |
| 15 | C~: выбор на слух | на слух «Paramos en la gasolinera para poner gas…» → заправиться бензином | — |
| 16 | C~: выбор на слух | на слух «El aparcamiento del puerto está al lado…» → рядом с трамваем | — |
| 17 | C: выбор | Что значит «la velocidad»? → скорость | — |
| 18 | I: ввод | колесо → la rueda | — |
| 19 | M: пары | Соедините пары: 6 пар (el aparcamiento — парковка…) | — |
| 20 | I: ввод | бензин → la gasolina | — |
| 21 | I: ввод | скорость → la velocidad | — |
| 22 | I: ввод | шоссе → la carretera | — |
| 23 | I: ввод | трамвай → el tranvía | — |

Сигнатура: `W×3 M W×3 M I×2 W×2 M I~ C~×2 C I M I×4`

## Урок `de_viaje/escucha_vocab_alojamiento` — «На слух · Бронируем ночлег»

- **Цель:** понять реплики на тему «Бронируем ночлег».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 5, ввод 3; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: costa — побережье. | — |
| 2 | C~: выбор на слух | на слух «Buscamos un hostal en el centro.» → Мы нашли недорогую гостиницу в центре. | — |
| 3 | I~: диктант | на слух «En el Camino dormimos en un albergue.» → dormimos | — |
| 4 | C~: выбор на слух | на слух «Buscamos alojamiento barato cerca de la…» → alojamiento | — |
| 5 | C~: выбор на слух | на слух «En verano vamos a un camping en la cost…» → Летом мы ездим в кемпинг на побережье. | — |
| 6 | I~: диктант | на слух «Compramos los billetes en una agencia d…» → agencia | — |
| 7 | C~: выбор на слух | на слух «Necesito un visado para viajar a ese pa…» → visado | — |
| 8 | C~: выбор на слух | на слух «Saqué los billetes en la taquilla de la…» → Я купил билеты в кассе на вокзале. | — |
| 9 | I~: диктант | на слух «¿Tiene una habitación doble disponible?» → habitación | — |

Сигнатура: `T(tip+tip) C~ I~ C~×2 I~ C~×2 I~`

## Урок `de_viaje/repaso_una_vida_6` — «Вспоминаем · последний · успех»

- **Цель:** использовать знакомые слова темы «Una vida — рассказ о жизни».
- **Длина:** 6 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 1, ввод 5; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «En 2019 fui a España por primera vez.» → В 2019 году я впервые съездил в Испанию. | — |
| 2 | I: ввод | Когда это было в последний раз? ¿Cuándo fue la ___ vez? → última | — |
| 3 | I: ввод | В 2019 году я впервые съездил в Испанию. En 2019 fui a Espa… → por primera vez | — |
| 4 | I: ввод | У меня есть новость. Tengo una ___. → noticia | — |
| 5 | I: ввод | Мадрид — столица Испании. Madrid es ___ de España. → la capital | — |
| 6 | I: ввод | Ресторан имел большой успех. El restaurante tuvo mucho ___. → éxito | — |

Сигнатура: `C~ I×5`

## Урок `de_viaje/escucha_vocab_carretera` — «На слух · Путь к морю»

- **Цель:** понять реплики на тему «Путь к морю».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 5, ввод 3; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: gratuito — бесплатный, suficiente — достаточный, Para… | — |
| 2 | C~: выбор на слух | на слух «El hotel tiene aparcamiento gratuito.» → У отеля есть бесплатная парковка. | — |
| 3 | I~: диктант | на слух «El barco sale del puerto a las nueve.» → puerto | — |
| 4 | C~: выбор на слух | на слух «Conducimos por una carretera muy bonita.» → bonita | — |
| 5 | C~: выбор на слух | на слух «No tenemos suficiente gasolina.» → У нас недостаточно бензина. | — |
| 6 | I~: диктант | на слух «Paramos en una gasolinera cerca de la c…» → gasolinera | — |
| 7 | C~: выбор на слух | на слух «En esta carretera la velocidad es baja.» → velocidad | — |
| 8 | C~: выбор на слух | на слух «En Lisboa cogimos un tranvía antiguo.» → В Лиссабоне мы сели на старинный трамва… | — |
| 9 | I~: диктант | на слух «Se rompió una rueda de la bici.» → rompió | — |

Сигнатура: `T(tip+tip) C~ I~ C~×2 I~ C~×2 I~`

## Урок `de_viaje/uso_hoy_y_ayer_vocab_casa_a2` — «Показываем жильё»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 8; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Мы снимаем отдельный дом возле моря. Alquilamos un ___ cerc… → chalet | — |
| 2 | I: ввод | Ванная находится в конце коридора. El baño está al final de… → pasillo | — |
| 3 | I: ввод | Trabajo desde mi ___. (кабинет) → despacho | — |
| 4 | I: ввод | Esperamos en la ___ de estar. (зал (la sala de estar — гост… → sala | — |
| 5 | I: ввод | Las llaves están en el ___. (письменный стол) → escritorio | — |
| 6 | I: ввод | Dejo el libro en la ___. (прикроватная тумбочка) → mesita de noche | — |
| 7 | I: ввод | Quitamos la ___ para limpiar el suelo. (ковёр) → alfombra | — |
| 8 | I: ввод | Para dormir necesito otra ___. (подушка) → almohada | — |

Сигнатура: `I×8`

## Урок `de_viaje/vocab_naturaleza_a2` — «Природа в путешествии (bosque, lago, océano, cielo, arena, piedra)»

- **Цель:** описывать пейзажи и природу (naturaleza, arena, bosque, lago, océano, cielo, luna, piedra).
- **Длина:** 24 шага, около 12 минут. **Новая лексика:** la naturaleza, la arena, el bosque, el lago, el océano, el cielo, la luna, la piedra.
- **Интерактив:** выбор 3, ввод 9, пары 4; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: la naturaleza — природа | — |
| 2 | W | новое слово: la arena — песок | — |
| 3 | W | новое слово: el bosque — лес | — |
| 4 | M: пары | Найдите пары по памяти: 3 пар (la naturaleza — природа…) | — |
| 5 | W | новое слово: el lago — озеро | — |
| 6 | W | новое слово: el océano — океан | — |
| 7 | W | новое слово: el cielo — небо | — |
| 8 | M: пары | Найдите пары по памяти: 3 пар (el lago — озеро…) | — |
| 9 | I: ввод | лес → el bosque | — |
| 10 | I: ввод | природа → la naturaleza | — |
| 11 | W | новое слово: la luna — луна | — |
| 12 | W | новое слово: la piedra — камень | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (la luna — луна…) | — |
| 14 | I: ввод | озеро → el lago | — |
| 15 | I: ввод | песок → la arena | — |
| 16 | C~: выбор на слух | на слух «Caminamos por el bosque y llegamos a un…» → к прекрасному озеру | — |
| 17 | C~: выбор на слух | на слух «En el cielo azul se ve la luna.» → луну | — |
| 18 | C: выбор | Из чего построены дома в фразе «casas de piedra»? → из камня | — |
| 19 | I~: диктант | на слух «la luna» → la luna | — |
| 20 | M: пары | Соедините пары: 6 пар (la naturaleza — природа…) | — |
| 21 | I: ввод | небо → el cielo | — |
| 22 | I: ввод | луна → la luna | — |
| 23 | I: ввод | лес → el bosque | — |
| 24 | I: ввод | озеро → el lago | — |

Сигнатура: `W×3 M W×3 M I×2 W×2 M I×2 C~×2 C I~ M I×4`

## Урок `de_viaje/repaso_hoy_y_ayer_1` — «Вспоминаем · памятник · в последнее время»

- **Цель:** использовать знакомые слова темы «Hoy y ayer — сегодня и вчера».
- **Длина:** 5 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 1, ввод 4; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Últimamente he trabajado mucho.» → В последнее время я много работаю. | — |
| 2 | I: ввод | Альгамбра — очень известный памятник. La Alhambra es un ___… → monumento | — |
| 3 | I: ввод | Здесь много туристов. Hay muchos ___. → turistas | — |
| 4 | I: ввод | Сегодня у меня есть время погулять. Hoy ___ para pasear. → tengo tiempo | — |
| 5 | I: ввод | В последнее время я много работаю. ___ he trabajado mucho. → Últimamente | — |

Сигнатура: `C~ I×4`

## Урок `de_viaje/vocab_mundo_a2` — «Планета, стихии и места (tierra, fuego, hierba, planeta, continente)»

- **Цель:** расширить словарь географии и путешествий (tierra, fuego, hierba, planeta, continente, región, sitio, temporada).
- **Длина:** 24 шага, около 12 минут. **Новая лексика:** la tierra, el fuego, la hierba, el planeta, el continente, la región, el sitio, la temporada.
- **Интерактив:** выбор 3, ввод 9, пары 4; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: la tierra — земля | — |
| 2 | W | новое слово: el fuego — огонь | — |
| 3 | W | новое слово: la hierba — трава | — |
| 4 | M: пары | Найдите пары по памяти: 3 пар (la tierra — земля…) | — |
| 5 | W | новое слово: el planeta — планета | — |
| 6 | W | новое слово: el continente — континент | — |
| 7 | W | новое слово: la región — регион, область | — |
| 8 | M: пары | Найдите пары по памяти: 3 пар (el planeta — планета…) | — |
| 9 | I~: диктант | на слух «el fuego» → el fuego | — |
| 10 | I: ввод | земля → la tierra | — |
| 11 | W | новое слово: el sitio — место | — |
| 12 | W | новое слово: la temporada — сезон (туристический / сериала) | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (el sitio — место…) | — |
| 14 | I: ввод | регион, область → la región | — |
| 15 | I: ввод | трава → la hierba | — |
| 16 | C~: выбор на слух | на слух «Andalucía es una región preciosa, pero …» → об Андалусии в высокий сезон | — |
| 17 | C~: выбор на слух | на слух «Nos sentamos en la hierba en un sitio m…» → на траву в очень тихом месте | — |
| 18 | C: выбор | Какого рода слово «el planeta»? → мужского (el planeta) | — |
| 19 | I: ввод | место → el sitio | — |
| 20 | M: пары | Соедините пары: 6 пар (la tierra — земля…) | — |
| 21 | I: ввод | регион → la región | — |
| 22 | I: ввод | сезон → la temporada | — |
| 23 | I: ввод | место → el sitio | — |
| 24 | I: ввод | планета → el planeta | — |

Сигнатура: `W×3 M W×3 M I~ I W×2 M I×2 C~×2 C I M I×4`

## Урок `de_viaje/escucha_vocab_naturaleza_a2` — «На слух · Прогулка за городом»

- **Цель:** понять реплики на тему «Прогулка за городом».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 5, ввод 3; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: disfrutar — получать удовольствие, fina — тонкая, cru… | — |
| 2 | C~: выбор на слух | на слух «Me encanta viajar y disfrutar de la nat…» → Я обожаю путешествовать и наслаждаться … | — |
| 3 | I~: диктант | на слух «La arena de esta playa es muy fina.» → arena | — |
| 4 | C~: выбор на слух | на слух «Caminamos por un bosque verde.» → bosque | — |
| 5 | C~: выбор на слух | на слух «En Suiza vimos un lago precioso.» → В Швейцарии мы видели прекрасное озеро. | — |
| 6 | I~: диктант | на слух «El barco cruzó el océano Atlántico.» → océano | — |
| 7 | C~: выбор на слух | на слух «El cielo está azul, no hay nubes.» → cielo | — |
| 8 | C~: выбор на слух | на слух «Anoche vimos la luna llena.» → Вчера вечером мы видели полную луну. | — |
| 9 | I~: диктант | на слух «Es un pueblo antiguo con casas de piedr…» → antiguo | — |

Сигнатура: `T(tip+tip) C~ I~ C~×2 I~ C~×2 I~`

## Урок `de_viaje/escucha_vocab_mundo_a2` — «На слух · В походе»

- **Цель:** понять реплики на тему «В походе».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 5, ввод 3; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: cuidar — заботиться. | — |
| 2 | C~: выбор на слух | на слух «La Tierra es un planeta azul.» → Земля — голубая планета. | — |
| 3 | I~: диктант | на слух «Hicimos fuego en el camping.» → camping | — |
| 4 | C~: выбор на слух | на слух «Nos sentamos en la hierba del parque.» → sentamos | — |
| 5 | C~: выбор на слух | на слух «Tenemos que cuidar nuestro planeta.» → Мы должны беречь нашу планету. | — |
| 6 | I~: диктант | на слух «Europa y América son dos continentes.» → continentes | — |
| 7 | C~: выбор на слух | на слух «Andalucía es una región del sur de Espa…» → región | — |
| 8 | C~: выбор на слух | на слух «Conozco un sitio estupendo para comer.» → Я знаю замечательное место, где поесть. | — |
| 9 | I~: диктант | на слух «En temporada alta los hoteles son caros.» → temporada | — |

Сигнатура: `T(tip+tip) C~ I~ C~×2 I~ C~×2 I~`

## Урок `de_viaje/repaso_hoy_y_ayer_3` — «Вспоминаем · остров · прекрасный»

- **Цель:** использовать знакомые слова темы «Hoy y ayer — сегодня и вчера».
- **Длина:** 5 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 5; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Майорка — это остров. Mallorca es una ___. → isla | — |
| 2 | I: ввод | Я был там несколько раз. He estado allí ___ veces. → varias | — |
| 3 | I: ввод | Мы посмотрели потрясающее представление. Vimos un ___ incre… → espectáculo | — |
| 4 | I: ввод | Я обожаю фламенко. Me encanta ___. → el flamenco | — |
| 5 | I: ввод | Севилья — прекрасный город. Sevilla es una ciudad ___. → preciosa | — |

Сигнатура: `I×5`

## Урок `de_viaje/uso_hoy_y_ayer_drill_hoy_ayer` — «Осмотр комнаты»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 6 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 6; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Hay que ___ la botella con agua. (наполнять) → llenar | — |
| 2 | I: ввод | Me peino con el ___. (щётка (el cepillo de dientes — зубная… → cepillo | — |
| 3 | I: ввод | Mi gato está ___ en el sillón. (лежащий, лёжа) → tumbado | — |
| 4 | I: ввод | El vaso está ___. (пустой) → vacío | — |
| 5 | I: ввод | Quita el ___ de la mesa. (пыль (limpiar el polvo — вытирать… → polvo | — |
| 6 | I: ввод | Hay que ___ la lavadora. (чинить, ремонтировать) → reparar | — |

Сигнатура: `I×6`

## Урок `de_viaje/drill_viaje` — «Тренажёр: глаголы пути, фото и местоимения lo / la»

- **Цель:** закрепить глаголы дороги (volar, parar, tardar, acompañar), фотоаппарат, туристическую лексику и прямые местоимения lo/la/los/las.
- **Длина:** 27 шагов, около 11 минут. **Новая лексика:** volar, parar, tardar, acompañar, la cámara fotográfica, turístico/a, alrededor, las afueras.
- **Интерактив:** выбор 4, ввод 8, сборка 1, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: volar — летать | — |
| 2 | W | новое слово: parar — останавливаться | — |
| 3 | M: пары | Найдите пары по памяти: 2 пар (volar — летать…) | — |
| 4 | W | новое слово: tardar — тратить время (tardar en), задерживаться | — |
| 5 | W | новое слово: acompañar — сопровождать, провожать | — |
| 6 | M: пары | Найдите пары по памяти: 3 пар (tardar — тратить время (tardar en……) | — |
| 7 | I: ввод | останавливаться → parar | — |
| 8 | I: ввод | летать → volar | — |
| 9 | T: tip | «Сколько времени занимает дорога?» — ¿Cuánto tarda en llegar? El tren tarda dos horas en … | — |
| 10 | W | новое слово: la cámara fotográfica — фотоаппарат | — |
| 11 | W | новое слово: turístico/a — туристический | — |
| 12 | M: пары | Найдите пары по памяти: 3 пар (la cámara fotográfica — фотоаппарат…) | — |
| 13 | I~: диктант | на слух «tardar» → tardar | — |
| 14 | I: ввод | сопровождать, провожать → acompañar | — |
| 15 | W | новое слово: alrededor — вокруг | — |
| 16 | W | новое слово: las afueras — пригород, окраина (afuera — снаружи) | — |
| 17 | M: пары | Найдите пары по памяти: 3 пар (alrededor — вокруг…) | — |
| 18 | C: выбор |  → turístico/a | — |
| 19 | C~: выбор на слух | на слух «— ¿Llevas la cámara fotográfica? — Sí, …» → в рюкзаке | — |
| 20 | C~: выбор на слух | на слух «El tren tarda una hora y para en las af…» → едет час и останавливается на окраине | — |
| 21 | C: выбор | — ¿Has sacado los billetes? — Sí, ya ___ he sacado. → los | — |
| 22 | I: ввод | Hay muchos bosques ___ del lago.Вокруг озера много лесов. → alrededor | — |
| 23 | M: пары | Соедините пары: 6 пар (volar — летать…) | — |
| 24 | I: ввод | туристический → turístico | — |
| 25 | I: ввод | фотоаппарат → la cámara fotográfica | — |
| 26 | I: ввод | Пойдёшь со мной на вокзал? → ¿Me acompañas a la estación? | — |
| 27 | B: сборка | El avión tarda dos horas en llegar. | — |

Сигнатура: `W×2 M W×2 M I×2 T(tip) W×2 M I~ I W×2 M V C~×2 C I M I×3 B`

## Урок `de_viaje/escucha_drill_viaje` — «На слух · Советы путешественнику»

- **Цель:** понять реплики на тему «Советы путешественнику».
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 5, ввод 3; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Volamos de Madrid a Sevilla en una hora.» → Мы долетели из Мадрида в Севилью за час. | — |
| 2 | I~: диктант | на слух «El tren para en Córdoba diez minutos.» → minutos | — |
| 3 | C~: выбор на слух | на слух «El autobús tarda media hora en llegar.» → autobús | — |
| 4 | C~: выбор на слух | на слух «¿Me acompañas a la estación?» → Проводишь меня на вокзал? | — |
| 5 | I~: диктант | на слух «Llevé mi cámara fotográfica y saqué muc…» → fotográfica | — |
| 6 | C~: выбор на слух | на слух «Es una ciudad muy turística.» → turística | — |
| 7 | C~: выбор на слух | на слух «Hay muchos bosques alrededor del lago.» → Вокруг озера много лесов. | — |
| 8 | I~: диктант | на слух «El camping está en las afueras.» → camping | — |

Сигнатура: `C~ I~ C~×2 I~ C~×2 I~`

## Урок `de_viaje/quiz` — «Тест: De viaje»

- **Цель:** проверить цели темы — билет, расписание, гостиница, природа, lo / la, предлоги.
- **Длина:** 17 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 7, ввод 8, сборка 1; на слух и с голосом собеседника — 4. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + cando | Это тест по теме «De viaje». | — |
| 2 | I~: диктант | на слух «El tren sale del andén cinco.» → El tren sale del andén cinco | — |
| 3 | C~: выбор на слух | на слух «El vuelo con destino a Madrid tiene dos…» → Рейс в Мадрид задерживается на два часа. | — |
| 4 | C~: выбор на слух | на слух «Tengo una reserva a nombre de Ana López.» → У меня бронь на имя Аны Лопес. | — |
| 5 | C~: выбор на слух | на слух «El hostal está en las afueras y tiene a…» → на окраине, есть свободная парковка | — |
| 6 | I: ввод | — ¿Tienes los billetes? — Sí, ___ tengo. → los | — |
| 7 | I: ввод | — ¿Has visto mi maleta? — No, no ___ he visto. → la | — |
| 8 | I: ввод | Salimos ___ Madrid a las ocho. → de | — |
| 9 | I: ввод | El tren pasa ___ Córdoba. → por | — |
| 10 | I: ввод | El tren tarda dos horas ___ llegar. → en | — |
| 11 | I: ввод | Душ не работает. → La ducha no funciona | — |
| 12 | I: ввод | Я уезжаю завтра. → Me voy mañana | — |
| 13 | B: сборка | Un billete de ida y vuelta para Sevilla. | — |
| 14 | Q: тест | Viajamos ___ tren. → en | — |
| 15 | Q: тест | El vuelo está ___: hoy no sale. → cancelado | — |
| 16 | Q: тест | — ¿El desayuno está incluido? — No, ___ ocho euros. → cuesta | — |
| 17 | Q: тест | Где покупают билеты на вокзале? → en la taquilla | — |

Сигнатура: `T(text+cando) I~ C~×3 I×7 B Q×4`
