# Тема 45 «¿Qué tiempo hará? — погода и стихия» · B1 — карта экранов

Цели темы: понять прогноз погоды и рассказать, что будет завтра; предсказать и пообещать: lloverá, te llamaré; поставить условие: si hace sol, iremos a la playa; рассказать о стихийном бедствии: hubo una tormenta, no había luz.

Карта собрана из сценария уроков (`node tools/site_map_gen.cjs --unit 45 --write`): для A2 порядок шагов
проектируется в `docs/a2_c2_curriculum_map.md` (первая тема — в `docs/a2_pilot_blueprint.md`), карта фиксирует результат.
Обозначения — `docs/site_slide_maps/README.md`.

## Урок `que_tiempo_hara/galicia` — «¿Lloverá en Galicia?»

- **Цель:** понять спор о прогнозе погоды.
- **Длина:** 18 шагов, около 8 минут. **Новая лексика:** la probabilidad, despejado/a, mañana será martes.
- **Интерактив:** выбор 6, ввод 4, сборка 1, пары 2; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + dialogue | Через три дня Ирина и Диего едут в Галисию. Диего смотрит прогноз каждый час. Послушайте … | — |
| 2 | C: выбор | ¿Qué miedo tiene Diego? → Tiene miedo del mal tiempo. | `pronostico` |
| 3 | C: выбор | ¿Qué quiere hacer Irina si llueve? → Visitar un museo. | `pronostico` |
| 4 | C: выбор | ¿Qué dice el móvil al final? → Que el domingo hará buen tiempo. | `pronostico` |
| 5 | W | новое слово: la probabilidad — вероятность | — |
| 6 | W | новое слово: despejado/a — ясный, безоблачный | — |
| 7 | W | новое слово: mañana será martes — завтра будет вторник | — |
| 8 | M: пары | Найдите пары по памяти: 3 пар (la probabilidad — вероятность…) | — |
| 9 | M: пары | Соедините пары: 3 пар (la probabilidad — вероятность…) | — |
| 10 | T: text | Чтобы сказать, что будет, Диего не всегда берёт va a llover. У испанского есть и будущее … | — |
| 11 | C~: выбор на слух | на слух «El sábado lloverá en el norte.» → Будет дождь. | — |
| 12 | C: выбор |  → despejado/a | — |
| 13 | I: ввод | вероятность → la probabilidad | — |
| 14 | I: ввод | завтра будет вторник → mañana será martes | — |
| 15 | C~: выбор на слух | на слух «El sábado llovió en el norte.» → Был дождь. | — |
| 16 | I: ввод | Вероятность снега очень низкая. La ___ de nieve es muy baja. → probabilidad | — |
| 17 | I: ввод | Завтра нас ждёт ясная ночь. Mañana tendremos una noche ___. → despejada | — |
| 18 | B: сборка | Hoy es lunes y mañana será martes. | — |

Сигнатура: `T(text+dialogue) C@pronostico×3 W×3 M×2 T(text) C~ V I×2 C~ I×2 B`

## Урок `que_tiempo_hara/futuro` — «Lloverá, tendremos, habrá»

- **Цель:** сказать, что произойдёт.
- **Длина:** 18 шагов, около 8 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 7, ввод 6, сборка 1, письмо 1; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: conjugation + note | Будущее: инфинитив + окончание | — |
| 2 | C: выбор | «Llegaremos a las ocho». → Мы приедем. | — |
| 3 | C: выбор | «¿Comerás con nosotros?» → Ты поешь. | — |
| 4 | C: выбор | «Mis padres lo pagarán todo». → Они заплатят. | — |
| 5 | I: ввод | Mañana (llamar, yo) ___ al hotel. → llamaré | — |
| 6 | I: ввод | Esta noche (nevar) ___ en la montaña. → nevará | — |
| 7 | I: ввод | En Galicia (comer, nosotros) ___ marisco. → comeremos | — |
| 8 | T: table | Одиннадцать глаголов меняют основу | — |
| 9 | C: выбор | Mañana ___ mucho frío. → hará | — |
| 10 | C: выбор | ¿A qué hora ___ vosotros? → saldréis | — |
| 11 | C: выбор | No ___ tiempo de ver la catedral. → tendremos | — |
| 12 | I: ввод | El lunes (haber) ___ tormentas en el norte. → habrá | — |
| 13 | I: ввод | Te lo (decir, yo) ___ mañana. → diré | — |
| 14 | I: ввод | Mis amigos (venir) ___ el domingo. → vendrán | — |
| 15 | T: compare | Два способа сказать о будущем | — |
| 16 | C: выбор | Пообещайте. → Sí, te escribiré todos los días. | — |
| 17 | B: сборка | Mañana hará sol en toda España. | — |
| 18 | O: письмо по признакам | Что изменится в вашей жизни через десять лет? Напишите три …; образец: Dentro de diez años viviré cerca del ma… | — |

Сигнатура: `T(conjugation+note) C×3 I×3 T(table) C×3 I×3 T(compare) C B O`

## Урок `que_tiempo_hara/vocab_cielo` — «El cielo de esta tarde»

