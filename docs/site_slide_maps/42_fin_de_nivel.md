# Тема 42 «Итог A2» · A2 — карта экранов

Цели темы: повторить весь уровень A2 в одной поездке; прочитать рассказ о поездке и написать свой — 100–120 слов; сдать итоговый тест уровня A2.

Карта собрана из сценария уроков (`node tools/site_map_gen.cjs --unit 42 --write`): для A2 порядок шагов
проектируется в `docs/a2_c2_curriculum_map.md` (первая тема — в `docs/a2_pilot_blueprint.md`), карта фиксирует результат.
Обозначения — `docs/site_slide_maps/README.md`.

## Урок `fin_de_nivel/repaso` — «Большое повторение A2: выходные в Саламанке»

- **Цель:** провести выходные в Саламанке — от вокзала до звонка другу — на материале всего уровня.
- **Длина:** 20 шагов, около 9 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 9, ввод 3, сборка 1; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Новых слов нет: всё, что нужно, вы уже знаете. Проведите выходные в Саламанке — шесть сит… | — |
| 2 | T: mission | Вокзал | — |
| 3 | C: выбор | Вам нужен билет туда и обратно до Саламанки, на сегодня. → Un billete de ida y vuelta para Salaman… | `estacion` |
| 4 | C~: выбор на слух | на слух «El tren sale a las cinco y cuarto del a…» → в четверть шестого, с третьей платформы | `estacion` |
| 5 | T: mission | Гостиница | — |
| 6 | C: выбор | Ответьте: да, вы забронировали двухместный номер на две ноч… → Sí, he reservado una habitación doble p… | `hotel` |
| 7 | I: ввод | Позвоните на ресепшен и скажите: «В моём номере не работает… → En mi habitación no funciona la ducha | `hotel` |
| 8 | T: mission | Дорога | — |
| 9 | B: сборка | Perdone, ¿cómo se va a la Plaza Mayor? | `camino` |
| 10 | C~: выбор на слух | на слух «Siga todo recto y gire a la izquierda e…» → прямо, у второго светофора налево, пять… | `camino` |
| 11 | T: mission | Аптека | — |
| 12 | C: выбор | Buenas tardes. ¿Qué le pasa? → Me encuentro mal: me duele el estómago. | `farmacia` |
| 13 | C: выбор | Что советует фармацевт? → пить много воды и немного отдохнуть | `farmacia` |
| 14 | T: mission | Магазин | — |
| 15 | I: ввод | Скажите продавцу: «Я хотел(а) бы поменять эту рубашку: она … → Quería cambiar esta camisa: es pequeña | `tienda` |
| 16 | C: выбор | ¿Tiene usted el tique? → Sí, aquí lo tiene. | `tienda` |
| 17 | T: mission | Звонок Диего | — |
| 18 | C: выбор | ¿Qué has hecho hoy? → He visitado la universidad y he comido … | `llamada` |
| 19 | C: выбор | ¿Y qué te parece Salamanca? ¿Es más bonita que Madrid? → Es tan bonita como Madrid, pero más tra… | `llamada` |
| 20 | I: ввод | Diego: ¿Y qué vas a hacer mañana? — «Если будет хорошая пог… → Si hace buen tiempo, voy a ir al parque | `llamada` |

Сигнатура: `T(text) T(mission) C@estacion C~@estacion T(mission) C@hotel I@hotel T(mission) B C~@camino T(mission) C@farmacia×2 T(mission) I@tienda C@tienda T(mission) C@llamada×2 I@llamada`

