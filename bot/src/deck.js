// Занятие со словами — одно и то же для слов курса (/repaso, все ученики) и «Моих слов» (/palabras, автор):
// разборы новых слов («l») → повторение старых → проверка сегодняшних новых («r») с выбором перевода.
// Интервалы — из srs.js: слово, которое помните, возвращается через 1, 3, 7, 14, 30, 60, 120 дней —
// новые чаще, старые реже; забытое — через несколько карточек этого же занятия и снова на следующий день.
// «Мои слова»: до WORDS_PER_DAY новых в каждую смену (WORDS_HOURS: утро и вечер); слова курса — до NEW_PER_SESSION новых за занятие.

import { INTERVALS, learnedBox, LONG_INTERVALS, RETRY_GAP } from "./srs.js";

export const NEW_PER_DAY = 10;
export const CHOICES = 4; // вариантов перевода на карточке повторения
export const REVIEW_LIMIT = 20; // старых повторений за одно занятие (плюс новые за сегодня)
export const REVIEW_CYCLE_SIZE = 5; // по сколько карточек длится один режим повторения

// Переход колоды на гибкую цепочку LONG_INTERVALS (1, 2, 4, 7, 13, 21, 35, 60, 120 — 9 ступеней, метка chain = 9):
// поддерживает миграцию со старых 7 коробок (без chain), с 35 коробок (chain = 5) и с 8 коробок (chain = 2).
const MAP_FROM_8 = [0, 1, 2, 3, 4, 5, 7, 8, 9];
const MAP_FROM_7 = [0, 1, 3, 4, 5, 7, 8, 9];

export function stretchChain(deck) {
  if (deck.chain === 9) return false;
  const prev = deck.chain;
  for (const id of Object.keys(deck.cards)) {
    const [box, due] = deck.cards[id];
    if (box <= 0) continue;
    let next;
    if (prev === 2) {
      next = MAP_FROM_8[Math.min(box, MAP_FROM_8.length - 1)];
    } else if (prev === 5) {
      const box8 = box === 1 ? 1 : box <= 5 ? 2 : Math.min(8, Math.floor((box - 1) / 5) + 2);
      next = MAP_FROM_8[box8];
    } else {
      next = MAP_FROM_7[Math.min(box, MAP_FROM_7.length - 1)];
    }
    deck.cards[id] = [next, due];
  }
  deck.chain = 9;
  return true;
}

export function newDeck() {
  return { cards: {}, session: null, day: 0, fresh: 0, reviewed: 0 };
}

// Сколько новых слов ещё можно взять сейчас. В день несколько смен (утро, вечер), в каждой до perDay новых:
// пропущенная смена не копится — если утром не занимались, вечером всё равно perDay, а не вдвое больше.
// shifts — сколько смен уже началось сегодня.
export function freshLeft(deck, today, perDay = NEW_PER_DAY, shifts = 1) {
  const done = deck.day === today ? deck.fresh : 0;
  return Math.max(0, Math.min(perDay, perDay * shifts - done));
}

// Сколько старых повторений ещё можно взять в текущей смене (чтобы очередь уходила постепенно, без перегрузки).
export function reviewsLeft(deck, today, limit = REVIEW_LIMIT, shifts = 1) {
  const done = deck.day === today ? (deck.reviewed || 0) : 0;
  return Math.max(0, Math.min(limit, limit * shifts - done));
}

