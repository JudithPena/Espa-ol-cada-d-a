import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import DECK from "../data/mywords.json" with { type: "json" };
import GALYA from "../data/mywords_galya.json" with { type: "json" };
import PAPA from "../data/mywords_papa.json" with { type: "json" };
import WORDS from "../data/words.json" with { type: "json" };
import GRAMMAR from "../../content/grammar.json" with { type: "json" };
import bot, { formatExactDate, formatLastStudy, formatRecentHistory, progressReport, publishVideos, sendDeckDaily } from "../src/index.js";

let calls;
let kv;
const env = {
  TELEGRAM_BOT_TOKEN: "T", WEBHOOK_SECRET: "S", GITHUB_TOKEN: "G", ADMIN_CHAT_ID: "1",
  GITHUB_REPO: "o/r", GITHUB_BRANCH: "main", PUBLISH_WORKFLOW: "publish.yml",
  PUBLISH_HOURS: "9,15", TIMEZONE: "Europe/Kyiv", REMIND_DAYS: "3,6", REMIND_HOUR: "19",
};
const first = WORDS[0];
let published; // уроки, которые «вышли в канал»

beforeEach(() => {
  GRAMMAR.length = 0; // Scheduler tests use their own queue, independent of authored posts.
  published = [first.lesson, "start/vowels"];
  calls = [];
  kv = new Map();
  env.SRS = {
    get: async (k, type) => (kv.has(k) ? (type === "json" ? JSON.parse(kv.get(k)) : kv.get(k)) : null),
    put: async (k, v) => { kv.set(k, v); },
  };
  globalThis.fetch = async (url, init = {}) => {
    url = String(url);
    if (url.includes("raw.githubusercontent.com")) {
      return Response.json({ published: published.map((id) => ({ id })) });
    }
    if (url.includes("api.github.com")) {
      calls.push({ method: "dispatch", url, body: JSON.parse(init.body) });
      return new Response(null, { status: 204 });
    }
    const method = url.split("/").pop();
    const body = JSON.parse(init.body);
    calls.push({ method, body });
    const result = method === "sendAudio" ? { audio: { file_id: "F" }, message_id: 7 } : { message_id: 7 };
    return Response.json({ ok: true, result });
  };
});

const post = (update, secret = "S") => bot.fetch(new Request("https://bot.example/telegram", {
  method: "POST", headers: { "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify(update),
}), env, {});
const message = (text) => ({ message: { text, chat: { id: 5, type: "private" }, from: { id: 9 } } });
const press = (data, audio = true) => ({
  callback_query: {
    id: "q", data, from: { id: 9 },
    message: audio ? { chat: { id: 5 }, message_id: 7, audio: {}, caption: "…" } : { chat: { id: 5 }, message_id: 7, text: "…" },
  },
});

test("чужие запросы без секрета не принимаются", async () => {
  assert.equal((await post(message("/repaso"), "wrong")).status, 403);
  assert.equal(calls.length, 0);
});

const buttons = (call) => call.body.reply_markup.inline_keyboard.map((row) => row[0]);
const textOf = (call) => call.body.caption || call.body.text;

test("кнопки старого повторения и чужие кнопки не сбивают занятие", async () => {
  await post(message("/repaso"));
  await post(press("y:нет-такого"));
  assert.match(calls.at(-1).body.text, /Повторение обновилось/);
  await post(press("cl:нет-такого"));
  assert.equal(calls.at(-1).body.text, "Эта карточка уже пройдена");
  await post(press("pgo")); // «Мои слова» — только у автора
  assert.equal(kv.has("deck:9"), false);
});

test("публикация запускается только в часы PUBLISH_HOURS по Киеву", async () => {
  const run = async (iso) => {
    const waits = [];
    await bot.scheduled({ scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
  };
  await run("2026-10-23T05:00:00Z"); // 08:00 по Киеву
  assert.equal(calls.length, 0);
  await run("2026-10-23T06:00:00Z"); // 09:00
  await run("2026-10-27T13:00:00Z"); // 15:00 по зимнему времени
  assert.deepEqual(calls.map((c) => c.method), ["dispatch", "dispatch"]);
  assert.match(calls[0].url, /repos\/o\/r\/actions\/workflows\/publish\.yml\/dispatches$/);
  assert.deepEqual(calls[0].body, { ref: "main" });
});

test("разбор видео выходит в канал в час publish_at, один раз; пропущенный час — не позже чем через 3 часа", async () => {
  const videos = [{ number: 6, title: "Обувной магазин", at: "2026-10-30T16:00:00Z" }]; // 18:00 по Киеву
  const run = (iso) => publishVideos(env, new Date(iso), videos);
  await run("2026-10-30T15:00:00Z");
  assert.equal(calls.length, 0, "раньше срока — ничего");
  await run("2026-10-30T16:00:00Z");
  assert.deepEqual(calls.map((c) => c.method), ["dispatch", "sendMessage"]);
  assert.match(calls[0].url, /workflows\/video\.yml\/dispatches$/);
  assert.deepEqual(calls[0].body, { ref: "main", inputs: { video: "6", target: "канал" } });
  assert.match(calls[1].body.text, /№6 «Обувной магазин»/);
  calls = [];
  await run("2026-10-30T17:00:00Z");
  assert.equal(calls.length, 0, "второй раз не выпускает");

  kv.clear();
  await run("2026-10-30T19:00:00Z");
  assert.equal(calls.length, 0, "на 3 часа позже — уже не выпускает");
  await run("2026-10-30T18:00:00Z");
  assert.equal(calls[0].method, "dispatch", "через 2 часа после срока — ещё выпускает");
});

const owner = (text) => ({ message: { text, chat: { id: 1, type: "private" }, from: { id: 1 } } });
const ownerPress = (data, text = true) => ({
  callback_query: {
    id: "q", data, from: { id: 1 },
    message: text ? { chat: { id: 1 }, message_id: 8, text: "…" } : { chat: { id: 1 }, message_id: 8, audio: {}, caption: "…" },
  },
});

async function withDeck(words, fn) {
  DECK.push(...words);
  try {
    await fn();
  } finally {
    DECK.length = 0;
  }
}

const sample = (id, extra = {}) => ({
  id, word: `palabra ${id}`, lang: "es", ru: `слово ${id}`, ipa: "/paˈlaβɾa/",
  ex: ["Una palabra.", "Одно слово."], card: `<b>palabra ${id}</b> — разбор`, audio: "", ...extra,
});


test("«Мои слова» только у автора: другим — обычное приветствие", async () => {
  await withDeck([sample("a")], async () => {
    await post(message("/palabras"));
    assert.doesNotMatch(calls.at(-1).body.text, /Мои слова/);
    assert.equal(kv.has("deck:9"), false);
    await post(press("pgo"));
    assert.equal(kv.has("deck:9"), false);
  });
});

const saved = []; // настоящая колода Гали (её выгружает bot-data) на время теста убираем
const galya = (text) => ({ message: { text, chat: { id: 5, type: "private" }, from: { id: 5 } } });

test("колода Гали: свои слова и свой прогресс, слов автора она не видит", async () => {
  DECK.push(sample("a", { word: "secreto" }));
  saved.push(...GALYA.splice(0));
  GALYA.push(sample("g", { word: "hola" }));
  env.GALYA_CHAT_ID = "5";
  try {
    await post(galya("/palabras"));
    assert.deepEqual(
      calls.at(-1).body.reply_markup.inline_keyboard.map((r) => r[0].callback_data),
      ["wgo:5", "wgo:10"],
      "у Гали 2 уровня сложности: 5 и 10 слов",
    );
    await post({ callback_query: { id: "q", data: "wgo:5", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 7, text: "…" } } });
    assert.match(calls.at(-1).body.text, /🆕 Новое слово 1\/1[\s\S]*palabra g/);
    assert.equal(calls.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data, "wl:g");
    await post({ callback_query: { id: "q", data: "wl:g", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 8, text: "…" } } });
    assert.equal(JSON.parse(kv.get("deck:5")).cards.g[0], 0);
    assert.equal(kv.has("deck:1"), false, "прогресс автора не затронут");
    await post({ callback_query: { id: "q", data: "pl:a", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 8, text: "…" } } });
    assert.equal(JSON.parse(kv.get("deck:5")).cards.a, undefined, "кнопки колоды автора Гале не подходят");
  } finally {
    delete env.GALYA_CHAT_ID;
    DECK.length = 0;
    GALYA.length = 0;
    GALYA.push(...saved.splice(0));
  }
});

