# Тема 28 «De viaje — в поездке» · A2 — карта экранов

Цели темы: купить билет на поезд и понять расписание; понять объявление на вокзале и в аэропорту; заселиться в гостиницу и решить небольшую проблему; не повторять слово: lo, la, los, las.

Карта собрана из сценария уроков (`node tools/site_map_gen.cjs --unit 28 --write`): для A2 порядок шагов
проектируется в `docs/a2_c2_curriculum_map.md` (первая тема — в `docs/a2_pilot_blueprint.md`), карта фиксирует результат.
Обозначения — `docs/site_slide_maps/README.md`.

## Урок `de_viaje/estacion` — «Un billete para Sevilla»

- **Цель:** купить билет на поезд и понять расписание.
- **Длина:** 25 шагов, около 10 минут. **Новая лексика:** el billete, de ida y vuelta, el andén, el horario, la salida, la llegada, el minuto, ¡Buen viaje!.
- **Интерактив:** выбор 11, ввод 2, сборка 1, пары 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Ирина покупает билет на вокзале в Мадриде. Послушайте разговор два раза: текста пока нет. | — |
| 2 | C: выбор | ¿Adónde va Irina? → A Sevilla. | `taquilla` |
| 3 | C: выбор | ¿Cuándo viaja? → Mañana por la mañana. | `taquilla` |
| 4 | W | новое слово: el billete — билет (на транспорт) | — |
| 5 | W | новое слово: de ida y vuelta — туда и обратно | — |
| 6 | W | новое слово: el andén — платформа, перрон | — |
| 7 | W | новое слово: ¡Buen viaje! — счастливого пути! | — |
| 8 | C: выбор | ¿A qué hora sale su tren? → A las diez. | `taquilla` |
| 9 | C: выбор | ¿Qué billete compra? → De ida y vuelta. | `taquilla` |
| 10 | C: выбор | ¿Cuánto cuesta el billete? → Setenta y cuatro euros. | `taquilla` |
| 11 | C: выбор | ¿De qué andén sale el tren? → Del cinco. | `taquilla` |
| 12 | W | новое слово: el horario — расписание | — |
| 13 | W | новое слово: la salida — отправление; выход | — |
| 14 | W | новое слово: la llegada — прибытие | — |
| 15 | W | новое слово: el minuto — минута | — |
| 16 | M: пары | Соедините пары: 6 пар (la salida — отправление…) | — |
| 17 | T: text + table | Вот расписание утренних поездов из Мадрида. | — |
| 18 | C: выбор | ¿A qué hora llega a Sevilla el tren de las diez? → 12:35 | — |
| 19 | C: выбор | ¿De qué andén sale el tren para Valencia? → Del siete. | — |
| 20 | C: выбор | Son las nueve y media. ¿Qué tren sale en diez minutos? → El de Barcelona. | — |
| 21 | I~: диктант | на слух «Un billete de ida y vuelta, por favor.» → Un billete de ida y vuelta, por favor | — |
| 22 | C: выбор | Вам нужен билет только туда. → De ida, por favor. | — |
| 23 | C: выбор | Поблагодарите. → Muchas gracias. | — |
| 24 | B: сборка | ¿De qué andén sale el tren para Sevilla? | — |
| 25 | I: ввод | Во сколько отправляется поезд на Валенсию? → ¿A qué hora sale el tren para Valencia? | — |

Сигнатура: `T(text+dialogue) C@taquilla×2 W×4 C@taquilla×4 W×4 M T(text+table) C×3 I~ C×2 B I`

## Урок `de_viaje/lo_la` — «Lo, la, los, las»