// Очередь занятия. first — слова урока по ссылке: они идут первыми (новые — разбором, знакомые — повторением);
// fresh — сколько ещё новых слов взять по порядку; reviews — сколько слов, которые пора повторить.
export function studyQueue(state, words, today, { first = [], fresh = 0, reviews = REVIEW_LIMIT } = {}) {
  const firstIds = new Set(first.map((w) => w.id));
  const isNew = (w) => !state.cards[w.id];
  const learnNow = [...first.filter(isNew), ...words.filter((w) => !firstIds.has(w.id) && isNew(w)).slice(0, fresh)];
  const due = words
    .filter((w) => !firstIds.has(w.id) && state.cards[w.id] && state.cards[w.id][1] <= today)
    .sort((a, b) => state.cards[a.id][1] - state.cards[b.id][1] || state.cards[a.id][0] - state.cards[b.id][0])
    .slice(0, reviews);
  return [
    ...learnNow.map((w) => `l:${w.id}`),
    ...first.filter((w) => !isNew(w)).map((w) => `r:${w.id}`),
    ...due.map((w) => `r:${w.id}`),
    ...learnNow.map((w) => `r:${w.id}`),
  ];
}

export function deckQueue(deck, words, today, perDay = NEW_PER_DAY, shifts = 1, reviews = REVIEW_LIMIT) {
  return studyQueue(deck, words, today, {
    fresh: freshLeft(deck, today, perDay, shifts),
    reviews: reviewsLeft(deck, today, reviews, shifts),
  });
}

export function startSession(state, queue, today) {
  state.session = queue.length ? { queue, pos: 0, retry: [], right: 0, wrong: 0, learned: 0, day: today } : null;
  return state.session;
}

export function startDeckSession(deck, words, today, perDay = NEW_PER_DAY, shifts = 1, reviews = REVIEW_LIMIT) {
  return startSession(deck, deckQueue(deck, words, today, perDay, shifts, reviews), today);
}

// Варианты ответа: перевод слова и CHOICES - 1 переводов других слов того же языка, вперемешку.
// Переводы с общим значением не ставим рядом («поведение» и «отношение, поведение»): верным был бы не один.
// Если похожих слов в колоде меньше двух, вариантов нет — тогда карточка «Помню / Не помню».
export function choices(word, words, n = CHOICES, random = Math.random) {
  const taken = meanings(word.ru);
  const others = [];
  for (const w of shuffle(words.filter((x) => x.id !== word.id && x.lang === word.lang), random)) {
    if (others.length >= n - 1) break;
    const m = meanings(w.ru);
    if ([...m].some((x) => taken.has(x))) continue;
    m.forEach((x) => taken.add(x));
    others.push(w);
  }
  return others.length ? shuffle([word, ...others], random).map((w) => w.id) : [];
}

// «понять, осознать (что-то)» → {понять, осознать}
function meanings(ru) {
  return new Set(String(ru).toLowerCase().replace(/\([^)]*\)/g, "").split(/[,;/]/).map((x) => x.trim()).filter(Boolean));
}

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const WORD_CHAR = "A-Za-zÁÉÍÓÚÜÑáéíóúüñ";
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function stemPattern(token) {
  let base = token;
  if (/(arse|erse|irse)$/i.test(base) && base.length > 4) base = base.slice(0, -4);
  else if (/(ar|er|ir)$/i.test(base) && base.length > 3) base = base.slice(0, -2);
  else if (/[oa]$/i.test(base) && base.length > 3) base = base.slice(0, -1);
  if (base.length < 2) return null;
  let out = "";
  for (const ch of base) {
    const cl = ch.toLowerCase();
    if (cl === "e") out += "(?:e|ie|i|é)";
    else if (cl === "o") out += "(?:o|ue|u|ó)";
    else if (cl === "c") out += "(?:c|qu|z|j)";
    else if (cl === "g") out += "(?:g|gu|j)";
    else out += escRe(ch);
  }
  return out;
}

