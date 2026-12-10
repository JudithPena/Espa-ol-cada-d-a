# Тема 24 «El español y yo — испанский и я» · A2 — карта экранов

Цели темы: рассказать, как давно и зачем вы учите испанский; сказать, что вы умеете, что знаете и что вам трудно; заполнить анкету и продиктовать фамилию по буквам; записаться в языковую школу и поговорить на языковом обмене.

Карта собрана из сценария уроков (`node tools/site_map_gen.cjs --unit 24 --write`): для A2 порядок шагов
проектируется в `docs/a2_c2_curriculum_map.md` (первая тема — в `docs/a2_pilot_blueprint.md`), карта фиксирует результат.
Обозначения — `docs/site_slide_maps/README.md`.

## Урок `espanol_y_yo/intercambio` — «Языковой обмен»

- **Цель:** понять на слух разговор о том, кто как давно и зачем учит язык.
- **Длина:** 18 шагов, около 7 минут. **Новая лексика:** desde, desde hace, ¿Cuánto tiempo hace que...?, el idioma, la pronunciación, rápido.
- **Интерактив:** выбор 8, ввод 1, группы 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 1 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Мадрид, вечер языкового обмена. Ирина пришла впервые и знакомится с Диего. Послушайте раз… | — |
| 2 | C: выбор | ¿De dónde es Irina? → De Leópolis. | `intercambio` |
| 3 | C: выбор | ¿Qué idioma estudia Diego? → Inglés. | `intercambio` |
| 4 | W | новое слово: desde — с (какого-то момента) | — |
| 5 | W | новое слово: desde hace — уже (столько-то времени) | — |
| 6 | W | новое слово: ¿Cuánto tiempo hace que...? — как давно...? | — |
| 7 | W | новое слово: el idioma — язык (на котором говорят) | — |
| 8 | T: text + examples | В разговоре прозвучали два способа сказать, как давно что-то продолжается. Сравните их. | — |
| 9 | C: выбор | ¿Desde cuándo vive Irina en Madrid? → Desde enero. | `intercambio` |
| 10 | C: выбор | ¿Cuánto tiempo hace que Diego estudia inglés? → Dos años. | `intercambio` |
| 11 | C~: выбор на слух | на слух «Estudio inglés desde hace dos años.» → Я учу английский уже два года. | — |
| 12 | W | новое слово: la pronunciación — произношение | — |
| 13 | W | новое слово: rápido — быстро | — |
| 14 | C: выбор | ¿Para qué necesita Diego el inglés? → Para su trabajo. | `intercambio` |
| 15 | C: выбор | ¿Qué es difícil para Irina? → Entender a la gente cuando habla rápido. | `intercambio` |
| 16 | I~: диктант | на слух «Hace un año que estudio español.» → Hace un año que estudio español | — |
| 17 | S: группы | Кто это сказал?: Irina / Diego | `intercambio` |
| 18 | C: выбор | Вы согласны. → ¡Vale! ¡Perfecto! | — |

Сигнатура: `T(text+dialogue) C@intercambio×2 W×4 T(text+examples) C@intercambio×2 C~ W×2 C@intercambio×2 I~ S C`

## Урок `espanol_y_yo/desde_hace` — «Desde, desde hace, hace… que»

- **Цель:** сказать, с какого времени и как долго вы что-то делаете.
- **Длина:** 20 шагов, около 10 минут. **Новая лексика:** el verbo.
- **Интерактив:** выбор 5, ввод 8, сборка 2, группы 1, письмо 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 11 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: compare | С какого момента и как долго | — |
| 2 | W | новое слово: el verbo — глагол | — |
| 3 | C: выбор | Hace un año que estudio español. Какое слово здесь — el ver… → estudio | — |
| 4 | S: группы | Момент или срок?: desde… (момент) / desde hace… (срок) | — |
| 5 | I: ввод | Vivo en Valencia ___ tres años. → desde hace | — |
| 6 | I: ввод | Trabajo aquí ___ septiembre. → desde | — |
| 7 | I: ввод | Estudiamos español ___ seis meses. → desde hace | — |
| 8 | I: ввод | Carlos está en casa ___ las siete. → desde | — |
| 9 | T: compare | Как спросить | — |
| 10 | C: выбор | Вы живёте здесь два года. → Hace dos años. | — |
| 11 | C~: выбор на слух | на слух «Vivo aquí desde hace tres meses.» → Я живу здесь уже три месяца. | — |
| 12 | B: сборка | Hace seis meses que estudio español. | — |
| 13 | B: сборка | ¿Desde cuándo vives aquí? | — |
| 14 | I: ввод | Estudio inglés desde hace dos años. → Hace dos años que estudio inglés | — |
| 15 | I: ввод | Trabajo en un hospital desde hace un mes. → Hace un mes que trabajo en un hospital | — |
| 16 | I: ввод | Vivo en Madrid desde hace enero. → Vivo en Madrid desde enero | — |
| 17 | I: ввод | Estudio español desde un año. → Estudio español desde hace un año | — |
| 18 | O: письмо по признакам | ¿Cuánto tiempo hace que estudias español? Ответьте о себе о…; образец: Hace un año que estudio español. | — |
| 19 | Q: тест | Vivo aquí ___ 2020. → desde | — |
| 20 | Q: тест | ___ dos años que estudio español. → Hace | — |

Сигнатура: `T(compare) W C S I×4 T(compare) C C~ B×2 I×4 O Q×2`

