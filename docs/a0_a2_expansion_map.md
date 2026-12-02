# Карта расширения курсов A0–A2 (×6–10 объёма)

Основание: [a0_a2_vocab_coverage.md](a0_a2_vocab_coverage.md) (рассчитано `tools/vocab_coverage.py` по справочнику `espanol_vocabulario_y_gramatica_por_nivel.md`).

## 1. Сводка масштаба A0–A2

| Уровень | Сейчас (тем / уроков / слов) | Дефицит слов из справочника | Грамматических тем | Цель после переработки |
|---|---|---:|---:|---|
| **A0** | 9 тем / 60 уроков / 222 слова | **11** | 17 | 9 тем / ~110–125 уроков / ~240+ слов (глубина ×6–8) |
| **A1** | 15 тем / 96 уроков / 384 слова | **287** | 21 | 15 + 3 новые темы / ~210–240 уроков / ~680+ слов |
| **A2** | 19 тем / 142 урока / 473 слова | **890** | 20 | 19 + 5 новых тем / ~310–350 уроков / ~1 360+ слов |
| **ИТОГО** | **43 темы / 298 уроков / 1 070 слов** | **1 188** | **58** | **~51 тема / ~630–715 уроков / ~2 250+ слов** |

---

## 2. Золотой стандарт переработанной темы (×6–10)

Каждая переработанная тема расширяется по двум осям:
1. **Число уроков в теме:** с 6–8 до **12–16 уроков** (все старые `id` уроков сохраняются ради `P.done`, `version` увеличивается).
2. **Плотность каждого урока:** с 4–6 до **12–20+ проверяемых заданий**, циклами «контекст → 3–5 слов или микро-правило → 3–5 разнотипных упражнений».

### Типовой каркас темы (12–16 уроков)
1. `vocab1` / `vocab2` / (`vocab3`…) — порции по 6–8 слов + таблицы, `compare`, `more`, `choose`, `write`, `match`, `build`, аудирование `say`.
2. `drill_*` (2–3 урока) — интенсивные тренажёры-отработки на автоматизм (быстрый выбор, диктант `say`, сортировка `sort`, ввод с ловушками `mistakes`, сборка `build`).
3. `grammar` / `grammar2` — пошаговая глубокая теория (таблицы, `compare`, ловушки, `more` «А в Латинской Америке?» / «Нюансы») + перекрёстная ссылка на профильный юнит раздела `content/grammar/`.
4. `dialogue` + `listening_*` — живые диалоги и отдельное аудирование с вопросами по репликам.
5. `reading_*` — связные тексты/переписки с новой и старой лексикой + письмо по признакам `compose` (начиная с простых фраз).
6. `chat_*` — разговор по шагам (`chat`) в реалистичной ситуации.
7. `practice` — усиленная миссия + поиск ошибок.
8. `repaso_*` — спиральное повторение (возврат слов и правил темы + прошлых тем).
9. `quiz` (`check: soft`) — расширенный тест темы (15–20 вопросов: слух, ввод, выбор, пары, сборка).

---

## 3. Уровень A0 — распределение (9 тем, 11 слов дефицита, 17 тем грамматики)