const RU_STOP = new Set([
  "в", "на", "с", "к", "о", "у", "из", "за", "по", "от", "до", "не", "ни", "и", "или", "что", "то",
  "кого", "чего", "кто", "как", "быть", "чтоб", "чтобы", "себя", "свой", "для", "при", "над", "под",
  "без", "про", "так", "же", "ли", "но", "а", "это", "этот", "эта", "эти", "очень",
]);
const RU_END = /(?:иться|аться|яться|еться|ться|ьнять|нять|ами|ями|ому|ему|ого|его|ыми|ими|овать|евать|ием|ьем|ать|ять|ить|еть|уть|ый|ий|ой|ая|яя|ое|ее|ые|ие|ов|ев|ей|ам|ям|ах|ях|ом|ем|ую|юю|ия|ья|ию|ью|ье|ть|ти|ся|а|я|о|е|у|ю|ы|и|ь)$/;

// Проверяет, что в русском переводе примера действительно звучит словарное значение слова,
// а не вольный фразеологический перевод (как «поплатился» для consecuencia «последствие»).
function ruMatches(wordRu, exRu, allowPrefix = false) {
  const cleanRu = String(wordRu || "").toLowerCase().replace(/\([^)]*\)/g, "");
  const exTokens = (String(exRu || "").toLowerCase().match(/[а-яё]+/g) || []);
  const all = (cleanRu.match(/[а-яё]+/g) || []);
  const content = all.filter((t) => !RU_STOP.has(t) && t.length >= 3);
  const tokens = content.length ? content : all.filter((t) => t.length >= 2);
  for (const t of tokens) {
    let stem = t.replace(RU_END, "");
    if (stem.length < 3) stem = t.length >= 3 ? t.slice(0, 3) : t;
    for (const et of exTokens) {
      if (et.startsWith(stem)) return true;
      if (allowPrefix && stem.length >= 4 && /^(?:по|про|вы|за|на|от|до|пере|при|раз|рас|у|с)/.test(et) && et.includes(stem)) return true;
    }
  }
  return false;
}

function maskExampleText(clean, exEs) {
  const exact = new RegExp(`(?<![${WORD_CHAR}])${escRe(clean)}(?![${WORD_CHAR}])`, "i");
  if (exact.test(exEs)) {
    const masked = exEs.replace(exact, "___");
    if (masked.replace(/[.¡!¿?\s]/g, "") !== "___") return masked;
  }
  const parts = clean.split(/\s+/);
  const stem = stemPattern(parts[0]);
  if (stem) {
    const tail = parts.length > 1 ? `(?:\\s+[${WORD_CHAR}]+){0,2}?\\s+${parts.slice(1).map(escRe).join("\\s+")}` : "";
    const flex = new RegExp(`(?<![${WORD_CHAR}])(?:(?:me|te|se|nos|os)\\s+)?${stem}[${WORD_CHAR}]*${tail}(?![${WORD_CHAR}])`, "i");
    if (flex.test(exEs)) {
      const masked = exEs.replace(flex, "___");
      if (masked.replace(/[.¡!¿?\s]/g, "") !== "___") return masked;
    }
  }
  return null;
}

// Пример с пропуском «___» на месте изучаемого слова и переводом предложения: [maskedEs, ru] или null.
// Берём только такой пример, где в русском переводе явно виден словарный перевод слова (а не вольная конструкция).
export function clozeExample(word) {
  if (!word) return null;
  const clean = String(word.word || "").replace(/\s*\([^)]*\)/g, "").replace(/^[¡¿]+|[!?]+$/g, "").trim();
  if (!clean) return null;
  const list = Array.isArray(word.exs) && word.exs.length ? word.exs : (Array.isArray(word.ex) ? [word.ex] : []);
  for (const allowPrefix of [false, true]) {
    for (const pair of list) {
      if (!Array.isArray(pair) || !pair[0] || !pair[1]) continue;
      const exEs = String(pair[0]).trim();
      const exRu = String(pair[1]).trim();
      if (!exEs || !exRu || !ruMatches(word.ru, exRu, allowPrefix)) continue;
      const masked = maskExampleText(clean, exEs);
      if (masked) return [masked, exRu];
    }
  }
  return null;
}

const REVIEW_CYCLE = ["ru-es", "es-ru", "context"];