## Урок `espanol_y_yo/para_que` — «¿Por qué? ¿Para qué?»

- **Цель:** объяснить, почему и для чего вы учите испанский.
- **Длина:** 18 шагов, около 8 минут. **Новая лексика:** ¿Para qué?, la cultura, el futuro, mejorar.
- **Интерактив:** выбор 4, ввод 5, сборка 2, группы 1, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + examples + compare | Ирина назвала сразу и причину, и цель. Чем отличаются эти два ответа? | — |
| 2 | W | новое слово: ¿Para qué? — для чего? зачем? | — |
| 3 | W | новое слово: la cultura — культура | — |
| 4 | W | новое слово: el futuro — будущее | — |
| 5 | W | новое слово: mejorar — улучшать; становиться лучше | — |
| 6 | S: группы | Причина или цель?: porque… / para… | — |
| 7 | I: ввод | Estudio español ___ quiero vivir en Sevilla. → porque | — |
| 8 | I: ввод | Estudio español ___ entender a mis amigos. → para | — |
| 9 | I: ввод | Estudio español ___ me encanta el idioma. → porque | — |
| 10 | I: ввод | Estudio español ___ mejorar mi futuro. → para | — |
| 11 | I: ввод | Estudio español para viajo por España. → Estudio español para viajar por España | — |
| 12 | C~: выбор на слух | на слух «Estudio español para trabajar en México.» → Чтобы работать в Мексике. | — |
| 13 | C~: выбор на слух | на слух «Estudio inglés porque lo necesito en el…» → Потому что он нужен мне на работе. | — |
| 14 | B: сборка | ¿Para qué estudias español? | — |
| 15 | B: сборка | Estudio español porque me encanta la cultura. | — |
| 16 | O: письмо по признакам | ¿Por qué o para qué estudias español? Напишите одну-две фра…; образец: Estudio español para viajar por España … | — |
| 17 | Q: тест | Estudio español ___ hablar con mi familia. → para | — |
| 18 | Q: тест | — ¿Por qué estudias inglés? — ___ lo necesito en el trabajo. → Porque | — |

Сигнатура: `T(text+examples+compare) W×4 S I×5 C~×2 B×2 O Q×2`

## Урок `espanol_y_yo/saber_conocer` — «Saber y conocer: два «знать»»

- **Цель:** сказать, что вы умеете, что знаете и с чем знакомы.
- **Длина:** 23 шага, около 10 минут. **Новая лексика:** saber, tocar, conducir.
- **Интерактив:** выбор 7, ввод 5, сборка 3, группы 1, письмо 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Ирина и Диего идут гулять. В их разговоре два разных глагола переводятся как «знать». Как… | — |
| 2 | W | новое слово: saber — знать; уметь | — |
| 3 | W | новое слово: tocar — играть (на инструменте); трогать | — |
| 4 | W | новое слово: conducir — водить машину | — |
| 5 | C: выбор | ¿Irina sabe dónde está el mercado? → No, no sabe. | `mercado` |
| 6 | C: выбор | ¿Qué sabe hacer Irina? → Cocinar comida ucraniana. | `mercado` |
| 7 | T: compare + conjugation + more | Saber или conocer? | — |
| 8 | S: группы | Saber или conocer?: saber / conocer | — |
| 9 | I: ввод | (yo) No ___ dónde están mis llaves. → sé | — |
| 10 | I: ввод | ¿(tú) ___ a mi amigo Carlos? → conoces | — |
| 11 | I: ввод | (yo) ___ Barcelona muy bien. → conozco | — |
| 12 | I: ввод | Mis padres no ___ hablar inglés. → saben | — |
| 13 | I: ввод | ¿(vosotros) ___ cocinar? → sabéis | — |
| 14 | T: compare | Не умею или не могу? | — |
| 15 | C: выбор | Вы умеете плавать, но сегодня болит нога. → Sé nadar, pero hoy no puedo. | — |
| 16 | C: выбор | Вы не знаете. → No, no sé. Lo siento. | — |
| 17 | C~: выбор на слух | на слух «¿Conoces a mi hermana?» → Ты знаком с моей сестрой? | — |
| 18 | B: сборка | ¿Sabes tocar la guitarra? | — |
| 19 | B: сборка | No conozco a tu hermana. | — |
| 20 | B: сборка | No sé conducir. | — |
| 21 | O: письмо по признакам | ¿Qué sabes hacer? Напишите, что вы умеете и чего не умеете.; образец: Sé cocinar y nadar, pero no sé tocar la… | — |
| 22 | Q: тест | — ¿___ a Lucía? — Sí, es mi amiga. → Conoces | — |
| 23 | Q: тест | No ___ conducir. → sé | — |

Сигнатура: `T(text+dialogue) W×3 C@mercado×2 T(compare+conjugation+more) S I×5 T(compare) C×2 C~ B×3 O Q×2`

## Урок `espanol_y_yo/me_cuesta` — «Me cuesta… Трудности и советы»

