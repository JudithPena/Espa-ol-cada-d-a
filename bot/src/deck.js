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
export const HISTORY_LIMIT = 4; // сколько последних дней занятий хранить в истории колоды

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

const ES_ARTICLE = /^(?:el|la|los|las|un|una)\s+/i;
const ES_INF = /(?:arse|erse|irse|írse|ar|er|ir|ír)$/i;
const ES_REFL = /(?:arse|erse|irse|írse)$/i;
const EN_PARTICLES = new Set([
  "up", "down", "out", "in", "off", "on", "away", "back", "over", "through", "with", "onto", "into",
  "by", "for", "from", "to", "about", "around", "across", "along", "apart", "aside", "forth", "after", "at", "of",
]);
const RU_MODIFIERS = new Set([
  "очень", "крайне", "слегка", "слишком", "едва", "почти", "совершенно", "явно",
  "немного", "чрезвычайно", "весьма", "довольно", "совсем", "абсолютно", "необычайно",
]);
const RU_NOT_VERB = /^(?:суть|путь|сеть|нить|мать|часть|власть|страсть|смерть|кость|гость|весть|честь|месть|лесть|жесть|шерсть|пасть|масть|напасть|пропасть|область|радость|грусть|злость|гордость|слабость|глупость|мудрость|старость|молодость|скорость|новость|крепость|хитрость|щедрость|верность|нежность|важность|сложность|возможность|опасность|безопасность|уверенность|зависимость|ответственность|деятельность|реальность|личность|вечность|точность|прочность|яркость|резкость|мягкость|жёсткость|гибкость|ловкость|чуткость|стойкость|меткость|гадость|сладость|горечь|мелочь|помощь|мощь|ночь|дочь|печь|речь|течь|дичь|вещь|дрожь|ложь|рожь|пыль|боль|роль|соль|моль|цель|щель|кровать|печать|тетрадь|лошадь|площадь|очередь|грудь|медь|нефть|ртуть|жуть|муть|плоть|плеть|клеть|снедь)$/;
const RU_ADJ_END = /(?:ый|ий|ой|ая|яя|ое|ее|ые|ие|щийся|вшийся|шийся|мый|тый)$/;

