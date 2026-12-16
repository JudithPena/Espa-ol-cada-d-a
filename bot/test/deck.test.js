import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkTypedAnswer, choices, clozeExample, currentItem, stretchChain, studyQueue, deckProgress, deckQueue, freshLeft,
  learn, newDeck, recall, reviewMode, startDeckSession, wordPos,
} from "../src/deck.js";
import { LONG_INTERVALS, learnedBox } from "../src/srs.js";

const words = Array.from({ length: 25 }, (_, i) => ({ id: `w${i}` }));

test("за день — 10 новых: сначала разборы, потом повторение, в конце проверка новых", () => {
  const deck = newDeck();
  deck.cards = { w20: [2, 5], w21: [1, 9] }; // w20 пора повторить, w21 — ещё нет
  const queue = deckQueue(deck, words, 5);
  assert.deepEqual(queue.slice(0, 10), words.filter((w) => !["w20", "w21"].includes(w.id)).slice(0, 10).map((w) => `l:${w.id}`));
  assert.equal(queue[10], "r:w20");
  assert.deepEqual(queue.slice(11), queue.slice(0, 10).map((q) => q.replace("l:", "r:")));
});

test("новые слова не копятся: в тот же день больше 10 не дают", () => {
  const deck = newDeck();
  startDeckSession(deck, words, 100);
  for (let i = 0; i < 4; i++) learn(deck, currentItem(deck)[1], 100);
  assert.equal(freshLeft(deck, 100), 6);
  startDeckSession(deck, words, 100); // занятие начали заново — новых осталось 6
  assert.equal(deck.session.queue.filter((q) => q.startsWith("l:")).length, 6);
  assert.equal(freshLeft(deck, 101), 10); // завтра снова 10
  assert.equal(freshLeft(deck, 100, 10, 2), 10); // вечерняя смена: 20 − 4 = 16, но не больше 10 за смену
  assert.equal(freshLeft(newDeck(), 100, 10, 2), 10); // утром не занимались — вечером 10, не 20
});

test("интервалы: новые слова — чаще, старые — реже; ошибка откатывает на предыдущий этап", () => {
  const deck = newDeck();
  deck.session = { queue: ["r:w0", "r:w0"], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 0 };
  deck.cards.w0 = [0, 0];
  const days = [];
  let day = 0;
  for (let i = 0; i < 5; i++) {
    deck.session.pos = 0;
    recall(deck, "w0", true, day);
    day = deck.cards.w0[1];
    days.push(day);
  }
  assert.deepEqual(days, [1, 4, 11, 25, 55]); // через 1, 3, 7, 14, 30 дней
  deck.session.pos = 0;
  recall(deck, "w0", false, day);
  assert.equal(deck.cards.w0[0], 4, "ошибка на 5-м этапе откатила слово на 4-й этап");
});

test("ошибка за ошибкой: слово откатывается на 1 этап назад и возвращается, пока не ответят верно", () => {
  const deck = newDeck();
  deck.cards.w0 = [4, 10]; // в LONG_INTERVALS коробка 4 — этап 7 дней
  deck.session = { queue: ["r:w0"], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 10 };
  for (let i = 0; i < 3; i++) {
    const { more, retry } = recall(deck, "w0", false, 10, LONG_INTERVALS);
    assert.equal(more, true);
    assert.equal(retry, true);
  }
  assert.deepEqual(deck.cards.w0, [3, 10], "откатилось с 7 дней (коробка 4) на 4 дня (коробка 3) один раз");
  const last = recall(deck, "w0", true, 10, LONG_INTERVALS);
  assert.equal(last.more, false);
  assert.deepEqual(deck.cards.w0, [3, 14], "после верного ответа на повторе — срок через 4 дня");
  assert.equal(deck.session.wrong, 3);
});

test("гибкая цепочка личных колод: 1, 2, 4, 7, 13, 21, 35, 60, 120 дней (9 ступеней) и откат на шаг", () => {
  assert.equal(LONG_INTERVALS.length, 9);
  assert.deepEqual(LONG_INTERVALS, [1, 2, 4, 7, 13, 21, 35, 60, 120]);
  assert.equal(learnedBox(LONG_INTERVALS), 4, "выучено с 4-й коробки (интервал 7 дней)");
  assert.equal(learnedBox(), 3);
  const deck = newDeck();
  deck.session = { queue: ["r:w0"], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 100 };
  deck.cards.w0 = [0, 100];
  // 1-й верный ответ -> коробка 1 (1 день), 2-й -> коробка 2 (2 дня), 3-й -> коробка 3 (4 дня)
  recall(deck, "w0", true, 100, LONG_INTERVALS);
  assert.deepEqual(deck.cards.w0, [1, 101]);
  deck.session = { queue: ["r:w0"], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 101 };
  recall(deck, "w0", true, 101, LONG_INTERVALS);
  assert.deepEqual(deck.cards.w0, [2, 103]);
  // На этапе 2 дней (день 103, коробка 2) ошибаемся -> откат на коробку 1 (через 1 день)
  deck.session = { queue: ["r:w0"], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 103 };
  recall(deck, "w0", false, 103, LONG_INTERVALS);
  assert.equal(deck.cards.w0[0], 1);
  recall(deck, "w0", true, 103, LONG_INTERVALS);
  assert.deepEqual(deck.cards.w0, [1, 104]);
  const p = deckProgress({ cards: { w0: [3, 1], w1: [4, 1] } }, [{ id: "w0" }, { id: "w1" }], 0, LONG_INTERVALS);
  assert.equal(p.learned, 1);
});

