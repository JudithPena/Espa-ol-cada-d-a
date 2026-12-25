// Бот курса на Cloudflare Workers.
//  • По расписанию (каждый час) в часы PUBLISH_HOURS (по PUBLISH_TIMEZONE) запускает на GitHub публикацию урока —
//    у Cloudflare расписание точное, а cron в GitHub Actions опаздывает на несколько часов.
//    Так же в свой час выпускает в канал разборы видео (publish_at в content/videos/ → data/videos.json).
//  • Отвечает в личке: /repaso — слова из вышедших уроков: карточка нового слова, потом выбор перевода
//    (занятие — deck.js, интервалы — srs.js), /progreso — сколько слов выучено, /id — номер чата.
//  • В дни REMIND_DAYS в REMIND_HOUR по Киеву сам предлагает в личке повторить слова
//    всем, кто уже писал боту (кроме тех, кто нажал «Не напоминать»).
//  • «Мои слова» — личная колода автора (только чат ADMIN_CHAT_ID): /palabras — разборы новых слов
//    и повторение, каждый день в WORDS_HOURS (утром и вечером) по Киеву бот сам зовёт заниматься (deck.js).
// Слова — bot/data/words.json и bot/data/mywords.json (python -m espanol bot-data), озвучка — bot/public/audio/.
// Прогресс каждого ученика хранится в KV (binding SRS).

import DECK from "../data/mywords.json" with { type: "json" };
import GALYA from "../data/mywords_galya.json" with { type: "json" };
import PAPA from "../data/mywords_papa.json" with { type: "json" };
import VIDEOS from "../data/videos.json" with { type: "json" };
import GRAMMAR from "../../content/grammar.json" with { type: "json" };
import { sendGrammarDaily } from "./grammar.js";
import WORDS from "../data/words.json" with { type: "json" };
import { handleSite } from "./site.js";
import { handleAccess, handleAccessDecision } from "./site-access.js";
export { SiteAccess } from "./site-access.js";
import { motivation } from "./motivation.js";
import {
  archivePreviousDay, checkTypedAnswer, choices, clozeExample, currentItem, deckProgress, freshLeft, HISTORY_LIMIT,
  learn, newDeck, NEW_PER_DAY, recall, REVIEW_LIMIT, reviewMode, reviewsLeft, startDeckSession, startSession,
  stretchChain, studyQueue,
} from "./deck.js";
import {
  dayNumber, INTERVALS, localHour, localWeekday, LONG_INTERVALS, NEW_PER_SESSION, newUser, progress, SESSION_SIZE,
} from "./srs.js";

const BY_ID = new Map(WORDS.map((w) => [w.id, w]));
// Личные колоды: у автора (ADMIN_CHAT_ID) и у Гали (GALYA_CHAT_ID), у каждой свой прогресс в KV и свои слова.
// Колоды небольшие, тесты дополняют их на ходу.

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/telegram" && request.method === "POST") {
      if (request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) {
        return new Response("forbidden", { status: 403 });
      }
      const update = await request.json();
      try {
        await handleUpdate(update, env, url.origin);
      } catch (err) { // Telegram повторяет запрос при ошибке — не зацикливаемся, пишем в лог
        console.error("update failed", err && err.stack ? err.stack : err);
      }
      return new Response("ok");
    }
    if (url.pathname.startsWith("/site/access/")) return handleAccess(request, env, tg);
    if (url.pathname.startsWith("/site/")) return handleSite(request, env); // прогресс сайта: вход через Telegram
    return new Response("Español cada día bot");
  },

  async scheduled(event, env, ctx) {
    const now = new Date(event.scheduledTime);
    const hour = localHour(now, env.PUBLISH_TIMEZONE || env.TIMEZONE);
    if (numbers(env.PUBLISH_HOURS).includes(hour)) ctx.waitUntil(dispatchPublish(env));
    ctx.waitUntil(publishVideos(env, now));
    ctx.waitUntil(sendGrammarDaily(env, now, GRAMMAR));
    ctx.waitUntil(sendDeckDaily(env, now)); // у каждой колоды свои часы и свой часовой пояс
  },
};

const numbers = (list) => String(list || "").split(",").map((n) => n.trim()).filter(Boolean).map(Number);

// ---------------------------------------------------------------- публикация

export function dispatchPublish(env) {
  return dispatch(env, env.PUBLISH_WORKFLOW, {}, "публикацию урока");
}

// Разборы видео по расписанию: в час publish_at бот запускает workflow «Разбор видео» в канал. Если Cloudflare
// этот час пропустил, разбор выйдет в следующий, но не позже VIDEO_LATE_HOURS. Что разбор уже запущен, бот помнит в KV.
const VIDEO_LATE_HOURS = 3;

export async function publishVideos(env, now = new Date(), videos = VIDEOS) {
  for (const v of videos) {
    const late = now.getTime() - Date.parse(v.at);
    if (late < 0 || late >= VIDEO_LATE_HOURS * 3600 * 1000) continue;
    const key = `video-sent:${v.number}`;
    if (await env.SRS.get(key)) continue;
    const inputs = { video: String(v.number), target: "канал" };
    if (!(await dispatch(env, env.VIDEO_WORKFLOW || "video.yml", inputs, `разбор видео №${v.number}`))) continue;
    await env.SRS.put(key, now.toISOString());
    if (env.ADMIN_CHAT_ID) {
      await tg(env, "sendMessage", {
        chat_id: env.ADMIN_CHAT_ID,
        text: `🎬 Разбор видео №${v.number} «${v.title}» уходит в канал, через пару минут он там появится.`,
      });
    }
  }
}

async function dispatch(env, workflow, inputs, what) {
  const api = `https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${workflow}/dispatches`;
  const resp = await fetch(api, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "espanol-cada-dia-bot",
    },
    body: JSON.stringify(Object.keys(inputs).length ? { ref: env.GITHUB_BRANCH, inputs } : { ref: env.GITHUB_BRANCH }),
  });
  if (resp.status === 204) return true;
  const text = (await resp.text()).slice(0, 300);
  console.error("dispatch failed", workflow, resp.status, text);
  if (env.ADMIN_CHAT_ID) {
    await tg(env, "sendMessage", {
      chat_id: env.ADMIN_CHAT_ID,
      text: `⚠️ Не смог запустить ${what} на GitHub (ответ ${resp.status}). ` +
        "Проверьте токен BOT_GITHUB_TOKEN: возможно, у него закончился срок.",
    });
  }
  return false;
}

// ---------------------------------------------------------------- Telegram