function stripDiacritics(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function isRuInfinitive(tok) {
  if (tok.length <= 3) {
    return /^(?:бить|вить|лить|пить|шить|жить|мыть|рыть|выть|ныть|петь|деть|есть|сесть|дать|жать|мять|нять|взять|дуть|быть|идти|жечь|лечь|мочь|печь|сечь|течь)$/.test(tok);
  }
  if (/(?:ость|есть)$/.test(tok) && !/(?:поесть|наесть|съесть|проесть|доесть|переесть|уесть|присесть|подсесть|засесть|осесть|усесть|просесть|рассесть)$/.test(tok)) {
    return false;
  }
  if (RU_NOT_VERB.test(tok)) return false;
  return /(?:ть|ться|ти|тись|чь|чься)$/.test(tok);
}

// Приблизительная часть речи слова (испанского или английского) для подбора правдоподобных дистракторов:
// verb, vphrase (глагольное выражение / фразовый глагол), adj, adv, noun, phrase.
export function wordPos(w) {
  const raw = String(w && w.word || "").toLowerCase().replace(/\([^)]*\)/g, "").replace(/^[¡¿]+|[!?]+$/g, "").trim();
  const hasArticle = ES_ARTICLE.test(raw);
  const core = raw.replace(ES_ARTICLE, "").trim();
  const toks = core.split(/\s+/).filter(Boolean);
  const ruClean = String(w && w.ru || "").toLowerCase().replace(/\([^)]*\)/g, "").replace(/[«»"„“]/g, "").trim();
  const ruFirst = (ruClean.split(/[,;/]/)[0] || "").trim();
  const ruToks = ruFirst.split(/\s+/).filter(Boolean);
  const isRuVerb = ruToks.some(isRuInfinitive);
  const isRuAdj = (ruToks.length === 1 && RU_ADJ_END.test(ruToks[0]) && ruToks[0].length > 3)
    || (ruToks.length === 2 && RU_MODIFIERS.has(ruToks[0]) && RU_ADJ_END.test(ruToks[1]));
  const isRuAdv = ruToks.length > 0 && (
    /(?:ски|цки|ьи)$/.test(ruToks[0])
    || (toks.length === 1 && /(?:mente|ly)$/.test(toks[0]) && !isRuAdj && !isRuVerb)
  );
  if (hasArticle && toks.length === 1) return "noun";
  if (toks.length >= 2) {
    if (isRuVerb && toks[0] === "to" && toks.length === 2) return "verb";
    if (isRuVerb && (ES_INF.test(toks[0]) || toks.some((t, i) => i > 0 && EN_PARTICLES.has(t)))) return "vphrase";
    return "phrase";
  }
  if (isRuVerb) return "verb";
  if (isRuAdv) return "adv";
  if (isRuAdj) return "adj";
  return "noun";
}

function bigramDice(a, b) {
  if (a.length < 2 || b.length < 2) return 0;
  const ba = new Set();
  for (let i = 0; i < a.length - 1; i++) ba.add(a.slice(i, i + 2));
  const bb = new Set();
  for (let i = 0; i < b.length - 1; i++) bb.add(b.slice(i, i + 2));
  let hit = 0;
  for (const x of ba) if (bb.has(x)) hit++;
  return (2 * hit) / (ba.size + bb.size);
}

function isSynonymPair(a, b) {
  const wa = String(a && a.word || "").toLowerCase().trim();
  const wb = String(b && b.word || "").toLowerCase().trim();
  if (Array.isArray(a.syns) && a.syns.includes(wb)) return true;
  if (Array.isArray(b.syns) && b.syns.includes(wa)) return true;
  return false;
}

function distractorScore(target, targetPos, cand) {
  const candPos = wordPos(cand);
  let s = 0;
  if (targetPos === candPos) s += 50;
  else if ((targetPos === "vphrase" && candPos === "verb") || (targetPos === "verb" && candPos === "vphrase")) s += 22;
  else if ((targetPos === "adj" && candPos === "adv") || (targetPos === "adv" && candPos === "adj")) s += 10;

  const rawA = String(target.word || "").toLowerCase().replace(/^[¡¿]+|[!?]+$/g, "").trim();
  const rawB = String(cand.word || "").toLowerCase().replace(/^[¡¿]+|[!?]+$/g, "").trim();
  const artA = rawA.match(ES_ARTICLE);
  const artB = rawB.match(ES_ARTICLE);
  if (artA && artB) s += artA[0].trim() === artB[0].trim() ? 8 : 4;

  const wa = stripDiacritics(rawA.replace(ES_ARTICLE, "").replace(/^to\s+/, "").trim());
  const wb = stripDiacritics(rawB.replace(ES_ARTICLE, "").replace(/^to\s+/, "").trim());
  const ta = wa.split(/\s+/).filter(Boolean);
  const tb = wb.split(/\s+/).filter(Boolean);
  if (Math.min(ta.length, 3) === Math.min(tb.length, 3)) s += 12;
  if (targetPos === "verb" && candPos === "verb" && ES_REFL.test(rawA) === ES_REFL.test(rawB)) s += 8;
  if (targetPos === "vphrase" && candPos === "vphrase" && ta[ta.length - 1] === tb[tb.length - 1]) s += 12;

  const lenSim = 1 - Math.abs(wa.length - wb.length) / Math.max(wa.length, wb.length, 1);
  s += lenSim * 8;
  const ruA = String(target.ru || "");
  const ruB = String(cand.ru || "");
  const ruLenSim = 1 - Math.abs(ruA.length - ruB.length) / Math.max(ruA.length, ruB.length, 1);
  s += ruLenSim * 8;

  if (wa.length >= 4 && wb.length >= 4 && wa.slice(0, 3) === wb.slice(0, 3)) s += 18;
  else if (wa.length >= 3 && wb.length >= 3 && wa.slice(0, 2) === wb.slice(0, 2)) s += 12;
  else if (wa[0] && wa[0] === wb[0]) s += 6;

  if (wa.length >= 5 && wb.length >= 5 && wa.slice(-3) === wb.slice(-3)) s += 10;
  else if (wa.length >= 4 && wb.length >= 4 && wa.slice(-2) === wb.slice(-2)) s += 5;

  s += bigramDice(wa, wb) * 18;
  return s;
}

// Умный подбор вариантов ответа (в духе Quizlet): приоритет словам той же части речи,
// похожей структуры/длины и близкого написания (префикс, суффикс, биграммы, возвратность, артикль),
// плюс контролируемая случайность, чтобы набор дистракторов не повторялся при каждом показе.
// Синонимы и переводы с общим значением не ставим рядом, чтобы верный ответ был ровно один.
export function choices(word, words, n = CHOICES, random = Math.random) {
  const taken = meanings(word.ru);
  const targetPos = wordPos(word);
  const ranked = words
    .filter((x) => x.id !== word.id && x.lang === word.lang && !isSynonymPair(word, x))
    .map((w) => ({ w, s: distractorScore(word, targetPos, w) + random() * 22 }))
    .sort((a, b) => b.s - a.s);
  const others = [];
  for (const { w } of ranked) {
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
const REVIEW_CYCLE_TYPING = ["ru-es", "type", "es-ru", "context"];

// Тип вопроса при повторении — циклами по 5 карточек:
// обычно: «ru-es» → «es-ru» → «context»; если включён письменный ввод (allowType): «ru-es» → «type» → «es-ru» → «context».
// Если для слова нет буквального примера для пропуска, вместо context даётся «ru-es».
export function reviewMode(deck, word, allowType = false) {
  const s = deck && deck.session;
  const idx = s && Array.isArray(s.queue)
    ? s.queue.slice(0, s.pos).filter((q) => q.startsWith("r:")).length
    : 0;
  const cycle = allowType ? REVIEW_CYCLE_TYPING : REVIEW_CYCLE;
  const mode = cycle[Math.floor(idx / REVIEW_CYCLE_SIZE) % cycle.length];
  if (mode === "context" && !clozeExample(word)) return "ru-es";
  return mode;
}

const ES_ART_TOKENS = new Set(["el", "la", "los", "las", "un", "una"]);
const EN_ART_TOKENS = new Set(["the", "a", "an"]);
const PLACEHOLDER_TOKENS = new Set([
  "someone", "somebody", "something", "someones", "somebodys", "ones", "oneself", "sb", "sth", "alguien", "algo",
]);

function normalizeTyped(s, dropParens = true) {
  let out = String(s || "");
  out = dropParens ? out.replace(/\([^)]*\)/g, "") : out.replace(/[()]/g, "");
  return out
    .replace(/[¡¿?!.,;:«»"„“'’]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function stripTokens(s, set) {
  const toks = s.split(" ").filter(Boolean);
  const kept = toks.filter((t) => !set.has(t));
  return kept.length ? kept.join(" ") : s;
}

function matchTypedVariant(got, exp, isEn) {
  if (!exp || !got) return null;
  const art = isEn ? EN_ART_TOKENS : ES_ART_TOKENS;
  const base = (s) => stripDiacritics(s).replace(/-/g, " ").replace(/\s+/g, " ").trim();
  const expBase = base(exp);
  const gotBase = base(got);

  if (gotBase === expBase) {
    return got === exp ? { ok: true, exact: true, hints: [] } : { ok: true, exact: false, hints: ["accent"] };
  }

  const stripTo = (s) => (isEn ? s.replace(/^to\s+/, "").trim() : s);
  const expNoArt = stripTokens(exp, art);
  const gotNoArt = stripTokens(got, art);
  if (base(gotNoArt) === base(expNoArt)) {
    const hints = [];
    if (expNoArt !== exp) hints.push("article");
    if (gotNoArt !== expNoArt) hints.push("accent");
    return { ok: true, exact: !hints.length, hints };
  }

  const expNoTo = stripTo(expNoArt);
  const gotNoTo = stripTo(gotNoArt);
  if (base(gotNoTo) === base(expNoTo)) {
    const hints = [];
    if (expNoArt !== exp) hints.push("article");
    if (stripTo(exp) !== exp) hints.push("full");
    if (gotNoTo !== expNoTo) hints.push("accent");
    return { ok: true, exact: !hints.length, hints };
  }
  return null;
}

// Нестрогая проверка письменного ответа на иностранном языке:
// регистр, знаки препинания, всё в скобках (...), плейсхолдеры (someone/something/one's/alguien/algo),
// артикли в любом месте фразы (el/la/los/las/un/una, the/a/an), ведущая частица to и ударения/диакритика
// не блокируют зачёт; про артикль и ударение бот мягко напоминает на следующий раз.
export function checkTypedAnswer(input, word) {
  const rawExp = word && word.word;
  const got = normalizeTyped(input, false);
  if (!rawExp || !got) return { ok: false, exact: false, hints: [] };
  const isEn = word && word.lang === "en";

  const expNoParen = normalizeTyped(rawExp, true);
  const expWithParen = normalizeTyped(rawExp, false);
  const candidates = [
    [got, expNoParen],
    [got, expWithParen],
    [stripTokens(got, PLACEHOLDER_TOKENS), stripTokens(expWithParen, PLACEHOLDER_TOKENS)],
  ];
  let best = null;
  for (const [g, e] of candidates) {
    const res = matchTypedVariant(g, e, isEn);
    if (!res) continue;
    if (res.exact) return res;
    if (!best || res.hints.length < best.hints.length) best = res;
  }
  return best || { ok: false, exact: false, hints: [] };
}

// Текущая карточка: ["l" | "r", id] или null. Занятия старого формата (без «l:»/«r:») не продолжаем.
export function currentItem(deck) {
  const s = deck.session;
  if (!s || s.pos >= s.queue.length || !/^[lr]:/.test(s.queue[s.pos])) return null;
  const item = s.queue[s.pos];
  return [item.slice(0, 1), item.slice(2)];
}

// Сохраняет предыдущий день в deck.history перед сбросом счётчиков нового дня
// (нужно для обратной совместимости со старыми записями в KV, у которых ещё не было history).
export function archivePreviousDay(deck, today) {
  if (!deck || typeof deck.day !== "number" || deck.day <= 0 || deck.day === today) return;
  if (!Array.isArray(deck.history)) deck.history = [];
  if (deck.history.some((e) => e && e.day === deck.day)) return;
  const fresh = deck.fresh > 0 ? deck.fresh : 0;
  const reviewed = deck.reviewed > 0 ? deck.reviewed : 0;
  const prevWords = fresh > 0 && Array.isArray(deck.todayIds) && deck.todayIds.length
    ? [...new Set(deck.todayIds.slice(-fresh))]
    : [];
  if (!prevWords.length && !reviewed) return;
  const entry = { day: deck.day, words: prevWords, reviewed };
  if (typeof deck.lastAt === "number" && Number.isFinite(deck.lastAt) && deck.lastAt > 0) entry.at = deck.lastAt;
  deck.history.push(entry);
  deck.history.sort((a, b) => a.day - b.day);
  if (deck.history.length > HISTORY_LIMIT) deck.history = deck.history.slice(-HISTORY_LIMIT);
}

// Записывает факт занятия за день today в deck.history (храним последние HISTORY_LIMIT дней).
export function recordHistory(deck, today, { wordId = "", reviewed = false, at = 0 } = {}) {
  if (!deck || typeof today !== "number" || today <= 0) return;
  archivePreviousDay(deck, today);
  if (!Array.isArray(deck.history)) deck.history = [];
  let entry = deck.history.find((e) => e && e.day === today);
  if (!entry) {
    entry = { day: today, words: [], reviewed: 0 };
    deck.history.push(entry);
  }
  if (!Array.isArray(entry.words)) entry.words = [];
  if (wordId && !entry.words.includes(wordId)) entry.words.push(wordId);
  if (reviewed) entry.reviewed = (entry.reviewed || 0) + 1;
  if (typeof at === "number" && Number.isFinite(at) && at > 0) entry.at = at;
  deck.history.sort((a, b) => a.day - b.day);
  if (deck.history.length > HISTORY_LIMIT) deck.history = deck.history.slice(-HISTORY_LIMIT);
}

// Прочитан разбор нового слова: с сегодняшнего дня оно в колоде, проверка — в конце занятия.
// Если доделывается вчерашняя сессия (s.day < today), она не съедает дневной лимит сегодняшнего дня.
export function learn(deck, id, today, nowMs = Date.now()) {
  const s = deck.session;
  const carryover = Boolean(s && typeof s.day === "number" && s.day > 0 && s.day < today);
  if (!deck.cards[id]) {
    recordHistory(deck, today, { wordId: id, at: nowMs });
    deck.cards[id] = [0, today];
    if (!carryover) {
      if (deck.day !== today) {
        deck.day = today;
        deck.fresh = 0;
        deck.reviewed = 0;
        deck.todayIds = [];
      }
      if (!Array.isArray(deck.todayIds)) deck.todayIds = [];
      if (!deck.todayIds.includes(id)) deck.todayIds.push(id);
      deck.fresh += 1;
    }
    s.learned += 1;
  }
  s.pos += 1;
  return s.pos < s.queue.length;
}

// Ответ «помню / не помню». При ошибке слово откатывается на предыдущий этап (например, с 7-го дня на 3-й,
// со второго однодневного повтора — на первый однодневный) и возвращается через RETRY_GAP карточек в этом же занятии.
export function recall(deck, id, known, today, intervals = INTERVALS, nowMs = Date.now()) {
  const s = deck.session;
  const carryover = Boolean(s && typeof s.day === "number" && s.day > 0 && s.day < today);
  const [box] = deck.cards[id] || [0, today];
  const wasRetried = s.retry.includes(id);
  let retry = false;
  if (known) {
    const wasOld = box > 0;
    const next = wasRetried ? Math.max(1, box) : Math.min(box + 1, intervals.length);
    deck.cards[id] = [next, today + intervals[next - 1]];
    if (wasOld) {
      recordHistory(deck, today, { reviewed: true, at: nowMs });
      if (!carryover) {
        if (deck.day !== today) {
          deck.day = today;
          deck.fresh = 0;
          deck.reviewed = 0;
          deck.todayIds = [];
        }
        deck.reviewed = (deck.reviewed || 0) + 1;
      }
    } else if (Array.isArray(deck.history) && deck.history.some((e) => e && e.day === today)) {
      recordHistory(deck, today, { at: nowMs });
    }
    s.right += 1;
  } else {
    if (Array.isArray(deck.history) && deck.history.some((e) => e && e.day === today)) {
      recordHistory(deck, today, { at: nowMs });
    }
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