test("колода папы: в 7:00 по Испании шлёт занятие с 2 уровнями, кнопки «d», слов автора и Гали не видит", async () => {
  const savedPapa = PAPA.splice(0);
  PAPA.push(...["a", "b", "c", "d", "e", "f", "g"].map((x) => sample(x)));
  env.PAPA_CHAT_ID = "7";
  try {
    const waits = [];
    const run = async (iso) => {
      await bot.scheduled({ scheduledTime: Date.parse(iso) }, { ...env, WORDS_HOURS: "8,19" }, { waitUntil: (p) => waits.push(p) });
      await Promise.all(waits);
    };
    await run("2026-10-27T05:00:00Z"); // 6:00 в Испании: папе ещё рано
    assert.equal(calls.filter((c) => c.body.chat_id === "7").length, 0);
    calls = [];
    await run("2026-10-27T06:00:00Z"); // 7:00 в Испании
    const mine = calls.filter((c) => c.body.chat_id === "7");
    assert.equal(mine.length, 1);
    assert.deepEqual(mine[0].body.reply_markup.inline_keyboard.map((r) => r[0].callback_data), ["dgo:5", "dgo:10"]);
    assert.match(mine[0].body.text, /💌/, "у папы к словам идёт мотивирующая фраза");
    await post({ message: { text: "/palabras", chat: { id: 7, type: "private" }, from: { id: 7 } } });
    assert.deepEqual(calls.at(-1).body.reply_markup.inline_keyboard.map((r) => r[0].callback_data), ["dgo:5", "dgo:10"]);
    await post({ callback_query: { id: "q", data: "dgo:5", from: { id: 7 }, message: { chat: { id: 7 }, message_id: 7, text: "…" } } });
    assert.match(calls.at(-2).body.text, /Новых слов: 5/);
    assert.equal(calls.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data.startsWith("dl:"), true);
  } finally {
    delete env.PAPA_CHAT_ID;
    PAPA.length = 0;
    PAPA.push(...savedPapa);
  }
});

test("колода Гали: стандартный 5 слов и сложный 10 слов", async () => {
  saved.push(...GALYA.splice(0));
  GALYA.push(...Array.from({ length: 12 }, (_, i) => sample(`g${i}`)));
  env.GALYA_CHAT_ID = "5";
  try {
    await post(galya("/palabras"));
    await post({ callback_query: { id: "q", data: "wgo:5", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 7, text: "…" } } });
    assert.match(calls.at(-2).body.text, /Новых слов: 5/);

    kv.clear();
    await post(galya("/palabras"));
    await post({ callback_query: { id: "q", data: "wgo:10", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 7, text: "…" } } });
    assert.match(calls.at(-2).body.text, /Новых слов: 10/);
  } finally {
    delete env.GALYA_CHAT_ID;
    GALYA.length = 0;
    GALYA.push(...saved.splice(0));
  }
});

test("колода Гали: без GALYA_CHAT_ID /palabras никому, кроме автора, не открывается", async () => {
  saved.push(...GALYA.splice(0));
  GALYA.push(sample("g"));
  try {
    await post(galya("/palabras"));
    assert.doesNotMatch(calls.at(-1).body.text, /Мои слова/);
    assert.equal(kv.has("deck:5"), false);
  } finally {
    GALYA.length = 0;
    GALYA.push(...saved.splice(0));
  }
});