- **Цель:** сказать, что вам трудно, и дать простой совет.
- **Длина:** 25 шагов, около 11 минут. **Новая лексика:** me cuesta, el error, recordar, olvidar, el consejo, lo mejor es..., útil, fácil.
- **Интерактив:** выбор 4, ввод 6, сборка 2, пары 2, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: rule | Что вам трудно? — Me cuesta + действие или вещь: Me cuesta la pronunciación. Me cuesta en… | — |
| 2 | W | новое слово: me cuesta — мне трудно, мне тяжело даётся | — |
| 3 | W | новое слово: el error — ошибка | — |
| 4 | W | новое слово: recordar — помнить, запоминать | — |
| 5 | W | новое слово: olvidar — забывать | — |
| 6 | I: ввод | Me ___ la gramática. → cuesta | — |
| 7 | I: ввод | Me ___ las palabras largas. → cuestan | — |
| 8 | I: ввод | ¿Te ___ hablar por teléfono? → cuesta | — |
| 9 | I: ввод | A Tom le ___ los verbos. → cuestan | — |
| 10 | C~: выбор на слух | на слух «Me cuesta recordar las palabras nuevas.» → Мне трудно запоминать новые слова. | — |
| 11 | C~: выбор на слух | на слух «Siempre olvido los verbos.» → Я всегда забываю глаголы. | — |
| 12 | W | новое слово: el consejo — совет | — |
| 13 | W | новое слово: lo mejor es... — лучше всего… | — |
| 14 | W | новое слово: útil — полезный | — |
| 15 | W | новое слово: fácil — лёгкий, простой | — |
| 16 | T: compare | Как дать совет | — |
| 17 | M: пары | Проблема — совет: 4 пар (Me cuesta la pronunciaci… — Puedes escuchar música y……) | — |
| 18 | M: пары | Соедините пары: 5 пар (útil — полезный…) | — |
| 19 | B: сборка | Lo mejor es hablar mucho y no tener miedo. | — |
| 20 | B: сборка | Tienes que escuchar más español. | — |
| 21 | I: ввод | Мне трудно понимать фильмы. → Me cuesta entender las películas | — |
| 22 | I: ввод | Тебе нужно больше читать. → Tienes que leer más | — |
| 23 | O: письмо по признакам | ¿Qué te cuesta más en español? Напишите одну фразу о себе.; образец: Me cuesta entender a la gente cuando ha… | — |
| 24 | Q: тест | Me ___ los verbos. → cuestan | — |
| 25 | Q: тест | Другу трудно говорить по-испански. Какой совет вы дадите? → Lo mejor es practicar con amigos. | — |

Сигнатура: `T(rule) W×4 I×4 C~×2 W×4 T(compare) M×2 B×2 I×2 O Q×2`

## Урок `espanol_y_yo/datos` — «Анкета и алфавит»

- **Цель:** заполнить анкету и продиктовать фамилию по буквам.
- **Длина:** 21 шаг, около 9 минут. **Новая лексика:** deletrear, la letra.
- **Интерактив:** выбор 10, ввод 4, пары 1, письмо 1; на слух и с голосом собеседника — 7. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + table | Ирина записывается в языковую школу. Посмотрите на её анкету. | — |
| 2 | M: пары | Что в какой строке?: 5 пар (Nombre — Irina…) | — |
| 3 | C: выбор | irina.koval@correo.es → el correo electrónico | — |
| 4 | C: выбор | calle Mayor, 12, Madrid → la dirección | — |
| 5 | T: text + compare + compare + compare | Фамилию и почту в Испании часто просят продиктовать по буквам. У каждой буквы есть назван… | — |
| 6 | C~: выбор на слух | на слух «jota» → J | — |
| 7 | C~: выбор на слух | на слух «uve» → V | — |
| 8 | C~: выбор на слух | на слух «hache» → H | — |
| 9 | C~: выбор на слух | на слух «ge» → G | — |
| 10 | W | новое слово: deletrear — произносить по буквам | — |
| 11 | W | новое слово: la letra — буква | — |
| 12 | C: выбор | ¿Cuántas letras tiene la palabra «hola»? → Cuatro. | — |
| 13 | T: text | В адресе почты точка — punto, знак @ — arroba: ana punto lopez arroba correo punto es — э… | — |
| 14 | I~: диктант | на слух «ka, o, uve, a, ele» → Koval | — |
| 15 | I~: диктант | на слух «erre, u, i, zeta» → Ruiz | — |
| 16 | I: ввод | ¿Cómo se escribe «Torres»? Deletrea la palabra. → te, o, erre, erre, e, ese | — |
| 17 | I: ввод | Вас зовут Олег Коваль. Secretaria: ¿Puede deletrear su apel… → ka, o, uve, a, ele | — |
| 18 | C~: выбор на слух | на слух «ana punto lopez arroba correo punto es» → ana.lopez@correo.es | — |
| 19 | O: письмо по признакам | Напишите о себе три фразы: имя и фамилия, возраст, откуда в…; образец: Me llamo Oleg Koval. Tengo treinta años… | — |
| 20 | Q: тест | Что такое «el apellido»? → фамилия | — |
| 21 | Q: тест | Какую фамилию диктуют: «ele, o, pe, e, zeta»? → López | — |

Сигнатура: `T(text+table) M C×2 T(text+compare+compare+compare) C~×4 W×2 C T(text) I~×2 I×2 C~ O Q×2`

## Урок `espanol_y_yo/lectura` — «Tres estudiantes, tres historias»