- **Цель:** заменить уже названную вещь коротким словом — lo tengo, no la encuentro.
- **Длина:** 25 шагов, около 10 минут. **Новая лексика:** la maleta, el pasaporte, encontrar, dejar, el bolso.
- **Интерактив:** выбор 7, ввод 8, сборка 2, группы 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 10 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Лусия и Пабло собираются в поездку. Какими короткими словами они заменяют вещи, чтобы не … | — |
| 2 | W | новое слово: la maleta — чемодан | — |
| 3 | W | новое слово: el pasaporte — паспорт | — |
| 4 | W | новое слово: encontrar — находить | — |
| 5 | W | новое слово: dejar — оставлять; давать на время | — |
| 6 | W | новое слово: el bolso — сумка | — |
| 7 | C: выбор | ¿Dónde están los billetes? → En la mochila. | `maletas` |
| 8 | C: выбор | ¿Dónde ha dejado Pablo el pasaporte? → En la mesa. | `maletas` |
| 9 | T: compare + more | Вместо названной вещи | — |
| 10 | S: группы | Каким словом заменить?: lo / la / los / las | — |
| 11 | I: ввод | — ¿Tienes la maleta? — Sí, ___ tengo. → la | — |
| 12 | I: ввод | — ¿Has comprado los billetes? — Sí, ___ he comprado. → los | — |
| 13 | I: ввод | — ¿Ves el andén? — No, no ___ veo. → lo | — |
| 14 | I: ввод | — ¿Dónde están las llaves? — No ___ encuentro. → las | — |
| 15 | I: ввод | — ¿Conoces a mis padres? — No, no ___ conozco. → los | — |
| 16 | I: ввод | — ¿Conoces a Carmen? — Sí, ___ conozco. → la | — |
| 17 | C: выбор | Какая фраза правильная? → No lo tengo. | — |
| 18 | C~: выбор на слух | на слух «No la encuentro.» → Я не могу её найти. | — |
| 19 | C: выбор | Вы видели его на диване. → Sí, lo he visto en el sofá. | — |
| 20 | B: сборка | No encuentro mi pasaporte. | — |
| 21 | B: сборка | ¿Dónde lo has dejado? | — |
| 22 | I: ввод | О билетах: «Я купил их вчера». → Los compré ayer | — |
| 23 | I: ввод | О чемодане (la maleta): «Я его не вижу». → No la veo | — |
| 24 | Q: тест | — ¿Tienes las llaves? — Sí, ___ tengo en el bolso. → las | — |
| 25 | Q: тест | — ¿Has dejado el pasaporte en el hotel? — No, ___ en la mal… → lo tengo | — |

Сигнатура: `T(text+dialogue) W×5 C@maletas×2 T(compare+more) S I×6 C C~ C B×2 I×2 Q×2`

## Урок `de_viaje/aeropuerto` — «En el aeropuerto»

- **Цель:** понять объявление о рейсе и зарегистрироваться на рейс.
- **Длина:** 25 шагов, около 11 минут. **Новая лексика:** el vuelo, el destino, el equipaje, facturar, la tarjeta de embarque, la puerta de embarque, el retraso, cancelado/a.
- **Интерактив:** выбор 11, ввод 2, пары 1; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el vuelo — рейс; полёт | — |
| 2 | W | новое слово: el destino — место назначения | — |
| 3 | W | новое слово: la puerta de embarque — выход на посадку | — |
| 4 | W | новое слово: el retraso — опоздание, задержка | — |
| 5 | W | новое слово: cancelado/a — отменённый | — |
| 6 | T: text + table | Табло вылетов в аэропорту Валенсии. | — |
| 7 | C: выбор | ¿De qué puerta sale el vuelo con destino a Madrid? → De la B12. | — |
| 8 | C: выбор | ¿Qué vuelo está cancelado? → El de Sevilla. | — |
| 9 | T: text + dialogue | А теперь объявления. Послушайте их два раза: текста нет. | — |
| 10 | C: выбор | ¿Cuánto retraso tiene el vuelo a Barcelona? → Una hora. | `avisos` |
| 11 | C: выбор | ¿Qué pasa con el vuelo a Sevilla? → Está cancelado. | `avisos` |
| 12 | C: выбор | Su vuelo sale a las 11:05 y tiene una hora de retraso. ¿A q… → A las doce y cinco. | `avisos` |
| 13 | W | новое слово: el equipaje — багаж | — |
| 14 | W | новое слово: facturar — сдавать в багаж; регистрировать | — |
| 15 | W | новое слово: la tarjeta de embarque — посадочный талон | — |
| 16 | T: dialogue | Регистрация на рейс | — |
| 17 | C: выбор | ¿Qué equipaje factura Irina? → Una maleta. | `mostrador` |
| 18 | C: выбор | ¿Tiene retraso su vuelo? → No, sale a su hora. | `mostrador` |
| 19 | M: пары | Соедините пары: 6 пар (el vuelo — рейс…) | — |
| 20 | C: выбор | У вас только сумка, сдавать нечего. → No, solo llevo un bolso. | — |
| 21 | C: выбор | Дайте паспорт. → Aquí lo tiene. | — |
| 22 | I: ввод | Я хочу сдать в багаж один чемодан. → Quiero facturar una maleta | — |
| 23 | I: ввод | Спросите: «Какой выход на посадку?» → ¿Cuál es la puerta de embarque? | — |
| 24 | Q: тест | El vuelo tiene dos horas de ___. → retraso | — |
| 25 | Q: тест | Что такое «la tarjeta de embarque»? → посадочный талон | — |