- **Цель:** рассказать, как меняется небо.
- **Длина:** 37 шагов, около 16 минут. **Новая лексика:** nublarse, cubierto/a, aclararse, despejarse, el arco iris, la sombra, brillar, ¡Vaya tiempo tan bueno!.
- **Интерактив:** выбор 12, ввод 9, сборка 1, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 10 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Диего снимает небо из окна и подписывает каждую фотографию. | — |
| 2 | W | новое слово: nublarse — заволакиваться тучами | — |
| 3 | W | новое слово: cubierto/a — затянутый тучами; покрытый | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (nublarse — заволакиваться тучами…) | — |
| 5 | W | новое слово: aclararse — проясняться | — |
| 6 | W | новое слово: despejarse — проясняться, расчищаться | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (aclararse — проясняться…) | — |
| 8 | C: выбор |  → cubierto/a | — |
| 9 | I: ввод | заволакиваться тучами → nublarse | — |
| 10 | M: пары | Соедините пары: 4 пар (nublarse — заволакиваться тучами…) | — |
| 11 | W | новое слово: el arco iris — радуга | — |
| 12 | W | новое слово: la sombra — тень | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (el arco iris — радуга…) | — |
| 14 | I~: диктант | на слух «aclararse» → aclararse | — |
| 15 | I: ввод | проясняться, расчищаться → despejarse | — |
| 16 | W | новое слово: brillar — сиять, блестеть | — |
| 17 | W | новое слово: ¡Vaya tiempo tan bueno! — Какая чудесная погода! | — |
| 18 | M: пары | Найдите пары по памяти: 3 пар (brillar — сиять, блестеть…) | — |
| 19 | I: ввод | Vamos a ___, hace calor.Пойдём в тень, жарко. → la sombra | — |
| 20 | C: выбор | Después de la lluvia salió el ___. — После дождя появилась … → arco iris | — |
| 21 | C: выбор | Dejé el coche a la ___. — Я оставил машину в тени. → sombra | — |
| 22 | C: выбор | Esta noche las estrellas ___ mucho. — Этой ночью звёзды ярк… → brillan | — |
| 23 | I: ввод | сиять, блестеть → brillar | — |
| 24 | C: выбор | ___ hace hoy! — Какая чудесная сегодня погода! → ¡Vaya tiempo tan bueno | — |
| 25 | T: reading | Fotos desde mi ventana | — |
| 26 | C: выбор | ¿Qué tiempo hacía a las nueve? → Estaba nublado. | `ventana` |
| 27 | C: выбор | ¿Cuándo salió el arco iris? → Después de la lluvia. | `ventana` |
| 28 | C: выбор | ¿Cuál es el problema de Diego? → El tiempo cambia todo el día. | `ventana` |
| 29 | I: ввод | После обеда на побережье станет облачно. Por la tarde ___ e… → se nublará | — |
| 30 | I: ввод | День начался с пасмурного неба. El día empezó con el cielo … → cubierto | — |
| 31 | I: ввод | Если погода прояснится, мы выйдем. Si el tiempo ___, saldre… → se aclara | — |
| 32 | I: ввод | Наконец небо расчистилось. Por fin ___ el cielo. → se ha despejado | — |
| 33 | C~: выбор на слух | на слух «Dejé el coche a la sombra.» → Я оставил машину в тени. | — |
| 34 | C~: выбор на слух | на слух «El sol brilla sobre el mar.» → Солнце сияет над морем. | — |
| 35 | C: выбор | На небе ни облака: → El cielo está despejado. | — |
| 36 | C: выбор | Небо целиком в тучах: → El cielo está cubierto. | — |
| 37 | B: сборка | Después de la lluvia salió el arco iris. | — |

Сигнатура: `T(text) W×2 M W×2 M V I M W×2 M I~ I W×2 M I C×3 I C T(reading) C@ventana×3 I×4 C~×2 C×2 B`

## Урок `que_tiempo_hara/escucha_cielo` — «На слух · Небо меняется»

- **Цель:** узнать на слух слова о небе.
- **Длина:** 12 шагов, около 6 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 6; на слух и с голосом собеседника — 12. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «¡Vaya tiempo tan bueno hace hoy!» → Какая чудесная сегодня погода! | — |
| 2 | C~: выбор на слух | на слух «Dejé el coche a la sombra.» → Я оставил машину в тени. | — |
| 3 | I~: диктант | на слух «Por fin se ha despejado el cielo.» → se ha despejado | — |
| 4 | I~: диктант | на слух «Después de la lluvia salió el arco iris.» → arco iris | — |
| 5 | C~: выбор на слух | на слух «Esta noche las estrellas brillan mucho.» → brillan | — |
| 6 | C~: выбор на слух | на слух «Si el tiempo se aclara, saldremos.» → se aclara | — |
| 7 | C~: выбор на слух | на слух «Hoy es viernes, así que mañana será sáb…» → Сегодня пятница, значит, завтра будет с… | — |
| 8 | C~: выбор на слух | на слух «La probabilidad de nieve es muy baja.» → Вероятность снега очень низкая. | — |
| 9 | I~: диктант | на слух «Por la tarde se nublará en la costa.» → se nublará | — |
| 10 | I~: диктант | на слух «El día empezó con el cielo cubierto.» → cubierto | — |
| 11 | I~: диктант | на слух «El sol brilla sobre el mar.» → El sol brilla sobre el mar | — |
| 12 | I~: диктант | на слух «Hoy el cielo está despejado.» → Hoy el cielo está despejado | — |

Сигнатура: `C~×2 I~×2 C~×4 I~×4`

## Урок `que_tiempo_hara/si_hace_sol` — «Si hace sol, iremos a la playa»

- **Цель:** поставить условие: если… то….
- **Длина:** 13 шагов, около 6 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 4, ввод 3, сборка 2, пары 1, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + examples + note | План Ирины на субботу зависит от неба. | — |
| 2 | C: выбор | Как сказать «если пойдёт дождь»? → Si llueve, no saldremos. | — |
| 3 | C: выбор | Как сказать «если будет время»? → Te llamaré si tengo tiempo. | — |
| 4 | I: ввод | Si (hacer) ___ viento, no iremos en barco. → hace | — |
| 5 | I: ввод | Si perdemos el tren, (dormir, nosotros) ___ en la estación. → dormiremos | — |
| 6 | I: ввод | Si (venir, tú) ___ a Galicia, te enseñaré el faro. → vienes | — |
| 7 | C~: выбор на слух | на слух «Si el cielo se aclara, subiremos al mon…» → Если прояснится, поднимемся на гору. | — |
| 8 | C~: выбор на слух | на слух «Si no llamas, me preocuparé.» → Если не позвонишь, я буду волноваться. | — |
| 9 | T: text | Во второй части может стоять и императив или настоящее: Si llueve, coge el paraguas — «во… | — |
| 10 | B: сборка | Si hace sol, iremos a la playa. | — |
| 11 | B: сборка | Te esperaré si llegas tarde. | — |
| 12 | M: пары | Соедините части: 4 пар (Si tienes frío, — ponte el abrigo.…) | — |
| 13 | O: письмо по признакам | Напишите план на выходные с двумя условиями: что вы сделает…; образец: Si hace buen tiempo, iré al campo con m… | — |