- **Цель:** понять три истории учеников и написать свою.
- **Длина:** 16 шагов, около 11 минут. **Новая лексика:** la canción, el compañero / la compañera, a menudo, la historia.
- **Интерактив:** выбор 7, ввод 2, группы 1, письмо 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: la canción — песня | — |
| 2 | W | новое слово: el compañero / la compañera — товарищ, коллега, одноклассник | — |
| 3 | W | новое слово: a menudo — часто | — |
| 4 | W | новое слово: la historia — история, рассказ | — |
| 5 | T: text + reading | Три ученика рассказывают, зачем им испанский и что им трудно. | — |
| 6 | S: группы | ¿Quién?: Olga / Tom / Li | `historias` |
| 7 | C: выбор | ¿Cuánto tiempo hace que Tom estudia español? → Seis meses. | `historias` |
| 8 | C: выбор | ¿Para qué estudia español Li? → Para trabajar en un restaurante. | `historias` |
| 9 | C: выбор | ¿Qué le cuesta a Olga? → La gramática. | `historias` |
| 10 | C: выбор | ¿Quién practica español en el trabajo? → Olga. | `historias` |
| 11 | I: ввод | ¿Desde cuándo vive Li en Madrid? → Desde septiembre | `historias` |
| 12 | I: ввод | Как в тексте сказано «не бояться ошибок»? → no tener miedo de los errores | `historias` |
| 13 | C~: выбор на слух | на слух «Escucho canciones a menudo.» → Я часто слушаю песни. | — |
| 14 | C: выбор | Mis ___ de clase son de China y de Italia. → compañeros | — |
| 15 | C: выбор | La ___ de Olga es muy bonita: vive en Valencia y trabaja en… → historia | — |
| 16 | O: письмо по признакам | Напишите свою историю, 4–5 фраз: кто вы и откуда · давно ли…; образец: Me llamo Irina y soy de Leópolis. Hace … | — |

Сигнатура: `W×4 T(text+reading) S C@historias×4 I@historias×2 C~ C×2 O`

## Урок `espanol_y_yo/mision` — «Запись в школу и языковой обмен»

- **Цель:** записаться в языковую школу и рассказать о себе на языковом обмене.
- **Длина:** 20 шагов, около 15 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 3, ввод 5, сборка 1, письмо 6; на слух и с голосом собеседника — 13. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 12 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: mission | Языковая школа | — |
| 2 | H: ход разговора (сборка) | Secretaria: Buenos días. ¿Quiere estudiar español aquí? → собрать: Sí, quiero estudiar español. | — |
| 3 | H: ход разговора (ввод) | Secretaria: Muy bien. ¿Cómo se llama? → написать: Me llamo Oleg Koval | — |
| 4 | H: ход разговора (ввод) | Secretaria: ¿Puede deletrear su apellido? → написать: ka, o, uve, a, ele | — |
| 5 | H: ход разговора (ввод) | Secretaria: ¿Cuántos años tiene? → написать: Tengo treinta años | — |
| 6 | H: ход разговора (ввод) | Secretaria: ¿De dónde es? → написать: Soy de Ucrania | — |
| 7 | H: ход разговора (ввод) | Secretaria: ¿Cuánto tiempo hace que estudia español? → написать: Hace un año | — |
| 8 | H: ход разговора (письмо) | Secretaria: ¿Y para qué necesita el español? → ответить от себя; образец: Para trabajar en España. | — |
| 9 | HL: лента разговора | весь разговор «В школе»; Secretaria: Perfecto. Muchas gracias. | — |
| 10 | T: text + dialogue | Вечером школа присылает вам аудио. Послушайте его: текста нет. | — |
| 11 | C: выбор | ¿Cuándo empieza la clase? → El lunes a las diez. | `mensaje` |
| 12 | C: выбор | ¿Cómo se llama la profesora? → Carmen. | `mensaje` |
| 13 | T: mission | Языковой обмен | — |
| 14 | H: ход разговора (письмо) | Diego: ¡Hola! ¿Cuánto tiempo hace que estudias español? → ответить от себя; образец: Hace un año que estudio español. | — |
| 15 | H: ход разговора (письмо) | Diego: ¿Y por qué estudias español? → ответить от себя; образец: Porque me gusta el idioma y para viajar. | — |
| 16 | H: ход разговора (письмо) | Diego: ¿Qué te cuesta más? → ответить от себя; образец: Me cuesta entender a la gente cuando ha… | — |
| 17 | H: ход разговора (письмо) | Diego: A mí me cuesta la pronunciación del inglés. ¿Tien… → ответить от себя; образец: Lo mejor es escuchar canciones en inglé… | — |
| 18 | H: ход разговора (письмо) | Diego: ¡Gracias, es un consejo muy útil! ¿Sabes hablar o… → ответить от себя; образец: Sí, sé hablar ucraniano e inglés. | — |
| 19 | H: ход разговора (выбор) | Diego: ¡Qué bien! ¿Hablamos media hora en español y medi… → выбрать: ¡Vale! ¡Perfecto! | — |
| 20 | HL: лента разговора | весь разговор «На языковом обмене»; Diego: ¡Genial! | — |

Сигнатура: `T(mission) HB HI×5 HO HL T(text+dialogue) C@mensaje×2 T(mission) HO×5 HC HL`

## Урок `espanol_y_yo/uso_final_lectura` — «Встреча в парке»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 2 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 2; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Я хочу сказать тебе одну вещь. Quiero decirte una ___. (вещ… → cosa | — |
| 2 | I: ввод | ¿Salimos a ___ por el parque? (гулять) → pasear | — |

Сигнатура: `I×2`

## Урок `espanol_y_yo/vocab_estudios_a2` — «Университет, перевод и чтение (facultad, traducir, lectura)»