test("«Мои слова»: разбор нового слова → «Дальше» → проверка с вариантами перевода → итог", async () => {
  await withDeck([sample("a"), sample("b"), sample("c"), sample("d"), sample("e", { lang: "en" })], async () => {
    env.WORDS_PER_DAY = "2";
    try {
      await post(owner("/palabras"));
      assert.deepEqual(
        calls.at(-1).body.reply_markup.inline_keyboard.map((r) => r[0].callback_data),
        ["pgo:5", "pgo:10", "pgo:20"],
        "у автора 3 уровня сложности: 5, 10 и 20 слов",
      );
      await post(ownerPress("pgo")); // старая кнопка без числа использует WORDS_PER_DAY (=2)
      assert.match(calls.at(-2).body.text, /Новых слов: 2/);
      const card = calls.at(-1);
      assert.equal(card.method, "sendMessage");
      assert.match(card.body.text, /🆕 Новое слово 1\/2[\s\S]*разбор/);
      assert.equal(card.body.reply_markup.inline_keyboard[0][0].callback_data, "pl:a");

      await post(ownerPress("pl:a"));
      assert.equal(JSON.parse(kv.get("deck:1")).fresh, 1);
      await post(ownerPress("pl:a")); // повторное нажатие ничего не ломает
      assert.equal(calls.at(-1).body.text, "Эта карточка уже пройдена");
      await post(ownerPress("pl:b"));
      const front = calls.at(-1);
      assert.match(front.body.text, /🔁 Повторение 1\/2[\s\S]*слово a[\s\S]*Как это по-испански/);
      const options = front.body.reply_markup.inline_keyboard.map((row) => row[0]);
      assert.equal(options.length, 4, "4 варианта: слово и 3 других испанских слова");
      assert.ok(options.some((o) => o.text === "palabra a") && !options.some((o) => o.text === "palabra e"));

      await post(ownerPress(options.find((o) => o.text === "palabra a").callback_data)); // верно
      assert.match(calls.find((c) => c.method === "editMessageText" && /Верно/.test(c.body.text)).body.text, /слово a/);
      assert.match(calls.at(-1).body.text, /Повторение 2\/2[\s\S]*слово b/);

      const wrong = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]).find((o) => o.text !== "palabra b");
      await post(ownerPress(wrong.callback_data)); // ошибка — правильный ответ и «Дальше»
      assert.match(calls.at(-1).body.text, /Вы выбрали[\s\S]*Слово вернётся через пару карточек/);
      assert.equal(calls.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data, "pf");
      await post(ownerPress("pc:b")); // весь разбор можно открыть и после ответа
      assert.match(calls.at(-1).body.text, /разбор/);
      await post(ownerPress("pf")); // слово попадается ещё раз в этом же занятии
      assert.match(calls.at(-1).body.text, /Повторение 3\/3[\s\S]*слово b/);
      const again = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]);
      await post(ownerPress(again.find((o) => o.text === "palabra b").callback_data)); // теперь верно
      const end = calls.at(-1);
      assert.match(end.body.text, /Готово![\s\S]*Новых слов: 2[\s\S]*Верно: 2, ошибок: 1/);
      await post(ownerPress("pf"));
      assert.equal(calls.at(-1).body.text, "Эта карточка уже пройдена");
      const deck = JSON.parse(kv.get("deck:1"));
      assert.equal(deck.session, null);
      assert.equal(deck.cards.a[0], 1);
      assert.equal(deck.cards.b[0], 1, "слово b вспомнили со второй попытки");
    } finally {
      delete env.WORDS_PER_DAY;
    }
  });
});

test("«Мои слова»: если вариантов нет — карточка «Помню / Не помню»", async () => {
  await withDeck([sample("a")], async () => {
    await post(owner("/palabras"));
    await post(ownerPress("pgo:5"));
    await post(ownerPress("pl:a"));
    assert.equal(calls.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data, "ps:a");
    await post(ownerPress("ps:a"));
    assert.match(calls.at(-1).body.text, /слово a/);
    await post(ownerPress("py:a"));
    assert.match(calls.at(-1).body.text, /Готово![\s\S]*Верно: 1/);
  });
});