async function tg(env, method, payload) {
  const resp = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await resp.json();
  if (!body.ok && !/message is not modified/.test(body.description || "")) {
    console.error(method, body.error_code, body.description);
  }
  return body;
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const keyboard = (rows) => ({ inline_keyboard: rows });
const START_BUTTON = keyboard([[{ text: "🔁 Повторить слова", callback_data: "cgo" }]]);

async function handleUpdate(update, env, origin) {
  if (update.callback_query) {
    await rememberUser(env, update.callback_query.from.id);
    return handleCallback(update.callback_query, env, origin);
  }
  const msg = update.message;
  if (!msg || !msg.chat || msg.chat.type !== "private") return;
  await rememberUser(env, msg.from.id);
  const [command, param = ""] = (msg.text || "").trim().split(/\s+/);
  const cmd = command.split("@")[0].toLowerCase();
  const chat = msg.chat.id;
  const owner = isOwner(env, msg.from.id);
  const mine = deckBook(env, msg.from.id);
  if (mine && (cmd === "/palabras" || (cmd === "/start" && param === "palabras"))) {
    return startStudy(mine, env, chat, msg.from.id, origin);
  }
  if (owner && cmd === "/progreso") { // сводка по трём колодам — только автору
    const text = await progressReport(env);
    if (text.length <= 4000) return tg(env, "sendMessage", { chat_id: chat, parse_mode: "HTML", text });
    let buf = "";
    for (const part of text.split("\n\n")) {
      if (buf && buf.length + part.length + 2 > 4000) {
        await tg(env, "sendMessage", { chat_id: chat, parse_mode: "HTML", text: buf });
        buf = part;
      } else {
        buf = buf ? `${buf}\n\n${part}` : part;
      }
    }
    return buf ? tg(env, "sendMessage", { chat_id: chat, parse_mode: "HTML", text: buf }) : undefined;
  }
  if (owner && cmd === "/reiniciar") { // сбросить счётчик новых слов за сегодня: /reiniciar [yo|galya|papa]
    const who = { yo: [BOOKS.p, env.ADMIN_CHAT_ID], galya: [BOOKS.w, env.GALYA_CHAT_ID], papa: [BOOKS.d, env.PAPA_CHAT_ID] }[param.toLowerCase() || "yo"];
    if (!who || !who[1]) return tg(env, "sendMessage", { chat_id: chat, text: "Формат: /reiniciar, /reiniciar galya или /reiniciar papa" });
    const deck = await who[0].load(env, who[1]);
    deck.fresh = 0;
    deck.reviewed = 0;
    deck.goal = 0;
    deck.todayIds = [];
    deck.session = null;
    await who[0].save(env, who[1], deck);
    return tg(env, "sendMessage", { chat_id: chat, text: "✅ Счётчик на сегодня сброшен: /palabras снова даст новые слова." });
  }
  if (cmd === "/id") {
    return tg(env, "sendMessage", { chat_id: chat, parse_mode: "HTML", text: `Номер этого чата: <code>${chat}</code>` });
  }
  if (!cmd.startsWith("/") && mine && mine.typing && msg.text && msg.text.trim()) {
    const handled = await handleTypedAnswer(mine, env, chat, msg.from.id, msg.text.trim(), origin);
    if (handled) return handled;
  }
  return tg(env, "sendMessage", {
    chat_id: chat,
    parse_mode: "HTML",
    text: mine
      ? "¡Hola! 👋 Я Эдуардо. Ваши слова: /palabras — разборы новых и повторение."
      : "¡Hola! 👋 Я Эдуардо, бот канала <b>Español cada día</b>. Здесь у вас пока нет личной колоды слов.",
  });
}

async function handleCallback(cq, env, origin) {
  const [action] = String(cq.data || "").split(":");
  if (action === "site-access") return handleAccessDecision(cq, env, tg);
  const own = deckBook(env, cq.from.id);
  if (own && (action.startsWith("c") || action === "go")) { // кнопки старой колоды курса: у владельцев личных колод ведут в их колоду
    await tg(env, "answerCallbackQuery", { callback_query_id: cq.id });
    if (action === "cgo" || action === "go") return startStudy(own, env, cq.message.chat.id, cq.from.id, origin);
    return;
  }
  if (action.startsWith("c")) return handleStudyCallback(BOOKS.c, cq, env, origin);
  const mine = deckBook(env, cq.from.id); // кнопки колоды: у автора «p…», у Гали «w…»
  if (mine && action.startsWith(mine.id)) return handleStudyCallback(mine, cq, env, origin);
  if (action === "go") { // кнопки из старых сообщений
    await tg(env, "answerCallbackQuery", { callback_query_id: cq.id });
    return startStudy(BOOKS.c, env, cq.message.chat.id, cq.from.id, origin);
  }
  if (action === "off" || action === "on") { // напоминания по средам и субботам
    const user = await loadUser(env, cq.from.id);
    user.noRemind = action === "off";
    await saveUser(env, cq.from.id, user);
    return tg(env, "answerCallbackQuery", {
      callback_query_id: cq.id,
      show_alert: true,
      text: user.noRemind
        ? "Хорошо, больше не напоминаю. Повторять слова можно командой /palabras."
        : "Напоминания включены: по средам и субботам вечером.",
    });
  }
  // кнопки «Показать перевод» / «Помню» из повторения старого формата
  return tg(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Повторение обновилось — начните заново: /palabras" });
}

// ---------------------------------------------------------------- колоды

// Колода Гали: одно занятие в день, в GALYA_HOURS по времени GALYA_TIMEZONE (по умолчанию 16:00 в Испании), по GALYA_PER_DAY новых слов (5) и до 15 старых повторений (итого до 20).
function galyaEnv(env) {
  return {
    ...env,
    WORDS_HOURS: env.GALYA_HOURS || "16",
    TIMEZONE: env.GALYA_TIMEZONE || "Europe/Madrid",
    WORDS_PER_DAY: env.GALYA_PER_DAY || "5",
    REVIEW_LIMIT: env.GALYA_REVIEWS || "15",
  };
}

// Колода папы (A0–A1): одно занятие в день, в PAPA_HOURS по времени PAPA_TIMEZONE (по умолчанию 7:00 в Испании), по PAPA_PER_DAY новых слов (5) и до 15 старых повторений (итого до 20).
function papaEnv(env) {
  return {
    ...env,
    WORDS_HOURS: env.PAPA_HOURS || "7",
    TIMEZONE: env.PAPA_TIMEZONE || "Europe/Madrid",
    WORDS_PER_DAY: env.PAPA_PER_DAY || "5",
    REVIEW_LIMIT: env.PAPA_REVIEWS || "15",
  };
}

// Уровни сложности личных колод: у Гали и папы — стандартный (5+15) и сложный (10+20);
// у автора добавлен третий — очень сложный (20+20).
const STUDENT_MODES = [
  { fresh: 5, reviews: 15, label: "📒 Стандартный" },
  { fresh: 10, reviews: 20, label: "💪 Сложный" },
];
const OWNER_MODES = [
  ...STUDENT_MODES,
  { fresh: 20, reviews: 20, label: "🔥 Очень сложный" },
];

const modeButtons = (book) => keyboard(book.modes.map((m) => [{ text: m.label, callback_data: `${book.id}go:${m.fresh}` }]));

// Две колоды с одним и тем же занятием (deck.js). В кнопках — буква колоды и действие:
// l — разбор прочитан, a — выбран вариант, s — показать оборот, y/n — помню / не помню, f — «Дальше» после ошибки,
// c — карточка целиком, go — начать занятие.
const BOOKS = {
  c: { // слова вышедших уроков курса — все ученики
    id: "c",
    command: "/repaso",
    title: "🔁 <b>Повторение слов</b>",
    fullLabel: "📖 Карточка",
    find: (id) => BY_ID.get(id),
    words: (env) => availableWords(env),
    load: (env, userId) => loadUser(env, userId),
    save: (env, userId, state) => saveUser(env, userId, state),
    async queue(env, state, words, today, lesson) {
      const own = lesson ? WORDS.filter((w) => w.lesson.replace(/[^A-Za-z0-9_-]/g, "-") === lesson) : [];
      if (own.length) { // сначала слова урока, потом — прошлые слова, которые пора повторить
        const first = own.slice(0, SESSION_SIZE);
        return studyQueue(state, words, today, { first, reviews: SESSION_SIZE - first.length });
      }
      const due = words.filter((w) => state.cards[w.id] && state.cards[w.id][1] <= today).length;
      const fresh = Math.max(0, Math.min(NEW_PER_SESSION, SESSION_SIZE - due));
      return studyQueue(state, words, today, { fresh, reviews: SESSION_SIZE });
    },
    empty: (env, state, words) => words.length
      ? "👏 Сейчас повторять нечего: все слова повторены, а новые появятся с новыми уроками. Приходите завтра!"
      : "Пока в канале нет уроков со словами.",
    finish(env, state, words, today) {
      const p = progress(state, words, today);
      return {
        text: `${summary(p)}\n\n` + (p.due ? `Ещё пора повторить сегодня: ${p.due}.`
          : p.fresh ? "Всё, что было на сегодня, повторено. Можно взять ещё новых слов или вернуться завтра."
            : "На сегодня всё повторено, приходите завтра."),
        button: p.due ? "🔁 Повторить ещё" : p.fresh ? "🆕 Ещё новые слова" : "",
      };
    },
  },
  p: deckBookOf("p", () => DECK, "Пришлите Claude", undefined, LONG_INTERVALS, OWNER_MODES, false), // «Мои слова» автора (ввод текстом пока отключён; код сохранён для будущего режима)
  w: deckBookOf("w", () => GALYA, "Передайте автору бота", galyaEnv, LONG_INTERVALS, STUDENT_MODES), // колода Гали
  d: deckBookOf("d", () => PAPA, "Передайте автору бота", papaEnv, LONG_INTERVALS, STUDENT_MODES), // колода папы
};

// «Мои слова»: личная колода одного ученика (автора, Гали или папы). id — буква кнопок, words — слова колоды,
// ask — кому писать, когда слова кончились.
function deckBookOf(id, words, ask, own = (env) => env, intervals = INTERVALS, modes = null, typing = false) {
  const goalOf = (env, state, today) => (state.day === today && state.goal ? state.goal : perDay(own(env)));
  const rLimitOf = (env, state, today) => {
    const m = modes && state.day === today && state.goal && modes.find((x) => x.fresh === state.goal);
    return m ? m.reviews : reviewLimit(own(env));
  };
  return {
    intervals,
    own, // настройки смен колоды: у Гали и папы свои часы и свой часовой пояс
    modes,
    typing,
    id,
    ask,
    command: "/palabras",
    title: "📒 <b>Мои слова</b>",
    fullLabel: "📖 Весь разбор",
    find: (wordId) => words().find((w) => w.id === wordId),
    words: async () => words(),
    load: async (env, userId) => {
      const deck = await loadDeck(env, userId);
      if (intervals === LONG_INTERVALS) stretchChain(deck);
      return deck;
    },
    save: (env, userId, state) => saveDeck(env, userId, state),
    canPickMode(env, state, list, today) {
      if (!modes) return null;
      const p = deckProgress(state, list, today, intervals);
      const shifts = deckShifts(own(env));
      const canFresh = p.fresh > 0 && freshLeft(state, today, goalOf(env, state, today), shifts) > 0;
      const dueNow = Math.min(reviewsLeft(state, today, rLimitOf(env, state, today), shifts), p.due);
      return { canFresh, dueNow, p };
    },
    queue(env, state, list, today, _lesson, chosenMode) {
      const shifts = deckShifts(own(env));
      const found = modes && modes.find((m) => m.fresh === chosenMode);
      const limit = chosenMode === 0 ? 0 : found ? found.fresh : goalOf(env, state, today);
      const rLimit = found ? found.reviews : rLimitOf(env, state, today);
      if (limit > 0 && found) {
        if (state.day !== today) {
          archivePreviousDay(state, today);
          state.day = today;
          state.fresh = 0;
          state.reviewed = 0;
          state.todayIds = [];
        }
        state.goal = limit;
      }
      return startDeckSession(state, list, today, limit, shifts, rLimit) ? state.session.queue : [];
    },
    empty(env, state, list, today) {
      const p = deckProgress(state, list, today, intervals);
      const later = laterShift(own(env));
      return !list.length ? `В колоде пока нет слов. ${ask} список слов — к каждому будет написан разбор.`
        : p.due ? `👏 На сегодня всё! ${later ? `Следующее занятие — в ${later}:00.` : `Остальные слова в очереди (${p.due}) подождут до завтра. ¡Hasta mañana!`}`
          : p.fresh ? `👏 Пока всё: ${later ? `следующие новые слова — в ${later}:00` : "новые слова будут завтра"}, а повторять пока нечего.`
            : `👏 Всё повторено, а новые слова в колоде закончились. ${ask} ещё список.`;
    },
    finish(env, state, list, today) {
      const p = deckProgress(state, list, today, intervals);
      const later = laterShift(own(env));
      const next = p.due ? `В очереди ещё ${p.due} — продолжим ${later ? `в ${later}:00. ¡Hasta luego!` : "завтра. ¡Hasta mañana!"}`
        : !p.fresh ? `Новые слова в колоде закончились. ${ask} ещё список.`
          : freshLeft(state, today, goalOf(env, state, today), deckShifts(own(env))) ? "" : later ? `Следующие новые слова — в ${later}:00.` : "Новые слова — завтра. ¡Hasta mañana!";
      return { text: deckSummary(p) + (next ? `\n\n${next}` : ""), button: "" };
    },
  };
}

async function startStudy(book, env, chat, userId, origin, lesson = "", chosenMode = undefined) {
  const state = await book.load(env, userId);
  const today = dayNumber(new Date(), env.TIMEZONE);
  if (!lesson && state.session && state.session.day === today && currentItem(state)) { // занятие уже идёт — продолжаем
    return sendStudyCard(book, env, chat, userId, state, origin);
  }
  const words = await book.words(env);
  if (!lesson && chosenMode === undefined && book.canPickMode) {
    const { canFresh, dueNow, p } = book.canPickMode(env, state, words, today);
    if (!canFresh && !dueNow) return tg(env, "sendMessage", { chat_id: chat, text: book.empty(env, state, words, today) });
    if (canFresh) {
      const note = p.fresh <= 10 ? `\n\n⚠️ В колоде осталось новых слов: ${p.fresh}.` : "";
      return tg(env, "sendMessage", {
        chat_id: chat,
        parse_mode: "HTML",
        text: `${book.title}\n\n` +
          (dueNow ? `🔁 В очереди на повторение: ${p.due}\n\n` : "") +
          `Выберите уровень сложности:${note}`,
        reply_markup: modeButtons(book),
      });
    }
  }
  const s = startSession(state, await book.queue(env, state, words, today, lesson, chosenMode), today);
  await book.save(env, userId, state);
  if (!s) return tg(env, "sendMessage", { chat_id: chat, text: book.empty(env, state, words, today) });
  const fresh = s.queue.filter((q) => q.startsWith("l:")).length;
  const due = s.queue.length - 2 * fresh;
  await tg(env, "sendMessage", {
    chat_id: chat,
    parse_mode: "HTML",
    text: `${book.title}\n\n` +
      [fresh && `🆕 Новых слов: ${fresh} — сначала прочитайте карточки, в конце проверим`,
        due && `🔁 Повторить: ${due}`].filter(Boolean).join("\n"),
  });
  return sendStudyCard(book, env, chat, userId, state, origin);
}

// Свой счёт у карточек новых слов и у повторения (с проверкой новых): «Новое слово 3/10», «Повторение 1/12».
function studyHeader(state, mode) {
  const s = state.session;
  const mine = (q) => q.startsWith(`${mode}:`);
  const n = s.queue.slice(0, s.pos + 1).filter(mine).length;
  return `${mode === "l" ? "🆕 Новое слово" : "🔁 Повторение"} ${n}/${s.queue.filter(mine).length}`;
}

function studyBack(word, header) {
  let text = `${header}\n\n${word.emoji ? `${esc(word.emoji)} ` : ""}<b>${esc(word.word)}</b> ${esc(word.ipa)}\n— ${esc(word.ru)}`;
  if (word.ex) text += `\n\n<i>${esc(word.ex[0])}</i> — ${esc(word.ex[1])}`;
  return text;
}

async function sendStudyCard(book, env, chat, userId, state, origin) {
  const [mode, id] = currentItem(state);
  const word = book.find(id);
  const s = state.session;
  const b = book.id;
  if (!word) { // слово убрали, пока шло занятие
    state.session = null;
    await book.save(env, userId, state);
    return tg(env, "sendMessage", { chat_id: chat, text: `Слова обновились — начните заново: ${book.command}` });
  }
  const header = studyHeader(state, mode);
  if (mode === "l") { // новое слово: сначала озвучка, потом карточка целиком
    await sendStudyImage(env, chat, origin, word);
    if (word.audio) await sendAudio(env, chat, origin, word.audio, word.word, `${header} · <b>${esc(word.word)}</b>`);
    return tg(env, "sendMessage", {
      chat_id: chat, parse_mode: "HTML", text: `${header}\n\n${word.card}`,
      link_preview_options: { is_disabled: true },
      reply_markup: keyboard([[{ text: "➡️ Дальше", callback_data: `${b}l:${id}` }]]),
    });
  }
  // Повторение: чередуем режимы (ru→es, [ввод текстом], es→ru, пропуск в примере). Варианты помним до ответа.
  const planned = reviewMode(state, word, Boolean(book.typing));
  s.opts = planned === "type" ? [] : choices(word, await book.words(env), Number(env.CHOICES) || undefined);
  const qmode = planned === "type" ? "type" : (s.opts.length ? planned : "es-ru");
  s.qmode = qmode;
  s.modes = { ...(s.modes || {}), [id]: qmode };
  s.waiting = false;
  s.qmsg = 0;
  if (qmode === "type") {
    await book.save(env, userId, state);
    const ask = word.lang === "en" ? "✍️ Напишите по-английски:" : "✍️ Напишите по-испански:";
    const text = `${header}\n\n<b>${esc(word.ru)}</b>\n\n${ask}`;
    const markup = keyboard([[{ text: "❌ Не помню", callback_data: `${b}n:${id}` }]]);
    const sent = await tg(env, "sendMessage", { chat_id: chat, text, parse_mode: "HTML", reply_markup: markup });
    if (sent && sent.ok && sent.result && sent.result.message_id) {
      s.qmsg = sent.result.message_id;
      await book.save(env, userId, state);
    }
    return sent;
  }
  await book.save(env, userId, state);
  const pickEs = qmode === "ru-es" || qmode === "context";
  let text;
  if (qmode === "ru-es") {
    const ask = word.lang === "en" ? "Как это по-английски?" : "Как это по-испански?";
    text = `${header}\n\n<b>${esc(word.ru)}</b>\n\n${ask}`;
  } else if (qmode === "context") {
    const [masked, exRu] = clozeExample(word);
    text = `${header}\n\n🧩 <i>${esc(masked)}</i>\n— ${esc(exRu)}\n\nКакое слово пропущено?`;
  } else {
    text = `${header}\n\n<b>${esc(word.word)}</b>\n\n` +
      (s.opts.length ? "Выберите перевод:" : "Вспомните значение и откройте карточку.");
  }
  const markup = keyboard(s.opts.length
    ? s.opts.map((opt, k) => [{ text: pickEs ? book.find(opt).word : book.find(opt).ru, callback_data: `${b}a:${id}:${k}` }])
    : [[{ text: "👀 Показать", callback_data: `${b}s:${id}` }]]);
  return (!pickEs && word.audio && await sendAudio(env, chat, origin, word.audio, word.word, text, markup)) ||
    tg(env, "sendMessage", { chat_id: chat, text, parse_mode: "HTML", reply_markup: markup });
}

export function typedFeedback(res, word) {
  if (!res || !res.ok) return "";
  if (res.exact || !res.hints || !res.hints.length) return "✅ Верно!";
  const hasArt = res.hints.includes("article");
  const hasAcc = res.hints.includes("accent");
  const hasFull = res.hints.includes("full");
  if (hasArt && hasAcc) return `✅ Верно! В следующий раз лучше с артиклем и ударением: <b>${esc(word.word)}</b>`;
  if (hasArt) return `✅ Верно! В следующий раз лучше с артиклем: <b>${esc(word.word)}</b>`;
  if (hasFull && hasAcc) return `✅ Верно! В следующий раз лучше полностью и с точным написанием: <b>${esc(word.word)}</b>`;
  if (hasFull) return `✅ Верно! В следующий раз лучше полностью: <b>${esc(word.word)}</b>`;
  return `✅ Верно! В следующий раз лучше с ударением: <b>${esc(word.word)}</b>`;
}

async function handleTypedAnswer(book, env, chat, userId, input, origin) {
  const state = await book.load(env, userId);
  const s = state.session;
  const today = dayNumber(new Date(), env.TIMEZONE);
  const item = currentItem(state);
  if (!s || s.qmode !== "type" || !item || item[0] !== "r") return null;
  if (s.waiting) {
    return tg(env, "sendMessage", { chat_id: chat, text: "Нажмите «➡️ Дальше», чтобы перейти к следующей карточке." });
  }
  const id = item[1];
  const word = book.find(id);
  if (!word) return null;
  const b = book.id;
  const full = (wordId) => [{ text: book.fullLabel, callback_data: `${b}c:${wordId}` }];
  const header = studyHeader(state, "r");
  if (s.qmsg) {
    await tg(env, "editMessageReplyMarkup", { chat_id: chat, message_id: s.qmsg, reply_markup: keyboard([]) });
    s.qmsg = 0;
  }
  const res = checkTypedAnswer(input, word);
  const nowMs = Date.now();
  const { more, retry } = recall(state, id, res.ok, today, book.intervals, nowMs);
  state.lastAt = nowMs;
  if (!res.ok) {
    s.waiting = true;
    await book.save(env, userId, state);
    const later = retry ? "Слово вернётся через пару карточек." : "Повторим в следующий раз.";
    return tg(env, "sendMessage", {
      chat_id: chat,
      parse_mode: "HTML",
      text: `${studyBack(word, header)}\n\n❌ Вы написали: <i>${esc(input)}</i>. ${later}`,
      reply_markup: keyboard([[{ text: "➡️ Дальше", callback_data: `${b}f` }], full(id)]),
    });
  }
  if (!more) state.session = null;
  await book.save(env, userId, state);
  await tg(env, "sendMessage", {
    chat_id: chat,
    parse_mode: "HTML",
    text: `${studyBack(word, header)}\n\n${typedFeedback(res, word)}`,
    reply_markup: keyboard([full(id)]),
  });
  return more ? sendStudyCard(book, env, chat, userId, state, origin) : finishStudy(book, env, chat, state, s);
}

async function handleStudyCallback(book, cq, env, origin) {
  const chat = cq.message && cq.message.chat.id;
  const userId = cq.from.id;
  const [data, id, choice] = String(cq.data || "").split(":");
  const action = data.slice(1);
  const b = book.id;
  const done = (text) => tg(env, "answerCallbackQuery", { callback_query_id: cq.id, text });
  const full = (wordId) => [{ text: book.fullLabel, callback_data: `${b}c:${wordId}` }];
  if (action === "go") {
    await done();
    if (book.modes && cq.message) {
      await tg(env, "editMessageReplyMarkup", { chat_id: chat, message_id: cq.message.message_id, reply_markup: keyboard([]) });
    }
    const mode = id !== undefined ? Number(id) : null;
    return startStudy(book, env, chat, userId, origin, "", Number.isFinite(mode) ? mode : null);
  }
  const state = await book.load(env, userId);
  const s = state.session;
  if (action === "c") { // карточка целиком — отдельным сообщением, в любой момент
    const word = book.find(id);
    await done();
    if (word) await sendStudyImage(env, chat, origin, word);
    return word && tg(env, "sendMessage", {
      chat_id: chat, parse_mode: "HTML", text: `📖 ${word.card}`, link_preview_options: { is_disabled: true },
    });
  }
  if (action === "f") { // «Дальше» после ошибки
    if (!s || !s.waiting) return done("Эта карточка уже пройдена");
    await done();
    if (currentItem(state)) return sendStudyCard(book, env, chat, userId, state, origin);
    state.session = null;
    await book.save(env, cq.from.id, state);
    return finishStudy(book, env, chat, state, s);
  }
  const item = currentItem(state);
  const word = book.find(id);
  const mode = action === "l" ? "l" : "r";
  if (!item || item[0] !== mode || item[1] !== id || !word) return done("Эта карточка уже пройдена");
  const today = dayNumber(new Date(), env.TIMEZONE);
  const header = studyHeader(state, mode);
  if (action === "l") { // карточка нового слова прочитана
    const nowMs = Date.now();
    const more = learn(state, id, today, nowMs);
    state.lastAt = nowMs;
    if (!more) state.session = null;
    await book.save(env, cq.from.id, state);
    await done();
    await tg(env, "editMessageReplyMarkup", {
      chat_id: chat, message_id: cq.message.message_id, reply_markup: keyboard([]),
    });
    return more ? sendStudyCard(book, env, chat, userId, state, origin) : finishStudy(book, env, chat, state, s);
  }
  if (action === "s") { // показать оборот (когда вариантов нет)
    await done();
    return editCard(env, cq.message, studyBack(word, header), keyboard([[
      { text: "✅ Помню", callback_data: `${b}y:${id}` },
      { text: "❌ Не помню", callback_data: `${b}n:${id}` },
    ], full(id)]));
  }
  let known;
  let chosen = null;
  if (action === "a") { // выбран вариант перевода
    chosen = book.find((s.opts || [])[Number(choice)]);
    if (!chosen) return done("Эта карточка уже пройдена");
    known = chosen.id === id;
  } else if (action === "y" || action === "n") {
    known = action === "y";
  } else {
    return done();
  }
  const nowMs = Date.now();
  const { more, retry } = recall(state, id, known, today, book.intervals, nowMs);
  state.lastAt = nowMs;
  const later = retry ? "Слово вернётся через пару карточек." : "Повторим в следующий раз.";
  if (!known && chosen) { // ошибка: показываем правильный ответ и ждём «Дальше», чтобы успеть прочитать
    s.waiting = true;
    await book.save(env, cq.from.id, state);
    await done("❌ Неверно");
    const pickEs = s.qmode === "ru-es" || s.qmode === "context";
    const picked = pickEs
      ? `<b>${esc(chosen.word)}</b> — это «${esc(chosen.ru)}»`
      : `${esc(chosen.ru)} — это <b>${esc(chosen.word)}</b>`;
    return editCard(env, cq.message, `${studyBack(word, header)}\n\n❌ Вы выбрали: ${picked}. ${later}`,
      keyboard([[{ text: "➡️ Дальше", callback_data: `${b}f` }], full(id)]));
  }
  if (!more) state.session = null;
  await book.save(env, cq.from.id, state);
  await done(known && chosen ? "✅ Верно!" : undefined);
  const mark = known ? (chosen ? "✅ Верно!" : "✅ Помню") : `🔁 Не помню. ${later}`;
  await editCard(env, cq.message, `${studyBack(word, header)}\n\n${mark}`, keyboard([full(id)]));
  return more ? sendStudyCard(book, env, chat, userId, state, origin) : finishStudy(book, env, chat, state, s);
}

async function finishStudy(book, env, chat, state, s) {
  const today = dayNumber(new Date(), env.TIMEZONE);
  const { text, button } = book.finish(env, state, await book.words(env), today);
  return tg(env, "sendMessage", {
    chat_id: chat,
    parse_mode: "HTML",
    text: `🎉 <b>Готово!</b> ` + (s && s.learned ? `Новых слов: ${s.learned}. ` : "") +
      (s && s.right + s.wrong ? `Верно: ${s.right}, ошибок: ${s.wrong}.` : "") + `\n\n${text}`,
    reply_markup: button ? keyboard([[{ text: button, callback_data: `${book.id}go` }]]) : undefined,
  });
}

// Иллюстрация отдельно: полный разбор длиннее лимита подписи к фото.
// На вопросах повторения картинки нет — она подсказывает перевод.
async function sendStudyImage(env, chat, origin, word) {
  if (!word.image) return;
  const sent = await tg(env, "sendPhoto", {
    chat_id: chat, photo: `${origin}/${word.image}`,
  });
  if (!sent.ok) console.warn("Не удалось отправить иллюстрацию", word.id);
}

// Карточка с озвучкой: слово и пример можно сразу послушать. Если аудио не ушло — null, тогда шлём текстом.
async function sendAudio(env, chat, origin, file, title, caption, markup) {
  const cached = await env.SRS.get(`audio:${file}`);
  const sent = await tg(env, "sendAudio", {
    chat_id: chat, audio: cached || `${origin}/audio/${file}`,
    title, performer: "Español cada día",
    caption, parse_mode: "HTML", reply_markup: markup,
  });
  if (!sent.ok) return null;
  const audio = sent.result.audio || sent.result.voice;
  if (!cached && audio) await env.SRS.put(`audio:${file}`, audio.file_id); // дальше Telegram берёт из своего кеша
  return sent;
}

function editCard(env, message, text, markup) {
  const target = { chat_id: message.chat.id, message_id: message.message_id, parse_mode: "HTML", reply_markup: markup };
  return typeof message.text === "string" // карточка без озвучки — текст, с озвучкой — подпись к аудио
    ? tg(env, "editMessageText", { ...target, text })
    : tg(env, "editMessageCaption", { ...target, caption: text });
}

// Слово «выучено», когда его вспомнили три раза подряд с перерывами и помнят уже неделю.
function summary(p) {
  return `📚 Слов в вышедших уроках: ${p.available}\n` +
    `🌱 Учите сейчас: ${p.seen - p.learned}\n` +
    `🏆 Выучено: ${p.learned} — помните неделю и дольше\n` +
    `🆕 Ещё не начинали: ${p.fresh}`;
}

async function sendProgress(env, chat, userId) {
  const words = await availableWords(env);
  const user = await loadUser(env, userId);
  const p = progress(user, words, dayNumber(new Date(), env.TIMEZONE));
  return tg(env, "sendMessage", {
    chat_id: chat,
    parse_mode: "HTML",
    text: `📊 <b>Ваш прогресс</b>\n\n${summary(p)}\n\nПора повторить сейчас: ${p.due}\n` +
      `🔔 Напоминания по средам и субботам: ${user.noRemind ? "выключены" : "включены"}`,
    reply_markup: keyboard([
      ...(p.due || p.fresh ? [[{ text: "🔁 Повторить слова", callback_data: "cgo" }]] : []),
      [user.noRemind
        ? { text: "🔔 Включить напоминания", callback_data: "on" }
        : { text: "🔕 Не напоминать", callback_data: "off" }],
    ]),
  });
}

// ---------------------------------------------------------------- напоминания

export async function sendReminders(env) {
  const words = await availableWords(env);
  for (const userId of (await env.SRS.get("users", "json")) || []) {
    const user = await loadUser(env, userId);
    if (!user.noRemind) await sendReminder(env, userId, user, words);
  }
}

// Напоминание одному ученику; если повторять нечего, не пишем (кроме проверки автором — force).
async function sendReminder(env, userId, user, words, force = false) {
  const p = progress(user, words, dayNumber(new Date(), env.TIMEZONE));
  if (!p.due && !p.fresh && !force) return;
  const what = [p.due && `пора повторить: ${p.due}`, p.fresh && `новых слов из уроков: ${p.fresh}`].filter(Boolean);
  await tg(env, "sendMessage", { // личный чат с ботом — тот же номер, что и у пользователя
    chat_id: userId,
    parse_mode: "HTML",
    text: `🔔 <b>Время повторить слова!</b>\n\nСейчас ${what.join(", ") || "повторять нечего"}. ` +
      "Десять карточек — это 3–5 минут.",
    reply_markup: keyboard([
      [{ text: "🔁 Повторить слова", callback_data: "cgo" }],
      [{ text: "🔕 Не напоминать", callback_data: "off" }],
    ]),
  });
}

async function rememberUser(env, userId) {
  const users = (await env.SRS.get("users", "json")) || [];
  if (!users.includes(userId)) {
    users.push(userId);
    await env.SRS.put("users", JSON.stringify(users));
  }
}

// ---------------------------------------------------------------- «Мои слова»

// Личные колоды есть у автора — его личный чат TELEGRAM_REVIEW_CHAT_ID (ADMIN_CHAT_ID) — и у Гали (GALYA_CHAT_ID).
function isOwner(env, userId) {
  return Boolean(env.ADMIN_CHAT_ID) && String(userId) === String(env.ADMIN_CHAT_ID);
}

// Колода этого человека или null: чужие слова никому не показываем.
function deckBook(env, userId) {
  if (isOwner(env, userId)) return BOOKS.p;
  if (env.GALYA_CHAT_ID && String(userId) === String(env.GALYA_CHAT_ID)) return BOOKS.w;
  return env.PAPA_CHAT_ID && String(userId) === String(env.PAPA_CHAT_ID) ? BOOKS.d : null;
}

// Когда ученик последний раз учил слова (по часовому поясу автора): дата и время по lastAt,
// а для старых записей в KV без lastAt — дата по deck.day.
export function formatLastStudy(deck, now = new Date(), timeZone = "Europe/Kyiv") {
  const today = dayNumber(now, timeZone);
  if (deck && typeof deck.lastAt === "number" && Number.isFinite(deck.lastAt) && deck.lastAt > 0) {
    const at = new Date(deck.lastAt);
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(at);
    const get = (t) => parts.find((p) => p.type === t).value;
    const time = `${get("hour")}:${get("minute")}`;
    const date = `${get("day")}.${get("month")}.${get("year")}`;
    const diff = today - dayNumber(at, timeZone);
    if (diff === 0) return `сегодня в ${time}`;
    if (diff === 1) return `вчера в ${time}`;
    if (diff > 1) return `${date} в ${time} (${diff} дн. назад)`;
    return `${date} в ${time}`;
  }
  const hasCards = Boolean(deck && deck.cards && Object.keys(deck.cards).length);
  if (hasCards && typeof deck.day === "number" && deck.day > 0) {
    const diff = today - deck.day;
    if (diff === 0) return "сегодня";
    if (diff === 1) return "вчера";
    const d = new Date(deck.day * 86400000);
    const pad = (n) => String(n).padStart(2, "0");
    const date = `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
    return diff > 1 ? `${date} (${diff} дн. назад)` : date;
  }
  return "ещё не было";
}

// Точная дата (и время, если есть timestamp) одного занятия из истории колоды.
export function formatExactDate(entry, timeZone = "Europe/Kyiv") {
  if (entry && typeof entry.at === "number" && Number.isFinite(entry.at) && entry.at > 0) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(entry.at));
    const get = (t) => parts.find((p) => p.type === t).value;
    return `${get("day")}.${get("month")}.${get("year")} в ${get("hour")}:${get("minute")}`;
  }
  if (entry && typeof entry.day === "number" && entry.day > 0) {
    const d = new Date(entry.day * 86400000);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
  }
  return "";
}

// Последние limit занятий (по дням, от самого свежего к более раннему) с точными датами и взятыми словами.
export function formatRecentHistory(deck, words, timeZone = "Europe/Kyiv", limit = HISTORY_LIMIT) {
  let entries = [];
  if (deck && Array.isArray(deck.history) && deck.history.length) {
    entries = deck.history.slice(-limit).reverse();
  } else if (deck && deck.cards && Object.keys(deck.cards).length && typeof deck.day === "number" && deck.day > 0) {
    // Фолбэк для старых записей в KV, у которых ещё нет deck.history
    const taken = deck.fresh > 0 ? deck.fresh : 0;
    const wordIds = taken > 0
      ? (Array.isArray(deck.todayIds) && deck.todayIds.length
        ? deck.todayIds.slice(-taken)
        : words.filter((w) => deck.cards[w.id]).slice(-taken).map((w) => w.id))
      : [];
    const reviewed = deck.reviewed > 0 ? deck.reviewed : 0;
    const entry = { day: deck.day, words: wordIds, reviewed };
    if (typeof deck.lastAt === "number" && Number.isFinite(deck.lastAt) && deck.lastAt > 0) entry.at = deck.lastAt;
    entries = [entry];
  }
  return entries.map((entry) => {
    const dateStr = formatExactDate(entry, timeZone);
    const wList = (Array.isArray(entry.words) ? entry.words : [])
      .map((wid) => words.find((w) => w.id === wid))
      .filter(Boolean);
    const details = wList.length
      ? wList.map((w) => `<b>${esc(w.word)}</b>`).join(", ")
      : entry.reviewed > 0
        ? `только повторение (${entry.reviewed} сл.)`
        : "повторение слов";
    return `  — ${dateStr}: ${details}`;
  }).filter(Boolean);
}

// Сводка автору: где сейчас автор, Галя и папа. Новые слова берутся по порядку списка, поэтому «следующее» — первое непросмотренное.
export async function progressReport(env, now = new Date()) {
  const people = [
    { name: "Вы", book: BOOKS.p, id: env.ADMIN_CHAT_ID },
    { name: "Галя", book: BOOKS.w, id: env.GALYA_CHAT_ID },
    { name: "Папа", book: BOOKS.d, id: env.PAPA_CHAT_ID },
  ];
  const reportTz = env.TIMEZONE || "Europe/Kyiv";
  const blocks = [];
  for (const { name, book, id } of people) {
    if (!id) { blocks.push(`<b>${name}</b>: чат не задан`); continue; }
    const own = book.own(env);
    const words = await book.words(env);
    const deck = await book.load(env, id);
    const today = dayNumber(now, env.TIMEZONE); // тот же пояс, по которому занятие записало свой день (startStudy)
    const p = deckProgress(deck, words, today, book.intervals);
    const next = words.find((w) => !deck.cards[w.id]);
    const taken = deck.day === today ? deck.fresh : 0;
    const goal = deck.day === today && deck.goal ? deck.goal : perDay(own);
    const modeName = deck.day === today && deck.goal
      ? ({ 5: "стандартный", 10: "сложный", 20: "очень сложный" }[deck.goal] || "")
      : "";
    const todayWords = taken > 0
      ? (Array.isArray(deck.todayIds) && deck.todayIds.length
        ? deck.todayIds.slice(-taken).map((wid) => words.find((w) => w.id === wid)).filter(Boolean)
        : words.filter((w) => deck.cards[w.id]).slice(-taken))
      : [];
    const left = p.fresh ? Math.ceil(p.fresh / perDay(own)) : 0;
    const lastStudy = formatLastStudy(deck, now, reportTz);
    const historyLines = formatRecentHistory(deck, words, reportTz, HISTORY_LIMIT);
    blocks.push(
      `<b>${name}</b> — слов в колоде ${p.total}\n` +
      `• начато: ${p.seen}, ещё не начато: ${p.fresh}${p.fresh ? ` (хватит примерно на ${left} дн.)` : ""}\n` +
      `• выучено полностью: ${p.learned}, пора повторить: ${p.due}\n` +
      `• последнее занятие: ${lastStudy}\n` +
      `• сегодня взято новых: ${taken} из ${goal}${modeName ? ` (${modeName})` : ""}` +
      (todayWords.length ? `\n• слова сегодня: ${todayWords.map((w) => `<b>${esc(w.word)}</b>`).join(", ")}` : "") +
      (historyLines.length ? `\n• последние занятия:\n${historyLines.join("\n")}` : "") +
      (next ? `\n• следующее новое слово: <b>${esc(next.word)}</b>` : "")
    );
  }
  return `📊 <b>Прогресс</b>\n\n${blocks.join("\n\n")}`;
}

const perDay = (env) => Number(env.WORDS_PER_DAY) || NEW_PER_DAY;
const reviewLimit = (env) => Number(env.REVIEW_LIMIT) || REVIEW_LIMIT;

// Час ближайшей следующей смены сегодня (или 0, если смен больше нет).
function laterShift(env, now = new Date()) {
  const hour = localHour(now, env.TIMEZONE);
  return numbers(env.WORDS_HOURS).find((h) => h > hour) || 0;
}

// Сколько смен «Моих слов» (WORDS_HOURS) уже началось сегодня; до первой — одна, чтобы утром до срока тоже можно было заниматься.
function deckShifts(env, now = new Date()) {
  const hour = localHour(now, env.TIMEZONE);
  return Math.max(1, numbers(env.WORDS_HOURS).filter((h) => h <= hour).length);
}

function deckSummary(p) {
  return `📒 Слов в колоде: ${p.total}\n` +
    `🌱 Учите сейчас: ${p.seen - p.learned}\n` +
    `🏆 Выучено: ${p.learned} — помните неделю и дольше\n` +
    `🆕 Ещё не начинали: ${p.fresh}`;
}

// Каждый день в WORDS_HOURS (утром и вечером): сколько сейчас новых слов и повторений. Если заниматься нечем, молчим;
// о том, что новые слова кончились, говорим один раз (до пополнения колоды).
export async function sendDeckDaily(env, now = new Date()) {
  await sendDeckDailyTo(env, now, env.ADMIN_CHAT_ID, BOOKS.p);
  await sendDeckDailyTo(env, now, env.GALYA_CHAT_ID, BOOKS.w);
  await sendDeckDailyTo(env, now, env.PAPA_CHAT_ID, BOOKS.d);
}

async function sendDeckDailyTo(env, now, chat, book) {
  const own = book.own(env);
  if (!chat || !numbers(own.WORDS_HOURS).includes(localHour(now, own.TIMEZONE))) return;
  const today = dayNumber(now, env.TIMEZONE);
  if (book.id === "p" && env.WORDS_PARITY !== undefined && env.WORDS_PARITY !== "" && today % 2 !== Number(env.WORDS_PARITY)) return;
  if (book.id === "w" && env.GALYA_PARITY !== undefined && env.GALYA_PARITY !== "" && dayNumber(now, own.TIMEZONE) % 2 !== Number(env.GALYA_PARITY)) return;
  const words = await book.words(env);
  if (!words.length) return;
  const deck = await book.load(env, chat);
  const shifts = deckShifts(own, now);
  const limit = perDay(own);
  const rLimit = reviewLimit(own);
  // Если ученик уже занимался сегодня до планового часа (например, утром доделывал вчерашние слова),
  // в час рассылки открываем новую смену, чтобы дневная порция всё равно пришла.
  const floor = limit * (shifts - 1);
  const rFloor = rLimit * (shifts - 1);
  if ((deck.day === today && (deck.fresh > floor || (deck.reviewed || 0) > rFloor || deck.goal)) || (deck.session && deck.session.day === today)) {
    if (deck.day === today && deck.fresh > floor) deck.fresh = floor;
    if (deck.day === today && (deck.reviewed || 0) > rFloor) deck.reviewed = rFloor;
    deck.goal = 0;
    deck.session = null;
    await book.save(env, chat, deck);
  }
  const p = deckProgress(deck, words, today, book.intervals);
  const fresh = Math.min(freshLeft(deck, today, limit, shifts), p.fresh);
  const due = Math.min(reviewsLeft(deck, today, rLimit, shifts), p.due);
  if (!fresh && !due) {
    if (p.fresh || p.due || deck.toldEmpty === words.length) return;
    deck.toldEmpty = words.length;
    await saveDeck(env, chat, deck);
    return tg(env, "sendMessage", {
      chat_id: chat,
      text: `📒 Все слова из колоды уже в работе, сегодня повторять нечего. ${book.ask} новый список слов.`,
    });
  }
  const once = numbers(own.WORDS_HOURS).length === 1;
  const shift = once ? { icon: "📒", name: "занятие на сегодня" } : shifts > 1 ? { icon: "🌙", name: "вечерняя смена" } : { icon: "☀️", name: "утренняя смена" };
  const last = p.fresh && p.fresh <= limit ? `\n\n⚠️ Это последние новые слова в колоде (${p.fresh}) — ${book.ask.toLowerCase()} ещё список.` : "";
  const body = fresh && book.modes
    ? [due && `🔁 В очереди на повторение: ${p.due}`, "Выберите уровень сложности:"].filter(Boolean).join("\n\n") + last
    : `🔁 Повторить: ${due}\n\nЭто примерно ${Math.max(3, Math.round(due * 0.3))} мин.`;
  return tg(env, "sendMessage", {
    chat_id: chat,
    parse_mode: "HTML",
    text: `${shift.icon} <b>Мои слова: ${shift.name}</b>\n\n${body}` +
      (book.id === "d" || book.id === "w" ? `\n\n💌 <i>${motivation(today)}</i>` : ""), // у папы и Гали к словам идёт тёплая фраза дня
    reply_markup: fresh && book.modes ? modeButtons(book) : keyboard([[{ text: "▶️ Начать", callback_data: `${book.id}go:0` }]]),
  });
}

async function loadDeck(env, userId) {
  return (await env.SRS.get(`deck:${userId}`, "json")) || newDeck();
}

function saveDeck(env, userId, deck) {
  return env.SRS.put(`deck:${userId}`, JSON.stringify(deck));
}

// ---------------------------------------------------------------- данные

// Слова только из уроков, которые уже вышли в канал: список берём из state/state.json на GitHub.
export async function availableWords(env) {
  const url = `https://raw.githubusercontent.com/${env.GITHUB_REPO}/${env.GITHUB_BRANCH}/state/state.json`;
  try {
    const resp = await fetch(url, { cf: { cacheTtl: 300, cacheEverything: true } });
    const state = await resp.json();
    const published = new Set((state.published || []).map((p) => p.id));
    return WORDS.filter((w) => published.has(w.lesson));
  } catch (err) {
    console.error("state.json", err);
    return [];
  }
}

async function loadUser(env, userId) {
  return (await env.SRS.get(`user:${userId}`, "json")) || newUser();
}

function saveUser(env, userId, user) {
  return env.SRS.put(`user:${userId}`, JSON.stringify(user));
}