Сигнатура: `W×5 T(text+table) C×2 T(text+dialogue) C@avisos×3 W×3 T(dialogue) C@mostrador×2 M C×2 I×2 Q×2`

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
- **Длина:** 25 шагов, около 10 минут. **Новая лексика:** irse, pasar por, el avión, directo/a.
- **Интерактив:** выбор 8, ввод 8, сборка 2, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 11 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: compare | Ехать или уезжать? | — |
| 2 | W | новое слово: irse — уходить, уезжать | — |
| 3 | C: выбор | Es muy tarde. ¡___! → Me voy | — |
| 4 | C: выбор | Este verano ___ a Italia. → voy | — |
| 5 | C: выбор | — ¿Dónde está Carlos? — ___ hace una hora. → Se fue | — |
| 6 | C~: выбор на слух | на слух «¿Ya te vas?» → Ты уже уходишь? | — |
| 7 | T: table | Предлоги пути | — |
| 8 | W | новое слово: pasar por — проезжать через; заходить | — |
| 9 | W | новое слово: directo/a — прямой | — |
| 10 | W | новое слово: el avión — самолёт | — |
| 11 | I: ввод | Mañana voy ___ Sevilla. → a | — |
| 12 | I: ввод | Salgo ___ Madrid a las diez. → de | — |
| 13 | I: ввод | Siempre viajo ___ tren. → en | — |
| 14 | I: ввод | El tren no es directo: pasa ___ Córdoba. → por | — |
| 15 | I: ввод | ¿A qué hora sale el tren ___ Valencia? → para | — |
| 16 | I: ввод | Ahora estamos ___ el aeropuerto. → en | — |
| 17 | C~: выбор на слух | на слух «Se fueron ayer por la mañana.» → Они уехали вчера утром. | — |
| 18 | C: выбор | ¿El vuelo es directo? — No, ___ Madrid. → pasa por | — |
| 19 | B: сборка | Mañana me voy a Sevilla en tren. | — |
| 20 | B: сборка | Este vuelo no pasa por Madrid: es directo. | — |
| 21 | I: ввод | Я уезжаю завтра. → Me voy mañana | — |
| 22 | I: ввод | Мы едем в Валенсию на машине. → Vamos a Valencia en coche | — |
| 23 | O: письмо по признакам | ¿Cómo vas al trabajo o a clase? Напишите две фразы: на чём …; образец: Voy al trabajo en metro. Salgo de casa … | — |
| 24 | Q: тест | Viajamos ___ avión. → en | — |
| 25 | Q: тест | — ¿Te quedas? — No, ___: mañana trabajo. → me voy | — |

Сигнатура: `T(compare) W C×3 C~ T(table) W×3 I×6 C~ C B×2 I×2 O Q×2`

## Урок `de_viaje/hotel` — «En el hotel»