test("«Мои слова»: утром и вечером (WORDS_HOURS) бот сам зовёт заниматься и предлагает уровни", async () => {
  const run = async (iso) => {
    const waits = [];
    await bot.scheduled({ scheduledTime: Date.parse(iso) }, { ...env, WORDS_HOURS: "8,19" }, { waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
  };
  await withDeck([sample("a"), sample("b")], async () => {
    await run("2026-10-27T06:00:00Z"); // 08:00 по Киеву
    assert.equal(calls.length, 1);
    assert.equal(calls[0].body.chat_id, "1");
    assert.match(calls[0].body.text, /утренняя смена[\s\S]*Выберите уровень сложности[\s\S]*последние новые слова в колоде \(2\)/);
    assert.deepEqual(calls[0].body.reply_markup.inline_keyboard.map((r) => r[0].callback_data), ["pgo:5", "pgo:10", "pgo:20"]);
    calls = [];
    await run("2026-10-27T07:00:00Z"); // 09:00 — уже не зовёт (только публикация)
    assert.deepEqual(calls.map((c) => c.method), ["dispatch"]);
    calls = [];
    await run("2026-10-27T17:00:00Z"); // 19:00 — вечерняя смена
    assert.equal(calls.length, 1);
    assert.match(calls[0].body.text, /вечерняя смена[\s\S]*Выберите уровень сложности/);
  });
});

test("колода Гали: смены приходят и ей, со своими кнопками", async () => {
  saved.push(...GALYA.splice(0));
  GALYA.push(sample("g"));
  const waits = [];
  try {
    const run = async (iso) => {
      await bot.scheduled({ scheduledTime: Date.parse(iso) },
        { ...env, GALYA_CHAT_ID: "5", WORDS_HOURS: "8,19" }, { waitUntil: (p) => waits.push(p) });
      await Promise.all(waits);
    };
    await run("2026-10-27T06:00:00Z"); // 8:00 по Киеву — у Гали занятия ещё нет
    assert.deepEqual(calls.map((c) => c.method), []);
    await run("2026-10-27T15:00:00Z"); // 16:00 в Испании
    assert.equal(calls.length, 1);
    assert.match(calls[0].body.text, /занятие на сегодня/);
    assert.equal(calls[0].body.chat_id, "5");
    assert.deepEqual(calls[0].body.reply_markup.inline_keyboard.map((r) => r[0].callback_data), ["wgo:5", "wgo:10"]);
    assert.match(calls[0].body.text, /💌/, "у Гали к словам идёт мотивирующая фраза");
  } finally {
    GALYA.length = 0;
    GALYA.push(...saved.splice(0));
  }
});

test("колода Гали: если позанималась утром, в 16:00 всё равно приходят новые слова", async () => {
  saved.push(...GALYA.splice(0));
  GALYA.push(...Array.from({ length: 10 }, (_, i) => sample(`g${i}`)));
  try {
    const iso16Madrid = "2026-10-27T15:00:00Z";
    const today = Math.floor(Date.UTC(2026, 9, 27) / 86400000);
    kv.set("deck:5", JSON.stringify({
      cards: Object.fromEntries(GALYA.slice(0, 5).map((w) => [w.id, [1, today + 5]])),
      session: null,
      day: today,
      fresh: 5,
      goal: 5,
    }));
    const waits = [];
    await bot.scheduled({ scheduledTime: Date.parse(iso16Madrid) },
      { ...env, GALYA_CHAT_ID: "5" }, { waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].body.chat_id, "5");
    assert.match(calls[0].body.text, /Выберите уровень сложности/);
    const deckAfter = JSON.parse(kv.get("deck:5"));
    assert.equal(deckAfter.fresh, 0);
    assert.equal(deckAfter.goal, 0);
  } finally {
    GALYA.length = 0;
    GALYA.push(...saved.splice(0));
  }
});

test("папа: фото при изучении и открытии разбора, без фото в вопросе повторения", async () => {
  env.PAPA_CHAT_ID = "9";
  try {
    assert.ok(PAPA[0].image);
    await post(message("/palabras"));
    await post(press("dgo:5", false));
    const photo = calls.find((c) => c.method === "sendPhoto");
    assert.equal(photo.body.photo, `https://bot.example/${PAPA[0].image}`);
    assert.ok(calls.at(-1).body.text.includes(PAPA[0].card));
    for (const word of PAPA.slice(0, 4)) await post(press(`dl:${word.id}`, false));
    calls.length = 0;
    await post(press(`dl:${PAPA[4].id}`, false));
    assert.equal(calls.filter((c) => c.method === "sendPhoto").length, 0);
    assert.match(textOf(calls.at(-1)), /Как это по-испански\?/);
    await post(press(`dc:${PAPA[0].id}`, false));
    assert.equal(calls.filter((c) => c.method === "sendPhoto").length, 1);
  } finally {
    delete env.PAPA_CHAT_ID;
  }
});

test("личная грамматика: очередь уходит в 09:00 только автору, один юнит в день", async () => {
  GRAMMAR.push(
    { id: "test-1", title: "Первый", rich_html: "<h2>Объяснение</h2><p>Практика</p><details><summary>Ответ</summary><p>Ответ</p></details>" },
    { id: "test-2", title: "Второй", rich_html: "<p>Следующий юнит</p>" },
  );
  const run = async (iso) => {
    const waits = [];
    await bot.scheduled({ scheduledTime: Date.parse(iso) }, env, { waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
  };
  await run("2026-11-03T06:00:00Z");
  assert.equal(calls.filter((c) => c.method === "sendRichMessage").length, 0);
  await run("2026-11-03T07:00:00Z");
  let sent = calls.filter((c) => c.method === "sendRichMessage");
  assert.deepEqual(sent.map((c) => c.body.rich_message.html), [GRAMMAR[0].rich_html]);
  assert.ok(sent.every((c) => c.body.chat_id === env.ADMIN_CHAT_ID && c.body.rich_message.html));
  await run("2026-11-03T07:10:00Z");
  assert.equal(calls.filter((c) => c.method === "sendRichMessage").length, 1);
  await run("2026-11-04T07:00:00Z");
  sent = calls.filter((c) => c.method === "sendRichMessage");
  assert.equal(sent.length, 2);
  assert.equal(sent.at(-1).body.rich_message.html, "<p>Следующий юнит</p>");
});

test("/progreso: сводка по трём колодам только автору, со списком слов за сегодня", async () => {
  const savedPapa = PAPA.splice(0);
  PAPA.push(...["a", "b", "c"].map((x) => sample(x)));
  env.PAPA_CHAT_ID = "7";
  env.GALYA_CHAT_ID = "5";
  try {
    calls = [];
    await post({ message: { text: "/progreso", chat: { id: 7, type: "private" }, from: { id: 7 } } });
    assert.doesNotMatch(textOf(calls.at(-1)), /Прогресс/, "папе сводку не показываем");

    // Папа выбирает сложный режим и учит 2 слова сегодня
    await post({ message: { text: "/palabras", chat: { id: 7, type: "private" }, from: { id: 7 } } });
    await post({ callback_query: { id: "q", data: "dgo:10", from: { id: 7 }, message: { chat: { id: 7 }, message_id: 7, text: "…" } } });
    await post({ callback_query: { id: "q", data: "dl:a", from: { id: 7 }, message: { chat: { id: 7 }, message_id: 8, text: "…" } } });
    await post({ callback_query: { id: "q", data: "dl:b", from: { id: 7 }, message: { chat: { id: 7 }, message_id: 9, text: "…" } } });

    calls = [];
    await post({ message: { text: "/progreso", chat: { id: 1, type: "private" }, from: { id: 1 } } });
    const text = textOf(calls.at(-1));
    assert.match(text, /Прогресс/);
    assert.match(text, /Галя[\s\S]*последнее занятие: ещё не было/);
    assert.match(text, /Папа.*слов в колоде 3/);
    assert.match(text, /Папа[\s\S]*последнее занятие: сегодня в \d{2}:\d{2}/);
    assert.match(text, /сегодня взято новых: 2 из 10 \(сложный\)/);
    assert.match(text, /слова сегодня:.*palabra a.*palabra b/);
    assert.match(text, /следующее новое слово:.*palabra c/);
  } finally {
    delete env.PAPA_CHAT_ID;
    delete env.GALYA_CHAT_ID;
    PAPA.length = 0;
    PAPA.push(...savedPapa);
  }
});

test("/progreso: время последнего занятия (сегодня, вчера, дни назад, старые записи без lastAt и повторение)", async () => {
  const now = new Date("2026-11-24T12:00:00Z"); // 14:00 по Киеву (зима, UTC+2)
  assert.equal(formatLastStudy({ cards: {} }, now, "Europe/Kyiv"), "ещё не было");
  assert.equal(formatLastStudy({ cards: {}, day: 20781 }, now, "Europe/Kyiv"), "ещё не было");
  assert.equal(formatLastStudy({ cards: { a: [1, 20782] }, lastAt: Date.parse("2026-11-23T22:05:00Z") }, now, "Europe/Kyiv"), "сегодня в 00:05");
  assert.equal(formatLastStudy({ cards: { a: [1, 20782] }, lastAt: Date.parse("2026-11-23T21:30:00Z") }, now, "Europe/Kyiv"), "вчера в 23:30");
  assert.equal(formatLastStudy({ cards: { a: [1, 20782] }, lastAt: Date.parse("2026-11-21T06:15:00Z") }, now, "Europe/Kyiv"), "21.11.2026 в 08:15 (3 дн. назад)");
  // Обратная совместимость со старыми записями в KV, где есть deck.day, но ещё нет lastAt
  const todayKyiv = Math.floor(Date.UTC(2026, 10, 24) / 86400000);
  assert.equal(formatLastStudy({ cards: { a: [1, todayKyiv + 1] }, day: todayKyiv }, now, "Europe/Kyiv"), "сегодня");
  assert.equal(formatLastStudy({ cards: { a: [1, todayKyiv] }, day: todayKyiv - 1 }, now, "Europe/Kyiv"), "вчера");
  assert.equal(formatLastStudy({ cards: { a: [1, todayKyiv] }, day: todayKyiv - 3 }, now, "Europe/Kyiv"), "21.11.2026 (3 дн. назад)");

  // В progressReport для всех учеников выводится строка «последнее занятие»
  const savedGalya = GALYA.splice(0);
  const savedPapa = PAPA.splice(0);
  GALYA.push(sample("g1"));
  PAPA.push(sample("p1"));
  env.GALYA_CHAT_ID = "5";
  env.PAPA_CHAT_ID = "7";
  try {
    kv.set("deck:1", JSON.stringify({ chain: 9, cards: { x: [1, todayKyiv + 1] }, day: todayKyiv - 1, lastAt: Date.parse("2026-11-23T17:10:00Z") }));
    kv.set("deck:5", JSON.stringify({ chain: 9, cards: { g1: [2, todayKyiv] }, day: todayKyiv - 3 }));
    kv.set("deck:7", JSON.stringify({ chain: 9, cards: {}, day: 0 }));
    const report = await progressReport(env, now);
    assert.match(report, /Вы[\s\S]*последнее занятие: вчера в 19:10/);
    assert.match(report, /Галя[\s\S]*последнее занятие: 21\.11\.2026 \(3 дн\. назад\)/);
    assert.match(report, /Папа[\s\S]*последнее занятие: ещё не было/);

    // При повторении старого слова (без новых) lastAt также обновляется
    const oldAt = Date.parse("2026-11-20T10:00:00Z");
    kv.set("deck:7", JSON.stringify({ chain: 9, cards: { p1: [1, 1] }, day: 1, lastAt: oldAt }));
    await post({ message: { text: "/palabras", chat: { id: 7, type: "private" }, from: { id: 7 } } });
    await post({ callback_query: { id: "q", data: "ds:p1", from: { id: 7 }, message: { chat: { id: 7 }, message_id: 7, text: "…" } } });
    await post({ callback_query: { id: "q", data: "dy:p1", from: { id: 7 }, message: { chat: { id: 7 }, message_id: 7, text: "…" } } });
    const updatedPapa = JSON.parse(kv.get("deck:7"));
    assert.ok(updatedPapa.lastAt > oldAt, "повторение старого слова обновляет lastAt");
  } finally {
    delete env.GALYA_CHAT_ID;
    delete env.PAPA_CHAT_ID;
    GALYA.length = 0;
    GALYA.push(...savedGalya);
    PAPA.length = 0;
    PAPA.push(...savedPapa);
  }
});

test("/progreso: сегодняшние слова не смешиваются со вчерашними при выборе режима в новый день", async () => {
  const savedDeck = DECK.splice(0);
  try {
    await withDeck(["a", "b", "c", "d"].map((x) => sample(x)), async () => {
      const yesterday = Math.floor(Date.now() / 86400000) - 2;
      kv.set("deck:1", JSON.stringify({
        chain: 9,
        cards: { a: [1, yesterday + 10], b: [1, yesterday + 10] },
        session: null,
        day: yesterday,
        fresh: 2,
        reviewed: 0,
        goal: 20,
        todayIds: ["a", "b"],
      }));

      // Новый день: выбираем «Очень сложный» (20) и учим только 1 новое слово (c)
      await post(owner("/palabras"));
      await post(ownerPress("pgo:20"));
      await post(ownerPress("pl:c", false));

      const deck = JSON.parse(kv.get("deck:1"));
      assert.deepEqual(deck.todayIds, ["c"], "вчерашние todayIds очистились при старте нового дня");

      calls = [];
      await post(owner("/progreso"));
      const text = textOf(calls.at(-1));
      assert.match(text, /сегодня взято новых: 1 из 20 \(очень сложный\)/);
      assert.match(text, /слова сегодня: <b>palabra c<\/b>\n/);
      assert.doesNotMatch(text.match(/слова сегодня:[^\n]*/)[0], /palabra a|palabra b/);
      // Вчерашние слова при этом сохранились в истории последних занятий
      assert.match(text, /последние занятия:[\s\S]*palabra c[\s\S]*palabra a.*palabra b/);

      // Даже если в KV уже осталась старая запись с лишними вчерашними todayIds — берём не больше fresh
      deck.todayIds = ["a", "b", "c"];
      deck.fresh = 1;
      kv.set("deck:1", JSON.stringify(deck));
      calls = [];
      await post(owner("/progreso"));
      const cleaned = textOf(calls.at(-1));
      assert.match(cleaned, /слова сегодня: <b>palabra c<\/b>\n/);
      assert.doesNotMatch(cleaned.match(/слова сегодня:[^\n]*/)[0], /palabra a|palabra b/);

      // Если fresh = 0, строка «слова сегодня» не показывается даже при непустом todayIds
      deck.fresh = 0;
      kv.set("deck:1", JSON.stringify(deck));
      calls = [];
      await post(owner("/progreso"));
      assert.doesNotMatch(textOf(calls.at(-1)), /слова сегодня:/);
    });
  } finally {
    DECK.length = 0;
    DECK.push(...savedDeck);
  }
});

test("/progreso: последние 4 занятия с точными датами, словами и днём только с повторением", async () => {
  const savedPapa = PAPA.splice(0);
  PAPA.push(...["a", "b", "c", "d", "e", "f", "g"].map((x) => sample(x)));
  env.PAPA_CHAT_ID = "7";
  try {
    const now = new Date("2026-11-24T12:00:00Z"); // 14:00 по Киеву
    const d19 = Math.floor(Date.UTC(2026, 10, 19) / 86400000);
    const d20 = d19 + 1;
    const d21 = d19 + 2;
    const d22 = d19 + 3;
    const d24 = d19 + 5;

    // 5 записей в истории — в сводке должны остаться последние 4 (от самой свежей к более ранней)
    const deck = {
      chain: 9,
      cards: {
        a: [3, d24 + 5], b: [3, d24 + 5], c: [2, d24 + 2],
        d: [2, d24 + 2], e: [1, d24 + 1], f: [1, d24 + 1],
      },
      day: d24,
      fresh: 2,
      reviewed: 1,
      todayIds: ["e", "f"],
      lastAt: Date.parse("2026-11-24T06:15:00Z"), // 24.11.2026 в 08:15 по Киеву
      history: [
        { day: d19, at: Date.parse("2026-11-19T07:00:00Z"), words: ["a"], reviewed: 0 }, // вытесняется лимитом 4
        { day: d20, words: ["b"], reviewed: 0 }, // старый формат без at → только дата 20.11.2026
        { day: d21, at: Date.parse("2026-11-21T17:05:00Z"), words: [], reviewed: 7 }, // только повторение
        { day: d22, at: Date.parse("2026-11-22T07:40:00Z"), words: ["c", "d"], reviewed: 3 },
        { day: d24, at: Date.parse("2026-11-24T06:15:00Z"), words: ["e", "f"], reviewed: 1 },
      ],
    };
    kv.set("deck:7", JSON.stringify(deck));

    assert.equal(formatExactDate({ day: d24, at: Date.parse("2026-11-24T06:15:00Z") }, "Europe/Kyiv"), "24.11.2026 в 08:15");
    assert.equal(formatExactDate({ day: d20 }, "Europe/Kyiv"), "20.11.2026");

    const lines = formatRecentHistory(deck, PAPA, "Europe/Kyiv");
    assert.equal(lines.length, 4);
    assert.equal(lines[0], "  — 24.11.2026 в 08:15: <b>palabra e</b>, <b>palabra f</b>");
    assert.equal(lines[1], "  — 22.11.2026 в 09:40: <b>palabra c</b>, <b>palabra d</b>");
    assert.equal(lines[2], "  — 21.11.2026 в 19:05: только повторение (7 сл.)");
    assert.equal(lines[3], "  — 20.11.2026: <b>palabra b</b>");

    const report = await progressReport(env, now);
    assert.match(report, /Папа[\s\S]*последние занятия:\n  — 24\.11\.2026 в 08:15: <b>palabra e<\/b>, <b>palabra f<\/b>\n  — 22\.11\.2026 в 09:40: <b>palabra c<\/b>, <b>palabra d<\/b>\n  — 21\.11\.2026 в 19:05: только повторение \(7 сл\.\)\n  — 20\.11\.2026: <b>palabra b<\/b>/);
    assert.doesNotMatch(report, /19\.11\.2026/);
  } finally {
    delete env.PAPA_CHAT_ID;
    PAPA.length = 0;
    PAPA.push(...savedPapa);
  }
});

test("кнопка старой колоды курса у папы открывает его личную колоду, а не слова курса", async () => {
  const savedPapa = PAPA.splice(0);
  PAPA.push(...["a", "b", "c"].map((x) => sample(x)));
  env.PAPA_CHAT_ID = "7";
  try {
    calls = [];
    await post({ callback_query: { id: "q", data: "cgo", from: { id: 7 }, message: { chat: { id: 7 }, message_id: 1 } } });
    const text = calls.map((c) => c.body.text || "").join("\n");
    assert.match(text, /Мои слова/);
    assert.doesNotMatch(text, /Повторение слов/);
  } finally {
    delete env.PAPA_CHAT_ID;
    PAPA.length = 0;
    PAPA.push(...savedPapa);
  }
});

test("/reiniciar: автор сбрасывает счётчик новых слов за сегодня", async () => {
  await withDeck([sample("a"), sample("b"), sample("c")], async () => {
    await post(owner("/palabras"));
    await post(ownerPress("pgo:5"));
    await post(ownerPress("pl:a", false));
    const before = "deck:1";
    const deck = JSON.parse(kv.get(before));
    assert.ok(deck.fresh > 0 && deck.session && deck.goal === 5 && deck.lastAt > 0);
    const savedLastAt = deck.lastAt;
    await post(owner("/reiniciar"));
    const after = JSON.parse(kv.get(before));
    assert.equal(after.fresh, 0);
    assert.equal(after.goal, 0);
    assert.equal(after.session, null);
    assert.equal(after.lastAt, savedLastAt, "время последнего занятия при сбросе не стирается");
    assert.match(textOf(calls.at(-1)), /сброшен/);
  });
});

test("повторение: циклы по 5 карточек (ru→es, es→ru, пропуск) и лимиты уровней (5+15, 10+20, 20+20)", async () => {
  const mk = (i) => sample(`w${i}`, {
    word: `palabra${i}`,
    ru: `перевод${i}`,
    ex: [`Esta palabra${i} es buena.`, `Этот перевод${i} хороший.`],
    exs: [[`Esta palabra${i} es buena.`, `Этот перевод${i} хороший.`]],
  });
  const items = Array.from({ length: 55 }, (_, i) => mk(i));
  await withDeck(items, async () => {
    // Автор выбирает «Очень сложный» (20 новых + 20 старых = 40 повторений)
    const cards = Object.fromEntries(items.slice(0, 30).map((w) => [w.id, [2, 1]]));
    kv.set("deck:1", JSON.stringify({ chain: 9, cards, session: null, day: 0, fresh: 0 }));
    await post(owner("/palabras"));
    await post(ownerPress("pgo:20"));
    assert.match(calls.at(-2).body.text, /Новых слов: 20[\s\S]*Повторить: 20/);
    assert.equal(JSON.parse(kv.get("deck:1")).session.queue.filter((q) => q.startsWith("r:")).length, 40);

    // Автор выбирает «Сложный» (10 новых + 20 старых = 30 повторений) и проходит 3 цикла по 5 карточек
    kv.set("deck:1", JSON.stringify({ chain: 9, cards, session: null, day: 0, fresh: 0 }));
    await post(owner("/palabras"));
    await post(ownerPress("pgo:10"));
    const intro = calls.at(-2).body.text;
    assert.match(intro, /Новых слов: 10/);
    assert.match(intro, /Повторить: 20/);
    const deck = JSON.parse(kv.get("deck:1"));
    assert.equal(deck.session.queue.filter((q) => q.startsWith("r:")).length, 30);

    // Проходим 10 новых слов, затем проверяем 20 повторений (4 блока по 5: ru→es, ввод текстом, es→ru, пропуск)
    for (let i = 0; i < 10; i++) await post(ownerPress(`pl:w${30 + i}`));
    for (let i = 0; i < 20; i++) {
      const q = calls.at(-1).body.text;
      if (i < 5) {
        assert.match(q, /Как это по-испански\?/);
        const opts = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]);
        await post(ownerPress(opts.find((o) => o.text === `palabra${i}`).callback_data));
      } else if (i < 10) {
        assert.match(q, /Напишите по-испански:/);
        await post(owner(`palabra${i}`));
      } else if (i < 15) {
        assert.match(q, /Выберите перевод:/);
        const opts = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]);
        await post(ownerPress(opts.find((o) => o.text === `перевод${i}`).callback_data));
      } else {
        assert.match(q, /Какое слово пропущено\?/);
        const opts = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]);
        await post(ownerPress(opts.find((o) => o.text === `palabra${i}`).callback_data));
      }
    }
    // 21-я карточка — цикл начался заново с ru→es
    assert.match(calls.at(-1).body.text, /Как это по-испански\?/);
  });

  // У Гали: 25 старых + 10 новых → «Стандартный» даёт 15 старых + 5 новых = 20 повторений, и письменного режима у неё нет
  saved.push(...GALYA.splice(0));
  GALYA.push(...Array.from({ length: 35 }, (_, i) => mk(i)));
  env.GALYA_CHAT_ID = "5";
  try {
    const cards = Object.fromEntries(GALYA.slice(0, 25).map((w) => [w.id, [2, 1]]));
    kv.set("deck:5", JSON.stringify({ chain: 9, cards, session: null, day: 0, fresh: 0 }));
    await post(galya("/palabras"));
    await post({ callback_query: { id: "q", data: "wgo:5", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 7, text: "…" } } });
    const intro = calls.at(-2).body.text;
    assert.match(intro, /Новых слов: 5/);
    assert.match(intro, /Повторить: 15/);
    const gDeck = JSON.parse(kv.get("deck:5"));
    assert.equal(gDeck.session.queue.filter((q) => q.startsWith("r:")).length, 20);
    // Проходим 5 новых + 5 повторений ru→es: 6-е повторение у Гали — es→ru («Выберите перевод:»), а не ввод текстом
    for (let i = 0; i < 5; i++) {
      await post({ callback_query: { id: "q", data: `wl:w${25 + i}`, from: { id: 5 }, message: { chat: { id: 5 }, message_id: 8, text: "…" } } });
    }
    for (let i = 0; i < 5; i++) {
      const opts = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]);
      await post({ callback_query: { id: "q", data: opts.find((o) => o.text === `palabra${i}`).callback_data, from: { id: 5 }, message: { chat: { id: 5 }, message_id: 8, text: "…" } } });
    }
    assert.match(calls.at(-1).body.text, /Выберите перевод:/);
  } finally {
    delete env.GALYA_CHAT_ID;
    GALYA.length = 0;
    GALYA.push(...saved.splice(0));
  }
});