Сигнатура: `T(text+examples+note) C×2 I×3 C~×2 T(text) B×2 M O`

## Урок `que_tiempo_hara/vocab_tormenta` — «Truenos y rayos»

- **Цель:** описать грозу и холодную погоду.
- **Длина:** 37 шагов, около 15 минут. **Новая лексика:** el trueno, el rayo, soplar, ventoso/a, intenso/a, helar, temblar, la bola de nieve.
- **Интерактив:** выбор 9, ввод 11, сборка 2, пары 5; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 13 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Радио Галисии предупреждает: вечером будет гроза. Ирина закрывает окна. | — |
| 2 | W | новое слово: el trueno — гром | — |
| 3 | W | новое слово: el rayo — молния; луч | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (el trueno — гром…) | — |
| 5 | W | новое слово: soplar — дуть | — |
| 6 | W | новое слово: ventoso/a — ветреный | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (soplar — дуть…) | — |
| 8 | I: ввод | гром → el trueno | — |
| 9 | I: ввод | молния; луч → el rayo | — |
| 10 | C: выбор | Oímos un ___ muy fuerte. — Мы услышали очень сильный раскат… → trueno | — |
| 11 | C: выбор | Un ___ de sol entró por la ventana. — В окно проник луч сол… → rayo | — |
| 12 | C: выбор | ___ mucho viento en la playa. — На пляже дует сильный ветер. → Sopla | — |
| 13 | C: выбор | La costa gallega es muy ___. — Галисийское побережье очень … → ventosa | — |
| 14 | W | новое слово: intenso/a — сильный, интенсивный | — |
| 15 | W | новое слово: helar — морозить; подмораживать | — |
| 16 | M: пары | Найдите пары по памяти: 3 пар (intenso/a — сильный, интенсивный…) | — |
| 17 | C: выбор |  → ventoso/a | — |
| 18 | I: ввод | дуть → soplar | — |
| 19 | W | новое слово: temblar — дрожать | — |
| 20 | W | новое слово: la bola de nieve — снежок | — |
| 21 | M: пары | Найдите пары по памяти: 3 пар (temblar — дрожать…) | — |
| 22 | C: выбор |  → intenso/a | — |
| 23 | M: пары | Соедините пары: 4 пар (intenso/a — сильный, интенсивный…) | — |
| 24 | B: сборка | la bola de nieve | — |
| 25 | T: dialogue | Перед грозой | — |
| 26 | C: выбор | ¿Cómo sabe Diego que la tormenta está cerca? → Cuenta entre el rayo y el trueno. | `tormenta` |
| 27 | C: выбор | ¿Por qué tiembla Diego de verdad? → Tiene miedo. | `tormenta` |
| 28 | C: выбор | ¿Está preocupada Irina? → No, tiene todo lo necesario. | `tormenta` |
| 29 | I: ввод | Мы услышали очень сильный раскат грома. Oímos un ___ muy fu… → trueno | — |
| 30 | I: ввод | На пляже дует сильный ветер. ___ mucho viento en la playa. → Sopla | — |
| 31 | I: ввод | Ночью подморозило, и на улицах опасно. Anoche ___ y las cal… → heló | — |
| 32 | I: ввод | Собака дрожала под кроватью. El perro ___ debajo de la cama. → temblaba | — |
| 33 | I~: диктант | на слух «Un rayo de sol entró por la ventana.» → rayo | — |
| 34 | I~: диктант | на слух «Sintió un dolor intenso.» → intenso | — |
| 35 | I: ввод | Hace mucho viento: es un día ___. → ventoso | — |
| 36 | I: ввод | Después del rayo se oye el ___. → trueno | — |
| 37 | B: сборка | Mi perro tiene miedo a los truenos. | — |

Сигнатура: `T(text) W×2 M W×2 M I×2 C×4 W×2 M V I W×2 M V M B T(dialogue) C@tormenta×3 I×4 I~×2 I×2 B`

## Урок `que_tiempo_hara/hubo` — «Hubo, había, habrá»

- **Цель:** сказать, что было, что происходило и что будет.
- **Длина:** 13 шагов, около 6 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 7, ввод 3, сборка 1, письмо 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + examples + table + note | Три новости одной газеты: о вчерашнем дне, о прошлом веке и о завтрашнем дне. | — |
| 2 | C: выбор | Ayer ___ un terremoto en Granada. → hubo | — |
| 3 | C: выбор | Cuando entré, no ___ nadie en casa. → había | — |
| 4 | C: выбор | Mañana ___ nieve en la montaña. → habrá | — |
| 5 | I: ввод | El sábado ___ una fiesta en mi calle y no pude dormir. → hubo | — |
| 6 | I: ввод | En aquella época no ___ móviles. → había | — |
| 7 | I: ввод | Según la radio, esta noche ___ tormentas. → habrá | — |
| 8 | C~: выбор на слух | на слух «Hubo dos accidentes en la carretera.» → На дороге было две аварии. | — |
| 9 | C~: выбор на слух | на слух «No habrá clase el viernes.» → В пятницу занятий не будет. | — |
| 10 | B: сборка | Ayer hubo una tormenta muy fuerte. | — |
| 11 | C: выбор | Ayer ___ un concierto en la plaza. → hubo | — |
| 12 | C: выбор | El concierto ___ muy bien. → estuvo | — |
| 13 | O: письмо по признакам | Напишите две новости о вашем городе: что вчера случилось и …; образец: Ayer hubo un concierto en el parque y m… | — |