- **Цель:** заселиться в гостиницу и сказать, что что-то не работает.
- **Длина:** 29 шагов, около 13 минут. **Новая лексика:** la reserva, a nombre de, individual / doble, incluido/a, la planta, el ascensor, funcionar, cambiar.
- **Интерактив:** выбор 11, ввод 2, сборка 2, пары 2; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Ирина приехала в Севилью и заселяется в гостиницу. | — |
| 2 | W | новое слово: la reserva — бронь, бронирование | — |
| 3 | W | новое слово: a nombre de — на имя | — |
| 4 | W | новое слово: individual / doble — одноместный / двухместный | — |
| 5 | M: пары | Проверьте первую группу слов: 3 пар (la reserva — бронь, бронирование…) | — |
| 6 | W | новое слово: incluido/a — включённый (в цену) | — |
| 7 | W | новое слово: la planta — этаж | — |
| 8 | W | новое слово: el ascensor — лифт | — |
| 9 | C: выбор | ¿Para cuántas noches es la reserva? → Para dos noches. | `recepcion` |
| 10 | C: выбор | ¿Dónde es el desayuno? → En la planta baja. | `recepcion` |
| 11 | C: выбор | ¿Qué número tiene la habitación? → 305 | `recepcion` |
| 12 | C: выбор | ¿Qué le piden a Irina? → El pasaporte. | `recepcion` |
| 13 | T: note | Этажи считают порядковыми словами: la primera planta, la segunda, la tercera, la cuarta, … | — |
| 14 | C: выбор | У вас бронь на имя Олега Коваля. → Sí, a nombre de Oleg Koval. | — |
| 15 | C~: выбор на слух | на слух «Su habitación está en la segunda planta.» → Ваш номер на втором этаже. | — |
| 16 | C: выбор | Вас двое. Какой номер вы попросите? → Una habitación doble. | — |
| 17 | T: text | Через час Ирина снова у стойки. | — |
| 18 | T: dialogue | Проблема | — |
| 19 | W | новое слово: funcionar — работать (о технике) | — |
| 20 | W | новое слово: cambiar — менять | — |
| 21 | C: выбор | ¿Qué problema tiene Irina? → La ducha no funciona. | `problema` |
| 22 | C: выбор | ¿Qué habitación tiene ahora? → La 207. | `problema` |
| 23 | M: пары | Соедините пары: 6 пар (la reserva — бронь…) | — |
| 24 | B: сборка | Tengo una reserva a nombre de Ana López. | — |
| 25 | B: сборка | ¿El desayuno está incluido? | — |
| 26 | I: ввод | Телевизор не работает. → La tele no funciona | — |
| 27 | I: ввод | Спросите: «Можно поменять номер?» → ¿Puedo cambiar de habitación? | — |
| 28 | Q: тест | Tengo una reserva ___ Carlos Ruiz. → a nombre de | — |
| 29 | Q: тест | El ascensor no ___: tenemos que subir a pie. → funciona | — |

Сигнатура: `T(text+dialogue) W×3 M W×3 C@recepcion×4 T(note) C C~ C T(text) T(dialogue) W×2 C@problema×2 M B×2 I×2 Q×2`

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
- **Длина:** 21 шаг, около 13 минут. **Новая лексика:** limpio/a, sucio/a, el ruido, amable, recomendar, el/la recepcionista, la opinión.
- **Интерактив:** выбор 8, ввод 2, пары 1, группы 1, письмо 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: limpio/a — чистый | — |
| 2 | W | новое слово: sucio/a — грязный | — |
| 3 | W | новое слово: el ruido — шум | — |
| 4 | W | новое слово: amable — любезный, приветливый | — |
| 5 | M: пары | Соедините пары: 4 пар (limpio — чистый…) | — |
| 6 | W | новое слово: recomendar — советовать, рекомендовать | — |
| 7 | W | новое слово: el/la recepcionista — администратор гостиницы | — |
| 8 | W | новое слово: la opinión — мнение; отзыв | — |
| 9 | C: выбор | — ¿Conoces un buen hotel en Sevilla? — Sí, te ___ el Hotel … → recomiendo | — |
| 10 | C: выбор | He leído muchas ___ de este hotel: a todos les gusta. → opiniones | — |
| 11 | T: text + reading | Перед поездкой Ирина читает отзывы о двух гостиницах Севильи. | — |
| 12 | S: группы | О какой гостинице это сказано?: Hotel Sol / Hotel Luna | `opiniones` |
| 13 | C: выбор | ¿Cuántas noches estuvo Olga en el hotel? → Tres. | `opiniones` |
| 14 | C: выбор | ¿Qué hizo la recepcionista del Hotel Sol? → Recomendó un restaurante. | `opiniones` |
| 15 | C: выбор | ¿Por qué Tom no pudo dormir? → Porque hubo mucho ruido en la calle. | `opiniones` |
| 16 | C: выбор | ¿Quién recomienda su hotel? → Olga. | `opiniones` |
| 17 | I: ввод | ¿Cuánto cuesta el desayuno en el Hotel Luna? → Ocho euros | `opiniones` |
| 18 | I: ввод | Как Ольга пишет «Рекомендую (эту гостиницу)!»? → Lo recomiendo | `opiniones` |
| 19 | C~: выбор на слух | на слух «La habitación es pequeña, pero muy limp…» → Номер маленький, но очень чистый. | — |
| 20 | C: выбор | El baño está muy ___: quiero cambiar de habitación. → sucio | — |
| 21 | O: письмо по признакам | Напишите отзыв о гостинице или квартире, где вы останавлива…; образец: Estuve dos noches en el Hotel Sol de Se… | — |