test("письменный ответ у автора: мягкий зачёт с напоминанием про артикль/ударение и ошибка с повтором", async () => {
  const items = [
    ...Array.from({ length: 5 }, (_, i) => sample(`q${i}`, { word: `pal${i}`, ru: `сл${i}` })),
    sample("t1", { word: "el plátano", ru: "банан" }),
    sample("t2", { word: "analgésico", ru: "обезболивающее" }),
    sample("t3", { word: "el compromiso", ru: "обязательство" }),
  ];
  await withDeck(items, async () => {
    const cards = Object.fromEntries(items.map((w) => [w.id, [2, 1]]));
    kv.set("deck:1", JSON.stringify({ chain: 9, cards, session: null, day: 0, fresh: 0 }));
    await post(owner("/palabras"));
    // Проходим первые 5 карточек квиза ru→es
    for (let i = 0; i < 5; i++) {
      const opts = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]);
      await post(ownerPress(opts.find((o) => o.text === `pal${i}`).callback_data));
    }
    // 6-я карточка: «банан» → пишем без артикля и ударения («platano») → засчитано с напоминанием
    assert.match(calls.at(-1).body.text, /банан[\s\S]*Напишите по-испански:/);
    await post(owner("platano"));
    const fb1 = calls.at(-2).body.text;
    assert.match(fb1, /✅ Верно! В следующий раз лучше с артиклем и ударением: <b>el plátano<\/b>/);

    // 7-я карточка: «обезболивающее» → пишем неверно → ждёт «Дальше» и возвращает слово в очередь
    assert.match(calls.at(-1).body.text, /обезболивающее[\s\S]*Напишите по-испански:/);
    await post(owner("aspirina"));
    assert.match(calls.at(-1).body.text, /❌ Вы написали: <i>aspirina<\/i>/);
    assert.equal(calls.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data, "pf");
    const deckAfterWrong = JSON.parse(kv.get("deck:1"));
    assert.ok(deckAfterWrong.session.retry.includes("t2"), "ошибочное слово помечено для повтора");

    // Нажимаем «Дальше» → переходим к 8-й карточке «обязательство» → имитируем вчерашнюю сессию (session.day = 1)
    await post(ownerPress("pf"));
    assert.match(calls.at(-1).body.text, /обязательство[\s\S]*Напишите по-испански:/);
    const overnight = JSON.parse(kv.get("deck:1"));
    overnight.session.day = 1;
    kv.set("deck:1", JSON.stringify(overnight));
    await post(owner("compromiso"));
    const fb3 = calls.at(-2).body.text;
    assert.match(fb3, /✅ Верно! В следующий раз лучше с артиклем: <b>el compromiso<\/b>/);
  });
});