test("переход на гибкую цепочку (chain=9): из 7, 8 и 35 коробок один раз", () => {
  const from7 = newDeck();
  from7.cards = { a: [0, 5], b: [1, 6], c: [3, 9], d: [5, 40] };
  assert.equal(stretchChain(from7), true);
  assert.equal(from7.chain, 9);
  assert.deepEqual(from7.cards, { a: [0, 5], b: [1, 6], c: [4, 9], d: [7, 40] });
  assert.equal(learnedBox(LONG_INTERVALS), 4, "слово из старой коробки 3 осталось выученным");
  assert.equal(stretchChain(from7), false);

  const from8 = newDeck();
  from8.chain = 2;
  from8.cards = { a: [1, 5], b: [2, 6], c: [3, 8], d: [4, 9], e: [6, 40], f: [8, 120] };
  assert.equal(stretchChain(from8), true);
  assert.equal(from8.chain, 9);
  assert.deepEqual(from8.cards, { a: [1, 5], b: [2, 6], c: [3, 8], d: [4, 9], e: [7, 40], f: [9, 120] });
  assert.equal(stretchChain(from8), false);

  const from35 = newDeck();
  from35.chain = 5;
  from35.cards = { a: [1, 5], b: [4, 6], c: [7, 8], d: [11, 9], e: [21, 40] };
  assert.equal(stretchChain(from35), true);
  assert.equal(from35.chain, 9);
  assert.deepEqual(from35.cards, { a: [1, 5], b: [2, 6], c: [3, 8], d: [4, 9], e: [7, 40] });
  assert.equal(stretchChain(from35), false);
});

test("разнообразие режимов повторения: циклы по 5 карточек (ru-es → es-ru → context) и строгий выбор примеров", () => {
  const w = { id: "w0", word: "rocío", ru: "роса", ex: ["Por la mañana hay rocío en la hierba.", "Утром на траве роса."] };
  assert.deepEqual(clozeExample(w), ["Por la mañana hay ___ en la hierba.", "Утром на траве роса."]);
  const deck = newDeck();
  // 20 карточек повторения: 0..4 ru-es, 5..9 es-ru, 10..14 context, 15..19 снова ru-es
  deck.session = { queue: Array.from({ length: 20 }, () => "r:w0"), pos: 0, retry: [] };
  const modes = [];
  for (let i = 0; i < 20; i++) {
    deck.session.pos = i;
    modes.push(reviewMode(deck, w));
  }
  assert.deepEqual(modes.slice(0, 5), ["ru-es", "ru-es", "ru-es", "ru-es", "ru-es"]);
  assert.deepEqual(modes.slice(5, 10), ["es-ru", "es-ru", "es-ru", "es-ru", "es-ru"]);
  assert.deepEqual(modes.slice(10, 15), ["context", "context", "context", "context", "context"]);
  assert.deepEqual(modes.slice(15, 20), ["ru-es", "ru-es", "ru-es", "ru-es", "ru-es"]);

  // Вольный перевод без словарного значения («поплатился» вместо «последствие») пропускается
  const idiomaticOnly = {
    id: "w1", word: "consecuencia", ru: "последствие",
    ex: ["Pagó las consecuencias de su error.", "Он поплатился за свою ошибку."],
  };
  assert.equal(clozeExample(idiomaticOnly), null);
  deck.session.pos = 10; // блок context, но буквального примера нет → ru-es
  assert.equal(reviewMode(deck, idiomaticOnly), "ru-es");
  // Если среди всех примеров карточки есть буквальный — выбирается он
  const withLiteral = {
    ...idiomaticOnly,
    exs: [
      ["Pagó las consecuencias de su error.", "Он поплатился за свою ошибку."],
      ["Asume las consecuencias de lo que has hecho.", "Принимай последствия того, что сделал."],
    ],
  };
  assert.deepEqual(clozeExample(withLiteral), [
    "Asume las ___ de lo que has hecho.",
    "Принимай последствия того, что сделал.",
  ]);
});