Сигнатура: `W×4 M W×3 C×2 T(text+reading) S C@opiniones×4 I@opiniones×2 C~ C O`

## Урок `de_viaje/mision` — «Билет и заселение»

- **Цель:** купить билет на вокзале и заселиться в гостиницу.
- **Длина:** 19 шагов, около 13 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 4, ввод 8, сборка 1, письмо 1; на слух и с голосом собеседника — 11. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 10 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Ayer vi una película. → Esta semana ___ dos películas. → he visto | — |
| 2 | I~: диктант | на слух «Todavía no he visto la catedral.» → Todavía no he visto la catedral | — |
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
- **Длина:** 16 шагов, около 6 минут. **Новая лексика:** el hostal, el albergue, el alojamiento, el camping, la agencia, el visado, la taquilla, disponible.
- **Интерактив:** выбор 3, ввод 3, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el hostal — недорогая гостиница, хостал | — |
| 2 | W | новое слово: el albergue — хостел, турбаза | — |
| 3 | W | новое слово: el alojamiento — жильё, размещение | — |
| 4 | W | новое слово: el camping — кемпинг | — |
| 5 | T: tip | Купить билеты на поезд, в музей или театр в Испании часто говорят с глаголом sacar: sacar… | — |
| 6 | W | новое слово: la agencia — агентство | — |
| 7 | W | новое слово: el visado — виза | — |
| 8 | W | новое слово: la taquilla — билетная касса | — |
| 9 | W | новое слово: disponible — доступный, свободный | — |
| 10 | C~: выбор на слух | на слух «Buscamos alojamiento disponible en un h…» → свободное жильё в хостале или кемпинге | — |
| 11 | C~: выбор на слух | на слух «Saqué los billetes en la taquilla porqu…» → в билетной кассе | — |
| 12 | C: выбор | Что нужно для въезда в некоторые страны? → el visado | — |
| 13 | M: пары | Соедините пары: 6 пар (el hostal — недорогая гостиница…) | — |
| 14 | I: ввод | кемпинг → el camping | — |
| 15 | I: ввод | доступный, свободный → disponible | — |
| 16 | I: ввод | виза → el visado | — |

Сигнатура: `W×4 T(tip) W×4 C~×2 C M I×3`

## Урок `de_viaje/vocab_carretera` — «В дороге: шоссе, транспорт и дорога (carretera, puerto)»