- **Цель:** говорить об учёбе на факультете, переводе, диктантах, оценках и литературе.
- **Длина:** 16 шагов, около 6 минут. **Новая лексика:** la facultad, el traductor / la traductora, traducir, la nota, el dictado, la lectura, el artículo, la literatura.
- **Интерактив:** выбор 3, ввод 3, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: la facultad — факультет | — |
| 2 | W | новое слово: el traductor / la traductora — переводчик / переводчица | — |
| 3 | W | новое слово: traducir — переводить | — |
| 4 | W | новое слово: la nota — оценка; заметка, записка | — |
| 5 | T: tip + more | Глаголы на -ducir (traducir) и многие глаголы на -cer (conocer) в форме yo получают -zco:… | — |
| 6 | W | новое слово: el dictado — диктант | — |
| 7 | W | новое слово: la lectura — чтение | — |
| 8 | W | новое слово: el artículo — статья; артикль | — |
| 9 | W | новое слово: la literatura — литература | — |
| 10 | C~: выбор на слух | на слух «Traduzco un artículo de literatura espa…» → переводит статью по испанской литературе | — |
| 11 | C~: выбор на слух | на слух «Mi amiga estudia en la facultad y saca …» → о подруге, которая учится на факультете… | — |
| 12 | C: выбор | Какая форма «я» у глагола «traducir»? → traduzco | — |
| 13 | M: пары | Соедините пары: 6 пар (la facultad — факультет…) | — |
| 14 | I: ввод | Я перевожу статью. → Traduzco un artículo | — |
| 15 | I: ввод | чтение → la lectura | — |
| 16 | I: ввод | факультет → la facultad | — |

Сигнатура: `W×4 T(tip+more) W×4 C~×2 C M I×3`

## Урок `espanol_y_yo/vocab_gramatica_a2` — «Язык грамматики (sustantivo, adjetivo, pronombre, gerundio)»

- **Цель:** понимать грамматические термины на испанском (sustantivo, adjetivo, pronombre, preposición, infinitivo, gerundio, masculino, femenino).
- **Длина:** 17 шагов, около 6 минут. **Новая лексика:** el sustantivo, el adjetivo, el pronombre, la preposición, el infinitivo, el gerundio, masculino/a, femenino/a.
- **Интерактив:** выбор 3, ввод 4, пары 1, группы 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el sustantivo — имя существительное | — |
| 2 | W | новое слово: el adjetivo — имя прилагательное | — |
| 3 | W | новое слово: el pronombre — местоимение | — |
| 4 | W | новое слово: la preposición — предлог | — |
| 5 | W | новое слово: el infinitivo — инфинитив | — |
| 6 | W | новое слово: el gerundio — герундий | — |
| 7 | W | новое слово: masculino/a — мужской (род) | — |
| 8 | W | новое слово: femenino/a — женский (род) | — |
| 9 | S: группы | Распределите по категориям: Sustantivo / Adjetivo / Pronombre / Preposición | — |
| 10 | C~: выбор на слух | на слух «Después de la preposición «para» usamos…» → после предлога para ставится инфинитив | — |
| 11 | C~: выбор на слух | на слух «El sustantivo «mesa» es femenino.» → женского рода | — |
| 12 | C: выбор | К какой части речи относится слово «estudiando»? → el gerundio | — |
| 13 | M: пары | Соедините пары: 6 пар (el sustantivo — существительное…) | — |
| 14 | I: ввод | существительное → el sustantivo | — |
| 15 | I: ввод | прилагательное → el adjetivo | — |
| 16 | I: ввод | мужской (род) → masculino | — |
| 17 | I: ввод | женский (род) → femenino | — |

Сигнатура: `W×8 S C~×2 C M I×4`

## Урок `espanol_y_yo/escucha_vocab_estudios_a2` — «На слух · В университете»

- **Цель:** понять реплики на тему «В университете».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: interesante — интересный. | — |
| 2 | C~: выбор на слух | на слух «Estudio en la facultad de idiomas.» → Я учусь на факультете языков. | — |
| 3 | C~: выбор на слух | на слух «Mi prima es traductora de español.» → Моя двоюродная сестра — переводчица исп… | — |
| 4 | C~: выбор на слух | на слух «Traduzco un artículo al español.» → Я перевожу статью на испанский. | — |
| 5 | C~: выбор на слух | на слух «Tengo muy buenas notas en español.» → У меня очень хорошие оценки по испанско… | — |
| 6 | C~: выбор на слух | на слух «Hoy hacemos un dictado en clase.» → Сегодня на уроке мы пишем диктант. | — |
| 7 | C~: выбор на слух | на слух «Me encanta la lectura por la noche.» → Я обожаю чтение по вечерам. | — |
| 8 | C~: выбор на слух | на слух «Leo un artículo interesante en el perió…» → Я читаю интересную статью в газете. | — |
| 9 | C~: выбор на слух | на слух «Me interesa mucho la literatura español…» → Меня очень интересует испанская литерат… | — |

Сигнатура: `T(tip+tip) C~×8`

## Урок `espanol_y_yo/repaso_final_1` — «Вспоминаем · поздравляю · удачи»

- **Цель:** использовать знакомые слова темы «Финал».
- **Длина:** 2 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 2; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Поздравляю! Ты закончил тест. ¡___! Has terminado el test. → Enhorabuena | — |
| 2 | I: ввод | Завтра у меня экзамен. Удачи! Mañana tengo un examen. ¡___! → Mucha suerte | — |

Сигнатура: `I×2`

## Урок `espanol_y_yo/vocab_aula_a2` — «Школа, канцтовары и способы учёбы (método, boli, carpeta, primaria)»