| № | Тема (`id`) | Дефицитные слова из справочника | Грамматические темы A0 (из 17) | Связь с `content/grammar/` | Цель уроков |
|---|---|---|---|---|---|
| 00 | `start` — Старт | — | #1 Алфавит и чтение, #2 Ударение и тильда, #3 Интонация и порядок слов | — | 5 → 9 |
| 01 | `saludos` — Приветствия (**ПИЛОТ**) | `usted (ustedes)` (явно во мн. ч. в `more`/теории) | #3 Восклицание/вопрос `¿?` `¡!`, вежливость `tú/usted` | `034_yo_tu_el` | 6 → 12 |
| 02 | `presentarse` — Знакомство | `yo soy de …`, `¿de dónde?`, `¿quién?` | #10 `ser` (имя, происхождение), #16 Базовые вопросительные слова | `042_soy_eres_es`, `030_quien_que` | 5 → 11 |
| 03 | `en_clase` — Язык занятий | `¿qué es?`, `¿esto es ...?`, `no es` | #5 Артикли `el/la/un/una`, #6 Отрицание `no`, #7 Указательное `esto` | `004_articulo_indefinido`, `006_articulo_definido`, `012_demostrativos` | 6 → 12 |
| 04 | `numeros` — Числа и возраст | — | #11 `tener` (возраст), #17 Числительные 0–100, дни недели, месяцы | `025_numeros_0_99`, `045_tengo_tienes_tiene` | 9 → 14 |
| 05 | `paises` — Страны и языки | `¿… es un país?` | #4 Род/число существительных, #8 Предлоги `en, a, de` + `al, del` | `001_genero`, `003_singular_plural`, `014_gentilicios` | 8 → 13 |
| 06 | `cosas` — Вещи вокруг нас | `¿de qué color?`, `un bus` | #4–#5 Род/число и артикли, #14 Согласование прилагательных | `002_objetos_animales`, `007_un_perro_el_perro`, `013_adjetivos` | 7 → 13 |
| 07 | `trabajo` — Профессии и работа | `(el) hombre`, `persona` | #10 `ser` с профессией без артикля, #13 Presente правильных глаголов (`-ar/-er/-ir`) | `005_sin_articulo`, `048_trabajo_como_vivo` | 7 → 14 |
| 08 | `familia` — Семья + Итог A0 | — (все 11 слов закрыты к теме 07!) | #9 `estar` (местоположение), #12 `ir` + `ir a + inf.`, #15 Притяжательные `mi/tu/su/nuestro/vuestro` | `018_posesivos_cortos`, `043_estoy_estas_esta`, `051_manana_voy_al_medico` | 7 → 14 |

---

## 4. Уровень A1 — распределение (15 существующих + 3 новые темы, 287 слов дефицита, 21 тема грамматики)

Существующие 15 тем (09–23) принимают ~200 новых тематических слов, а для плотных незакрытых пластов словаря A1 добавляются 3 новые темы:

| Блок тем A1 | Темы (`id`) | Какие пласты дефицита A1 (287 слов) закрывают | Грамматические темы A1 (из 21) | Связь с `content/grammar/` |
|---|---|---|---|---|
| **Внешность и дом** | `09_descripcion`, `10_casa`, `11_ser_estar` | Части тела (`cara, cabeza, brazo, pierna, dedo, oreja, ojo, pelo, cuerpo`), комнаты и мебель (`suelo, techo, pared, lámpara, armario, sillón, balcón, terraza, garaje, comedor, escalera, ascensor`), прилагательные внешности и характера (`moreno, rubio, castaño, delgado, gordo, antipático, aburrido, divertido`) | #2 `ser/estar` с прилагательными, #5 Род прилагательных и цветов, #6 Указательные 3 степеней (`este/ese/aquel`), #10 Предлоги и наречия места | `012_demostrativos`, `013_adjetivos`, `044_ser_estar` |
| **Город, транспорт, ориентирование** | `12_ciudad` + **новая тема `transporte_y_camino`** | Улицы и места (`avenida, barrio, Plaza Mayor, Correos, librería, discoteca, aeropuerto, campo, pueblo, isla, mar, norte/sur/oeste`), маршруты и транспорт (`coger el autobús, girar a la derecha/izquierda, ir todo recto, parada, salida, entrada, barco, avión, a pie`) | #8 Предлоги `con, para, por, sin, sobre, entre`, #12 Глаголы движения (`ir/venir/llegar/salir`), #16 `hay / estar / tener` | `041_para_mi_contigo`, `046_hay`, `047_hay_estar`, `050_voy_hago_conozco` |
| **Еда, досуг, хобби** | `13_comida`, `14_gustos` + **новая тема `ocio_y_cultura`** | Продукты и ресторан (`bocadillo, ensalada mixta, menú del día, postre, zumo, mantequilla, arroz, patata, verdura, manzana, plátano, uva, azúcar, botella, cuenta`), музыка/спорт/культура (`baile, canción, guitarra, piano, baloncesto, fútbol, piscina, esquiar, nadar, pintar, concierto, película, revista, periódico, dibujo`) | #3 Случаи отсутствия артикля, #4 `el/un` перед ударным `a-` (`el agua, un aula`), #9 Личное `a`, #17 `gustar` + дательный падеж | `005_sin_articulo`, `010_usos_articulo`, `055_me_gusta` |
| **Время, рутина, покупки, погода** | `15_hora`, `16_rutina`, `17_compras`, `18_tiempo` | Одежда и цены (`ropa, vestido, falda, camisa, camiseta, chaqueta, pantalón, traje, zapato, calcetín, corbata, jersey, abrigo, blusa, gafas de sol, bolsa, maleta, céntimo, dólar, caro, barato`), отель (`recepción, doble, individual, habitación libre, reservar`), погода и сезоны (`llueve, nieva, nublado, viento, primavera, verano, otoño, invierno`) | #7 Апокопа (`primer, tercer, algún, ningún, buen, mal`), #11 Интенсификаторы (`muy, mucho, poco, bastante, demasiado, todo`), #13 Неправильные 1 л. и отклоняющиеся I группы, #14 Возвратные глаголы, #15 Выражения с `tener`, часы, погода | `020_indefinidos`, `022_cantidad`, `049_quiero_mido_sueno`, `053_me_levanto` |
| **Планы, здоровье, сейчас, опыт, учёба** | `19_planes`, `20_salud`, `21_ahora`, `22_experiencias`, `23_final` + **новая тема `estudios_y_lenguas`** | Учёба и языки (`aula, libreta, pizarra, deberes, examen, gramática, palabra, frase, texto, diccionario, página, abecedario, letra, geografía, historia, matemáticas, idiomas, nacionalidades`), неопределённые/отрицательные (`algo/nada, alguien/nadie, alguno/ninguno, tampoco`) | #1 Дифтонги/синалефа, #18 Отрицание и `también/tampoco`, #19 `la gente`, `y→e`, `o→u`, #20 Вежливое `usted/ustedes` и планы в Presente, #21 Порядковые 1–10 и числа >100 | `023_alguien_algo`, `026_cien_mil_millon`, `027_ordinales`, `056_estoy_viendo`, `060_he_trabajado` |