Сигнатура: `T(text+examples+table+note) C×3 I×3 C~×2 B C×2 O`

## Урок `que_tiempo_hara/repaso_1` — «Вспоминаем · умный · думать»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Es muy lista.» → Она очень умная. Ya estoy listo. — Я уж… | — |
| 2 | C~: выбор на слух | на слух «En una pareja, la confianza es muy impo…» → В паре очень важно доверие. | — |
| 3 | I: ввод | Это был довольно неприятный момент для всех. Fue un momento… → desagradable | — |
| 4 | I: ввод | Где встречаешь Новый год? ¿Dónde pasas la ___? → Nochevieja | — |
| 5 | I: ввод | Меня очень беспокоит здоровье дедушки. Me ___ mucho la salu… → preocupa | — |
| 6 | B: сборка | Pienso ir a Mallorca en verano. | — |
| 7 | I: ввод | Да ведь сегодня воскресенье! ¡___ hoy es domingo! → Pero si | — |
| 8 | I: ввод | Иногда мы ссоримся, но любим друг друга. A veces ___, pero … → discutimos | — |
| 9 | I: ввод | Тот мужчина вёл себя очень невоспитанно в очереди. Ese seño… → maleducado | — |
| 10 | I: ввод | Это глупость. Eso es una ___. → tontería | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `que_tiempo_hara/radio` — «El tiempo en la radio»

- **Цель:** понять прогноз и решить, куда ехать.
- **Длина:** 22 шага, около 11 минут. **Новая лексика:** cálido/a, moderado/a, la presión, grado centígrado.
- **Интерактив:** выбор 7, ввод 5, пары 3, письмо 1; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Утренний выпуск. Прочитайте прогноз для всей Испании: на севере и на юге завтра разные вр… | — |
| 2 | W | новое слово: cálido/a — тёплый, жаркий | — |
| 3 | W | новое слово: moderado/a — умеренный | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (cálido/a — тёплый, жаркий…) | — |
| 5 | W | новое слово: la presión — давление | — |
| 6 | W | новое слово: grado centígrado — градус Цельсия | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (la presión — давление…) | — |
| 8 | C: выбор |  → moderado/a | — |
| 9 | M: пары | Соедините пары: 4 пар (cálido/a — тёплый, жаркий…) | — |
| 10 | I~: диктант | на слух «la presión» → la presión | — |
| 11 | I: ввод | градус Цельсия → grado centígrado | — |
| 12 | T: reading + table | El tiempo para mañana | — |
| 13 | C: выбор | ¿Cuándo es mejor pasear por la costa de Galicia? → Por la tarde. | `parte` |
| 14 | C: выбор | ¿Dónde hay que conducir con cuidado? → En las montañas del centro. | `parte` |
| 15 | C: выбор | ¿Qué ciudad tendrá el mejor día? → Málaga. | `parte` |
| 16 | C: выбор | ¿Qué dice la radio del domingo? → Que no es seguro. | `parte` |
| 17 | C~: выбор на слух | на слух «En Canarias el clima es cálido todo el …» → На Канарах круглый год тёплый климат. | — |
| 18 | C~: выбор на слух | на слух «La presión está bajando.» → Давление падает. | — |
| 19 | I: ввод | На Канарах круглый год тёплый климат. En Canarias el clima … → cálido | — |
| 20 | I: ввод | Сегодня умеренная температура. Hoy tenemos temperaturas ___. → moderadas | — |
| 21 | I: ввод | При высоком давлении будет солнечно. Con las altas ___ tend… → presiones | — |
| 22 | O: письмо по признакам | Вы ведёте выпуск погоды. Расскажите о завтрашнем дне в ваше…; образец: Mañana en Odesa el cielo estará cubiert… | — |

Сигнатура: `T(text) W×2 M W×2 M V M I~ I T(reading+table) C@parte×4 C~×2 I×3 O`

## Урок `que_tiempo_hara/vocab_horas` — «De la madrugada al anochecer»

