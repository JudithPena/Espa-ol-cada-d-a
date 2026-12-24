# Тема 57 «Busco un abrigo que abrigue — рынок и магазины» · B1 — карта экранов

Цели темы: описать вещь, которую ищете; сказать, что подходящего ничего нет; разобраться в ткани, размере и способе оплаты; поторговаться, вернуть покупку и рассказать историю вещи.

Карта собрана из сценария уроков (`node tools/site_map_gen.cjs --unit 57 --write`): для A2 порядок шагов
проектируется в `docs/a2_c2_curriculum_map.md` (первая тема — в `docs/a2_pilot_blueprint.md`), карта фиксирует результат.
Обозначения — `docs/site_slide_maps/README.md`.

## Урок `busco_algo/mercadillo` — «¿Qué se le ofrece?»

- **Цель:** понять, что ищут Лусия и Том.
- **Длина:** 23 шага, около 10 минут. **Новая лексика:** la prenda, abrigar, anticuado/a, ¿qué se le ofrece?.
- **Интерактив:** выбор 7, ввод 6, сборка 1, пары 3; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 7 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Май, воскресенье, блошиный рынок. Лусия ищет платье на свадьбу, Том — костюм для собеседо… | — |
| 2 | C: выбор | ¿Qué tipo de vestido quiere Lucía? → Uno barato. | `puesto_ropa` |
| 3 | C: выбор | ¿De quién era el traje? → De un artista. | `puesto_ropa` |
| 4 | C: выбор | ¿Qué encuentra Tom en el bolsillo? → Un pájaro. | `puesto_ropa` |
| 5 | W | новое слово: la prenda — предмет одежды, вещь | — |
| 6 | W | новое слово: abrigar — греть (об одежде) | — |
| 7 | M: пары | Найдите пары по памяти: 2 пар (la prenda — предмет одежды, вещь…) | — |
| 8 | W | новое слово: anticuado/a — устаревший, старомодный | — |
| 9 | W | новое слово: ¿qué se le ofrece? — что вы желаете? | — |
| 10 | M: пары | Найдите пары по памяти: 3 пар (anticuado/a — устаревший, старомодный…) | — |
| 11 | I~: диктант | на слух «la prenda» → la prenda | — |
| 12 | I: ввод | греть (об одежде) → abrigar | — |
| 13 | M: пары | Соедините пары: 4 пар (la prenda — предмет одежды, вещь…) | — |
| 14 | T: text | Лусия говорит: Busco un vestido que sea barato. Платья ещё нет: она его только представля… | — |
| 15 | C: выбор | Busco un traje que abrigue. → Костюма ещё нет. | — |
| 16 | I: ввод | Buenos días, ___Добрый день, что вы желаете? → ¿qué se le ofrece? | — |
| 17 | C: выбор | Tengo un traje que abriga. → Костюм уже есть. | — |
| 18 | I: ввод | Я беру с собой только три вещи. Solo llevo tres ___. → prendas | — |
| 19 | I: ввод | Совсем не греет. No ___ nada. → abriga | — |
| 20 | I: ввод | Он человек старомодный. Es un hombre ___. → anticuado | — |
| 21 | B: сборка | Buenos días, ¿qué se le ofrece? | — |
| 22 | C~: выбор на слух | на слух «No abriga nada.» → Совсем не греет. | — |
| 23 | C~: выбор на слух | на слух «Es un hombre anticuado.» → Он человек старомодный. | — |

Сигнатура: `T(text+dialogue) C@puesto_ropa×3 W×2 M W×2 M I~ I M T(text) C I C I×3 B C~×2`

## Урок `busco_algo/busco_que` — «Busco un abrigo que abrigue»

- **Цель:** описать вещь, которой пока нет.
- **Длина:** 19 шагов, около 9 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 7, ввод 6, сборка 2, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: compare | Знаю и ищу | — |
| 2 | T: table + note | Чего-то нет или есть ли? | — |
| 3 | C: выбор | Busco un hotel que ___ cerca del mar. → esté | — |
| 4 | C: выбор | Este es el hotel que ___ cerca del mar. → está | — |
| 5 | C: выбор | Necesito a alguien que ___ conducir. → sepa | — |
| 6 | C: выбор | No hay nadie que lo ___. → entienda | — |
| 7 | C: выбор | No tengo nada que ___ bien con esta falda. → quede | — |
| 8 | I: ввод | Quiero un perro que no (comer) ___ mucho. → coma | — |
| 9 | I: ввод | Busco unos zapatos que no (ser) ___ caros. → sean | — |
| 10 | I: ввод | Aquí no hay nada que me (gustar) ___. → guste | — |
| 11 | I: ввод | Tengo un amigo que (vivir) ___ en Lisboa. → vive | — |
| 12 | T: text | Если выбор есть, продавец скажет: ¿Hay zumos? — Sí, los hay de pera y de manzana — «есть … | — |
| 13 | C~: выбор на слух | на слух «Busco una maleta que no pese.» → Мне нужен лёгкий чемодан. | — |
| 14 | C~: выбор на слух | на слух «Los hay de lana y de seda.» → Есть и шерстяные, и шёлковые. | — |
| 15 | B: сборка | No conozco a nadie que baile tan mal. | — |
| 16 | B: сборка | Busco un trabajo que me guste. | — |
| 17 | I: ввод | Я ищу пальто, которое было бы недорогим. → Busco un abrigo que no sea caro | — |
| 18 | I: ввод | Нет ничего, что мне нравится. → No hay nada que me guste | — |
| 19 | O: письмо по признакам | Напишите объявление: ищете соседа по квартире. Каким он дол…; образец: Busco a alguien que no fume, que sepa c… | — |

Сигнатура: `T(compare) T(table+note) C×5 I×4 T(text) C~×2 B×2 I×2 O`

## Урок `busco_algo/vocab_ropa` — «De la bata a los pantis»