- **Цель:** говорить о дороге на машине, поезде и самолёте (aparcamiento, puerto, carretera, gasolina, gasolinera, velocidad, tranvía, rueda).
- **Длина:** 16 шагов, около 6 минут. **Новая лексика:** el aparcamiento, el puerto, la carretera, la gasolina, la gasolinera, la velocidad, el tranvía, la rueda.
- **Интерактив:** выбор 3, ввод 4, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el aparcamiento — парковка | — |
| 2 | W | новое слово: el puerto — порт | — |
| 3 | W | новое слово: la carretera — шоссе, автодорога | — |
| 4 | W | новое слово: la gasolina — бензин | — |
| 5 | W | новое слово: la gasolinera — заправка (АЗС) | — |
| 6 | W | новое слово: la velocidad — скорость | — |
| 7 | W | новое слово: el tranvía — трамвай | — |
| 8 | W | новое слово: la rueda — колесо | — |
| 9 | C~: выбор на слух | на слух «Paramos en la gasolinera para poner gas…» → заправиться бензином | — |
| 10 | C~: выбор на слух | на слух «El aparcamiento del puerto está al lado…» → рядом с трамваем | — |
| 11 | C: выбор | Что значит «la velocidad»? → скорость | — |
| 12 | M: пары | Соедините пары: 6 пар (el aparcamiento — парковка…) | — |
| 13 | I: ввод | бензин → la gasolina | — |
| 14 | I: ввод | скорость → la velocidad | — |
| 15 | I: ввод | шоссе → la carretera | — |
| 16 | I: ввод | трамвай → el tranvía | — |

Сигнатура: `W×8 C~×2 C M I×4`

## Урок `de_viaje/escucha_vocab_alojamiento` — «На слух · Бронируем ночлег»

- **Цель:** понять реплики на тему «Бронируем ночлег».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: costa — побережье. | — |
| 2 | C~: выбор на слух | на слух «Buscamos un hostal en el centro.» → Мы нашли недорогую гостиницу в центре. | — |
| 3 | C~: выбор на слух | на слух «En el Camino dormimos en un albergue.» → В походе мы ночевали в хостеле. | — |
| 4 | C~: выбор на слух | на слух «Buscamos alojamiento barato cerca de la…» → Мы ищем недорогое жильё рядом с пляжем. | — |
| 5 | C~: выбор на слух | на слух «En verano vamos a un camping en la cost…» → Летом мы ездим в кемпинг на побережье. | — |
| 6 | C~: выбор на слух | на слух «Compramos los billetes en una agencia d…» → Мы купили билеты в турагентстве. | — |
| 7 | C~: выбор на слух | на слух «Necesito un visado para viajar a ese pa…» → Мне нужна виза для поездки в эту страну. | — |
| 8 | C~: выбор на слух | на слух «Saqué los billetes en la taquilla de la…» → Я купил билеты в кассе на вокзале. | — |
| 9 | C~: выбор на слух | на слух «¿Tiene una habitación doble disponible?» → У вас есть свободный двухместный номер? | — |

Сигнатура: `T(tip+tip) C~×8`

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
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: gratuito — бесплатный, suficiente — достаточный, Para… | — |
| 2 | C~: выбор на слух | на слух «El hotel tiene aparcamiento gratuito.» → У отеля есть бесплатная парковка. | — |
| 3 | C~: выбор на слух | на слух «El barco sale del puerto a las nueve.» → Корабль выходит из порта в девять. | — |
| 4 | C~: выбор на слух | на слух «Conducimos por una carretera muy bonita.» → Мы едем по очень красивому шоссе. | — |
| 5 | C~: выбор на слух | на слух «No tenemos suficiente gasolina.» → У нас недостаточно бензина. | — |
| 6 | C~: выбор на слух | на слух «Paramos en una gasolinera cerca de la c…» → Мы остановились на заправке у шоссе. | — |
| 7 | C~: выбор на слух | на слух «En esta carretera la velocidad es baja.» → На этой дороге скорость невысокая. | — |
| 8 | C~: выбор на слух | на слух «En Lisboa cogimos un tranvía antiguo.» → В Лиссабоне мы сели на старинный трамва… | — |
| 9 | C~: выбор на слух | на слух «Se rompió una rueda de la bici.» → Сломалось колесо велосипеда. | — |