test("очередь уходит постепенно: после дневного прохода кнопки «Повторить ещё» нет и /palabras ждёт до завтра", async () => {
  const items = Array.from({ length: 20 }, (_, i) => sample(`w${i}`, { word: `pal${i}`, ru: `сл${i}` }));
  saved.push(...GALYA.splice(0));
  GALYA.push(...items);
  env.GALYA_CHAT_ID = "5";
  env.GALYA_REVIEWS = "2";
  env.GALYA_PER_DAY = "1";
  try {
    // 5 старых просроченных слов + 15 новых; лимит на день — 2 старых + 1 новое (через wgo без числа)
    const cards = Object.fromEntries(items.slice(0, 5).map((w) => [w.id, [2, 1]]));
    kv.set("deck:5", JSON.stringify({ chain: 9, cards, session: null, day: 0, fresh: 0, reviewed: 0 }));
    await post(galya("/palabras"));
    await post({ callback_query: { id: "q", data: "wgo", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 7, text: "…" } } });
    // Проходим 1 новое слово
    await post({ callback_query: { id: "q", data: "wl:w5", from: { id: 5 }, message: { chat: { id: 5 }, message_id: 8, text: "…" } } });
    // Проходим 2 старых + 1 новое на проверке
    for (const id of ["w0", "w1", "w5"]) {
      const opts = calls.at(-1).body.reply_markup.inline_keyboard.map((row) => row[0]);
      const expected = items.find((x) => x.id === id).word;
      await post({
        callback_query: {
          id: "q", data: opts.find((o) => o.text === expected).callback_data, from: { id: 5 },
          message: { chat: { id: 5 }, message_id: 8, text: "…" },
        },
      });
    }
    const end = calls.at(-1);
    assert.match(end.body.text, /Готово![\s\S]*В очереди ещё 3/);
    assert.equal(end.body.reply_markup, undefined, "кнопки «Повторить ещё» нет");
    // Повторный /palabras в тот же день не даёт новую порцию старых слов
    await post(galya("/palabras"));
    assert.match(calls.at(-1).body.text, /На сегодня всё!/);
  } finally {
    delete env.GALYA_CHAT_ID;
    delete env.GALYA_REVIEWS;
    delete env.GALYA_PER_DAY;
    GALYA.length = 0;
    GALYA.push(...saved.splice(0));
  }
});