- **Цель:** назвать школьные принадлежности, начальную школу, частные уроки и способ обучения.
- **Длина:** 16 шагов, около 6 минут. **Новая лексика:** el método, el tipo, el boli, la goma, la carpeta, la regla, el cole, la primaria.
- **Интерактив:** выбор 3, ввод 4, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el método — метод, способ | — |
| 2 | W | новое слово: el tipo — тип, вид | — |
| 3 | W | новое слово: el boli — ручка (разг. от bolígrafo) | — |
| 4 | W | новое слово: la goma — ластик, резинка | — |
| 5 | W | новое слово: la carpeta — папка | — |
| 6 | W | новое слово: la regla — правило; линейка | — |
| 7 | W | новое слово: el cole — школа (разг. от colegio) | — |
| 8 | W | новое слово: la primaria — начальная школа | — |
| 9 | C~: выбор на слух | на слух «En mi carpeta llevo un boli, una goma y…» → ручка, ластик и линейка | — |
| 10 | C~: выбор на слух | на слух «Este método es muy bueno para las clase…» → для частных уроков | — |
| 11 | C: выбор | Разговорное сокращение от «el colegio»: → el cole | — |
| 12 | M: пары | Соедините пары: 6 пар (el método — метод, способ…) | — |
| 13 | I: ввод | папка → la carpeta | — |
| 14 | I: ввод | ластик → la goma | — |
| 15 | I: ввод | начальная школа → la primaria | — |
| 16 | I: ввод | метод → el método | — |

Сигнатура: `W×8 C~×2 C M I×4`

## Урок `espanol_y_yo/escucha_vocab_gramatica_a2` — «На слух · Разбираем предложение»

- **Цель:** понять реплики на тему «Разбираем предложение».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: concuerda — согласуется. | — |
| 2 | C~: выбор на слух | на слух ««Casa» es un sustantivo femenino.» → «Casa» — существительное женского рода. | — |
| 3 | C~: выбор на слух | на слух «El adjetivo concuerda con el sustantivo.» → Прилагательное согласуется с существите… | — |
| 4 | C~: выбор на слух | на слух ««Yo» y «tú» son pronombres.» → «Yo» и «tú» — местоимения. | — |
| 5 | C~: выбор на слух | на слух ««Para» y «desde» son preposiciones.» → «Para» и «desde» — предлоги. | — |
| 6 | C~: выбор на слух | на слух «Después de «para» usamos el infinitivo.» → После «para» мы используем инфинитив. | — |
| 7 | C~: выбор на слух | на слух ««Hablando» y «comiendo» son formas de g…» → «Hablando» и «comiendo» — формы герунди… | — |
| 8 | C~: выбор на слух | на слух ««Libro» es un sustantivo masculino.» → «Libro» — существительное мужского рода. | — |
| 9 | C~: выбор на слух | на слух ««Palabra» es un sustantivo femenino.» → «Palabra» — существительное женского ро… | — |

Сигнатура: `T(tip+tip) C~×8`

## Урок `espanol_y_yo/vocab_acciones_estudio` — «Действия на уроке (apuntar, repasar, corregir, borrar, faltar)»

- **Цель:** использовать учебные глаголы (apuntar, repasar, corregir, borrar, copiar, indicar, mostrar, faltar).
- **Длина:** 18 шагов, около 6 минут. **Новая лексика:** apuntar, repasar, corregir, borrar, copiar, indicar, mostrar, faltar.
- **Интерактив:** выбор 4, ввод 4, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: apuntar — записывать, помечать | — |
| 2 | W | новое слово: repasar — повторять, проверять | — |
| 3 | W | новое слово: corregir — исправлять | — |
| 4 | W | новое слово: borrar — стирать, удалять | — |
| 5 | T: tip | «Пропустить занятие / отсутствовать на» — faltar a: Hoy Ana falta a clase. Второе значени… | — |
| 6 | W | новое слово: copiar — копировать, списывать | — |
| 7 | W | новое слово: indicar — указывать, показывать | — |
| 8 | W | новое слово: mostrar — показывать | — |
| 9 | W | новое слово: faltar — отсутствовать (faltar a); не хватать | — |
| 10 | C~: выбор на слух | на слух «Apunto las palabras nuevas y las repaso…» → записывает новые слова и повторяет их к… | — |
| 11 | C~: выбор на слух | на слух «Nunca falto a clase porque me encanta a…» → потому что обожает учиться | — |
| 12 | C: выбор | Какой глагол значит «исправлять»? → corregir | — |
| 13 | C: выбор | Какой глагол значит «указывать»? → indicar | — |
| 14 | M: пары | Соедините пары: 6 пар (apuntar — записывать…) | — |
| 15 | I: ввод | повторять → repasar | — |
| 16 | I: ввод | копировать → copiar | — |
| 17 | I: ввод | указывать → indicar | — |
| 18 | I: ввод | стирать → borrar | — |

Сигнатура: `W×4 T(tip) W×4 C~×2 C×2 M I×4`

## Урок `espanol_y_yo/escucha_vocab_aula_a2` — «На слух · Что взять на занятия?»