test("забытое слово возвращается через несколько карточек этого же занятия", () => {
  const deck = newDeck();
  for (const w of words.slice(0, 6)) deck.cards[w.id] = [1, 0];
  startDeckSession(deck, words.slice(0, 6), 3);
  const { retry } = recall(deck, "w0", false, 3);
  assert.equal(retry, true);
  assert.equal(deck.session.queue[4], "r:w0");
  assert.deepEqual(deckProgress(deck, words.slice(0, 6), 3), { total: 6, seen: 6, learned: 0, due: 6, fresh: 0 });
});

test("варианты ответа: перевод слова и переводы других слов того же языка, без повторов", () => {
  const deck = [
    { id: "a", lang: "es", ru: "яд" }, { id: "b", lang: "es", ru: "месть" }, { id: "c", lang: "es", ru: "яд" },
    { id: "d", lang: "es", ru: "могила" }, { id: "e", lang: "es", ru: "убийца" }, { id: "f", lang: "en", ru: "тонкий" },
  ];
  for (let i = 0; i < 20; i++) {
    const opts = choices(deck[0], deck);
    assert.equal(opts.length, 4);
    assert.ok(opts.includes("a") && !opts.includes("c") && !opts.includes("f"));
    assert.equal(new Set(opts).size, 4);
  }
  assert.equal(choices(deck[0], deck, 6).length, 4, "сколько есть разных переводов");
  assert.deepEqual(choices(deck[5], deck), [], "одно английское слово — вариантов нет");
  const close = [{ id: "x", lang: "es", ru: "поведение" }, { id: "y", lang: "es", ru: "отношение, поведение" },
    { id: "z", lang: "es", ru: "ревность (к кому-то)" }];
  for (let i = 0; i < 20; i++) assert.deepEqual(choices(close[0], close).sort(), ["x", "z"], "общее значение — не вариант");
});

test("умный подбор вариантов (испанский): та же часть речи, артикли, похожие слова и исключение синонимов", () => {
  assert.equal(wordPos({ word: "hablar", ru: "говорить, разговаривать" }), "verb");
  assert.equal(wordPos({ word: "despertarse", ru: "просыпаться" }), "verb");
  assert.equal(wordPos({ word: "quedar en", ru: "договориться о" }), "vphrase");
  assert.equal(wordPos({ word: "el ascensor", ru: "лифт" }), "noun");
  assert.equal(wordPos({ word: "directamente", ru: "прямо, напрямую" }), "adv");
  assert.equal(wordPos({ word: "sorprendido", ru: "удивлённый" }), "adj");
  assert.equal(wordPos({ word: "sin embargo", ru: "однако, тем не менее" }), "phrase");

  const deck = [
    { id: "v0", lang: "es", word: "empezar", ru: "начинать", syns: ["comenzar"] },
    { id: "v1", lang: "es", word: "entender", ru: "понимать" },
    { id: "v2", lang: "es", word: "encontrar", ru: "находить" },
    { id: "v3", lang: "es", word: "explicar", ru: "объяснять" },
    { id: "v4", lang: "es", word: "comenzar", ru: "приступать" }, // синоним из syns — не попадает
    { id: "n1", lang: "es", word: "el ascensor", ru: "лифт" },
    { id: "n2", lang: "es", word: "el desayuno", ru: "завтрак" },
    { id: "n3", lang: "es", word: "el trabajo", ru: "работа" },
    { id: "n4", lang: "es", word: "el viento", ru: "ветер" },
    { id: "a1", lang: "es", word: "famoso", ru: "знаменитый" },
    { id: "d1", lang: "es", word: "directamente", ru: "напрямую" },
    { id: "p1", lang: "es", word: "sin embargo", ru: "однако" },
  ];

  // К глаголу empezar подбираются только другие глаголы (без синонима comenzar, без существительных/фраз)
  for (let i = 0; i < 15; i++) {
    const opts = choices(deck[0], deck, 4);
    assert.deepEqual([...opts].sort(), ["v0", "v1", "v2", "v3"]);
  }

  // К существительному с артиклем el ascensor подбираются другие существительные
  for (let i = 0; i < 15; i++) {
    const opts = choices(deck[5], deck, 4);
    assert.deepEqual([...opts].sort(), ["n1", "n2", "n3", "n4"]);
  }
});

test("слова курса: по ссылке из урока — слова урока первыми (новые — карточкой, знакомые — повторением)", () => {
  const state = newDeck();
  state.cards = { w1: [2, 50], w20: [2, 90], w21: [1, 99], w22: [3, 150] }; // w22 — ещё рано
  const own = words.slice(0, 3);
  assert.deepEqual(studyQueue(state, words, 100, { first: own, reviews: 7 }),
    ["l:w0", "l:w2", "r:w1", "r:w20", "r:w21", "r:w0", "r:w2"]);
  assert.deepEqual(studyQueue(newDeck(), words, 100, { fresh: 2 }), ["l:w0", "l:w1", "r:w0", "r:w1"]);
});