## Урок `fin_de_nivel/uso_de_compras_vocab_compras_acciones` — «Примеряем покупку»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 6 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 6; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | No quiero ___ mucho dinero. (тратить) → gastar | — |
| 2 | I: ввод | Es fácil ___ todo el sueldo. (потратить (на себя)) → gastarse | — |
| 3 | I: ввод | Busco una bolsa de menor ___. (размер (величина)) → tamaño | — |
| 4 | I: ввод | Va al hotel para ___ ropa. (переодеваться) → cambiarse de | — |
| 5 | I: ввод | La chaqueta parece ___ a Ana. (хорошо сидеть (об одежде)) → estarle bien | — |
| 6 | I: ввод | La dependienta pregunta: «¿___?» (Что вы желаете? (вежл. в … → Qué deseaba usted | — |

Сигнатура: `I×6`

## Урок `fin_de_nivel/uso_mi_trabajo_vocab_medidas_logica` — «Сравниваем результаты»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 6 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 6; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Solo falta la ___ del trabajo. (половина) → mitad | — |
| 2 | I: ввод | Necesito el documento ___. (целый) → entero | — |
| 3 | I: ввод | ¿Qué ___ hay en la caja? (предмет, объект) → objeto | — |
| 4 | I: ввод | El resultado fue ___. (положительный, позитивный) → positivo | — |
| 5 | I: ввод | El segundo resultado fue ___. (отрицательный, негативный) → negativo | — |
| 6 | I: ввод | Согласно отчёту, цена снизилась. ___ el informe, el precio … → según | — |

Сигнатура: `I×6`

## Урок `fin_de_nivel/repaso_planes_deseos_2` — «Вспоминаем · желание · мечтать»

- **Цель:** использовать знакомые слова темы «Planes y deseos — планы и желания».
- **Длина:** 6 шагов, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 4; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Llámame esta tarde; si no, te llamo yo.» → Позвони мне сегодня; если нет — позвоню… | — |
| 2 | C~: выбор на слух | на слух «¿Estás seguro?» → Ты уверен? | — |
| 3 | I: ввод | Моё желание — путешествовать по миру. Mi ___ es viajar por … → deseo | — |
| 4 | I: ввод | Позвони мне сегодня; если нет — позвоню я. Llámame esta tar… → si no | — |
| 5 | I: ввод | Ты уверен? ¿Estás ___? → seguro | — |
| 6 | I: ввод | Я мечтаю жить у моря. ___ con vivir en la playa. → Sueño | — |

Сигнатура: `C~×2 I×4`

## Урок `fin_de_nivel/repaso_a2_integral` — «Большой тренажёр A2: вся грамматика»

- **Цель:** повторить перед итоговым экзаменом все времена, императив, условное, сравнения и связки A2.
- **Длина:** 16 шагов, около 7 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 8, ввод 5, сборка 2; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 7 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Финальная разминка перед итоговым проектом и экзаменом A2: соберём в одном уроке все глав… | — |
| 2 | C: выбор | Esta mañana ___ con el médico y me ha dicho que descanse. → he hablado | — |
| 3 | C: выбор | Cuando era pequeño, ___ pasar el verano en la granja de mis… → solía | — |
| 4 | C: выбор | Estaba mirando el escaparate cuando de repente ___ a mi ami… → vi | — |
| 5 | C: выбор | Camarero, ___ una copa de agua con hielo, por favor. → tráigame | — |
| 6 | C: выбор | Me ___ cambiar esta cazadora porque me queda justa. → gustaría | — |
| 7 | C: выбор | Si mañana ___ un día soleado, vamos de pesca al río. → hace | — |
| 8 | C~: выбор на слух | на слух «Aunque el alquiler es carísimo, sigo vi…» → Хотя аренда очень дорогая, я всё ещё жи… | — |
| 9 | C~: выбор на слух | на слух «En Andalucía se comen mariscos riquísim…» → В Андалусии едят вкуснейшие морепродукт… | — |
| 10 | I: ввод | Ayer (yo, poner) ___ la ropa en la lavadora. → puse | — |
| 11 | I: ввод | El oro es más caro ___ la plata. → que | — |
| 12 | I: ввод | Mi abuelo dejó ___ fumar hace diez años. → de | — |
| 13 | I: ввод | Тебе стоило бы тепло одеться. (с deberías) → Deberías abrigarte bien | — |
| 14 | I: ввод | Если пойдёт дождь, останемся дома. → Si llueve, nos quedamos en casa | — |
| 15 | B: сборка | Quería cambiar estos guantes porque me quedan justos. | — |
| 16 | B: сборка | Gracias a Dios nadie se hizo daño ayer. | — |

Сигнатура: `T(text) C×6 C~×2 I×5 B×2`

## Урок `fin_de_nivel/uso_la_gente_vocab_emociones_a2` — «Говорим о чувствах»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 8; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Hoy estoy ___ porque dormí mal. (в плохом настроении) → de mal humor | — |
| 2 | I: ввод | No quiero ___ a mi familia. (беспокоить) → preocupar | — |
| 3 | I: ввод | Es normal ___ por un amigo. (беспокоиться) → preocuparse | — |
| 4 | I: ввод | Siempre es bonito ___ por otra persona. (радоваться) → alegrarse | — |
| 5 | I: ввод | No vale la pena ___ un amigo por eso. (сердиться, обижаться… → enfadarse con | — |
| 6 | I: ввод | ¿Te voy a ___ si llamo ahora? (мешать, беспокоить) → molestar | — |
| 7 | I: ввод | Es triste ___ a alguien. (ненавидеть) → odiar | — |
| 8 | I: ввод | Mi abuela me enseñó a ___ la música. (любить) → amar | — |

Сигнатура: `I×8`

## Урок `fin_de_nivel/repaso_planes_deseos_4` — «Вспоминаем · мост · традиция»

- **Цель:** использовать знакомые слова темы «Planes y deseos — планы и желания».
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 3, ввод 5; на слух и с голосом собеседника — 3. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Se oyen las doce campanadas.» → Слышны двенадцать ударов часов. | — |
| 2 | C~: выбор на слух | на слух «A medianoche comemos las uvas.» → В полночь мы едим виноград. | — |
| 3 | C~: выбор на слух | на слух «Es una tradición muy antigua.» → Это очень старая традиция. | — |
| 4 | I: ввод | В декабре длинные выходные. En diciembre hay un ___. → puente | — |
| 5 | I: ввод | В новогоднюю ночь едим двенадцать виноградин. En Nochevieja… → uvas | — |
| 6 | I: ввод | Слышны двенадцать ударов часов. Se oyen las doce ___. → campanadas | — |
| 7 | I: ввод | В полночь мы едим виноград. A ___ comemos las uvas. → medianoche | — |
| 8 | I: ввод | Это очень старая традиция. Es una ___ muy antigua. → tradición | — |

Сигнатура: `C~×3 I×5`

## Урок `fin_de_nivel/uso_planes_deseos_vocab_conectores_a2` — «Уточняем планы»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 8 шагов, около 4 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 8; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | ___ llueva mañana. (возможно, может быть) → quizás | — |
| 2 | I: ввод | Vamos a salir ___ llueva. (хотя) → aunque | — |
| 3 | I: ввод | Es barato y, ___, está cerca. (к тому же, кроме того) → además | — |
| 4 | I: ввод | ___ Ana, viene Luis. (кроме) → además de | — |
| 5 | I: ввод | Quería ir. ___, tuve que trabajar. (однако, тем не менее) → sin embargo | — |
| 6 | I: ввод | Nuestro equipo juega ___ el tuyo. (против) → contra | — |
| 7 | I: ввод | Puedes llamar a ___ hora. (любой) → cualquier | — |
| 8 | I: ввод | Ana viene en tren y ___ vienen en coche. (остальные) → los demás | — |

Сигнатура: `I×8`

## Урок `fin_de_nivel/lectura` — «Un viaje inolvidable»

- **Цель:** прочитать рассказ о поездке и найти в нём все времена A2.
- **Длина:** 12 шагов, около 6 минут. **Новая лексика:** inolvidable, lleno/a.
- **Интерактив:** выбор 6, ввод 2, группы 1; на слух и с голосом собеседника — 1. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | W | новое слово: inolvidable — незабываемый | — |
| 2 | W | новое слово: lleno/a — полный, заполненный | — |
| 3 | T: text + reading | Ирина пишет в блог о поездке в Кордову. | — |
| 4 | C: выбор | ¿Cuándo llegaron a Córdoba? → El viernes por la noche. | `cordoba` |
| 5 | C: выбор | ¿Cómo era el hotel? → Una casa antigua con un patio. | `cordoba` |
| 6 | C: выбор | ¿Qué pasó mientras hacían fotos? → Olga perdió su cartera. | `cordoba` |
| 7 | C: выбор | ¿Cómo es Córdoba para Irina? → Más pequeña y más tranquila que Madrid. | `cordoba` |
| 8 | C: выбор | ¿Cuándo es mejor ir a Córdoba? → En primavera. | `cordoba` |
| 9 | S: группы | Как было или что случилось?: как было (фон) / что случилось (событие) | `cordoba` |
| 10 | I: ввод | Как в тексте сказано «Это была незабываемая поездка»? → Fue un viaje inolvidable | `cordoba` |
| 11 | I: ввод | ¿Qué compró Irina para su familia? → Recuerdos | `cordoba` |
| 12 | C~: выбор на слух | на слух «Los patios de Córdoba están llenos de f…» → Дворики Кордовы полны цветов. | — |

**Действующий маршрут · 14 шагов.** Практика карточек по шагам — 3 · Найдите пары по памяти; 4 · Выберите перевод. Число шагов и порядок определяет сигнатура ниже. Исходная методическая карта выше сохранена для сравнения.

Сигнатура: `W×2 M V T(text+reading) C@cordoba×5 S I@cordoba×2 C~`

## Урок `fin_de_nivel/repaso_mundo_hispano_1` — «Вспоминаем · акцент · интересный»

- **Цель:** использовать знакомые слова темы «El mundo hispano — испаноязычный мир».
- **Длина:** 4 шага, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 4; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | У Диего мексиканский акцент. Diego tiene ___ mexicano. → acento | — |
| 2 | I: ввод | В чём разница? ¿Cuál es ___? → la diferencia | — |
| 3 | I: ввод | Испанский — язык двадцати стран. El español es ___ de veint… → la lengua | — |
| 4 | I: ввод | Как интересно! ¡Qué ___! → interesante | — |

Сигнатура: `I×4`

## Урок `fin_de_nivel/escucha_lectura` — «На слух · Пишем о путешествии»

- **Цель:** понять реплики на тему «Пишем о путешествии».
- **Длина:** 2 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 0 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «Fue un viaje inolvidable.» → Это была незабываемая поездка. | — |
| 2 | C~: выбор на слух | на слух «La calle estaba llena de gente.» → Улица была полна людей. | — |

**Действующий маршрут · 2 шагов.** Переработанные задания на слух доступны также без звука. Число шагов и порядок определяет сигнатура ниже. Исходная методическая карта выше сохранена для сравнения.

Сигнатура: `C~ I~`

## Урок `fin_de_nivel/repaso_mundo_hispano_2` — «Вспоминаем · тот же самый · типичный»

- **Цель:** использовать знакомые слова темы «El mundo hispano — испаноязычный мир».
- **Длина:** 4 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 4; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Мы говорим на одном языке. Hablamos la ___ lengua. → misma | — |
| 2 | I: ввод | Испаноязычный мир очень большой. El mundo ___ es muy grande. → hispano | — |
| 3 | I: ввод | Испаноязычных стран больше двадцати. Hay más de veinte país… → hispanohablantes | — |
| 4 | I: ввод | Паэлья — традиционное блюдо Валенсии. La paella es un plato… → típico | — |

Сигнатура: `I×4`

## Урок `fin_de_nivel/uso_mundo_hispano_vocab_regiones_paises` — «Откуда гости?»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 8 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 8; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Este es el museo ___ de arte. (национальный) → nacional | — |
| 2 | I: ввод | Mi amiga de Madrid es ___. (мадридец, мадридский) → madrileña | — |
| 3 | I: ввод | Музыкант из Севильи — андалусиец. El músico de Sevilla es _… → andaluz | — |
| 4 | I: ввод | Mi vecino de Barcelona es ___. (каталонец, каталонский) → catalán | — |
| 5 | I: ввод | Чили — южноамериканская страна. Chile es un país ___. (южно… → sudamericano | — |
| 6 | I: ввод | Mi prima de Estados Unidos es ___. (американец (из США), се… → norteamericana | — |
| 7 | I: ввод | Estudio la lengua ___. (арабский) → árabe | — |
| 8 | I: ввод | Mi amigo de la India es ___. (индиец, индийский) → indio | — |

Сигнатура: `I×8`

## Урок `fin_de_nivel/uso_mundo_hispano_vocab_mundo_geografia` — «Географическая викторина»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 6 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 6; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 6 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | El chocolate de Suiza es ___. (швейцарский) → suizo | — |
| 2 | I: ввод | Esta isla es ___. (греческий) → griega | — |
| 3 | I: ввод | Ана из Румынии: она румынка. Ana es de Rumanía: es ___. (ру… → rumana | — |
| 4 | I: ввод | В Египте мы видели реку Нил. En Egipto vimos el ___. (река … → río Nilo | — |
| 5 | I: ввод | Quieren subir al ___. (гора Эверест) → monte Everest | — |
| 6 | I: ввод | ¿A qué hora es el ___? (обед (в Лат. Ам.)) → almuerzo | — |

Сигнатура: `I×6`

## Урок `fin_de_nivel/repaso_mundo_hispano_3` — «Вспоминаем · кукуруза · вулкан»

- **Цель:** использовать знакомые слова темы «El mundo hispano — испаноязычный мир».
- **Длина:** 4 шага, около 2 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 4; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | В Мексике едят много кукурузы. En México se come mucho ___. → maíz | — |
| 2 | I: ввод | Валенсия на побережье. Valencia está en ___. → la costa | — |
| 3 | I: ввод | На севере Мексики есть пустыни. En el norte de México hay _… → desiertos | — |
| 4 | I: ввод | Тейде — вулкан. El Teide es un ___. → volcán | — |

Сигнатура: `I×4`

## Урок `fin_de_nivel/proyecto` — «Рассказ о поездке»

- **Цель:** рассказать о своей поездке в разговоре и письменно — итоговый проект A2.
- **Длина:** 10 шагов, около 11 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 3, письмо 5; на слух и с голосом собеседника — 5. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 8 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Официант (в Мексике) принесёт нам торт. → El mesero nos va a traer la torta | — |
| 2 | I: ввод | В Барселоне говорят по-испански и по-каталански. → En Barcelona se habla español y catalán | — |
| 3 | T: mission | Рассказ о поездке | — |
| 4 | H: ход разговора (письмо) | Diego: ¿Cuál es el mejor viaje de tu vida? ¿Adónde fuist… → ответить от себя; образец: Fui a Valencia el verano pasado con mi … | — |
| 5 | H: ход разговора (письмо) | Diego: ¿Y cómo era? ¿Qué tiempo hacía? → ответить от себя; образец: Era una ciudad muy bonita, con playa. H… | — |
| 6 | H: ход разговора (письмо) | Diego: ¿Pasó algo especial? → ответить от себя; образец: Mientras paseábamos por la playa, de re… | — |
| 7 | H: ход разговора (письмо) | Diego: ¡Qué bien! Yo también quiero ir. ¿Qué me recomien… → ответить от себя; образец: Te recomiendo ir en primavera. Prueba l… | — |
| 8 | H: ход разговора (ввод) | Diego: ¿Y te gustaría volver? → написать: Sí, me gustaría mucho volver el año que… | — |
| 9 | HL: лента разговора | весь разговор «Разговор с Диего»; Diego: ¡Entonces la próxima vez vamos juntos! | — |
| 10 | O: письмо по признакам | Итоговый проект A2. Напишите рассказ о поездке, 100–120 сло…; образец: El verano pasado fui a Valencia con mi … | — |

Сигнатура: `R×2 T(mission) HO×4 HI HL O`

## Урок `fin_de_nivel/uso_mundo_hispano_drill_hispano` — «В поездке по Латинской Америке»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 4 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 4; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 4 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | En México pedimos la cuenta al ___. (официант (в Лат. Ам.)) → mesero | — |
| 2 | I: ввод | En México pedí una ___ de jamón. (торт (в Лат. Ам.; в Мекси… → torta | — |
| 3 | I: ввод | En Argentina guardé la leche en la ___. (холодильник (в Арг… → heladera | — |
| 4 | I: ввод | En México pusimos el agua en el ___. (холодильник (в Мексик… → refrigerador | — |

Сигнатура: `I×4`

## Урок `fin_de_nivel/repaso_mundo_hispano_4` — «Вспоминаем · житель · особый»

- **Цель:** использовать знакомые слова темы «El mundo hispano — испаноязычный мир».
- **Длина:** 7 шагов, около 3 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 2, ввод 5; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 5 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | C~: выбор на слух | на слух «En México hay pirámides muy antiguas.» → В Мексике есть очень древние пирамиды. | — |
| 2 | C~: выбор на слух | на слух «Es una fiesta muy especial.» → Это очень особенный праздник. | — |
| 3 | I: ввод | В Мадриде больше трёх миллионов жителей. Madrid tiene más d… → habitantes | — |
| 4 | I: ввод | В Испании около сорока восьми миллионов жителей. España tie… → millones | — |
| 5 | I: ввод | В Мексике есть очень древние пирамиды. En México hay ___ mu… → pirámides | — |
| 6 | I: ввод | День мёртвых празднуют в ноябре. ___ se celebra en noviembr… → El Día de Muertos | — |
| 7 | I: ввод | Это очень особенный праздник. Es una fiesta muy ___. → especial | — |

Сигнатура: `C~×2 I×5`

## Урок `fin_de_nivel/uso_fin_de_nivel_lectura` — «Пишем о путешествии»

- **Цель:** восстановить пропущенные слова в репликах.
- **Длина:** 2 шага, около 1 минут. **Новая лексика:** нет.
- **Интерактив:** ввод 2; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | I: ввод | Fue un viaje ___. (незабываемый) → inolvidable | — |
| 2 | I: ввод | El tren estaba ___. (полный, заполненный) → lleno | — |

Сигнатура: `I×2`

## Урок `fin_de_nivel/examen` — «Итоговый тест A2»

- **Цель:** проверить весь уровень: слух, чтение и формы.
- **Длина:** 30 шагов, около 14 минут. **Новая лексика:** нет.
- **Интерактив:** выбор 17, ввод 8, сборка 2; на слух и с голосом собеседника — 2. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 10 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | Итоговый тест уровня A2: слух, чтение и формы — двадцать семь заданий. Чтобы завершить ур… | — |
| 2 | T: text + dialogue | Слух. Ирина рассказывает Диего о выходных. Послушайте разговор два раза: текста нет. | — |
| 3 | C: выбор | ¿Dónde ha estado Irina? → En Segovia, con Olga. | `segovia` |
| 4 | C: выбор | ¿Qué tiempo hacía? → Frío, pero no llovía. | `segovia` |
| 5 | C: выбор | ¿Qué pasó el domingo? → El autobús llegó tarde y empezó a nevar. | `segovia` |
| 6 | C: выбор | ¿Por qué no puede ir Irina al cine el jueves? → Porque tiene clase. | `segovia` |
| 7 | C: выбор | ¿Qué va a hacer Diego si no hay entradas? → Llamar a Irina. | `segovia` |
| 8 | I~: диктант | на слух «Cuando era pequeña, vivía en un pueblo …» → Cuando era pequeña, vivía en un pueblo … | — |
| 9 | I~: диктант | на слух «Si tienes tiempo, ven a mi casa el sába…» → Si tienes tiempo, ven a mi casa el sába… | — |
| 10 | I: ввод | Ayer (nosotros, ir) ___ al cine. → fuimos | — |
| 11 | I: ввод | De niño (yo, jugar) ___ en la calle con mis amigos. → jugaba | — |
| 12 | I: ввод | ¿(Tú, estar) ___ alguna vez en México? → Has estado | — |
| 13 | I: ввод | Mi hermana es ___ alta como yo. → tan | — |
| 14 | I: ввод | ¿Le has comprado el regalo a tu madre? — Sí, ya ___ he comp… → se lo | — |
| 15 | I: ввод | Si (llover) ___ mañana, nos quedamos en casa. → llueve | — |
| 16 | C: выбор | Mientras ___ la tele, sonó el teléfono. → veía | — |
| 17 | C: выбор | Señora, ___ la segunda calle a la derecha. → tome | — |
| 18 | C: выбор | Buenos días, ___ reservar una mesa para dos, por favor. → me gustaría | — |
| 19 | C: выбор | Estos zapatos cuestan trescientos euros: son ___. → carísimos | — |
| 20 | C: выбор | Esta maleta no es mía, es ___. → tuya | — |
| 21 | C: выбор | Hoy Pablo ___ muy nervioso: tiene un examen. → está | — |
| 22 | C: выбор | En España ___ muy tarde: a las diez o a las once. → se cena | — |
| 23 | C: выбор | Estudio español ___ hace tres años. → desde | — |
| 24 | T: text + reading | Чтение. Ольга пишет Ирине. | — |
| 25 | C: выбор | ¿Por qué está cansada Olga? → Ha trabajado mucho esta semana. | `olga` |
| 26 | C: выбор | ¿Qué propone Olga a Irina y a Diego? → Dormir en su casa después de la cena. | `olga` |
| 27 | C: выбор | ¿Cómo es el piso nuevo de Olga? → Más grande que el antiguo. | `olga` |
| 28 | C: выбор | ¿Qué le pide Olga a Irina? → Devolver el libro. | `olga` |
| 29 | B: сборка | Por la mañana te recomiendo visitar el centro. | — |
| 30 | B: сборка | Cuando llegamos, estaba lloviendo. | — |

Сигнатура: `T(text) T(text+dialogue) C@segovia×5 I~×2 I×6 C×8 T(text+reading) C@olga×4 B×2`

## Урок `fin_de_nivel/fin` — «¡Enhorabuena! Уровень A2»

- **Цель:** увидеть, чему вы научились на уровне A2, и выбрать, что делать дальше.
- **Длина:** 10 шагов, около 4 минут. **Новая лексика:** ¡Lo has conseguido!, ¡Sigue así!.
- **Интерактив:** выбор 3, ввод 2; на слух и с голосом собеседника — 0. **Самостоятельное воспроизведение:** ввод, сборка и письмо — 2 заданий.

| Шаг | Экран / тип блока | Что видит или делает ученик | Источник |
|---|---|---|---|
| 1 | T: text | ¡Enhorabuena! Вы прошли уровень A2: девятнадцать тем, больше ста сорока уроков и почти пя… | — |
| 2 | W | новое слово: ¡Lo has conseguido! — у тебя получилось! ты добился своего! | — |
| 3 | W | новое слово: ¡Sigue así! — так держать! продолжай в том же духе! | — |
| 4 | T: cando |  | — |
| 5 | T: header + list | Что дальше? | — |
| 6 | C: выбор | ¡Enhorabuena! Ya has terminado las lecciones de A2. → ¡Muchas gracias! | — |
| 7 | C: выбор | Как сказать другу «У тебя получилось!»? → ¡Lo has conseguido! | — |
| 8 | C: выбор | Как сказать «Так держать!»? → ¡Sigue así! | — |
| 9 | I: ввод | У тебя получилось! ¡___! → Lo has conseguido | — |
| 10 | I: ввод | Так держать! ¡___! → Sigue así | — |

**Действующий маршрут · 14 шагов.** Практика карточек по шагам — 4 · Найдите пары по памяти; 8 · Напишите по памяти. Переработанные задания на слух доступны также без звука. Число шагов и порядок определяет сигнатура ниже. Исходная методическая карта выше сохранена для сравнения.

Сигнатура: `T(text) W×2 M C~×2 T(cando) I T(header+list) C×3 I×2`