---

## 5. Уровень A2 — распределение (19 существующих + 5 новых тем, 890 слов дефицита, 20 тем грамматики)

На A2 приходится крупнейший прирост лексики (**+890 слов**). Существующие темы 24–42 усиливаются по глубине (каждая +30–40 новых слов и до 14–16 уроков), а 5 новых тем закрывают самостоятельные крупные блоки справочника A2:
1. **`tecnologia_y_medios`** — интернет, телефон, соцсети, переписка, новости, медиа.
2. **`naturaleza_y_medioambiente`** — природа, животные, пейзаж, климат, экология.
3. **`servicios_y_tramites`** — банк, почта, документы, аренда, бытовые поломки и услуги.
4. **`sentimientos_y_relaciones`** — эмоции, характер, конфликты, дружба, семья (углублённо).
5. **`cultura_y_tradiciones`** — праздники, искусство, книги, кино, биографии и события.

Все **20 грамматических тем A2** из справочника (ударные притяжательные `mío/tuyo`, порядок клитик `Dativo + Acusativo` и `le→se`, `estar + participio`, `estar + gerundio`, отклоняющиеся II–III групп, степени сравнения и `-ísimo`, субстантивация `el rojo / lo + adj`, наречия `-mente`, `Indefinido` с неправильными основами, `Imperfecto`, оппозиция `Indefinido vs Imperfecto`, `Perfecto Compuesto`, утвердительный и отрицательный `Imperativo`, `Futuro Simple` и 3 способа будущего, реальные условия `Si + Presente`, глагольные перифразы `acabar de / volver a / llevar + gerundio`, `haber` во всех временах, уменьшительные `-ito/-cito`, пары `preguntar/pedir`, `acordarse de/recordar`) закрепляются за соответствующими темами 24–42 и новыми темами с перекрёстными ссылками на `content/grammar/015..060`.

---

## 6. Порядок выполнения и контроль

1. **Пилот (Этап 2):** Тема 01 (`01_saludos.yaml`) — расширяем с 6 до **12 уроков**, доводим до золотого стандарта, прогоняем `validate --site`, `site_ids_snapshot.py`, `site_map_gen.cjs`, `site_course.test.cjs`, `site_walk.mjs` и фиксируем эталон.
2. **Поток A0:** Темы 00, 02 → 08 (доводим покрытие словаря A0 до **100%** и закрываем все 17 грамматических тем A0).
3. **Поток A1:** Темы 09 → 23 + 3 новые темы (доводим покрытие A1 до **100%** и все 21 грамматических тем A1).
4. **Поток A2:** Темы 24 → 42 + 5 новых тем (доводим покрытие A2 до **100%** и все 20 грамматических тем A2).
5. **После каждой темы:** `python3 tools/vocab_coverage.py --md docs/a0_a2_vocab_coverage.md` для автоматического пересчёта покрытия.