- **Цель:** назвать одежду, которую не видно в офисе.
- **Длина:** 39 шагов, около 17 минут. **Новая лексика:** la bata, el chaleco, el impermeable, el calzado, el zapatero, los calzoncillos, las bragas, los pantis.
- **Интерактив:** выбор 10, ввод 12, сборка 2, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 14 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Прилавок у входа: «Всё по три евро». Лусия роется, Том держит голубя. | — |
| 2 | W | новое слово: la bata — халат | — |
| 3 | W | новое слово: el chaleco — жилет | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (la bata — халат…) | — |
| 5 | W | новое слово: el impermeable — дождевик, плащ | — |
| 6 | W | новое слово: el calzado — обувь | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (el impermeable — дождевик, плащ…) | — |
| 8 | I: ввод | халат → la bata | — |
| 9 | I: ввод | жилет → el chaleco | — |
| 10 | M: пары | Соедините пары: 4 пар (la bata — халат…) | — |
| 11 | W | новое слово: el zapatero — сапожник | — |
| 12 | W | новое слово: los calzoncillos — трусы (мужские) | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (el zapatero — сапожник…) | — |
| 14 | I~: диктант | на слух «el calzado» → el calzado | — |
| 15 | I: ввод | дождевик, плащ → el impermeable | — |
| 16 | W | новое слово: las bragas — трусы (женские) | — |
| 17 | W | новое слово: los pantis — колготки | — |
| 18 | M: пары | Найдите пары по памяти: 3 пар (las bragas — трусы (женские)…) | — |
| 19 | I: ввод | ___ me arregló las botas.Сапожник починил мне сапоги. → el zapatero | — |
| 20 | C: выбор | En casa del ___, cuchillo de palo. — Сапожник без сапог (бу… → zapatero | — |
| 21 | C: выбор | Salió a la calle en ___. — Он вышел на улицу в трусах. → calzoncillos | — |
| 22 | C: выбор | Las ___ están en el cajón. — Трусы в ящике. → bragas | — |
| 23 | I: ввод | Se me han roto ___.У меня порвались колготки. → los pantis | — |
| 24 | C: выбор | Los ___ son negros. — Колготки чёрные. → pantis | — |
| 25 | T: dialogue | Всё по три евро | — |
| 26 | C: выбор | ¿Por qué no compra Tom el chaleco? → Está roto. | `tres_euros` |
| 27 | C: выбор | ¿Qué problema tienen las botas? → Falta una. | `tres_euros` |
| 28 | C: выбор | ¿Qué le aconseja Lucía a Tom? → Comprar ropa interior. | `tres_euros` |
| 29 | I: ввод | На враче белый халат. El médico lleva una ___ blanca. → bata | — |
| 30 | I: ввод | На жилете не хватает пуговицы. Le falta un botón al ___. → chaleco | — |
| 31 | I: ввод | Горная обувь дорогая. El ___ de montaña es caro. → calzado | — |
| 32 | I: ввод | Он вышел на улицу в трусах. Salió a la calle en ___. → calzoncillos | — |
| 33 | I: ввод | Los zapatos, las botas y las sandalias son ___. → calzado | — |
| 34 | I: ввод | Me lo pongo cuando llueve: el ___. → impermeable | — |
| 35 | C: выбор | la capa — в сказке её носит волшебник → плащ, накидка | — |
| 36 | C~: выбор на слух | на слух «El médico lleva una bata blanca.» → На враче белый халат. | — |
| 37 | C~: выбор на слух | на слух «El zapatero me arregló las botas.» → Сапожник починил мне сапоги. | — |
| 38 | B: сборка | Se me han roto los pantis. | — |
| 39 | B: сборка | Las bragas están en el cajón. | — |

Сигнатура: `T(text) W×2 M W×2 M I×2 M W×2 M I~ I W×2 M I C×3 I C T(dialogue) C@tres_euros×3 I×6 C C~×2 B×2`

## Урок `busco_algo/escucha_ropa` — «На слух · На рынке»

- **Цель:** узнать на слух одежду и слова с рынка.
- **Длина:** 12 шагов, около 5 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 6; на слух и с голосом собеседника — 12. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Salió a la calle en calzoncillos.» → Он вышел на улицу в трусах. | — |
| 2 | C~: выбор на слух | на слух «Las bragas están en el cajón.» → Трусы в ящике. | — |
| 3 | I~: диктант | на слух «Es un hombre anticuado.» → anticuado | — |
| 4 | I~: диктант | на слух «El calzado de montaña es caro.» → calzado | — |
| 5 | C~: выбор на слух | на слух «Le falta un botón al chaleco.» → chaleco | — |
| 6 | C~: выбор на слух | на слух «Mi impermeable es amarillo.» → impermeable | — |
| 7 | C~: выбор на слух | на слух «Solo llevo tres prendas.» → Я беру с собой только три вещи. | — |
| 8 | C~: выбор на слух | на слух «El médico lleva una bata blanca.» → На враче белый халат. | — |
| 9 | I~: диктант | на слух «No abriga nada.» → abriga | — |
| 10 | I~: диктант | на слух «¿Qué se le ofrece, señora?» → ¿Qué se le ofrece | — |
| 11 | I~: диктант | на слух «Un chaleco de lana gris.» → Un chaleco de lana gris | — |
| 12 | I~: диктант | на слух «Se me han roto los pantis.» → Se me han roto los pantis | — |

Сигнатура: `C~×2 I~×2 C~×4 I~×4`

## Урок `busco_algo/vocab_tela` — «¿De qué es?»

- **Цель:** узнать ткань и состав.
- **Длина:** 36 шагов, около 16 минут. **Новая лексика:** la tela, el algodón, la lana, la seda, el cuero, transparente, rayado/a, la composición.
- **Интерактив:** выбор 8, ввод 12, сборка 1, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 13 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Лусия читает этикетки, как романы. Том — только цену. | — |
| 2 | W | новое слово: la tela — ткань | — |
| 3 | W | новое слово: el algodón — хлопок | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (la tela — ткань…) | — |
| 5 | W | новое слово: la lana — шерсть | — |
| 6 | W | новое слово: la seda — шёлк | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (la lana — шерсть…) | — |
| 8 | I: ввод | ткань → la tela | — |
| 9 | I: ввод | хлопок → el algodón | — |
| 10 | C: выбор | Necesito dos metros de ___. — Мне нужно два метра ткани. → tela | — |
| 11 | C: выбор | El ___ no pica. — Хлопок не колется. → algodón | — |
| 12 | C: выбор | La ___ se lava en frío. — Шерсть стирают в холодной воде. → lana | — |
| 13 | C: выбор | La ___ es muy suave. — Шёлк очень мягкий. → seda | — |
| 14 | W | новое слово: el cuero — кожа (материал) | — |
| 15 | W | новое слово: transparente — прозрачный | — |
| 16 | M: пары | Найдите пары по памяти: 3 пар (el cuero — кожа (материал)…) | — |
| 17 | I: ввод | шёлк → la seda | — |
| 18 | I: ввод | шерсть → la lana | — |
| 19 | W | новое слово: rayado/a — в полоску | — |
| 20 | W | новое слово: la composición — состав | — |
| 21 | M: пары | Найдите пары по памяти: 3 пар (rayado/a — в полоску…) | — |
| 22 | I~: диктант | на слух «el cuero» → el cuero | — |
| 23 | M: пары | Соедините пары: 4 пар (el cuero — кожа (материал)…) | — |
| 24 | I: ввод | Mira ___ en la etiqueta.Посмотри состав на этикетке. → la composición | — |
| 25 | T: dialogue | Что на этикетке | — |
| 26 | C: выбор | ¿Por qué duda Tom de la seda? → Es demasiado barata. | `etiqueta` |
| 27 | C: выбор | ¿Cómo es el bolso? → Se ve todo lo que hay dentro. | `etiqueta` |
| 28 | I: ввод | Мне нужно два метра ткани. Necesito dos metros de ___. → tela | — |
| 29 | I: ввод | Шерсть стирают в холодной воде. La ___ se lava en frío. → lana | — |
| 30 | I: ввод | Шёлк очень мягкий. La ___ es muy suave. → seda | — |
| 31 | I: ввод | Состав: шерсть и шёлк. La ___: lana y seda. → composición | — |
| 32 | I: ввод | Viene de la oveja y abriga: la ___. → lana | — |
| 33 | I: ввод | Es una planta blanca y suave: el ___. → algodón | — |
| 34 | C~: выбор на слух | на слух «La lana se lava en frío.» → Шерсть стирают в холодной воде. | — |
| 35 | C~: выбор на слух | на слух «El cuero huele bien.» → Кожа приятно пахнет. | — |
| 36 | B: сборка | Una camisa rayada. | — |

Сигнатура: `T(text) W×2 M W×2 M I×2 C×4 W×2 M I×2 W×2 M I~ M I T(dialogue) C@etiqueta×2 I×6 C~×2 B`

## Урок `busco_algo/repaso_1` — «Вспоминаем · грудка · отбивная»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Nos ponemos en marcha a las seis.» → Мы выезжаем в шесть. | — |
| 2 | C~: выбор на слух | на слух «Con unas copas de más, canta ópera.» → Выпив лишнего, он поёт оперу. | — |
| 3 | I: ввод | Эти отбивные огромные. Estas ___ son enormes. → chuletas | — |
| 4 | I: ввод | Мы пошли по совету Тома. Fuimos por ___ de Tom. → recomendación | — |
| 5 | I: ввод | Я здесь проездом. Estoy aquí ___. → de paso | — |
| 6 | B: сборка | La pechuga está un poco seca. | — |
| 7 | I: ввод | Было приятно с вами познакомиться. Fue un ___ conocerle. → placer | — |
| 8 | I: ввод | Документы у меня в порядке. Tengo los papeles ___. → en regla | — |
| 9 | I: ввод | Настоящий повар обходится без часов. Un ___ cocinero no usa… → auténtico | — |
| 10 | I: ввод | Удобная пересадка на автобус. Hay buena ___ con el autobús. → combinación | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `busco_algo/lo_que_quieras` — «Lo que quieras»

- **Цель:** предоставить выбор.
- **Длина:** 14 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 5, ввод 5, сборка 2, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: table + compare + note | Как хочешь | — |
| 2 | C: выбор | ¿Qué pedimos? → Lo que quieras. | — |
| 3 | C: выбор | ¿A qué hora quedamos? → Cuando quieras. | — |
| 4 | C: выбор | ¿Dónde nos sentamos? → Donde quieras. | — |
| 5 | C~: выбор на слух | на слух «Ven cuando puedas.» → Приходи, когда сможешь. | — |
| 6 | C~: выбор на слух | на слух «Para lo que necesites, estoy aquí.» → Если что понадобится, я здесь. | — |
| 7 | I: ввод | Coge el que más te (gustar) ___. → guste | — |
| 8 | I: ввод | Pague como (querer, usted) ___. → quiera | — |
| 9 | I: ввод | Haré lo que tú (decir) ___. → digas | — |
| 10 | B: сборка | Puedes venir con quien quieras. | — |
| 11 | B: сборка | Coge lo que necesites de la nevera. | — |
| 12 | I: ввод | Делай что хочешь. → Haz lo que quieras | — |
| 13 | I: ввод | Позвони мне, когда захочешь. → Llámame cuando quieras | — |
| 14 | O: письмо по признакам | К вам приехал друг, а вы уходите на работу. Разрешите ему в…; образец: Come lo que encuentres en la nevera. Du… | — |

Сигнатура: `T(table+compare+note) C×3 C~×2 I×3 B×2 I×2 O`

## Урок `busco_algo/vocab_detalle` — «Me aprieta aquí»

- **Цель:** сказать, что жмёт и что сломалось.
- **Длина:** 39 шагов, около 16 минут. **Новая лексика:** calzar, apretar, atar, el cordón, el tacón, la punta, la cremallera / el cierre, la cintura.
- **Интерактив:** выбор 11, ввод 11, сборка 2, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 13 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Примерочная — занавеска между двумя фургонами. Том застрял в пиджаке. | — |
| 2 | W | новое слово: calzar — носить (размер обуви) | — |
| 3 | W | новое слово: apretar — жать, давить; нажимать | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (calzar — носить (размер обуви)…) | — |
| 5 | W | новое слово: atar — завязывать, привязывать | — |
| 6 | W | новое слово: el cordón — шнурок | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (atar — завязывать, привязывать…) | — |
| 8 | I: ввод | жать, давить; нажимать → apretar | — |
| 9 | I: ввод | носить (размер обуви) → calzar | — |
| 10 | M: пары | Соедините пары: 4 пар (calzar — носить (размер обуви)…) | — |
| 11 | W | новое слово: el tacón — каблук | — |
| 12 | W | новое слово: la punta — носок (обуви), кончик | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (el tacón — каблук…) | — |
| 14 | I: ввод | завязывать, привязывать → atar | — |
| 15 | I: ввод | шнурок → el cordón | — |
| 16 | W | новое слово: la cremallera / el cierre — молния (застёжка) | — |
| 17 | W | новое слово: la cintura — талия | — |
| 18 | M: пары | Найдите пары по памяти: 3 пар (la cremallera / el cierre — молния (застёжка)…) | — |
| 19 | I~: диктант | на слух «la punta» → la punta | — |
| 20 | C: выбор | Se le rompió el ___. — У неё сломался каблук. → tacón | — |
| 21 | C: выбор | La ___ del lápiz está rota. — Кончик карандаша сломан. → punta | — |
| 22 | C: выбор | La ___ no sube. — Молния не застёгивается. → cremallera | — |
| 23 | C: выбор |  → la cremallera / el cierre | — |
| 24 | C: выбор | Tiene la ___ muy fina. — У неё очень тонкая талия. → cintura | — |
| 25 | T: dialogue | За занавеской | — |
| 26 | C: выбор | ¿Dónde le queda ancho el traje? → En la cintura. | `cortina` |
| 27 | C: выбор | ¿Qué no funciona? → La cremallera. | `cortina` |
| 28 | C: выбор | ¿Qué error cometió Tom? → Se puso unos zapatos ajenos. | `cortina` |
| 29 | I: ввод | Какой у вас размер обуви? ¿Qué número ___? → calza | — |
| 30 | I: ввод | Нажми эту кнопку. ___ este botón. → Aprieta | — |
| 31 | I: ввод | Шнурки красные. Los ___ son rojos. → cordones | — |
| 32 | I: ввод | У неё очень тонкая талия. Tiene la ___ muy fina. → cintura | — |
| 33 | I: ввод | Los zapatos son pequeños: me ___. → aprietan | — |
| 34 | I: ввод | Llevas los zapatos sin ___: te vas a caer. (atar) → atar | — |
| 35 | C: выбор | el puño de la camisa — там, где кончается рукав → манжета | — |
| 36 | C~: выбор на слух | на слух «Ató al perro a un árbol.» → Он привязал собаку к дереву. | — |
| 37 | C~: выбор на слух | на слух «Me aprietan en la punta.» → Мне жмут в носке. | — |
| 38 | B: сборка | Se ha roto la cremallera. | — |
| 39 | B: сборка | Se le rompió el tacón. | — |

Сигнатура: `T(text) W×2 M W×2 M I×2 M W×2 M I×2 W×2 M I~ C×3 V C T(dialogue) C@cortina×3 I×6 C C~×2 B×2`

## Урок `busco_algo/vocab_coser` — «Hecho a mano»

- **Цель:** перешить, заказать и починить.
- **Длина:** 38 шагов, около 15 минут. **Новая лексика:** coser, ajustar, doblar, diseñar, estropeado/a, encargar, el pedido, hecho a mano.
- **Интерактив:** выбор 10, ввод 11, сборка 2, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 13 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | У соседнего прилавка старая швейная машинка и портниха, которая слышала весь разговор. | — |
| 2 | W | новое слово: coser — шить | — |
| 3 | W | новое слово: ajustar — подгонять, ушивать | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (coser — шить…) | — |
| 5 | W | новое слово: doblar — складывать; подгибать; поворачивать | — |
| 6 | W | новое слово: diseñar — создавать дизайн, проектировать | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (doblar — складывать; подгибать; п……) | — |
| 8 | I: ввод | шить → coser | — |
| 9 | C: выбор | ¿Sabes ___ un botón? — Ты умеешь пришивать пуговицу? → coser | — |
| 10 | C: выбор | Me lo ___ en un día. — Мне это ушили за день. → ajustaron | — |
| 11 | C: выбор | ___ el papel en cuatro. — Он сложил листок вчетверо. → Dobló | — |
| 12 | C: выбор | Lo ___ un arquitecto. — Это спроектировал архитектор. → diseñó | — |
| 13 | W | новое слово: estropeado/a — испорченный, изношенный | — |
| 14 | W | новое слово: encargar — заказывать | — |
| 15 | M: пары | Найдите пары по памяти: 3 пар (estropeado/a — испорченный, изношенный…) | — |
| 16 | I~: диктант | на слух «diseñar» → diseñar | — |
| 17 | I: ввод | складывать; подгибать; поворачивать → doblar | — |
| 18 | W | новое слово: el pedido — заказ | — |
| 19 | W | новое слово: hecho a mano — ручной работы | — |
| 20 | M: пары | Найдите пары по памяти: 3 пар (el pedido — заказ…) | — |
| 21 | C: выбор |  → estropeado/a | — |
| 22 | I: ввод | заказывать → encargar | — |
| 23 | M: пары | Соедините пары: 4 пар (estropeado/a — испорченный, изношенный…) | — |
| 24 | I: ввод | Un bolso ___.Сумка ручной работы. → hecho a mano | — |
| 25 | T: dialogue | Портниха | — |
| 26 | C: выбор | ¿Cuándo estará listo el traje? → El martes. | `modista` |
| 27 | C: выбор | ¿Qué hay que cambiar dentro del traje? → El forro. | `modista` |
| 28 | C: выбор | ¿Cómo avisará Tom de que ha llegado? → Gritando. | `modista` |
| 29 | I: ввод | Ты умеешь пришивать пуговицу? ¿Sabes ___ un botón? → coser | — |
| 30 | I: ввод | Он сложил листок вчетверо. ___ el papel en cuatro. → Dobló | — |
| 31 | I: ввод | Машинка сломана. La máquina está ___. → estropeada | — |
| 32 | I: ввод | Мой заказ не пришёл. Mi ___ no ha llegado. → pedido | — |
| 33 | B: сборка | Un bolso hecho a mano. | — |
| 34 | I: ввод | Se me ha caído un botón: ¿me lo puedes ___? → coser | — |
| 35 | I: ввод | La chaqueta es ancha: hay que ___. → ajustarla | — |
| 36 | C~: выбор на слух | на слух «Dobló el papel en cuatro.» → Он сложил листок вчетверо. | — |
| 37 | C~: выбор на слух | на слух «Mi pedido no ha llegado.» → Мой заказ не пришёл. | — |
| 38 | B: сборка | He encargado una tarta. | — |

Сигнатура: `T(text) W×2 M W×2 M I C×4 W×2 M I~ I W×2 M V I M I T(dialogue) C@modista×3 I×4 B I×2 C~×2 B`

## Урок `busco_algo/repaso_2` — «Вспоминаем · шлюпка · нежный»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Dormimos en una tienda de campaña.» → Мы спали в палатке. | — |
| 2 | C~: выбор на слух | на слух «Merluza a la romana con ensalada.» → Хек в кляре с салатом. | — |
| 3 | I: ввод | Я оставил чемодан в камере хранения. Dejé la maleta en la _… → consigna | — |
| 4 | I: ввод | Мы объехали всё побережье. ___ toda la costa. → Recorrimos | — |
| 5 | I: ввод | Мы взяли напрокат лодку. Alquilamos un ___. → bote | — |
| 6 | B: сборка | Una sardina cuesta menos que un café. | — |
| 7 | I: ввод | Фрикадельки очень вкусные. Las albóndigas están ___. → sabrosas | — |
| 8 | I: ввод | Горчица очень острая. La ___ pica mucho. → mostaza | — |
| 9 | I: ввод | Мягкий хлеб, сегодняшний. Un pan ___, de hoy. → tierno | — |
| 10 | I: ввод | Надо немного разнообразить. Hay que ___ un poco. → variar | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `busco_algo/escucha_tela` — «На слух · Ткань, крой, починка»

- **Цель:** узнать на слух ткани и слова портнихи.
- **Длина:** 12 шагов, около 5 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 6; на слух и с голосом собеседника — 12. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «El cuero huele bien.» → Кожа приятно пахнет. | — |
| 2 | C~: выбор на слух | на слух «Se le rompió el tacón.» → У неё сломался каблук. | — |
| 3 | I~: диктант | на слух «Los cordones son rojos.» → cordones | — |
| 4 | I~: диктант | на слух «El algodón no pica.» → algodón | — |
| 5 | C~: выбор на слух | на слух «La seda es muy suave.» → seda | — |
| 6 | C~: выбор на слух | на слух «Todo está hecho a mano.» → hecho a mano | — |
| 7 | C~: выбор на слух | на слух «Necesito dos metros de tela.» → Мне нужно два метра ткани. | — |
| 8 | C~: выбор на слух | на слух «Dobló el papel en cuatro.» → Он сложил листок вчетверо. | — |
| 9 | I~: диктант | на слух «Lo encargamos por internet.» → encargamos | — |
| 10 | I~: диктант | на слух «La composición: lana y seda.» → composición | — |
| 11 | I~: диктант | на слух «Diseña zapatos.» → Diseña zapatos | — |
| 12 | I~: диктант | на слух «Un pañuelo de seda.» → Un pañuelo de seda | — |

Сигнатура: `C~×2 I~×2 C~×4 I~×4`

## Урок `busco_algo/isimo` — «Larguísimo, feísimo»

- **Цель:** оценить вещь — от «обычный» до «уродливейший».
- **Длина:** 23 шага, около 11 минут. **Новая лексика:** corriente, normal y corriente, ridículo/a, la elegancia.
- **Интерактив:** выбор 3, ввод 9, сборка 2, пары 3, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 12 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: table + note | Очень-очень | — |
| 2 | I: ввод | un vestido muy largo → un vestido ___ → larguísimo | — |
| 3 | I: ввод | unas botas muy feas → unas botas ___ → feísimas | — |
| 4 | I: ввод | una tela muy cara → una tela ___ → carísima | — |
| 5 | W | новое слово: corriente — обычный | — |
| 6 | W | новое слово: normal y corriente — самый обычный | — |
| 7 | M: пары | Найдите пары по памяти: 2 пар (corriente — обычный…) | — |
| 8 | W | новое слово: ridículo/a — смешной, нелепый | — |
| 9 | W | новое слово: la elegancia — элегантность | — |
| 10 | M: пары | Найдите пары по памяти: 3 пар (ridículo/a — смешной, нелепый…) | — |
| 11 | I: ввод | Quiero una camisa ___.Мне нужна самая обычная рубашка. → normal y corriente | — |
| 12 | M: пары | Соедините пары: 3 пар (corriente — обычный…) | — |
| 13 | I: ввод | У него очень распространённое имя. Tiene un nombre muy ___. → corriente | — |
| 14 | I: ввод | Какая нелепая цена! ¡Qué precio tan ___! → ridículo | — |
| 15 | C: выбор |  → ridículo/a | — |
| 16 | I: ввод | элегантность → la elegancia | — |
| 17 | I: ввод | Элегантность не зависит от цены. La ___ no depende del prec… → elegancia | — |
| 18 | B: сборка | Quiero una camisa normal y corriente. | — |
| 19 | C~: выбор на слух | на слух «Es un jersey feísimo.» → Свитер ужасно некрасивый. | — |
| 20 | C~: выбор на слух | на слух «Quiero algo normal y corriente.» → Хочу что-нибудь самое обычное. | — |
| 21 | B: сборка | La cola del probador es larguísima. | — |
| 22 | I: ввод | Это платье очень дорогое. (одним словом) → Este vestido es carísimo | — |
| 23 | O: письмо по признакам | Подруга прислала фото трёх платьев. Оцените каждое, хоть ра…; образец: El primero es precioso, pero larguísimo… | — |

Сигнатура: `T(table+note) I×3 W×2 M W×2 M I M I×2 V I×2 B C~×2 B I O`

## Урок `busco_algo/vocab_tienda` — «En el centro comercial»

- **Цель:** купить вещь в торговом центре.
- **Длина:** 38 шагов, около 16 минут. **Новая лексика:** la sección, el mostrador, la perfumería, el carrito, el comprador / la compradora, estar a la venta, agotado/a, envolver.
- **Интерактив:** выбор 10, ввод 11, сборка 2, пары 5; на слух и с голосом собеседника — 4. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 13 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Час дня. Рынок закрылся. Друзья едут в торговый центр: там кондиционер и нет голубей. Поч… | — |
| 2 | W | новое слово: la sección — отдел | — |
| 3 | W | новое слово: el mostrador — прилавок, стойка | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (la sección — отдел…) | — |
| 5 | W | новое слово: la perfumería — отдел косметики и парфюмерии | — |
| 6 | W | новое слово: el carrito — тележка | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (la perfumería — отдел косметики и парфюм……) | — |
| 8 | I~: диктант | на слух «la sección» → la sección | — |
| 9 | I: ввод | прилавок, стойка → el mostrador | — |
| 10 | M: пары | Соедините пары: 4 пар (la sección — отдел…) | — |
| 11 | W | новое слово: el comprador / la compradora — покупатель | — |
| 12 | W | новое слово: estar a la venta — быть в продаже | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (el comprador / la compra… — покупатель…) | — |
| 14 | I: ввод | ___ va solo a la izquierda.Тележка сама едет влево. → el carrito | — |
| 15 | I: ввод | отдел косметики и парфюмерии → la perfumería | — |
| 16 | W | новое слово: agotado/a — распроданный; измотанный | — |
| 17 | W | новое слово: envolver — заворачивать | — |
| 18 | M: пары | Найдите пары по памяти: 3 пар (agotado/a — распроданный; измотанный…) | — |
| 19 | C: выбор |  → el comprador / la compradora | — |
| 20 | C: выбор | Ya hay ___ para el piso. — На квартиру уже есть покупатель. → comprador | — |
| 21 | C: выбор | Este cuadro no ___. — Эта картина не продаётся. → está a la venta | — |
| 22 | C: выбор | Estoy ___. — Я совершенно без сил. → agotado | — |
| 23 | I~: диктант | на слух «envolver» → envolver | — |
| 24 | C: выбор | ___ el vaso en papel. — Он завернул стакан в бумагу. → Envolvió | — |
| 25 | T: dialogue | В торговом центре | — |
| 26 | C: выбор | ¿Por qué no compra Lucía el vestido? → No hay de su talla. | `centro` |
| 27 | C: выбор | ¿Dónde está la ropa de fiesta? → Detrás de la perfumería. | `centro` |
| 28 | C: выбор | ¿Contra qué chocó Tom? → Contra el mostrador. | `centro` |
| 29 | I: ввод | Он работает в отделе игрушек. Trabaja en la ___ de juguetes. → sección | — |
| 30 | I: ввод | Он уснул за прилавком. Se durmió detrás del ___. → mostrador | — |
| 31 | I: ввод | Наполни тележку. Llena el ___. → carrito | — |
| 32 | I: ввод | Я совершенно без сил. Estoy ___. → agotado | — |
| 33 | B: сборка | Las entradas ya están a la venta. | — |
| 34 | I: ввод | Ya no quedan: están ___. → agotados | — |
| 35 | I: ввод | Es un regalo. ¿Me lo puede ___? → envolver | — |
| 36 | C~: выбор на слух | на слух «Se durmió detrás del mostrador.» → Он уснул за прилавком. | — |
| 37 | C~: выбор на слух | на слух «Ya hay comprador para el piso.» → На квартиру уже есть покупатель. | — |
| 38 | B: сборка | ¿Se lo envuelvo para regalo? | — |

Сигнатура: `T(text) W×2 M W×2 M I~ I M W×2 M I×2 W×2 M V C×3 I~ C T(dialogue) C@centro×3 I×4 B I×2 C~×2 B`

## Урок `busco_algo/vocab_dinero` — «¿Al contado o con tarjeta?»

- **Цель:** расплатиться и не разориться.
- **Длина:** 39 шагов, около 18 минут. **Новая лексика:** al contado, el pago, el suelto, a precio fijo, el gasto, el ahorro, costar una fortuna, salir por.
- **Интерактив:** выбор 8, ввод 13, сборка 3, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 16 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | У кассы Лусия считает мелочь, Том — в уме, сколько осталось до зарплаты. | — |
| 2 | W | новое слово: al contado — сразу всю сумму; наличными | — |
| 3 | W | новое слово: el pago — оплата, платёж | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (al contado — сразу всю сумму; наличны……) | — |
| 5 | W | новое слово: el suelto — мелочь | — |
| 6 | W | новое слово: a precio fijo — по твёрдой цене | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (el suelto — мелочь…) | — |
| 8 | I: ввод | ___ es con tarjeta.Оплата картой. → el pago | — |
| 9 | M: пары | Соедините пары: 4 пар (al contado — сразу всю сумму; наличны……) | — |
| 10 | W | новое слово: el gasto — расход, трата | — |
| 11 | W | новое слово: el ahorro — сбережение, экономия | — |
| 12 | M: пары | Найдите пары по памяти: 3 пар (el gasto — расход, трата…) | — |
| 13 | I: ввод | мелочь → el suelto | — |
| 14 | I: ввод | по твёрдой цене → a precio fijo | — |
| 15 | W | новое слово: costar una fortuna — стоить целое состояние | — |
| 16 | W | новое слово: salir por — обойтись в (сумму) | — |
| 17 | M: пары | Найдите пары по памяти: 3 пар (costar una fortuna — стоить целое состояние…) | — |
| 18 | I~: диктант | на слух «el ahorro» → el ahorro | — |
| 19 | I: ввод | расход, трата → el gasto | — |
| 20 | C: выбор | Apunta todos los ___. — Он записывает все расходы. → gastos | — |
| 21 | C: выбор | Es un ___ de tiempo. — Это экономия времени. → ahorro | — |
| 22 | C: выбор | El arreglo ___. — Ремонт обошёлся в целое состояние. → costó una fortuna | — |
| 23 | I: ввод | стоить целое состояние → costar una fortuna | — |
| 24 | C: выбор | Al final ___ cien euros. — В итоге вышло сто евро. → salió por | — |
| 25 | T: dialogue | У кассы | — |
| 26 | C: выбор | ¿Cómo paga Lucía? → Con monedas. | `caja` |
| 27 | C: выбор | ¿Cuánto cuestan los zapatos? → Treinta euros. | `caja` |
| 28 | I: ввод | Сразу или в рассрочку? ¿___ o a plazos? → Al contado | — |
| 29 | I: ввод | Первый платёж в июне. El primer ___ es en junio. → pago | — |
| 30 | I: ввод | У вас есть мелочь? ¿Tiene ___? → suelto | — |
| 31 | I: ввод | Он записывает все расходы. Apunta todos los ___. → gastos | — |
| 32 | I: ввод | Это экономия времени. Es un ___ de tiempo. → ahorro | — |
| 33 | B: сборка | Aquí se vende a precio fijo. | — |
| 34 | B: сборка | Las botas le salen por veinticinco. | — |
| 35 | I: ввод | Es carísimo: cuesta una ___. → fortuna | — |
| 36 | I: ввод | Solo tengo un billete de cincuenta: no llevo ___. → suelto | — |
| 37 | C~: выбор на слух | на слух «¿Al contado o a plazos?» → Сразу или в рассрочку? | — |
| 38 | C~: выбор на слух | на слух «Es un ahorro de tiempo.» → Это экономия времени. | — |
| 39 | B: сборка | Ese bolso cuesta una fortuna. | — |

Сигнатура: `T(text) W×2 M W×2 M I M W×2 M I×2 W×2 M I~ I C×3 I C T(dialogue) C@caja×2 I×5 B×2 I×2 C~×2 B`

## Урок `busco_algo/repaso_3` — «Вспоминаем · сидр · треска»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «De postre hay fruta del tiempo.» → На десерт сезонные фрукты. | — |
| 2 | C~: выбор на слух | на слух «Llévate el paraguas, por si acaso.» → Возьми зонт на всякий случай. | — |
| 3 | I: ввод | Нас никто не предупредил. Nadie nos ___. → avisó | — |
| 4 | I: ввод | Галисийское вино, пожалуйста. Un vino ___, por favor. → gallego | — |
| 5 | I: ввод | На Рождество едят треску. En Navidad hay ___. → bacalao | — |
| 6 | B: сборка | Una botella de sidra de Asturias. | — |
| 7 | I: ввод | Рейс с пересадкой в Париже. Un vuelo con ___ en París. → escala | — |
| 8 | I: ввод | Никогда не садись за руль пьяным. Nunca conduzcas ___. → borracho | — |
| 9 | I: ввод | Убедись, что закрыл газ. ___ cerrar el gas. → Asegúrate de | — |
| 10 | I: ввод | После косидо — сиеста. Después del ___, siesta. → cocido | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `busco_algo/devolucion` — «No es mi talla, es mi vida»

- **Цель:** прочитать спор о возврате и понять, чем он кончился.
- **Длина:** 26 шагов, около 12 минут. **Новая лексика:** el lujo, permitirse un lujo, razonable, de más.
- **Интерактив:** выбор 7, ввод 7, сборка 3, пары 3; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 10 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Лусия всё-таки купила платье тридцать второго размера. На следующее утро она вернулась. Т… | — |
| 2 | W | новое слово: el lujo — роскошь | — |
| 3 | W | новое слово: permitirse un lujo — позволить себе роскошь | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (el lujo — роскошь…) | — |
| 5 | W | новое слово: razonable — разумный | — |
| 6 | W | новое слово: de más — лишний, сверх нужного | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (razonable — разумный…) | — |
| 8 | B: сборка | permitirse un lujo | — |
| 9 | I: ввод | роскошь → el lujo | — |
| 10 | M: пары | Соедините пары: 4 пар (el lujo — роскошь…) | — |
| 11 | I: ввод | Es un precio ___.Это разумная цена. → razonable | — |
| 12 | I: ввод | лишний, сверх нужного → de más | — |
| 13 | T: reading + table | Hablando en el mostrador | — |
| 14 | C: выбор | ¿Por qué devuelve Lucía el vestido? → Es demasiado pequeño. | `dialogo_tienda` |
| 15 | C: выбор | ¿Dónde está el tique? → En la lavadora. | `dialogo_tienda` |
| 16 | C: выбор | ¿Qué quiere Lucía? → Otro vestido. | `dialogo_tienda` |
| 17 | C: выбор | ¿Por qué le cobraron cinco euros de más? → Por la bolsa. | `dialogo_tienda` |
| 18 | C: выбор | ¿Qué consigue Lucía al final? → Una entrevista de trabajo. | `dialogo_tienda` |
| 19 | I: ввод | Тишина — это роскошь. El silencio es un ___. → lujo | — |
| 20 | I: ввод | Будь благоразумен. Sé ___. → razonable | — |
| 21 | B: сборка | Hoy me permito un lujo. | — |
| 22 | I: ввод | Lucía busca un vestido que le (quedar) ___ bien. → quede | — |
| 23 | I: ввод | La dependienta no conoce a nadie que (discutir) ___ así. → discuta | — |
| 24 | C~: выбор на слух | на слух «El silencio es un lujo.» → Тишина — это роскошь. | — |
| 25 | C~: выбор на слух | на слух «Me ha cobrado diez euros de más.» → С меня взяли лишние десять евро. | — |
| 26 | B: сборка | Hay una silla de más. | — |

Сигнатура: `T(text) W×2 M W×2 M B I M I×2 T(reading+table) C@dialogo_tienda×5 I×2 B I×2 C~×2 B`

## Урок `busco_algo/vocab_estilo` — «Seguir la moda»

- **Цель:** говорить о стиле и украшениях.
- **Длина:** 29 шагов, около 14 минут. **Новая лексика:** seguir la moda, llamar la atención, combinar con, la joya, el reloj de pulsera, el objeto de regalo.
- **Интерактив:** выбор 5, ввод 8, сборка 4, пары 4; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 12 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Вечер. Кафе напротив торгового центра. Лусия смотрит на прохожих, как в театре. | — |
| 2 | W | новое слово: seguir la moda — следить за модой | — |
| 3 | W | новое слово: llamar la atención — привлекать внимание | — |
| 4 | W | новое слово: combinar con — сочетаться с | — |
| 5 | M: пары | Найдите пары по памяти: 3 пар (seguir la moda — следить за модой…) | — |
| 6 | M: пары | Соедините пары: 3 пар (seguir la moda — следить за модой…) | — |
| 7 | W | новое слово: la joya — драгоценность, украшение | — |
| 8 | W | новое слово: el reloj de pulsera — наручные часы | — |
| 9 | W | новое слово: el objeto de regalo — сувенир | — |
| 10 | M: пары | Найдите пары по памяти: 3 пар (la joya — драгоценность, украшение…) | — |
| 11 | I: ввод | сочетаться с → combinar con | — |
| 12 | M: пары | Соедините пары: 3 пар (la joya — драгоценность, украшение…) | — |
| 13 | I: ввод | драгоценность, украшение → la joya | — |
| 14 | I: ввод | наручные часы → el reloj de pulsera | — |
| 15 | I: ввод | сувенир → el objeto de regalo | — |
| 16 | T: dialogue | Театр прохожих | — |
| 17 | C: выбор | ¿Por qué se fija Lucía en el hombre? → Por los calcetines con sandalias. | `terraza_moda` |
| 18 | C: выбор | ¿Qué le gusta a Lucía de él? → El reloj. | `terraza_moda` |
| 19 | C: выбор | ¿Qué descubre después? → Que es un amigo suyo. | `terraza_moda` |
| 20 | I: ввод | С оранжевым ничего не сочетается. Nada ___ con el naranja. → combina | — |
| 21 | I: ввод | Эта книга — сокровище. Este libro es una ___. → joya | — |
| 22 | B: сборка | No sigo la moda. | — |
| 23 | B: сборка | Tu sombrero llama la atención. | — |
| 24 | B: сборка | Un reloj de pulsera antiguo. | — |
| 25 | B: сборка | Vende objetos de regalo. | — |
| 26 | I: ввод | Todos te miran: llamas la ___. → atención | — |
| 27 | I: ввод | Esos colores no quedan bien juntos: no ___. → combinan | — |
| 28 | C~: выбор на слух | на слух «Nada combina con el naranja.» → С оранжевым ничего не сочетается. | — |
| 29 | C~: выбор на слух | на слух «Este libro es una joya.» → Эта книга — сокровище. | — |

Сигнатура: `T(text) W×3 M×2 W×3 M I M I×3 T(dialogue) C@terraza_moda×3 I×2 B×4 I×2 C~×2`

## Урок `busco_algo/vestido` — «Un vestido de cuarenta años»

- **Цель:** прочитать историю платья и понять, кому оно принадлежало.
- **Длина:** 10 шагов, около 5 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 2, сборка 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + reading + table | Последний прилавок перед закрытием. Платье висело за занавеской, без ценника. | — |
| 2 | C: выбор | ¿Por qué no se vendía el vestido? → Esperaban a la persona adecuada. | `vestido_verde` |
| 3 | C: выбор | ¿Qué pide la nota? → Usar el vestido cualquier día. | `vestido_verde` |
| 4 | C: выбор | ¿Por qué P. nunca se puso el vestido? → Su novio se casó con otra. | `vestido_verde` |
| 5 | C: выбор | ¿Qué quería P. para su vestido? → Una persona con ganas de bailar. | `vestido_verde` |
| 6 | C: выбор | ¿Quién será la señora del segundo A? → P., la dueña del vestido. | `vestido_verde` |
| 7 | I: ввод | La amiga quería a alguien que (bailar) ___. → baile | — |
| 8 | I: ввод | Lucía encontró un vestido que le (quedar) ___ perfecto. → quedaba | — |
| 9 | C~: выбор на слух | на слух «Se lo cosió a mano en tres noches.» → Она сшила его вручную за три ночи. | — |
| 10 | B: сборка | No hay nadie que lo sepa todo. | — |

Сигнатура: `T(text+reading+table) C@vestido_verde×5 I×2 C~ B`

## Урок `busco_algo/escucha_compras` — «На слух · Покупаем»

- **Цель:** узнать на слух слова магазина и оплаты.
- **Длина:** 12 шагов, около 5 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 6; на слух и с голосом собеседника — 12. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «El primer pago es en junio.» → Первый платёж в июне. | — |
| 2 | C~: выбор на слух | на слух «¿Tiene suelto?» → У вас есть мелочь? | — |
| 3 | I~: диктант | на слух «El arreglo costó una fortuna.» → costó una fortuna | — |
| 4 | I~: диктант | на слух «Apunta todos los gastos.» → gastos | — |
| 5 | C~: выбор на слух | на слух «Al final salió por cien euros.» → salió por | — |
| 6 | C~: выбор на слух | на слух «Huele como una perfumería.» → perfumería | — |
| 7 | C~: выбор на слух | на слух «No me gusta llamar la atención.» → Не люблю привлекать внимание. | — |
| 8 | C~: выбор на слух | на слух «Trabaja en la sección de juguetes.» → Он работает в отделе игрушек. | — |
| 9 | I~: диктант | на слух «Llena el carrito.» → carrito | — |
| 10 | I~: диктант | на слух «Es un ahorro de tiempo.» → ahorro | — |
| 11 | I~: диктант | на слух «Esa talla está agotada.» → Esa talla está agotada | — |
| 12 | I~: диктант | на слух «Aquí se vende a precio fijo.» → Aquí se vende a precio fijo | — |

Сигнатура: `C~×2 I~×2 C~×4 I~×4`

## Урок `busco_algo/escribe` — «La historia de una prenda»

- **Цель:** рассказать историю одной вещи.
- **Длина:** 7 шагов, около 6 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 2, сборка 1, письмо 1; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + table | У каждого в шкафу висит вещь, которую нельзя выбросить. | — |
| 2 | C: выбор | Нет ничего, что так греет. → No hay nada que abrigue así. | — |
| 3 | C: выбор | Есть пальто, которое греет. → Tengo un abrigo que abriga. | — |
| 4 | I: ввод | Es una falda ___ a mano. (hacer) → hecha | — |
| 5 | I: ввод | Un jersey de ___, muy caliente. (шерсть) → lana | — |
| 6 | B: сборка | Busco unas botas que no me aprieten. | — |
| 7 | O: письмо по признакам | Опишите вещь, с которой вы не можете расстаться, 70–100 сло…; образец: Tengo un jersey de lana verde que era d… | — |

Сигнатура: `T(text+table) C×2 I×2 B O`

## Урок `busco_algo/drill` — «¿Lo tienes o lo buscas?»

- **Цель:** выбрать между известным и искомым.
- **Длина:** 14 шагов, около 6 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 4, ввод 9, сборка 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 10 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | No te vayas hasta que (hablar, nosotros) ___. → hablemos | — |
| 2 | I: ввод | Lávate las manos antes de (comer) ___. → comer | — |
| 3 | I: ввод | Creo que lo saben. → No creo que lo ___. → sepan | — |
| 4 | C: выбор | Vivo en una calle que ___ mucho ruido. → tiene | — |
| 5 | C: выбор | Quiero vivir en una calle que no ___ ruido. → tenga | — |
| 6 | C: выбор | ¿Conoces a alguien que ___ coser? → sepa | — |
| 7 | I: ввод | No tengo nada que (combinar) ___ con esto. → combine | — |
| 8 | I: ввод | No hay ningún bar que (abrir) ___ a las cinco. → abra | — |
| 9 | I: ввод | ¿Qué me pongo? — Ponte ___. → lo que quieras | — |
| 10 | I: ввод | ¿Cuándo vuelvo? — Vuelve ___. → cuando quieras | — |
| 11 | C~: выбор на слух | на слух «Se lo dejo en veinte, señora.» → Отдам вам за двадцать, сеньора. | — |
| 12 | I: ввод | Туфли мне жмут. → Los zapatos me aprietan | — |
| 13 | I: ввод | Мне нужна куртка, которая бы грела. → Necesito una chaqueta que abrigue | — |
| 14 | B: сборка | No encuentro nada que me quede bien. | — |

Сигнатура: `R×3 C×3 I×4 C~ I×2 B`

## Урок `busco_algo/repaso_4` — «Вспоминаем · кувшин · поднос»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Merece la pena esperar.» → Стоит подождать. | — |
| 2 | C~: выбор на слух | на слух «Fue una noche extraordinaria.» → Это был необыкновенный вечер. | — |
| 3 | I: ввод | Мой тесть — валенсиец. Mi suegro es ___. → valenciano | — |
| 4 | I: ввод | Наслаждайся поездкой. ___ viaje. → Disfruta del | — |
| 5 | I: ввод | Посадка была мягкой. El ___ fue suave. → aterrizaje | — |
| 6 | B: сборка | El caldo de pollo lo cura todo. | — |
| 7 | I: ввод | Графин с вином пуст. La ___ de vino está vacía. → jarra | — |
| 8 | I: ввод | Вы что-нибудь посоветуете? ¿Tienen alguna ___? → sugerencia | — |
| 9 | I: ввод | Возьмите, пожалуйста, сдачи не надо. ___, por favor, y quéd… → Cóbrese | — |
| 10 | I: ввод | Я уронил поднос. Se me cayó la ___. → bandeja | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `busco_algo/mision` — «Regatear en el mercado»

- **Цель:** описать вещь, примерить и поторговаться.
- **Длина:** 8 шагов, около 9 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 1, ввод 1, сборка 1, письмо 3; на слух и с голосом собеседника — 5. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: mission | Последние два часа рынка | — |
| 2 | H: ход разговора (письмо) | Vecina: ¡Buenas! ¿Qué se le ofrece? → ответить от себя; образец: Busco una chaqueta que abrigue y que no… | — |
| 3 | H: ход разговора (ввод) | Vecina: Tengo este abrigo de lana. ¡Hecho a mano! → написать: Me aprieta en los hombros | — |
| 4 | H: ход разговора (выбор) | Vecina: ¿Y este chaleco? Le queda como un guante. → выбрать: ¿De qué tela es? | — |
| 5 | H: ход разговора (сборка) | Vecina: Lana y seda. Sesenta euros. A precio fijo. → собрать: No tengo nada que cueste tanto. | — |
| 6 | H: ход разговора (письмо) | Vecina: ¡Qué gracioso! Vale, cincuenta. → ответить от себя; образец: Le doy cuarenta al contado, porque le f… | — |
| 7 | HL: лента разговора | весь разговор «Продавщица с рынка»; Vecina: ¡Usted ha nacido para esto! Trato hecho. ¿Se lo e… | — |
| 8 | O: письмо по признакам | Рынок закрыт, а подарок для друга вы не нашли. Напишите объ…; образец: ¡Hola, vecinos! Busco un reloj de pulse… | — |

Сигнатура: `T(mission) HO HI HC HB HO HL O`

## Урок `busco_algo/quiz` — «Тест: Busco un abrigo que abrigue»

- **Цель:** проверить цели темы: искомая вещь, ткани, оплата.
- **Длина:** 16 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8, ввод 6, сборка 1; на слух и с голосом собеседника — 4. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 7 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + cando | Это тест по теме «Busco un abrigo que abrigue»: пятнадцать заданий. | — |
| 2 | I~: диктант | на слух «Busco unos zapatos que no me aprieten.» → Busco unos zapatos que no me aprieten | — |
| 3 | C~: выбор на слух | на слух «No hay nadie que cosa como ella.» → Никто не шьёт так, как она. | — |
| 4 | C~: выбор на слух | на слух «Está agotado, pero puede encargarlo.» → Распродано, но можно заказать. | — |
| 5 | C~: выбор на слух | на слух «Siéntate donde quieras.» → Садись где хочешь. | — |
| 6 | I: ввод | Quiero un coche que (gastar) ___ poco. → gaste | — |
| 7 | I: ввод | Tengo un coche que (gastar) ___ poco. → gasta | — |
| 8 | I: ввод | Aquí no hay nada que me (interesar) ___. → interese | — |
| 9 | I: ввод | Делай что хочешь. → Haz lo que quieras | — |
| 10 | I: ввод | Из какой это ткани? → ¿De qué tela es? | — |
| 11 | B: сборка | Este vestido no está a la venta. | — |
| 12 | Q: тест | Ese bolso cuesta una ___. → fortuna | — |
| 13 | Q: тест | La camisa es de ___: no pica. → algodón | — |
| 14 | Q: тест | No tengo monedas: no llevo ___. → suelto | — |
| 15 | Q: тест | Todos te miran: llamas la ___. → atención | — |
| 16 | Q: тест | ¿Conoces a alguien que ___ francés? → hable | — |

Сигнатура: `T(text+cando) I~ C~×3 I×5 B Q×5`