- **Цель:** назвать время суток по свету.
- **Длина:** 36 шагов, около 16 минут. **Новая лексика:** la madrugada, amanecer, el atardecer, el anochecer, la luna llena, estrellado/a, iluminar, húmedo/a.
- **Интерактив:** выбор 10, ввод 9, сборка 1, пары 5, группы 1; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 10 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Диего не спится. Он гуляет по Виго и записывает, как меняется свет. | — |
| 2 | W | новое слово: la madrugada — предрассветные часы | — |
| 3 | W | новое слово: amanecer — светать; рассвет | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (la madrugada — предрассветные часы…) | — |
| 5 | W | новое слово: el atardecer — закат, предвечерье | — |
| 6 | W | новое слово: el anochecer — сумерки, наступление ночи | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (el atardecer — закат, предвечерье…) | — |
| 8 | I~: диктант | на слух «la madrugada» → la madrugada | — |
| 9 | M: пары | Соедините пары: 4 пар (la madrugada — предрассветные часы…) | — |
| 10 | W | новое слово: la luna llena — полнолуние, полная луна | — |
| 11 | W | новое слово: estrellado/a — звёздный | — |
| 12 | M: пары | Найдите пары по памяти: 3 пар (la luna llena — полнолуние, полная луна…) | — |
| 13 | I: ввод | сумерки, наступление ночи → el anochecer | — |
| 14 | I: ввод | закат, предвечерье → el atardecer | — |
| 15 | W | новое слово: iluminar — освещать | — |
| 16 | W | новое слово: húmedo/a — влажный, сырой | — |
| 17 | M: пары | Найдите пары по памяти: 3 пар (iluminar — освещать…) | — |
| 18 | I: ввод | полнолуние, полная луна → la luna llena | — |
| 19 | C: выбор | Con ___ duermo muy mal. — В полнолуние я плохо сплю. → luna llena | — |
| 20 | C: выбор | Fue una noche tranquila y ___. — Это была тихая звёздная но… → estrellada | — |
| 21 | C: выбор | El faro ___ el puerto. — Маяк освещает порт. → ilumina | — |
| 22 | C: выбор |  → húmedo/a | — |
| 23 | I: ввод | освещать → iluminar | — |
| 24 | C: выбор | La ropa todavía está ___. — Одежда ещё влажная. → húmeda | — |
| 25 | T: reading | Una noche en Vigo | — |
| 26 | C: выбор | ¿Por qué salió Diego de noche? → No podía dormir. | `noche` |
| 27 | C: выбор | ¿Quién lo invitó a un café? → Un pescador. | `noche` |
| 28 | C: выбор | ¿Cuándo se despertó Diego por fin? → Al final de la tarde. | `noche` |
| 29 | I: ввод | Перед рассветом на улице никого. De ___ no hay nadie en la … → madrugada | — |
| 30 | I: ввод | Мы вышли на рассвете. Salimos al ___. → amanecer | — |
| 31 | I: ввод | Погуляем на закате. Pasearemos al ___. → atardecer | — |
| 32 | I: ввод | С наступлением темноты зажигают огни. Al ___ encienden las … → anochecer | — |
| 33 | S: группы | Свет или темнота?: светло / темно | — |
| 34 | C~: выбор на слух | на слух «El faro ilumina el puerto.» → Маяк освещает порт. | — |
| 35 | C~: выбор на слух | на слух «Con luna llena duermo muy mal.» → В полнолуние я плохо сплю. | — |
| 36 | B: сборка | Volvimos a las tres de la madrugada. | — |

Сигнатура: `T(text) W×2 M W×2 M I~ M W×2 M I×2 W×2 M I C×3 V I C T(reading) C@noche×3 I×4 S C~×2 B`

## Урок `que_tiempo_hara/repaso_2` — «Вспоминаем · жаркий · весёлый»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Dije que sí sin pensarlo dos veces.» → Я согласился не раздумывая. | — |
| 2 | C~: выбор на слух | на слух «Me volví y no vi a nadie.» → Я обернулся и никого не увидел. | — |
| 3 | I: ввод | Она очень весёлая девушка. Es una chica muy ___. → alegre | — |
| 4 | I: ввод | Июль — очень жаркий месяц в Севилье. Julio es un mes muy __… → caluroso | — |
| 5 | I: ввод | Если завтра будет солнечный день, пойдём на пляж. Si mañana… → soleado | — |
| 6 | B: сборка | Hoy estás muy callado, qué raro. | — |
| 7 | I: ввод | Мой дядя обожает розыгрыши. A mi tío le encanta ___. → gastar bromas | — |
| 8 | I: ввод | Почему ты сердишься? ¿Por qué estás ___? → enfadado | — |
| 9 | I: ввод | В новогоднюю ночь едим двенадцать виноградин. En Nochevieja… → uvas | — |
| 10 | I: ввод | Как ты празднуешь день рождения? ¿Cómo ___ tu cumpleaños? → celebras | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `que_tiempo_hara/vocab_desastres` — «Cuando la naturaleza se enfada»

- **Цель:** рассказать о стихийном бедствии.
- **Длина:** 37 шагов, около 16 минут. **Новая лексика:** el desastre, la inundación, el huracán, el terremoto, rescatar, resistir, cubrir, tremendo/a.
- **Интерактив:** выбор 10, ввод 11, сборка 1, пары 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 12 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | В новостях — репортаж спасателей. Они рассказывают, чего боятся и что делают первым делом. | — |
| 2 | W | новое слово: el desastre — бедствие, катастрофа | — |
| 3 | W | новое слово: la inundación — наводнение | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (el desastre — бедствие, катастрофа…) | — |
| 5 | W | новое слово: el huracán — ураган | — |
| 6 | W | новое слово: el terremoto — землетрясение | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (el huracán — ураган…) | — |
| 8 | I: ввод | бедствие, катастрофа → el desastre | — |
| 9 | I: ввод | наводнение → la inundación | — |
| 10 | M: пары | Соедините пары: 4 пар (el desastre — бедствие, катастрофа…) | — |
| 11 | W | новое слово: rescatar — спасать | — |
| 12 | W | новое слово: resistir — выдерживать | — |
| 13 | M: пары | Найдите пары по памяти: 3 пар (rescatar — спасать…) | — |
| 14 | I~: диктант | на слух «el terremoto» → el terremoto | — |
| 15 | I: ввод | ураган → el huracán | — |
| 16 | W | новое слово: cubrir — накрывать, покрывать | — |
| 17 | W | новое слово: tremendo/a — ужасный, огромный | — |
| 18 | M: пары | Найдите пары по памяти: 3 пар (cubrir — накрывать, покрывать…) | — |
| 19 | I: ввод | спасать → rescatar | — |
| 20 | C: выбор | Van a ___ a los turistas en barco. — Туристов будут спасать… → rescatar | — |
| 21 | C: выбор | Este puente ___ un terremoto. — Этот мост выдержит землетря… → resistirá | — |
| 22 | C: выбор | ___ a la niña con una manta. — Я накрыл девочку одеялом. → Cubrí | — |
| 23 | C: выбор |  → tremendo/a | — |
| 24 | C: выбор | Oímos un ruido ___. — Мы услышали ужасный грохот. → tremendo | — |
| 25 | T: reading + table | Habla una bombera | — |
| 26 | C: выбор | ¿Qué le da más trabajo a Nuria? → El agua. | `bomberos` |
| 27 | C: выбор | ¿Por qué no quería salir la señora? → Creía que la casa era segura. | `bomberos` |
| 28 | C: выбор | ¿Qué hizo Nuria por ella? → Le dio su chaqueta. | `bomberos` |
| 29 | I: ввод | Поездка вышла катастрофой. El viaje fue un ___. → desastre | — |
| 30 | I: ввод | После наводнения не было чистой воды. Después de la ___ no … → inundación | — |
| 31 | I: ввод | На Карибах ураганы бывают каждую осень. En el Caribe hay __… → huracanes | — |
| 32 | I: ввод | Землетрясение длилось десять секунд. El ___ duró diez segun… → terremoto | — |
| 33 | I: ввод | La tierra tembló diez segundos. Fue un ___. → terremoto | — |
| 34 | I: ввод | El agua entró en todas las casas. Fue una ___. → inundación | — |
| 35 | C~: выбор на слух | на слух «Este puente resistirá un terremoto.» → Этот мост выдержит землетрясение. | — |
| 36 | C~: выбор на слух | на слух «Los bomberos rescataron a la familia.» → Пожарные спасли семью. | — |
| 37 | B: сборка | La nieve cubre el camino. | — |