// Тип вопроса при повторении — циклами по 5 карточек у всех:
// 1–5: «ru-es» (с русского на испанский), 6–10: «es-ru» (с испанского на русский + звук),
// 11–15: «context» (вставить слово в пример с пропуском «___»), затем цикл повторяется.
// Если для слова нет буквального примера для пропуска, вместо context даётся «ru-es».
export function reviewMode(deck, word) {
  const s = deck && deck.session;
  const idx = s && Array.isArray(s.queue)
    ? s.queue.slice(0, s.pos).filter((q) => q.startsWith("r:")).length
    : 0;
  const mode = REVIEW_CYCLE[Math.floor(idx / REVIEW_CYCLE_SIZE) % REVIEW_CYCLE.length];
  if (mode === "context" && !clozeExample(word)) return "ru-es";
  return mode;
}

// Текущая карточка: ["l" | "r", id] или null. Занятия старого формата (без «l:»/«r:») не продолжаем.
export function currentItem(deck) {
  const s = deck.session;
  if (!s || s.pos >= s.queue.length || !/^[lr]:/.test(s.queue[s.pos])) return null;
  const item = s.queue[s.pos];
  return [item.slice(0, 1), item.slice(2)];
}

// Прочитан разбор нового слова: с сегодняшнего дня оно в колоде, проверка — в конце занятия.
export function learn(deck, id, today) {
  const s = deck.session;
  if (!deck.cards[id]) {
    deck.cards[id] = [0, today];
    if (deck.day !== today) {
      deck.day = today;
      deck.fresh = 0;
      deck.reviewed = 0;
      deck.todayIds = [];
    }
    if (!Array.isArray(deck.todayIds)) deck.todayIds = [];
    if (!deck.todayIds.includes(id)) deck.todayIds.push(id);
    deck.fresh += 1;
    s.learned += 1;
  }
  s.pos += 1;
  return s.pos < s.queue.length;
}

// Ответ «помню / не помню». При ошибке слово откатывается на предыдущий этап (например, с 7-го дня на 3-й,
// со второго однодневного повтора — на первый однодневный) и возвращается через RETRY_GAP карточек в этом же занятии.
export function recall(deck, id, known, today, intervals = INTERVALS) {
  const s = deck.session;
  const [box] = deck.cards[id] || [0, today];
  const wasRetried = s.retry.includes(id);
  let retry = false;
  if (known) {
    const wasOld = box > 0;
    const next = wasRetried ? Math.max(1, box) : Math.min(box + 1, intervals.length);
    deck.cards[id] = [next, today + intervals[next - 1]];
    if (wasOld) {
      if (deck.day !== today) {
        deck.day = today;
        deck.fresh = 0;
        deck.reviewed = 0;
        deck.todayIds = [];
      }
      deck.reviewed = (deck.reviewed || 0) + 1;
    }
    s.right += 1;
  } else {
    if (!wasRetried) {
      const prev = box > 0 ? Math.max(1, box - 1) : 0;
      const due = deck.cards[id] ? deck.cards[id][1] : today;
      deck.cards[id] = [prev, due];
      s.retry.push(id);
    } else if (!deck.cards[id]) {
      deck.cards[id] = [0, today];
    }
    s.wrong += 1;
    s.queue.splice(Math.min(s.pos + 1 + RETRY_GAP, s.queue.length), 0, `r:${id}`);
    retry = true;
  }
  s.pos += 1;
  return { more: s.pos < s.queue.length, retry };
}

export function deckProgress(deck, words, today, intervals = INTERVALS) {
  const seen = words.filter((w) => deck.cards[w.id]);
  return {
    total: words.length,
    seen: seen.length,
    learned: seen.filter((w) => deck.cards[w.id][0] >= learnedBox(intervals)).length,
    due: seen.filter((w) => deck.cards[w.id][1] <= today).length,
    fresh: words.length - seen.length,
  };
}