Сигнатура: `T(tip+tip) C~×8`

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
- **Длина:** 16 шагов, около 6 минут. **Новая лексика:** la naturaleza, la arena, el bosque, el lago, el océano, el cielo, la luna, la piedra.
- **Интерактив:** выбор 3, ввод 4, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: la naturaleza — природа | — |
| 2 | W | новое слово: la arena — песок | — |
| 3 | W | новое слово: el bosque — лес | — |
| 4 | W | новое слово: el lago — озеро | — |
| 5 | W | новое слово: el océano — океан | — |
| 6 | W | новое слово: el cielo — небо | — |
| 7 | W | новое слово: la luna — луна | — |
| 8 | W | новое слово: la piedra — камень | — |
| 9 | C~: выбор на слух | на слух «Caminamos por el bosque y llegamos a un…» → к прекрасному озеру | — |
| 10 | C~: выбор на слух | на слух «En el cielo azul se ve la luna.» → луну | — |
| 11 | C: выбор | Из чего построены дома в фразе «casas de piedra»? → из камня | — |
| 12 | M: пары | Соедините пары: 6 пар (la naturaleza — природа…) | — |
| 13 | I: ввод | небо → el cielo | — |
| 14 | I: ввод | луна → la luna | — |
| 15 | I: ввод | лес → el bosque | — |
| 16 | I: ввод | озеро → el lago | — |

Сигнатура: `W×8 C~×2 C M I×4`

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
- **Длина:** 16 шагов, около 6 минут. **Новая лексика:** la tierra, el fuego, la hierba, el planeta, el continente, la región, el sitio, la temporada.
- **Интерактив:** выбор 3, ввод 4, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: la tierra — земля | — |
| 2 | W | новое слово: el fuego — огонь | — |
| 3 | W | новое слово: la hierba — трава | — |
| 4 | W | новое слово: el planeta — планета | — |
| 5 | W | новое слово: el continente — континент | — |
| 6 | W | новое слово: la región — регион, область | — |
| 7 | W | новое слово: el sitio — место | — |
| 8 | W | новое слово: la temporada — сезон (туристический / сериала) | — |
| 9 | C~: выбор на слух | на слух «Andalucía es una región preciosa, pero …» → об Андалусии в высокий сезон | — |
| 10 | C~: выбор на слух | на слух «Nos sentamos en la hierba en un sitio m…» → на траву в очень тихом месте | — |
| 11 | C: выбор | Какого рода слово «el planeta»? → мужского (el planeta) | — |
| 12 | M: пары | Соедините пары: 6 пар (la tierra — земля…) | — |
| 13 | I: ввод | регион → la región | — |
| 14 | I: ввод | сезон → la temporada | — |
| 15 | I: ввод | место → el sitio | — |
| 16 | I: ввод | планета → el planeta | — |

Сигнатура: `W×8 C~×2 C M I×4`

## Урок `de_viaje/escucha_vocab_naturaleza_a2` — «На слух · Прогулка за городом»

- **Цель:** понять реплики на тему «Прогулка за городом».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: disfrutar — получать удовольствие, fina — тонкая, cru… | — |
| 2 | C~: выбор на слух | на слух «Me encanta viajar y disfrutar de la nat…» → Я обожаю путешествовать и наслаждаться … | — |
| 3 | C~: выбор на слух | на слух «La arena de esta playa es muy fina.» → Песок на этом пляже очень мелкий. | — |
| 4 | C~: выбор на слух | на слух «Caminamos por un bosque verde.» → Мы гуляли по зелёному лесу. | — |
| 5 | C~: выбор на слух | на слух «En Suiza vimos un lago precioso.» → В Швейцарии мы видели прекрасное озеро. | — |
| 6 | C~: выбор на слух | на слух «El barco cruzó el océano Atlántico.» → Корабль пересёк Атлантический океан. | — |
| 7 | C~: выбор на слух | на слух «El cielo está azul, no hay nubes.» → Небо голубое, облаков нет. | — |
| 8 | C~: выбор на слух | на слух «Anoche vimos la luna llena.» → Вчера вечером мы видели полную луну. | — |
| 9 | C~: выбор на слух | на слух «Es un pueblo antiguo con casas de piedr…» → Это старинный городок с каменными домам… | — |

Сигнатура: `T(tip+tip) C~×8`

## Урок `de_viaje/escucha_vocab_mundo_a2` — «На слух · В походе»