Сигнатура: `T(text) W×2 M W×2 M I×2 M W×2 M I~ I W×2 M I C×3 V C T(reading+table) C@bomberos×3 I×6 C~×2 B`

## Урок `que_tiempo_hara/frases_tiempo` — «¿Nos vamos o nos quedamos?»

- **Цель:** обсудить погоду и принять решение.
- **Длина:** 27 шагов, около 12 минут. **Новая лексика:** la humedad, estable, cubierto/a de, la bola.
- **Интерактив:** выбор 12, ввод 6, сборка 1, пары 2; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 7 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Суббота, утро, Виго. За окном серо. Осталось решить, ехать ли на острова. | — |
| 2 | W | новое слово: la humedad — влажность | — |
| 3 | W | новое слово: estable — устойчивый, стабильный | — |
| 4 | M: пары | Найдите пары по памяти: 2 пар (la humedad — влажность…) | — |
| 5 | W | новое слово: cubierto/a de — покрытый чем-то | — |
| 6 | W | новое слово: la bola — шар, шарик | — |
| 7 | M: пары | Найдите пары по памяти: 3 пар (cubierto/a de — покрытый чем-то…) | — |
| 8 | I~: диктант | на слух «estable» → estable | — |
| 9 | I: ввод | влажность → la humedad | — |
| 10 | C: выбор | Con esta ___ no se seca la ropa. — При такой влажности бель… → humedad | — |
| 11 | C: выбор | Busco un trabajo ___. — Я ищу постоянную работу. → estable | — |
| 12 | C: выбор | La mesa estaba ___ libros. — Стол был завален книгами. → cubierta de | — |
| 13 | C: выбор |  → cubierto/a de | — |
| 14 | I: ввод | шар, шарик → la bola | — |
| 15 | C: выбор | Quiero dos ___ de helado. — Мне два шарика мороженого. → bolas | — |
| 16 | T: dialogue | Ехать или нет? | — |
| 17 | C: выбор | ¿Qué pasará si el capitán tiene razón? → Diego pagará la cena. | `islas` |
| 18 | C: выбор | ¿Por qué no hay más gente en el barco? → Seguramente por el mal tiempo. | `islas` |
| 19 | C: выбор | ¿Qué convence a Diego? → Un helado. | `islas` |
| 20 | I: ввод | При такой влажности бельё не сохнет. Con esta ___ no se sec… → humedad | — |
| 21 | I: ввод | Я ищу постоянную работу. Busco un trabajo ___. → estable | — |
| 22 | I: ввод | Стол был завален книгами. La mesa estaba ___ libros. → cubierta de | — |
| 23 | C: выбор | Предложите музей. → Si llueve, iremos al museo. | — |
| 24 | C: выбор | Пообещайте. → Sí, te llamaré a las nueve. | — |
| 25 | C~: выбор на слух | на слух «Busco un trabajo estable.» → Я ищу постоянную работу. | — |
| 26 | C~: выбор на слух | на слух «El monte está cubierto de nieve.» → Гора покрыта снегом. | — |
| 27 | B: сборка | Aquí hay mucha humedad. | — |

Сигнатура: `T(text) W×2 M W×2 M I~ I C×3 V I C T(dialogue) C@islas×3 I×3 C×2 C~×2 B`

## Урок `que_tiempo_hara/escucha_desastres` — «На слух · Гроза и новости»

- **Цель:** узнать на слух слова о стихии и времени суток.
- **Длина:** 12 шагов, около 5 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 6; на слух и с голосом собеседника — 12. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Este puente resistirá un terremoto.» → Этот мост выдержит землетрясение. | — |
| 2 | C~: выбор на слух | на слух «Me dio en la cabeza con una bola de nie…» → Он попал мне снежком в голову. | — |
| 3 | I~: диктант | на слух «Cubrí a la niña con una manta.» → Cubrí | — |
| 4 | I~: диктант | на слух «Al anochecer encienden las luces.» → anochecer | — |
| 5 | C~: выбор на слух | на слух «Anoche heló y las calles están peligros…» → heló | — |
| 6 | C~: выбор на слух | на слух «Oímos un ruido tremendo.» → tremendo | — |
| 7 | C~: выбор на слух | на слух «Después de la inundación no había agua …» → После наводнения не было чистой воды. | — |
| 8 | C~: выбор на слух | на слух «El perro temblaba debajo de la cama.» → Собака дрожала под кроватью. | — |
| 9 | I~: диктант | на слух «En el Caribe hay huracanes cada otoño.» → huracanes | — |
| 10 | I~: диктант | на слух «Con luna llena duermo muy mal.» → luna llena | — |
| 11 | I~: диктант | на слух «Esta noche va a helar.» → Esta noche va a helar | — |
| 12 | I~: диктант | на слух «¡Qué susto tan tremendo!» → ¡Qué susto tan tremendo! | — |