- **Цель:** понять реплики на тему «Что взять на занятия?».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: ejercicios — упражнения, Guardo — я храню, apuntes — … | — |
| 2 | C~: выбор на слух | на слух «Este método de estudio es muy útil.» → Этот метод обучения очень полезен. | — |
| 3 | C~: выбор на слух | на слух «¿Qué tipo de ejercicios prefieres?» → Какой вид упражнений ты предпочитаешь? | — |
| 4 | C~: выбор на слух | на слух «¿Tienes un boli azul?» → У тебя есть синяя ручка? | — |
| 5 | C~: выбор на слух | на слух «Uso la goma para los errores.» → Я пользуюсь ластиком при ошибках. | — |
| 6 | C~: выбор на слух | на слух «Guardo mis apuntes en una carpeta.» → Я храню записи в папке. | — |
| 7 | C~: выбор на слух | на слух «Esta regla de gramática es fácil.» → Это правило грамматики лёгкое. | — |
| 8 | C~: выбор на слух | на слух «Mi sobrino va al cole todos los días.» → Мой племянник ходит в школу каждый день. | — |
| 9 | C~: выбор на слух | на слух «En la primaria aprendemos a leer y escr…» → В начальной школе мы учимся читать и пи… | — |

Сигнатура: `T(tip+tip) C~×8`

## Урок `espanol_y_yo/vocab_progreso_a2` — «Прогресс в языке (castellano, poco a poco, comenzar, acabar)»