- **Цель:** понять реплики на тему «В походе».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: cuidar — заботиться. | — |
| 2 | C~: выбор на слух | на слух «La Tierra es un planeta azul.» → Земля — голубая планета. | — |
| 3 | C~: выбор на слух | на слух «Hicimos fuego en el camping.» → Мы развели костёр в кемпинге. | — |
| 4 | C~: выбор на слух | на слух «Nos sentamos en la hierba del parque.» → Мы сели на траву в парке. | — |
| 5 | C~: выбор на слух | на слух «Tenemos que cuidar nuestro planeta.» → Мы должны беречь нашу планету. | — |
| 6 | C~: выбор на слух | на слух «Europa y América son dos continentes.» → Европа и Америка — два континента. | — |
| 7 | C~: выбор на слух | на слух «Andalucía es una región del sur de Espa…» → Андалусия — регион на юге Испании. | — |
| 8 | C~: выбор на слух | на слух «Conozco un sitio estupendo para comer.» → Я знаю замечательное место, где поесть. | — |
| 9 | C~: выбор на слух | на слух «En temporada alta los hoteles son caros.» → В высокий сезон отели дорогие. | — |

Сигнатура: `T(tip+tip) C~×8`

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
- **Длина:** 17 шагов, около 6 минут. **Новая лексика:** volar, parar, tardar, acompañar, la cámara fotográfica, turístico/a, alrededor, las afueras.
- **Интерактив:** выбор 3, ввод 3, сборка 1, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: volar — летать | — |
| 2 | W | новое слово: parar — останавливаться | — |
| 3 | W | новое слово: tardar — тратить время (tardar en), задерживаться | — |
| 4 | W | новое слово: acompañar — сопровождать, провожать | — |
| 5 | T: tip | «Сколько времени занимает дорога?» — ¿Cuánto tarda en llegar? El tren tarda dos horas en … | — |
| 6 | W | новое слово: la cámara fotográfica — фотоаппарат | — |
| 7 | W | новое слово: turístico/a — туристический | — |
| 8 | W | новое слово: alrededor — вокруг | — |
| 9 | W | новое слово: las afueras — пригород, окраина (afuera — снаружи) | — |
| 10 | C~: выбор на слух | на слух «— ¿Llevas la cámara fotográfica? — Sí, …» → в рюкзаке | — |
| 11 | C~: выбор на слух | на слух «El tren tarda una hora y para en las af…» → едет час и останавливается на окраине | — |
| 12 | C: выбор | — ¿Has sacado los billetes? — Sí, ya ___ he sacado. → los | — |
| 13 | M: пары | Соедините пары: 6 пар (volar — летать…) | — |
| 14 | I: ввод | туристический → turístico | — |
| 15 | I: ввод | фотоаппарат → la cámara fotográfica | — |
| 16 | I: ввод | Пойдёшь со мной на вокзал? → ¿Me acompañas a la estación? | — |
| 17 | B: сборка | El avión tarda dos horas en llegar. | — |

Сигнатура: `W×4 T(tip) W×4 C~×2 C M I×3 B`

## Урок `de_viaje/escucha_drill_viaje` — «На слух · Советы путешественнику»

- **Цель:** понять реплики на тему «Советы путешественнику».
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Volamos de Madrid a Sevilla en una hora.» → Мы долетели из Мадрида в Севилью за час. | — |
| 2 | C~: выбор на слух | на слух «El tren para en Córdoba diez minutos.» → Поезд останавливается в Кордове на деся… | — |
| 3 | C~: выбор на слух | на слух «El autobús tarda media hora en llegar.» → Автобус едет полчаса. | — |
| 4 | C~: выбор на слух | на слух «¿Me acompañas a la estación?» → Проводишь меня на вокзал? | — |
| 5 | C~: выбор на слух | на слух «Llevé mi cámara fotográfica y saqué muc…» → Я взял фотоаппарат и сделал много фотог… | — |
| 6 | C~: выбор на слух | на слух «Es una ciudad muy turística.» → Это очень туристический город. | — |
| 7 | C~: выбор на слух | на слух «Hay muchos bosques alrededor del lago.» → Вокруг озера много лесов. | — |
| 8 | C~: выбор на слух | на слух «El camping está en las afueras.» → Кемпинг находится на окраине. | — |

Сигнатура: `C~×8`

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