Сигнатура: `C~×2 I~×2 C~×4 I~×4`

## Урок `que_tiempo_hara/apagon` — «La noche sin luz»

- **Цель:** прочитать репортаж и собрать картину событий.
- **Длина:** 10 шагов, около 5 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 2, группы 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + reading + table | Газета «La Voz de la Costa», утренний номер. Посёлок пережил самую длинную ночь за сорок … | — |
| 2 | C: выбор | ¿Por qué se fue la luz? → Cayó un rayo cerca. | `noche_luz` |
| 3 | C: выбор | ¿Qué señal vio la gente antes de la tormenta? → No había gatos en la calle. | `noche_luz` |
| 4 | C: выбор | ¿Dónde se reunió la gente? → En la panadería y en la calle. | `noche_luz` |
| 5 | C: выбор | ¿Por qué apagaron la luz por la mañana? → Les había gustado la noche. | `noche_luz` |
| 6 | C: выбор | ¿Qué harán el año que viene? → Apagarán las luces a propósito. | `noche_luz` |
| 7 | S: группы | Расставьте по времени: до полуночи / после полуночи | — |
| 8 | I: ввод | Después de la lluvia vieron un ___ iris. → arco | — |
| 9 | I: ввод | La luna llena ___ la plaza. → iluminaba | — |
| 10 | C~: выбор на слух | на слух «El año que viene habrá pan para todos.» → В следующем году хлеба хватит на всех. | — |

Сигнатура: `T(text+reading+table) C@noche_luz×5 S I×2 C~`

## Урок `que_tiempo_hara/repaso_3` — «Вспоминаем · пара · врать»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «No quiero hacer el ridículo.» → Я не хочу выглядеть смешно. | — |
| 2 | C~: выбор на слух | на слух «No me gusta la gente que miente.» → Я не люблю людей, которые врут. | — |
| 3 | I: ввод | Я живу со своим партнёром. Vivo con mi ___. → pareja | — |
| 4 | I: ввод | Мой лучший друг рыжий и с зелёными глазами. Mi mejor amigo … → pelirrojo | — |
| 5 | I: ввод | Моё желание — путешествовать по миру. Mi ___ es viajar por … → deseo | — |
| 6 | B: сборка | ¡Bienvenidos a nuestra casa! Pasad, por favor. | — |
| 7 | I: ввод | Город прекрасный, и, к тому же, еда недорогая. La ciudad es… → además | — |
| 8 | I: ввод | Она очень щедрая с друзьями. Es muy ___ con sus amigos. → generosa | — |
| 9 | I: ввод | Возможно, мы поедем в Валенсию в эти длинные выходные. ___ … → Quizás | — |
| 10 | I: ввод | В Испании Сочельник отмечают семейным ужином. En España la … → Nochebuena | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `que_tiempo_hara/escribe` — «Un mensaje antes del viaje»

- **Цель:** предупредить друзей о погоде и предложить план.
- **Длина:** 8 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 2, сборка 2, письмо 1; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + table | Друзья приезжают к вам в выходные. Сначала соберите сообщение из готовых частей. | — |
| 2 | C: выбор | Вы пишете о погоде в субботу: → El sábado hará mucho frío. | — |
| 3 | C: выбор | Вы даёте обещание: → Os llamaré al salir de casa. | — |
| 4 | I: ввод | Si hará sol, comeremos fuera. → Si ___ sol, comeremos fuera. → hace | — |
| 5 | I: ввод | Mañana habrán tormentas. → Mañana ___ tormentas. → habrá | — |
| 6 | B: сборка | Os esperaré en la estación a las diez. | — |
| 7 | B: сборка | Si hace frío, encenderemos la calefacción. | — |
| 8 | O: письмо по признакам | Напишите друзьям, 60–90 слов: какая будет погода в субботу …; образец: ¡Hola, chicos! El sábado hará frío y ha… | — |

Сигнатура: `T(text+table) C×2 I×2 B×2 O`

## Урок `que_tiempo_hara/drill` — «Было, есть, будет»