- **Цель:** говорить о прогрессе (poco a poco, comenzar, acabar de, continuar, resultado, voz, carnet, clases particulares).
- **Длина:** 17 шагов, около 6 минут. **Новая лексика:** el castellano, el resultado, la voz, el carnet, comenzar, acabar, continuar, poco a poco.
- **Интерактив:** выбор 4, ввод 3, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 3 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: el castellano — испанский (кастильский) язык | — |
| 2 | W | новое слово: el resultado — результат | — |
| 3 | W | новое слово: la voz — голос (en voz alta — вслух) | — |
| 4 | W | новое слово: el carnet — удостоверение (carnet de estudiante / d… | — |
| 5 | T: tip | acabar de + инфинитив — одна из самых частых перифраз в Испании: означает «только что сде… | — |
| 6 | W | новое слово: comenzar — начинать | — |
| 7 | W | новое слово: acabar — заканчивать (acabar de + инф. — только … | — |
| 8 | W | новое слово: continuar — продолжать | — |
| 9 | W | новое слово: poco a poco — понемногу, постепенно | — |
| 10 | C~: выбор на слух | на слух «Acabo de leer el artículo en voz alta.» → только что прочитал статью вслух | — |
| 11 | C~: выбор на слух | на слух «Poco a poco tengo mejores resultados en…» → понемногу результаты становятся лучше | — |
| 12 | C: выбор | Как сказать «студенческий билет»? → el carnet de estudiante | — |
| 13 | C: выбор | Синоним глагола «empezar» (начинать): → comenzar | — |
| 14 | M: пары | Соедините пары: 6 пар (el castellano — кастильский (испанский)…) | — |
| 15 | I: ввод | удостоверение → el carnet | — |
| 16 | I: ввод | продолжать → continuar | — |
| 17 | I: ввод | Я только что закончил. → Acabo de terminar | — |

Сигнатура: `W×4 T(tip) W×4 C~×2 C×2 M I×3`

## Урок `espanol_y_yo/escucha_vocab_acciones_estudio` — «На слух · Проверяем тетрадь»

- **Цель:** понять реплики на тему «Проверяем тетрадь».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip | Apuntar — записать, repasar — вернуться к уже изученному. Эти действия обычно идут одно з… | — |
| 2 | C~: выбор на слух | на слух «Apunto las palabras nuevas en mi libret…» → Я записываю новые слова в тетрадь. | — |
| 3 | C~: выбор на слух | на слух «Siempre repaso antes del examen.» → Я всегда повторяю перед экзаменом. | — |
| 4 | C~: выбор на слух | на слух «La profesora corrige los errores.» → Преподавательница исправляет ошибки. | — |
| 5 | C~: выбор на слух | на слух «Borro el error con la goma.» → Я стираю ошибку ластиком. | — |
| 6 | C~: выбор на слух | на слух «Copiamos el ejemplo de la pizarra.» → Мы переписываем пример с доски. | — |
| 7 | C~: выбор на слух | на слух «El profesor indica la página correcta.» → Преподаватель указывает правильную стра… | — |
| 8 | C~: выбор на слух | на слух «Te muestro mis notas.» → Я показываю тебе свои записи. | — |
| 9 | C~: выбор на слух | на слух «Nunca falto a clase de español.» → Я никогда не пропускаю урок испанского. | — |

Сигнатура: `T(tip) C~×8`

## Урок `espanol_y_yo/drill_espanol` — «Тренажёр: оценки сложности, наречия на -mente и частные уроки»

- **Цель:** использовать прилагательные оценки (exacto, falso, simple, sencillo, complicado, común, singular), наречие exactamente и las clases particulares.
- **Длина:** 18 шагов, около 7 минут. **Новая лексика:** exacto/a, falso/a, sencillo/a, simple, complicado/a, común, singular, las clases particulares.
- **Интерактив:** выбор 4, ввод 3, сборка 1, пары 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: exacto/a — точный (exactamente — точно, ровно) | — |
| 2 | W | новое слово: falso/a — ложный, неверный | — |
| 3 | W | новое слово: sencillo/a — простой, несложный | — |
| 4 | W | новое слово: simple — простой | — |
| 5 | T: tip | Наречия образа действия образуются от формы женского рода прилагательного + -mente: exact… | — |
| 6 | W | новое слово: complicado/a — сложный, запутанный | — |
| 7 | W | новое слово: común — общий, распространённый | — |
| 8 | W | новое слово: singular — единственное число (грам.) | — |
| 9 | W | новое слово: las clases particulares — частные уроки | — |
| 10 | C~: выбор на слух | на слух «Es un error muy común, pero la regla es…» → о частой ошибке и простом правиле | — |
| 11 | C~: выбор на слух | на слух «Tomo clases particulares desde hace exa…» → ровно два месяца | — |
| 12 | C: выбор | Антоним слова «sencillo» (простой): → complicado | — |
| 13 | C: выбор | В каком числе стоит слово «libro»? → en singular | — |
| 14 | M: пары | Соедините пары: 6 пар (exacto — точный…) | — |
| 15 | I: ввод | точно, ровно → exactamente | — |
| 16 | I: ввод | Это очень частая ошибка. → Es un error muy común | — |
| 17 | I: ввод | Эта тема сложная. → Este tema es complicado | — |
| 18 | B: сборка | Tomo clases particulares desde hace seis meses. | — |

Сигнатура: `W×4 T(tip) W×4 C~×2 C×2 M I×3 B`

## Урок `espanol_y_yo/escucha_vocab_progreso_a2` — «На слух · После экзамена»

- **Цель:** понять реплики на тему «После экзамена».
- **Длина:** 9 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: tip + tip | Слова, которые встретятся в записи: ejercicio — упражнение. | — |
| 2 | C~: выбор на слух | на слух «En España muchos llaman castellano al e…» → В Испании многие называют испанский кас… | — |
| 3 | C~: выбор на слух | на слух «Estoy muy contento con el resultado.» → Я очень доволен результатом. | — |
| 4 | C~: выбор на слух | на слух «Leo el texto en voz alta para practicar.» → Я читаю текст вслух, чтобы практиковать… | — |
| 5 | C~: выбор на слух | на слух «Tengo el carnet de estudiante.» → У меня есть студенческий билет. | — |
| 6 | C~: выбор на слух | на слух «Comienzo a entender casi todo.» → Я начинаю понимать почти всё. | — |
| 7 | C~: выбор на слух | на слух «Acabo de terminar el ejercicio.» → Я только что закончил упражнение. | — |
| 8 | C~: выбор на слух | на слух «Continuamos estudiando poco a poco.» → Мы продолжаем учиться понемногу. | — |
| 9 | C~: выбор на слух | на слух «Poco a poco hablo mejor.» → Понемногу я говорю лучше. | — |

Сигнатура: `T(tip+tip) C~×8`

## Урок `espanol_y_yo/escucha_drill_espanol` — «На слух · Отзыв о курсе»

- **Цель:** понять реплики на тему «Отзыв о курсе».
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8; на слух и с голосом собеседника — 8. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Esta es la respuesta exacta.» → Это точный ответ. | — |
| 2 | C~: выбор на слух | на слух «Esta frase es falsa.» → Эта фраза неверная. | — |
| 3 | C~: выбор на слух | на слух «Es una regla muy sencilla.» → Это очень простое правило. | — |
| 4 | C~: выбор на слух | на слух «Es una idea muy simple.» → Это очень простая идея. | — |
| 5 | C~: выбор на слух | на слух «Este tema es un poco complicado.» → Эта тема немного сложная. | — |
| 6 | C~: выбор на слух | на слух «Es un error muy común.» → Это очень частая ошибка. | — |
| 7 | C~: выбор на слух | на слух ««Libro» está en singular.» → «Libro» стоит в единственном числе. | — |
| 8 | C~: выбор на слух | на слух «Tomo clases particulares de español.» → Я беру частные уроки испанского. | — |

Сигнатура: `C~×8`

## Урок `espanol_y_yo/quiz` — «Тест: El español y yo»

- **Цель:** проверить цели темы — срок и цель, saber и conocer, трудности, советы, учёба и анкета.
- **Длина:** 16 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8, ввод 6, сборка 1; на слух и с голосом собеседника — 4. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 7 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + cando | Это тест по теме «El español y yo». | — |
| 2 | I~: диктант | на слух «Vivo en Madrid desde enero.» → Vivo en Madrid desde enero | — |
| 3 | C~: выбор на слух | на слух «Hace dos años que estudio inglés.» → Я учу английский уже два года. | — |
| 4 | C~: выбор на слух | на слух «ge, a, erre, ce, i, a» → García | — |
| 5 | C~: выбор на слух | на слух «Acabo de repasar las reglas en voz alta.» → только что повторил правила вслух | — |
| 6 | I: ввод | Estudio español ___ seis meses. → desde hace | — |
| 7 | I: ввод | (yo) No ___ dónde está el banco. → sé | — |
| 8 | I: ввод | (yo, traducir) ___ un artículo. → Traduzco | — |
| 9 | I: ввод | Vivo aquí desde hace un año. → Hace un año que vivo aquí | — |
| 10 | I: ввод | Скажите по-испански: «Лучше всего — много говорить». → Lo mejor es hablar mucho | — |
| 11 | B: сборка | ¿Cuánto tiempo hace que estudias español? | — |
| 12 | Q: тест | Estudio español ___ trabajar en Sevilla. → para | — |
| 13 | Q: тест | ¿___ a mi hermano? → Conoces | — |
| 14 | Q: тест | A Olga le ___ la gramática. → cuesta | — |
| 15 | Q: тест | Что такое «la dirección»? → адрес | — |
| 16 | Q: тест | Что значит «Acabo de terminar»? → Я только что закончил. | — |

Сигнатура: `T(text+cando) I~ C~×3 I×5 B Q×5`