test("занятие старого формата не продолжаем", () => {
  const state = newDeck();
  state.session = { queue: ["w0", "w1"], pos: 0, retry: [] };
  assert.equal(currentItem(state), null);
});

test("история занятий: хранит последние 4 дня со словами, повторениями и временем", () => {
  const deck = newDeck();
  // 5 разных дней: 4 дня с новыми словами и 1 день только с повторением
  for (let d = 1; d <= 5; d++) {
    if (d === 3) {
      // день 3 — только повторение старого слова w0
      deck.cards.w0 = [1, 100 + d];
      deck.session = { queue: ["r:w0"], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 100 + d };
      recall(deck, "w0", true, 100 + d, undefined, d * 1000);
    } else {
      const wid = `w${d}`;
      deck.session = { queue: [`l:${wid}`], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 100 + d };
      learn(deck, wid, 100 + d, d * 1000);
    }
  }
  assert.equal(deck.history.length, 4, "в истории остаются последние 4 дня");
  assert.deepEqual(deck.history.map((e) => e.day), [102, 103, 104, 105]);
  assert.deepEqual(deck.history[0], { day: 102, words: ["w2"], reviewed: 0, at: 2000 });
  assert.deepEqual(deck.history[1], { day: 103, words: [], reviewed: 1, at: 3000 });
  assert.deepEqual(deck.history[3], { day: 105, words: ["w5"], reviewed: 0, at: 5000 });
});

test("письменный ответ: нестрогая проверка артиклей, ударений и пунктуации + цикл с allowType", () => {
  assert.deepEqual(checkTypedAnswer("analgésico", { word: "analgésico", lang: "es" }), { ok: true, exact: true, hints: [] });
  assert.deepEqual(checkTypedAnswer("analgesico", { word: "analgésico", lang: "es" }), { ok: true, exact: false, hints: ["accent"] });
  assert.deepEqual(checkTypedAnswer("compromiso", { word: "el compromiso", lang: "es" }), { ok: true, exact: false, hints: ["article"] });
  assert.deepEqual(checkTypedAnswer("platano", { word: "el plátano", lang: "es" }), { ok: true, exact: false, hints: ["article", "accent"] });
  assert.deepEqual(checkTypedAnswer("en santiamen", { word: "en un santiamén", lang: "es" }), { ok: true, exact: false, hints: ["article", "accent"] });
  assert.deepEqual(checkTypedAnswer("reconocer a", { word: "reconocer a (alguien)", lang: "es" }), { ok: true, exact: true, hints: [] });
  assert.deepEqual(checkTypedAnswer("reconocer a alguien", { word: "reconocer a (alguien)", lang: "es" }), { ok: true, exact: true, hints: [] });
  assert.deepEqual(checkTypedAnswer("get to", { word: "get to (someone)", lang: "en" }), { ok: true, exact: true, hints: [] });
  assert.deepEqual(checkTypedAnswer("la compromiso", { word: "el compromiso", lang: "es" }), { ok: true, exact: false, hints: ["article"] });
  assert.deepEqual(checkTypedAnswer("te apetece", { word: "¿Te apetece?", lang: "es" }), { ok: true, exact: true, hints: [] });
  assert.deepEqual(checkTypedAnswer("avoid", { word: "to avoid", lang: "en" }), { ok: true, exact: false, hints: ["full"] });
  assert.equal(checkTypedAnswer("otra cosa", { word: "el compromiso", lang: "es" }).ok, false);

  const deck = newDeck();
  deck.session = { queue: Array.from({ length: 20 }, (_, i) => `r:w${i}`), pos: 5 };
  assert.equal(reviewMode(deck, { word: "hola", ru: "привет" }, false), "es-ru");
  assert.equal(reviewMode(deck, { word: "hola", ru: "привет" }, true), "type");
});

test("доделывание вчерашней сессии утром не съедает дневной лимит сегодняшнего дня", () => {
  const deck = newDeck();
  deck.day = 100;
  deck.fresh = 4;
  deck.reviewed = 5;
  deck.cards = { w0: [2, 100] };
  deck.session = { queue: ["l:w1", "r:w0"], pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: 100 };

  // На следующий день (101) доделываем вчерашнее занятие
  learn(deck, "w1", 101, 1000);
  recall(deck, "w0", true, 101, undefined, 2000);

  assert.equal(deck.day, 100, "счётчик сегодняшнего дня не открыт");
  assert.equal(freshLeft(deck, 101, 20, 1), 20, "полный лимит новых слов на сегодня");
  assert.equal(deck.history.at(-1).day, 101, "в истории /progreso занятие всё равно зафиксировано за сегодня");
});