test("WORDS_PARITY: рассылка автору только в нечётные дни, Галя и папа без изменений", async () => {
  const savedDeck = DECK.splice(0);
  const savedGalya = GALYA.splice(0);
  const savedPapa = PAPA.splice(0);
  DECK.push(sample("a1"));
  GALYA.push(sample("g1"));
  PAPA.push(sample("p1"));
  const parityEnv = {
    ...env,
    WORDS_HOURS: "8",
    WORDS_PARITY: "1",
    GALYA_CHAT_ID: "5",
    PAPA_CHAT_ID: "7",
    GALYA_HOURS: "16",
    GALYA_TIMEZONE: "Europe/Madrid",
    PAPA_HOURS: "7",
    PAPA_TIMEZONE: "Europe/Madrid",
  };
  try {
    // 2026-12-07 (dayNumber = 20794, чётный): 08:00 Киев / 07:00 Мадрид (06:00Z) — автору молчим, папе шлём
    calls = [];
    await sendDeckDaily(parityEnv, new Date("2026-12-07T06:00:00Z"));
    assert.deepEqual(calls.map((c) => c.body.chat_id), ["7"]);

    // 2026-12-07 16:00 Мадрид (15:00Z) — Гале шлём как обычно
    calls = [];
    await sendDeckDaily(parityEnv, new Date("2026-12-07T15:00:00Z"));
    assert.deepEqual(calls.map((c) => c.body.chat_id), ["5"]);

    // 2026-12-08 (dayNumber = 20795, нечётный): 08:00 Киев (06:00Z) — автору шлём и папе шлём
    calls = [];
    await sendDeckDaily(parityEnv, new Date("2026-12-08T06:00:00Z"));
    assert.deepEqual(calls.map((c) => c.body.chat_id), ["1", "7"]);
  } finally {
    DECK.length = 0;
    DECK.push(...savedDeck);
    GALYA.length = 0;
    GALYA.push(...savedGalya);
    PAPA.length = 0;
    PAPA.push(...savedPapa);
  }
});