- **Цель:** не путать прошедшее, настоящее и будущее.
- **Длина:** 16 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 6, ввод 8, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 9 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Когда я открыл холодильник, я увидел торт. ___ la nevera, v… → Al abrir | — |
| 2 | I: ввод | Encontré las llaves que (perder, yo) ___. → había perdido | — |
| 3 | C: выбор | El año que viene mis padres ___ a Canarias. → irán | — |
| 4 | C: выбор | El invierno pasado ___ mucho. → nevó | — |
| 5 | C: выбор | Cuando llegamos a la cima, ya ___ la niebla. → se había ido | — |
| 6 | I: ввод | Si (tener, tú) ___ frío, cerraré la ventana. → tienes | — |
| 7 | I: ввод | Mañana (salir) ___ el sol a las siete. → saldrá | — |
| 8 | I: ввод | El domingo no (poder, nosotros) ___ ir a la playa. → podremos | — |
| 9 | I: ввод | Ayer (haber) ___ un accidente en la carretera. → hubo | — |
| 10 | I: ввод | Завтра будет холодно. → Mañana hará frío | — |
| 11 | I: ввод | Я позвоню тебе вечером. → Te llamaré por la noche | — |
| 12 | C~: выбор на слух | на слух «No sé si vendrá Marco.» → Не знаю, придёт ли Марко. | — |
| 13 | C~: выбор на слух | на слух «Si viene Marco, te llamaré.» → Если Марко придёт, я тебе позвоню. | — |
| 14 | T: note | Два разных si: «если» — после него только настоящее (si viene); «ли» — будущее можно (no … | — |
| 15 | C: выбор | Pregúntale si ___ mañana. → vendrá | — |
| 16 | B: сборка | No sé si hará sol el domingo. | — |

Сигнатура: `R×2 C×3 I×6 C~×2 T(note) C B`

## Урок `que_tiempo_hara/repaso_4` — «Вспоминаем · чудо · юмор»

- **Цель:** вспомнить слова прошлых тем и вписать их без подсказки.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 7, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Hola, cariño, ¿cómo fue tu día?» → Привет, дорогой/дорогая, как прошёл тво… | — |
| 2 | C~: выбор на слух | на слух «Cuando llegó del aeropuerto, abrazó a t…» → Когда он приехал из аэропорта, он обнял… | — |
| 3 | I: ввод | Это чудо! ¡Es un ___! → milagro | — |
| 4 | I: ввод | Я хотел пойти на пляж; однако начался дождь. Quería ir a la… → sin embargo | — |
| 5 | I: ввод | Дом покинули много лет назад. ___ la casa hace años. → Abandonaron | — |
| 6 | B: сборка | Me molesta mucho el ruido por la noche. | — |
| 7 | I: ввод | Наша дружба очень важна для меня. Nuestra ___ es muy import… → amistad | — |
| 8 | I: ввод | Что случилось? ¿Qué ha ___? → sucedido | — |
| 9 | I: ввод | Он мне отлично заходит, потому что у него прекрасное чувств… → humor | — |
| 10 | I: ввод | Она очень искренняя подруга. Es una amiga muy ___. → sincera | — |

Сигнатура: `C~×2 I×3 B I×4`

## Урок `que_tiempo_hara/mision` — «¿Vamos al monte?»

- **Цель:** решить по прогнозу, ехать ли, и предупредить друзей.
- **Длина:** 10 шагов, около 10 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 3, ввод 2, сборка 1, письмо 2; на слух и с голосом собеседника — 5. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: mission | Поход под вопросом | — |
| 2 | C: выбор | ¿Cuándo es seguro caminar? → Por la mañana. | `sierra` |
| 3 | C: выбор | ¿Qué ropa hay que llevar? → Ropa de abrigo. | `sierra` |
| 4 | H: ход разговора (ввод) | Ana: ¡Hola! ¿Has visto el tiempo del domingo? → написать: Sí, por la mañana el cielo estará despe… | — |
| 5 | H: ход разговора (сборка) | Ana: ¿Y por la tarde? → собрать: Por la tarde habrá una tormenta. | — |
| 6 | H: ход разговора (письмо) | Ana: ¡Vaya, hombre! ¿Entonces no vamos? → ответить от себя; образец: Sí, vamos. Si salimos a las ocho, volve… | — |
| 7 | H: ход разговора (ввод) | Ana: Me parece bien. ¿Qué llevo? → написать: Lleva una chaqueta | — |
| 8 | H: ход разговора (выбор) | Ana: Vale. Pablo pregunta si iremos en coche. → выбрать: No, iremos en tren. | — |
| 9 | HL: лента разговора | весь разговор «Звонок Аны»; Ana: ¡Perfecto! Si llegas tarde, te esperaré en el and… | — |
| 10 | O: письмо по признакам | Напишите в общий чат, 50–80 слов: какая будет погода утром …; образец: ¡Hola a todos! El domingo por la mañana… | — |

Сигнатура: `T(mission) C@sierra×2 HI HB HO HI HC HL O`

## Урок `que_tiempo_hara/quiz` — «Тест: ¿Qué tiempo hará?»

- **Цель:** проверить цели темы: прогноз, условие, стихия.
- **Длина:** 16 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8, ввод 6, сборка 1; на слух и с голосом собеседника — 4. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 7 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text + cando | Это тест по теме «¿Qué tiempo hará?»: пятнадцать заданий. | — |
| 2 | I~: диктант | на слух «Mañana el cielo estará cubierto.» → Mañana el cielo estará cubierto | — |
| 3 | C~: выбор на слух | на слух «Si se aclara el cielo, saldremos a pase…» → Если прояснится, пойдём гулять. | — |
| 4 | C~: выбор на слух | на слух «Hubo una inundación y los bomberos resc…» → Было наводнение, и пожарные спасли двух… | — |
| 5 | C~: выбор на слух | на слух «Salimos de madrugada, con luna llena.» → Мы вышли до рассвета, в полнолуние. | — |
| 6 | I: ввод | El lunes (tener, nosotros) ___ sol en toda la costa. → tendremos | — |
| 7 | I: ввод | Si (llover) ___, no iremos al monte. → llueve | — |
| 8 | I: ввод | Cuando llegué, no (haber) ___ nadie en la playa. → había | — |
| 9 | I: ввод | Завтра будет солнечно. → Mañana hará sol | — |
| 10 | I: ввод | Вчера была гроза. → Ayer hubo una tormenta | — |
| 11 | B: сборка | Si tienes tiempo, te enseñaré la ciudad. | — |
| 12 | Q: тест | ¿Qué ___ mañana por la noche? → haremos | — |
| 13 | Q: тест | Después de la tormenta salió el ___. → arco iris | — |
| 14 | Q: тест | El perro ___ de miedo debajo de la mesa. → tiembla | — |
| 15 | Q: тест | En aquella época ___ huracanes todos los años. → había | — |
| 16 | Q: тест | «El cielo está despejado». Нужен ли зонт? → Нет, небо ясное. | — |

Сигнатура: `T(text+cando) I~ C~×3 I×5 B Q×5`
