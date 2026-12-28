/* ================================================================ упражнения */
function meanings(ru) {
  return new Set(ru.toLowerCase().replace(/\([^)]*\)/g, "").split(/[,;/]/).map(s => s.replace(/^[\s.!?«»]+|[\s.!?«»]+$/g, "")).filter(Boolean));
}
function distractors(w, pool, field, n = 3) {
  const target = meanings(w.ru), seen = new Set([w[field].toLowerCase()]), same = [], other = [];
  for (const o of shuffle(pool)) {
    const t = o[field].toLowerCase();
    if (o.es === w.es || seen.has(t) || t.length > 70 || [...meanings(o.ru)].some(m => target.has(m))) continue;
    seen.add(t);
    (o.pos === w.pos ? same : other).push(o);
  }
  return same.concat(other).slice(0, n);
}
// mode: rec — «Что значит…?», prod — «Как по-испански…?», listen — на слух
function wordQuestion(w, pool, mode) {
  if (mode === "listen" && !canSay(w.say)) mode = "rec";
  const field = mode === "rec" ? "ru" : "es";
  const wrong = distractors(w, pool, field);
  if (wrong.length < 2) return null;
  const options = shuffle([w, ...wrong]);
  return { type: "mc", mode, word: w, options: options.map(o => o[field]), correct: options.indexOf(w), say: w.say,
           explain: [w.ex ? `<i>${esc(w.ex[0][0])}</i> — ${esc(w.ex[0][1])}` : "", w.noteMain || ""].filter(Boolean).join("<br>") };
}
// Упражнение урока «вопрос => ответ» становится викториной: неверные варианты — ответы
// на соседние вопросы того же упражнения, потом других упражнений урока, потом слова курса.
const isCyr = s => /[А-Яа-яЁё]/.test(s);
function exerciseSteps(L, pool, only) {
  const blocks = only ? [only] : L.blocks.filter(b => b.t === "exercise"), out = [];
  const all = L.blocks.filter(b => b.t === "exercise").flatMap(b => b.items.filter(it => it.ap));
  blocks.forEach(b => b.items.forEach(it => {
    if (!it.ap) return out.push({ type: "task", title: b.title, ...it });
    if (it.opts) {   // «Где ударение?»: то же слово с ударением на разных слогах
      const opts = shuffle(it.opts);
      return out.push({ type: "mc", mode: "ex", title: b.title, q: it.q, options: opts, plain: opts, correct: opts.indexOf(it.ap) });
    }
    // сам вопрос вариантом не бывает, и с подсказкой в скобках тоже: «¿Qué tal? (у вас всё отлично)»
    const seen = new Set([norm(it.ap), norm(it.qp), norm(String(it.qp ?? "").replace(/\([^)]*\)/g, " "))]), wrong = [];
    const take = cands => { for (const c of shuffle(cands)) {
      const k = norm(c.ap);
      if (wrong.length < 3 && k && !seen.has(k) && isCyr(c.ap) === isCyr(it.ap)) { seen.add(k); wrong.push(c); }
    } };
    take(b.items.filter(x => x.ap && x !== it));
    if (wrong.length < 3) take(all.filter(x => !b.items.includes(x)));
    if (wrong.length < 2 && !isCyr(it.ap) && it.ap.split(" ").length <= 3) take(pool.map(w => ({ a: esc(w.es), ap: w.es })));
    // Мало вариантов — слова урока, но не части ответа, вопроса и других вариантов («bien», «¿Y tú?» тоже были бы верны).
    if (wrong.length < 2 && !isCyr(it.ap)) take(L.words.map(w => ({ a: esc(w.es), ap: w.es }))
      .filter(c => ![it.ap, it.qp ?? "", ...wrong.map(x => x.ap)].some(t => ` ${norm(t)} `.includes(` ${norm(c.ap)} `))));
    if (wrong.length < 2) return;   // без двух правдоподобных вариантов вопрос не задаём
    const options = shuffle([it, ...wrong]);
    out.push({ type: "mc", mode: "ex", title: b.title, q: it.q, html: true,
               options: options.map(o => o.a), plain: options.map(o => o.ap), correct: options.indexOf(it) });
  }));
  return out;
}
// asked — ответы, которые урок уже спросил в упражнениях объяснения: их второй раз не задаём.
// Каждое слово — один вопрос: «Что значит», «Как по-испански» или на слух (двум словам).
function practiceFor(i, asked = new Set()) {
  const L = LESSONS[i], pool = knownPool(i), steps = [];
  const fresh = L.words.filter(w => w.srs && !asked.has(norm(w.es)));
  const heardWords = new Set(shuffle(fresh).slice(0, 2));
  fresh.forEach((w, k) => { const q = (heardWords.has(w) && wordQuestion(w, pool, "listen")) || wordQuestion(w, pool, k % 2 ? "prod" : "rec"); if (q) steps.push(q); });
  const wordSet = new Set(fresh.map(w => norm(w.es)));
  const phrases = shuffle(L.sentences.filter(([es]) => !asked.has(norm(es)) && !wordSet.has(norm(es)))), heard = phrases.length && canSay(phrases[0][0]) ? 1 : 0;
  phrases.slice(0, heard).forEach(([es, ru]) => steps.push({ type: "mf", es, ru }));
  phrases.slice(heard, heard + 2).forEach(([es, ru]) => steps.push({ type: "build", es, ru }));
  const vocab = shuffle(steps);
  const ex = [];   // упражнения стоят в самом объяснении, сразу после своей темы (см. startLesson)
  const quiz = L.quiz.map(q => {
    const order = q.shuffle ? shuffle(q.options.map((_, k) => k)) : q.options.map((_, k) => k);
    return { type: "mc", mode: "quiz", q: q.q, options: order.map(k => q.options[k]), correct: order.indexOf(q.correct), explain: q.explain };
  });
  const all = vocab.concat(ex, quiz);
  // Тест темы и повторение без своих слов: добавляем слова этой темы и прошлых.
  if (all.filter(s => s.type !== "task").length < 6) {
    const unitPool = pool.filter(w => LESSONS[w.li].unit === L.unit);
    const used = new Set([...asked, ...all.filter(s => s.word).map(s => norm(s.word.es))]);
    const extra = shuffle((unitPool.length >= 6 ? unitPool : pool).filter(w => !used.has(norm(w.es)))).slice(0, 8 - Math.min(all.length, 4));
    extra.forEach((w, k) => { const q = wordQuestion(w, pool, k % 3 === 2 ? "listen" : k % 2 ? "prod" : "rec"); if (q) all.unshift(q); });
  }
  return all;
}

// Сравнение без регистра, пунктуации и ¿¡; deaccent — ещё и без ударений (á → a, ñ → n).
const norm = s => s.toLowerCase().normalize("NFC").replace(/[¿¡?!.,;:«»"“”'…()\[\]—–-]/g, " ").replace(/\s+/g, " ").trim();
const deaccent = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
// Первая буква слова для «Мастера фраз»: «¡Hola,» → «h», «Ávila» → «a».
const firstLetter = tok => deaccent(tok.toLowerCase()).replace(/^[^a-z0-9]+/, "").charAt(0);

/* ================================================================ шаги урока */
const visLen = b => JSON.stringify({ ...b, rowpics: undefined, steps: undefined }).replace(/<[^>]*>/g, "").length;
// Экраны объяснения: одна мысль на экран. Заголовок идёт вместе с тем, что под ним; правило, заметка, таблица —
// каждые на своём экране; упражнение стоит сразу после своей темы (экран-маркер {ex: блок}).
function theoryScreens(L) {
  const screens = []; let cur = [], weight = 0;
  const flush = () => { if (cur.length) screens.push(cur); cur = []; weight = 0; };
  const onlyHeader = () => cur.length && cur.every(b => b.t === "header");
  L.blocks.forEach((b, k) => {
    if (b.t === "exercise" || STEP_BLOCKS.has(b.t)) { flush(); screens.push({ ex: b, k }); return; }
    const w = visLen(b);
    if (b.join && cur.length) { cur.push(b); weight += w; return; }   // «join: true» в уроке сайта — тот же экран
    // Короткое вступление («Прочитайте диалог вслух…») остаётся на одном экране с диалогом.
    const lead = ["dialogue", "reading"].includes(b.t) && weight < 400;
    // Вопрос в одну строку («Посмотрите на два разговора. Чем они отличаются?») не отрывается от диалога даже длинного.
    const tiny = lead && cur.length === 1 && cur[0].t === "text" && String(cur[0].html || "").replace(/<[^>]+>/g, "").length < 120;
    const own = ["header", "rule", "note", "table", "conjugation", "dialogue", "reading", "examples", "compare", "mission"].includes(b.t);
    if (!onlyHeader() && !tiny && ((own && !lead) || weight + w > (b.t === "text" && w < 250 ? 1200 : 450))) flush();
    cur.push(b); weight += w;
    // После диалога — новый экран, если следующий блок не просится на этот же (два коротких разговора рядом).
    if (["dialogue", "reading"].includes(b.t) && !L.blocks[k + 1]?.join) flush();
  });
  flush();
  return screens;
}
// Экраны перестроенного урока (version ≥ 2) задаёт автор по карте слайдов: объяснения, примеры и картинки, которые
// идут подряд между заданиями, — один экран; новый экран — с блока «slide: new» и с миссии. По объёму текста не режем.
function authoredScreens(L) {
  const screens = []; let cur = [];
  const flush = () => { if (cur.length) screens.push(cur); cur = []; };
  L.blocks.forEach((b, k) => {
    if (b.t === "exercise" || STEP_BLOCKS.has(b.t)) { flush(); screens.push({ ex: b, k }); return; }
    if (b.slide === "new" || b.t === "mission") flush();
    cur.push(b);
  });
  flush();
  return screens;
}

/* ================================================================ сценарий урока (уроки сайта с блоками learn…) */
// Урок со сценарием показывает блоки в том порядке, в каком их поставил автор: порция слов → пример →
// задания → ещё слова → диалог → миссия. Урок без learn идёт прежним путём (startLesson ниже).
const STEP_BLOCKS = new Set(["learn", "choose", "write", "match", "sort", "build", "recap", "review", "compose", "chat"]);
const ARTS = new Set(["el", "la", "los", "las", "un", "una", "unos", "unas"]);
// Слова, где знак ударения меняет смысл: без него ответ неверен, а не «почти» (tú «ты» — tu «твой»).
const ACCENT_MEANING = new Set(["sí", "tú", "él", "mí", "té", "sé", "dé", "más", "aún", "qué", "quién", "quiénes", "cuál", "cuáles",
  "cómo", "cuándo", "cuánto", "cuánta", "cuántos", "cuántas", "dónde", "adónde", "está", "estás", "están", "esté", "papá", "mamá"]);
const ACUTE = { á: "a", é: "e", í: "i", ó: "o", ú: "u" };
// Ввод: без регистра, лишних пробелов и знаков препинания; ñ, ü и ударения сохраняются.
// Русская «с» стоит на той же клавише, что латинская «c», и выглядит так же: если раскладку переключили после первой
// буквы, верное «сómo» не совпало бы с «cómo». В испанском ответе (есть хоть одна латинская буква) такие русские
// буквы читаем как латинские; невидимые знаки, которые вставляют клавиатуры телефонов, убираем.
const LOOKALIKE = { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x" };
const latinize = s => {
  const t = s.toLowerCase().replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/g, "");
  return /[a-záéíóúüñ]/.test(t) ? t.replace(/[аеорсух]/g, ch => LOOKALIKE[ch]) : t;
};
const wNorm = s => latinize(String(s ?? "")).normalize("NFC").replace(/[¿¡?!.,;:«»"“”'…()\[\]—–-]/g, " ").replace(/\s+/g, " ").trim();
const wFlat = s => s.replace(/[áéíóú]/g, c => ACUTE[c]);   // только ударения: ñ и ü остаются собой
const wordCore = es => norm(es.replace(/^(?:el\/la|el|la|los|las|un|una)\s+/i, "").replace(/\s*\/.*$/, ""));

// Ссылки задания (их разрешает сборка, espanol/site.py): src — блок-источник урока (диалог, текст, миссия),
// rule — блоки объяснения для «📖 Повторить правило», skill — навыки; li — урок, к которому они относятся.
const refsOf = (x, li, b) => ({ li, src: x.src, free: !!x.free, rule: x.rule || [], skill: x.skill || [], ctx: !!b.ctx && x.src == null && !x.free });
// Ключ задания (повторение навыков, «уже показано», спорные ответы): урок и вопрос; если при общем вопросе
// («Что нужно сделать?», «Запишите слово.») есть звучащая фраза или реплика — и она, иначе разные задания слились бы в одно.
function taskKey(li, it, first, kind = "") {
  const line = it.lines?.length ? it.lines[it.lines.length - 1] : null;
  const ctx = it.say || (line ? line[3] || line[1] : "") || it.img || "";
  const extra = it.q && ctx ? "|" + norm(ctx) : !it.q && kind ? "|" + kind : "";   // диктовка без вопроса ≠ выбор той же фразы
  return `${LESSONS[li]?.id}|${norm(it.q || it.say || first)}${extra}`;
}
function chooseStep(b, it, li) {
  const order = shuffle(it.o.map((_, k) => k));
  return { type: "mc", mode: "choose", title: b.title, q: it.q, html: true, say: it.say, lines: it.lines, cast: it.cast, img: it.img,
           options: order.map(k => it.o[k][0]), plain: order.map(k => it.o[k][1]), correct: order.indexOf(0), explain: it.explain,
           mistakes: it.mistakes || {}, noaudio: it.noaudio, key: taskKey(li, it, it.o[0][1]), ...refsOf(it, li, b) };
}
// Задание на слух не выкидываем, даже если звука нет: страница покажет статус, «Попробовать снова» и
// «Нет возможности слушать» (альтернатива noaudio или задание откладывается до звука).
function writeStep(b, it, li) {
  return { type: "write", title: b.title, accents: b.accents, chars: b.chars, ...it, mistakes: it.mistakes || {},
           key: taskKey(li, it, it.a[0], "w"), ...refsOf(it, li, b) };
}
// Варианты задания итога (vg — группа равноценных заданий): показываем одно, при пересдаче — следующее по кругу.
function pickVariants(items, li) {
  if (!items.some(it => it.vg != null)) return items;
  const n = (P.ctl && P.ctl[LESSONS[li]?.id]?.n) || 0, groups = {};
  items.forEach(it => { if (it.vg != null) (groups[it.vg] = groups[it.vg] || []).push(it); });
  return items.filter(it => it.vg == null || groups[it.vg][n % groups[it.vg].length] === it);
}
function blockSteps(b, li) {
  if (["choose", "write", "build"].includes(b.t)) b = { ...b, items: pickVariants(b.items, li) };
  if (b.t === "choose") return b.items.map(it => chooseStep(b, it, li));
  if (b.t === "write") return b.items.map(it => writeStep(b, it, li));
  if (b.t === "match") return [{ type: "match", title: b.title, pairs: b.pairs, key: `${LESSONS[li]?.id}|${norm(b.pairs[0][0])}`, ...refsOf(b, li, b) }];
  if (b.t === "sort") return [{ type: "sort", title: b.title, groups: b.groups, key: `${LESSONS[li]?.id}|${norm(b.groups[0][0])}`, ...refsOf(b, li, b) }];
  if (b.t === "build") return b.items.map(it => ({ type: "build", title: b.title, es: it.es, ru: it.ru, alt: it.alt, extra: it.extra,
           key: `${LESSONS[li]?.id}|${norm(it.es)}`, ...refsOf(it, li, b) }));
  return [];
}
// Открытые задания (A2+): письмо с проверкой по признакам (compose) и разговор по шагам (chat). В повторение навыков
// они не идут (skillPool берёт только blockSteps): ответ свой у каждого ученика, а разговор без своих ходов не понять.
function composeStep(b, it, li) {
  return { type: "compose", title: b.title, q: it.q, format: it.format, words: it.words, sentences: it.sentences, checks: it.checks || [],
           sample: it.sample, sampleRu: it.sampleRu, simple: it.simple, simpleRu: it.simpleRu, explain: it.explain, key: `${LESSONS[li]?.id}|co|${norm(String(it.q).replace(/<[^>]*>/g, " "))}`, ...refsOf(it, li, b) };
}
function openSteps(b, li, k) {
  if (b.t === "compose") return b.items.map(it => composeStep(b, it, li));
  const id = `${LESSONS[li]?.id}#${b.id || k}`, n = b.items.length;
  const steps = b.items.map((it, t) => {
    const chat = { id, k: t, n, who: b.who, cast: b.cast, title: b.title }, base = { chat, line: it.line, title: b.title, explain: it.explain, ...refsOf(it, li, b) };
    const key = `${id}|${t}`;
    if (it.kind === "build") return { ...base, type: "build", es: it.es, ru: it.ru, task: it.task, alt: it.alt, extra: it.extra, key };
    if (it.kind === "write") return { ...base, type: "write", accents: "soft", chars: it.chars, q: it.task, a: it.a, also: it.also, show: it.show, format: it.format, mistakes: it.mistakes || {}, key };
    if (it.kind === "choose") {
      const order = shuffle(it.o.map((_, j) => j));
      return { ...base, type: "mc", mode: "choose", q: it.task, html: true, options: order.map(j => it.o[j][0]), plain: order.map(j => it.o[j][1]),
               correct: order.indexOf(0), mistakes: it.mistakes || {}, key };
    }
    return { ...base, type: "compose", q: it.task, format: it.format, words: it.words, sentences: it.sentences, checks: it.checks || [], sample: it.sample, sampleRu: it.sampleRu, key };
  });
  steps.push({ type: "chatlog", chat: { id, k: n, n, who: b.who, cast: b.cast, title: b.title }, end: b.end || [], li });
  return steps;
}
// Лента разговора: реплики собеседника и ответы ученика (свой верный ответ или образец), по ходам.
const chatVoice = st => st.chat?.cast?.[st.chat.who] || {};
function chatRecord(st, s) {
  const own = s.result === "good";
  let me = st.type === "build" ? st.es : st.type === "mc" ? st.plain[st.correct]
    : st.type === "write" ? (own && s.match ? s.match : st.a[0])
    : own ? String(s.value || "").trim() : st.sample;
  ((S.chats ||= {})[st.chat.id] ||= [])[st.chat.k] = { line: st.line, me, model: !own };
}
function convHTML(st, all = false) {
  if (!st.chat) return "";
  const c = chatVoice(st), log = S.chats?.[st.chat.id] || [];
  const partner = ([who, es, ru, sp], tr) => {
    const play = canSay(sp, c.v) ? `<button class="play lplay" data-say="${esc(sp)}" data-voice="${esc(c.v || "")}" aria-label="Послушать реплику">▶</button>` : "";
    return `<div class="msg t0">${avaHTML(c.a)}<span class="who">${esc(who)}</span><div class="bubble"><span class="es">${es}</span>${play}${tr && ru ? `<span class="tr">${ru}</span>` : ""}</div></div>`;
  };
  const mine = t => `<div class="msg t1 r"><span class="ava" aria-hidden="true">${AVA_ICON}</span><span class="who">Вы</span><div class="bubble"><span class="es">${esc(t)}</span></div></div>`;
  const turn = k => { const r = log[k]; return r ? partner(r.line, all) + mine(r.me) : ""; };
  if (all) return `<div class="mini-dlg conv all">${[...Array(st.chat.n).keys()].map(turn).join("")}${(st.end || []).map(l => partner(l, true)).join("")}</div>`;
  // Перед заданием — только предыдущий обмен репликами и новая реплика собеседника: начало разговора свёрнуто,
  // чтобы поле ответа оставалось на экране.
  const k = st.chat.k, early = [...Array(Math.max(0, k - 1)).keys()].map(turn).join("");
  return `<div class="mini-dlg conv">${early ? `<details class="convmore"><summary>Начало разговора</summary><div class="mini-dlg">${early}</div></details>` : ""}${k ? turn(k - 1) : ""}${partner(st.line, !!S.state?.result)}</div>`;
}
// Письмо: условия автора (длина, число предложений, признаки) по тексту без регистра, знаков и ударений.
// «Неверно» не бывает: либо все условия выполнены, либо видно, чего не хватает, а после второй попытки — образец.
// Списки равнозначных выражений (content/site/meanings.yaml) в правиле записаны именем: {motivo}.
const MEANINGS = COURSE.meanings || {};
const reMeanings = re => re.replace(/\{([a-z_]+)\}/g, (m, name) => MEANINGS[name] ? `(?:${reMeanings(MEANINGS[name])})` : m);
const coFlat = t => ` ${wFlat(wNorm(t))} `;
function composeChecks(st, text) {
  const flat = coFlat(text), has = p => flat.includes(coFlat(p)), n = flat.trim() ? flat.trim().split(" ").length : 0, out = [];
  if (st.words) out.push({ label: `${st.words[0]}–${st.words[1]} ${plural(st.words[1], "слово", "слова", "слов")} (сейчас ${n})`, ok: n >= st.words[0] && n <= st.words[1] });
  if (st.sentences) out.push({ label: `не меньше ${st.sentences} ${plural(st.sentences, "предложения", "предложений", "предложений")}`,
                               ok: String(text).split(/[.!?…]+/).filter(x => x.trim()).length >= st.sentences });
  for (const c of st.checks) {
    let ok = true;
    if (!(c.if && !c.if.some(has))) {
      if (c.any) ok = ok && c.any.some(has);
      if (c.all) ok = ok && c.all.every(has);
      if (c.starts) ok = ok && c.starts.some(p => flat.startsWith(coFlat(p)));
      if (c.re) { try { ok = ok && new RegExp(reMeanings(c.re), "u").test(flat.trim()); } catch (e) { ok = false; } }
    }
    // ask — засчитывается любой вопрос: его видно по знаку «?».
    out.push({ label: c.label, ok: ok || !!(c.ask && String(text).includes("?")) });
  }
  return out;
}
// Слова, которых нет в курсе: не ошибка, а повод проверить написание (имена и числа не в счёт).
function composeUnknown(text) {
  const out = [];
  String(text).replace(/(^|[.!?¿¡…]\s*)?([\p{L}]+)/gu, (m, start, w) => {
    const low = w.toLowerCase();
    if (start === undefined && w[0] !== low[0]) return m;   // имя собственное в середине фразы
    if (!FORMS[low] && !FORMS[wFlat(low)] && !COMMON_ES.has(low) && w.length > 1 && !out.includes(low)) out.push(low);
    return m;
  });
  return out.slice(0, 6);
}
const COMMON_ES = new Set("a al con de del e el en la las lo los o u un una unos unas y que por para pero mi mis tu tus su sus me te se nos os le les es no sí si".split(" "));
function composeCheck() {
  const st = S.steps[S.at], s = S.state;
  if (s.result || !wNorm(s.value)) return;
  s.tries = (s.tries || 0) + 1;
  s.fb = composeChecks(st, s.value); s.passed = s.fb.every(c => c.ok);
  if (s.passed) return answer(s.tries === 1, st, { solved: true, requeue: false });
  if (s.tries < 2) { s.flash = true; render(); sfx("almost"); const f = $("#coans"); if (f && !matchMedia("(pointer: coarse)").matches) f.focus({ preventScroll: true }); return; }
  answer(false, st, { solved: true, helped: true, requeue: false });
}
function composeGive() {
  const st = S.steps[S.at], s = S.state;
  if (s.result) return;
  s.fb = wNorm(s.value) ? composeChecks(st, s.value) : null; s.passed = false;
  answer(false, st, { revealed: true, requeue: false });
}
// Абзацы письма — переносы строк; запись образца ищем по тексту без них.
const sampleHTML = (label, es, ru, note = "") => { const said = es.replace(/\s+/g, " "); return `<div class="cosample"><span class="lbl">${label}</span><div class="row2"><span class="es">${esc(es)}</span>${canSay(said) ? playBtn(said) : ""}</div>${ru ? `<span class="tr">${ru}</span>` : ""}${note}</div>`; };
function composeHTML(st) {
  const s = S.state, done = !!s.result, chars = ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"];
  const list = s.fb ? `<ul class="cocheck" role="status">${s.fb.map(c => `<li class="${c.ok ? "ok" : "no"}">${c.ok ? "✓" : "○"} ${c.label}</li>`).join("")}</ul>` : "";
  const unk = done && wNorm(s.value) ? composeUnknown(s.value) : [];
  return `<div class="wbox"><small class="muted">Сначала скажите ответ вслух. Проверка учитывает отдельные признаки текста, а не всю грамматику.</small><textarea class="field cofield ${done ? (s.passed ? "right" : "") : s.flash ? "almost" : ""}" id="coans" rows="${st.words?.[0] >= 60 ? 10 : 4}" ${done ? "disabled" : ""}
      autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false" lang="es" placeholder="Ваш ответ" aria-label="Ваш ответ на испанском">${esc(s.value || "")}</textarea>
    ${done ? "" : `<div class="chars" role="group" aria-label="Испанские буквы и знаки">${chars.map(c => `<button type="button" data-wchar="${c}" aria-label="Вставить ${c}">${c}</button>`).join("")}</div>`}
    ${!done && st.format ? `<details class="compose-hint"><summary>Подсказка</summary><div>${esc(st.format)}</div></details>` : ""}
    ${s.fb && !done ? `<div class="wwhy" role="status">Почти готово. Дополните текст: не хватает отмеченного ○.</div>` : ""}${list}
    ${unk.length ? `<p class="counk">Этих слов нет в курсе — проверьте, что они написаны верно: <b>${unk.map(esc).join(", ")}</b></p>` : ""}
    ${done && st.simple ? sampleHTML("Образец попроще", st.simple, st.simpleRu) : ""}
    ${done ? sampleHTML(st.simple ? "Образец посильнее" : "Образец", st.sample, st.sampleRu,
      '<span class="muted">Ваш вариант может быть другим: сравните, какие слова и конструкции совпали.</span>') : ""}</div>`;
}
// Задание к источнику (диалогу, тексту, миссии своего урока): без него не ответить, поэтому оно не уходит
// ни в конец урока, ни в повторение. У ещё не перестроенных уроков — прежняя метка ctx.
const isCtx = st => st.src != null || !!st.ctx;
const isListen = st => !!st.say && ["mc", "write"].includes(st.type) || st.type === "mf";
// Тексты заданий, которые урок уже спросил: слово, которое в них есть, второй раз в конце урока не задаём.
function askedTexts(steps) {
  const out = new Set(), add = t => { const k = norm(String(t ?? "").replace(/<[^>]*>/g, " ")); if (k) out.add(k); };
  for (const st of steps) {
    if (st.type === "mc" && st.plain) { add(st.plain[st.correct]); add(st.q); (st.lines || []).forEach(l => add(l[3])); }
    if (st.type === "write") { (st.a || []).forEach(add); add(st.q); }
    if (st.type === "match") st.pairs.forEach(p => { add(p[0]); add(p[1]); });
    if (st.type === "sort") st.groups.forEach(g => g[1].forEach(x => add(x[0])));
    if (st.type === "build") add(st.es);
  }
  return out;
}
/* ================================================================ повторение конструкций (навыки) */
// Навык — устойчивая конструкция («un / una», «hay», «tú / usted»): тег skill у заданий, реестр — COURSE.skills
// (content/site/skills.yaml). Навыки повторяются в уроках (P.skills[тег]):
// s — ступень, due — день следующего повтора, ok / err — ответы с первой попытки и ошибки, n — занятий, seen — недавние задания.
const SKILLS = COURSE.skills || {};
const SKILL_INTERVALS = [1, 3, 7, 14, 30, 60];
const skillLesson = tag => LESSONS.findIndex(L => L.id === SKILLS[tag]?.lesson);
// Самостоятельные задания пройденных уроков с навыками (без источника): из них собирается повторение.
function skillPool(upto = LESSONS.length) {
  const out = [];
  for (let k = 0; k < upto; k++) {
    const L = LESSONS[k];
    if (!L.scripted || !P.done[L.id]) continue;
    L.blocks.forEach(b => {
      const made = ["choose", "write", "match", "sort", "build"].includes(b.t) ? blockSteps(b, k) : [];
      made.forEach(st => { if (!isCtx(st) && !st.mission) st.skill.forEach(tag => SKILLS[tag] && out.push({ tag, li: k, key: st.key, step: st, bank: !!b.bank })); });
    });
  }
  return out;
}
const skillDue = tag => { const r = P.skills[tag]; return !r || r.due <= dayNum(); };
// Недавно показанные задания навыка помним коротким хешем ключа (запись прогресса компактнее); прежние записи — полным ключом.
const keyHash = k => { let h = 0; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
const wasSeen = (seen, key) => seen.includes(keyHash(key)) || seen.includes(key);
// Задания для повторения: навыки, которым пора, — не больше perTag на навык; недавно показанные — в последнюю очередь.
function pickSkillSteps(tags, n, perTag = 2, upto = LESSONS.length) {
  const pool = skillPool(upto), out = [], used = new Set();
  for (let round = 0; round < perTag && out.length < n; round++) {
    for (const tag of tags) {
      if (out.length >= n) break;
      const seen = P.skills[tag]?.seen || [];
      // Сначала не показанные недавно, среди них — задания банка повторения (новые примеры, а не задания урока).
      const cand = shuffle(pool.filter(x => x.tag === tag && !used.has(x.key))).sort((a, b) => wasSeen(seen, a.key) - wasSeen(seen, b.key) || b.bank - a.bank);
      if (!cand.length) continue;
      used.add(cand[0].key);
      const fresh = cand[0].step.type === "mc" ? { ...cand[0].step, ...reshuffle(cand[0].step) } : { ...cand[0].step };
      out.push({ ...fresh, review: true, reviewTag: tag });
    }
  }
  return out;
}
function reshuffle(st) {
  const order = shuffle(st.options.map((_, k) => k));
  return { options: order.map(k => st.options[k]), plain: st.plain && order.map(k => st.plain[k]), correct: order.indexOf(st.correct) };
}
// Блок review в уроке: запланированное автором повторение навыков прошлых уроков (только самостоятельные задания).
function reviewSteps(i, b) {
  const tags = b.skills.filter(tag => SKILLS[tag] && skillLesson(tag) >= 0 && skillLesson(tag) < i && skillDue(tag));
  return pickSkillSteps(tags, b.n, 1, i).map(st => ({ ...st, title: b.title || st.title }));
}
// После занятия: одно обновление на навык — по доле баллов его заданий (первые попытки, без повторов).
const OUTCOME_SCORE = { first: 1, fixed: 0.5, partial: 0.5, helped: 0.25, revealed: 0, bad: 0 };
function updateSkills(outcomes) {
  const by = {};
  for (const o of outcomes) for (const tag of o.skill || []) if (SKILLS[tag]) (by[tag] = by[tag] || []).push(o);
  const today = dayNum();
  for (const [tag, list] of Object.entries(by)) {
    const r = P.skills[tag] || { s: 0, due: today, ok: 0, err: 0, n: 0, seen: [] };
    const share = list.reduce((a, o) => a + OUTCOME_SCORE[o.outcome], 0) / list.length;
    r.ok += list.filter(o => o.outcome === "first").length;
    r.err += list.filter(o => o.outcome === "bad" || o.outcome === "revealed").length;
    let gap;
    if (share >= 0.8) { gap = SKILL_INTERVALS[Math.min(r.s, SKILL_INTERVALS.length - 1)]; r.s = Math.min(r.s + 1, SKILL_INTERVALS.length); }
    else if (share >= 0.5) gap = Math.max(1, Math.round(SKILL_INTERVALS[Math.min(r.s, SKILL_INTERVALS.length - 1)] / 2));
    else { r.s = Math.max(0, r.s - 1); gap = 1; }
    if (r.err / Math.max(1, r.ok + r.err) > 0.4) gap = Math.min(gap, 7);   // трудный навык — не реже раза в неделю
    r.due = today + gap; r.n++; r.last = dayStr();
    r.seen = [...new Set([...list.map(o => o.key).filter(Boolean).map(keyHash), ...(r.seen || [])])].slice(0, 6);
    P.skills[tag] = r;
  }
}
// Верный вариант не стоит на одной и той же позиции три вопроса подряд.
function balance(steps) {
  let last = -1, run = 0;
  for (const st of steps) {
    if (st.type !== "mc") continue;
    if (st.correct === last && run >= 2 && st.options.length > 1) {
      const n = st.options.length, rot = a => a && a.map((_, k) => a[(k + 1) % n]);
      st.options = rot(st.options); st.plain = rot(st.plain); st.correct = (st.correct - 1 + n) % n;
    }
    run = st.correct === last ? run + 1 : 1; last = st.correct;
  }
  return steps;
}
// Вопросы на слова урока, которых не коснулись задания, и «Мастер фраз»: в перестроенном уроке — блок recap
// там, где его поставил автор; в ещё не перестроенном — в конце урока, как раньше.
function wordChecks(i, asked) {
  const L = LESSONS[i], pool = knownPool(i), out = [];
  const covered = w => { const core = wordCore(w.es); return !!core && [...asked].some(t => ` ${t} `.includes(` ${core} `)); };
  L.words.filter(w => w.srs && !covered(w)).forEach((w, k) => { const q = wordQuestion(w, pool, k % 2 ? "prod" : "rec"); if (q) out.push({ ...q, li: i }); });
  return out;
}
const quizSteps = (L, i) => L.quiz.map(q => {
  const order = q.shuffle ? shuffle(q.options.map((_, k) => k)) : q.options.map((_, k) => k);
  return { type: "mc", mode: "quiz", q: q.q, options: order.map(k => q.options[k]), correct: order.indexOf(q.correct), explain: q.explain,
           li: i, src: q.src, free: !!q.free, rule: q.rule || [], skill: q.skill || [], key: `${L.id}|${norm(q.q)}` };
});
function scriptPractice(i, steps) {
  const L = LESSONS[i], asked = askedTexts(steps), out = wordChecks(i, asked);
  const phrase = shuffle(L.sentences.filter(([es]) => !asked.has(norm(es))))[0];
  if (phrase && canSay(phrase[0])) out.push({ type: "mf", es: phrase[0], ru: phrase[1], li: i });
  return shuffle(out).concat(quizSteps(L, i));
}
function recapSteps(i, b, asked) {
  const L = LESSONS[i], out = b.words ? wordChecks(i, asked) : [];
  if (b.phrase) {
    const ru = L.sentences.find(([es]) => es === b.phrase)?.[1] || "";
    out.push({ type: "mf", es: b.phrase, ru, li: i, title: b.title });
  }
  return out;
}
// Автосохранение шага внутри длинного урока: при закрытии вкладки ученик продолжает с того же места.
const LESSON_DRAFT_KEY = `${KEY}.lesson`;
function saveLessonDraft() {
  if (!S || S.kind !== "lesson" || S.check === "control" || S.at <= 0 || S.at >= S.steps.length) return;
  const L = LESSONS[S.li];
  if (!L) return;
  try {
    localStorage.setItem(LESSON_DRAFT_KEY, JSON.stringify({
      id: L.id, v: L.version || 1, n: S.steps.length, at: S.at,
      graded: S.graded,
      noAudio: S.noAudio, noAudioUsed: S.noAudioUsed, outcomes: S.outcomes,
    }));
  } catch (e) {}
}
function loadLessonDraft(L) {
  if (!L) return null;
  try {
    const d = JSON.parse(localStorage.getItem(LESSON_DRAFT_KEY) || "null");
    if (d && d.id === L.id && d.v === (L.version || 1) && Number.isInteger(d.at) && d.at > 0) return d;
  } catch (e) {}
  return null;
}
function clearLessonDraft() {
  try { localStorage.removeItem(LESSON_DRAFT_KEY); } catch (e) {}
}
function applyLessonDraft(L, opts) {
  if (opts?.fresh || S.check === "control") return;
  const d = loadLessonDraft(L);
  if (!d) return;
  if (d.n !== S.steps.length) {
    // Незаконченный урок старой версии продолжится по исходному сценарию.
    const original = [S.steps.filter(st=>!st.more), S.steps.filter(st=>!st.practice)].find(x=>x.length===d.n);
    if (!original) return;
    S.steps = original;
  }
  if (d.at >= S.steps.length) return;
  S.at = d.at;
  S.graded = d.graded || 0;
  S.noAudio = !!d.noAudio;
  S.noAudioUsed = d.noAudioUsed || 0;
  S.outcomes = Array.isArray(d.outcomes) ? d.outcomes : [];
  for (let k = 0; k < S.at; k++) S.seen.add(S.steps[k]);
  S.resumed = true;
}
// Новое занятие: счётчики результата. outcomes — исходы первых попыток (для итога, контроля и навыков).
function newSession(props) {
  return { at: 0, graded: 0, seen: new Set(), state: null, outcomes: [], deferred: 0, noAudioUsed: 0, noAudio: false, ...props };
}
// Урок со сценарием открывается сразу полезным шагом: без титульного слайда и без случайных «Вспомним».
// Уровень, тема, название и цель — в шапке плеера. Повторение прошлого — только блоком review, где его поставил автор.
// Мини-циклы привязаны к карточкам. Номера уроков и ссылки на авторские блоки не меняются.
// С B2 задания по-испански (решение автора), перевод слова остаётся.
const PRACTICE_RU = {pairs:"Найдите пары по памяти", gap:"Вставьте выражение из карточки", build:"Соберите выражение", hear:"Запишите на слух",
  recall:"Напишите по-испански", recallArticle:"Напишите по-испански с артиклем", ask:"{}", article:"", format:"По-испански", fill:"Заполните пропуск"};
const PRACTICE_ES = {pairs:"Relaciona de memoria", gap:"Completa con la palabra de la tarjeta", build:"Ordena la expresión", hear:"Escucha y escribe",
  recall:"Escribe de memoria", recallArticle:"Escribe de memoria", ask:"¿Cómo se dice «{}»?", article:" (con el o la)", format:"en español", fill:"Completa la frase"};
// До B2 испанские заголовки приходят по расписанию (content/site/commands.yaml): [[с какой темы, {задание: заголовок}], …].
const CARD_TEXTS = COURSE.cardTexts || [];
const practiceTexts = li => ["B2","C1"].includes(levelOf(li)) ? PRACTICE_ES
  : {...PRACTICE_RU, ...CARD_TEXTS.findLast(([unit]) => unit <= LESSONS[li]?.unit)?.[1]};
// Мелкий перевод рядом с новой командой («Escucha <small>послушайте</small>») — подсказка, а не сам заголовок.
const bareTitle = title => (title || "").replace(/ <small class="cmd">.*?<\/small>/g, "");
// Артикль в пропуск не пишем: он стоит в фразе (решение автора), «La ___ es grande», а не «___ es grande».
const GAP_ARTICLE = /^(?:el|la|los|las|un|una|unos|unas) (?=\S)/i;
// Карточка-фраза в сборке: из её других верных переводов берём те, что складываются из тех же плиток
// («mañana será martes» — «será martes mañana») или обходятся без местоимения-подлежащего («¿Cómo está (usted)?»).
const SUBJECTS = new Set("yo tú él ella usted nosotros nosotras vosotros vosotras ellos ellas ustedes".split(" "));
function cardOrders(w) {
  const own = buildWords(w.es).map(tileKey);
  return (w.also || []).filter(x => {
    const rest = [...own], words = buildWords(x).map(tileKey);
    return words.length > 1 && words.every(t => rest.includes(t) && rest.splice(rest.indexOf(t), 1)) && rest.every(t => SUBJECTS.has(t));
  }).map(x => /^[¿¡]*\p{Lu}/u.test(w.es) ? x.replace(/\p{L}/u, c => c.toUpperCase()) : x);
}
function practicePrompt(w, variant, li, recall = false) {   // recall — только «Напишите по-испански»
  const T = practiceTexts(li);
  const example = w.ex?.[0], simple = /^[¡¿a-záéíóúüñ ,.?!…]+$/iu.test(w.es) && !/[.…]/.test(w.es);
  const info = {li, targets:[w.es], practice:true, key:"palabra|" + w.es, free:true, rule:[]};
  const explain = esc(w.es) + " — " + esc(w.ru) + (example ? "<br>" + esc(example[0]) + " — " + esc(example[1]) : "");
  const input = (q, a, title, more={}) => ({...info, type:"write", q, a:[a], show:a, title, chars:true,
    format:T.format, explain, mistakes:{}, ...more});
  // Другие верные переводы карточки (content/site/synonyms.yaml): в примере — только те, что подходят к фразе.
  const also = w.also || [], fit = (w.fit || []).map(k => also[k]);
  // Реальный пример карточки. Не подставляем сюда изменённую словоформу.
  // «В Мексике официанта называют mesero»: перевод сам называет ответ — такой пропуск не строим.
  const given = example && lettersOf(example[1]).includes(lettersOf(w.es.replace(GAP_ARTICLE, "")) || "—");
  if (simple && example && variant % 3 !== 1 && !recall && !given) {
    const text = example[0], at = text.toLowerCase().indexOf(w.es.toLowerCase());
    const end = at + w.es.length, lead = w.es.match(GAP_ARTICLE)?.[0].length || 0;   // артикль остаётся в фразе
    if (at >= 0 && !/\p{L}/u.test(text[at-1] || "") && !/\p{L}/u.test(text[end] || "") && text.length > w.es.length+3) {
      const gap = text.slice(0,at+lead) + "___" + text.slice(end);
      return input(esc(gap) + "<br><small>" + esc(example[1]) + "</small>", w.es.slice(lead),
        T.gap + " · " + esc(w.ru), {bare:true, also:fit.map(x => lead ? x.replace(GAP_ARTICLE, "") : x)});   // bare — без заголовка: перевод фразы уже в условии (решение автора)
    }
  }
  if (simple && w.es.split(" ").length >= 3 && variant % 2 && !recall)
    return {...info,type:"build",title:T.build,es:w.es,ru:w.ru,extra:[],alt:cardOrders(w)};
  if (simple) {
    // Перевод уже в условии, поэтому картинка слова (или заглушка) не выдаёт ответ.
    const article = /^(el|la|los|las) /i.test(w.es), title = article ? T.recallArticle : T.recall;
    const prompt = T.ask.replace("{}", () => esc(w.ru)) + (article ? T.article : "");
    if (variant%3===1 && !recall && w.say && wNorm(w.say)===wNorm(w.es))
      return input("",w.es,T.hear,{say:w.say,noaudio:{q:prompt,a:[w.es],also,show:w.es,title,img:w.es}});
    return input(prompt,w.es,title,{img:w.es,also});
  }
  // У пар форм и оборотов с многоточием не требуем печатать служебную запись.
  const pool = knownPool(li).filter(x=>x.li<li || x.es===w.es);
  const q = wordQuestion(w,pool,"prod");
  if (q) return {...q,...info,say:""};
  return input("Первая часть выражения: "+esc(w.ru), w.say.split(/[, ]/)[0], "Напишите первое слово");
}

function smallPortions(steps, i) {
  const L = LESSONS[i];
  if (L.check || !L.words.length) return steps;
  const base = portionSteps(steps, i, []);
  const more = moreRecall(base, i);
  return more.length ? portionSteps(steps, i, more) : base;
}
// До двух слов урока, которые иначе встретились бы только в парах: просим вписать их по переводу.
// Сначала предметы и действия. Пропускаем пары форм, длинные обороты и слова, у перевода которых есть другой ответ.
const MORE_RECALL = 2;
function moreRecall(steps, i) {
  const asked = new Set(steps.flatMap(st => st.practice ? (st.type === "match" ? [] : st.targets)
    : st.type === "write" ? st.a || [] : st.type === "build" ? [st.es] : []).map(wNorm));
  const meanings = new Map();
  for (const w of WORDS.values()) if (w.li <= i) meanings.set(w.ru, (meanings.get(w.ru) || 0) + 1);
  const rank = w => ["noun", "verb"].includes(w.pos) ? 0 : w.pos === "adj" ? 1 : 2;
  return steps.filter(st => st.type === "word").map(st => WORDS.get(st.word.es) || st.word)
    .filter(w => w.srs && !asked.has(wNorm(w.es)) && (meanings.get(w.ru) || 0) < 2
      && /^[¡¿a-záéíóúüñ ,?!]+$/iu.test(w.es) && w.es.split(" ").length <= 4)
    .sort((a, b) => rank(a) - rank(b)).slice(0, MORE_RECALL);
}
function portionSteps(steps, i, more) {
  const out=[], later=[], shown=new Set();
  const waiting=more.slice();
  const moreStep=w=>({...practicePrompt(w,0,i,true),more:true});
  let group=0;
  for(let k=0;k<steps.length;){
    if(steps[k].type!=="word"){out.push(steps[k++]);continue;}
    let end=k;
    while(steps[end]?.type==="word") end++;
    while(k<end){
      const n=end-k===4 ? 2 : Math.min(3,end-k);
      const cards=steps.slice(k,k+n), pack=cards.map(st=>st.word);
      cards.forEach((st,j)=>out.push({...st,portion:group+1,within:j+1,portionSize:n}));
      k+=n;
      const targets=pack.map(w=>w.es);
      // Сначала короткое узнавание. Для пары добавляем знакомое слово, чтобы не угадывать по позиции.
      const trio=pack.slice();
      for(const old of out.slice(0,-n).reverse()){
        if(trio.length>=3) break;
        if(old.type==="word"&&!trio.some(w=>w.ru===old.word.ru||w.es===old.word.es))trio.push(old.word);
      }
      if(n>1 && new Set(trio.map(w=>w.ru)).size===trio.length) {
        out.push({type:"match",li:i,practice:true,targets,title:practiceTexts(i).pairs,free:true,rule:[],
          pairs:trio.map(w=>[w.es,w.ru,w.say,""])});
      } else {
        pack.forEach((w,j)=>out.push(practicePrompt(w,group+j,i)));
      }
      // Возвращаемся к прошлой порции после новой. Последнюю проверяем после авторской практики.
      if(later.length)out.push(later.shift());
      const old=waiting.findIndex(w=>shown.has(w.es));
      if(old>=0)out.push(moreStep(waiting.splice(old,1)[0]));
      targets.forEach(es=>shown.add(es));
      if(n>1)later.push(practicePrompt(pack[(i+group)%n],i+group,i));
      group++;
    }
  }
  later.push(...waiting.map(moreStep));
  if(later.length){
    // Сохраняем финальную миссию и не прерываем диалог между репликами.
    const last = out.findLastIndex(s=>s.type==="word"||s.practice);
    const stop = out.findIndex((s,k)=>k>last && (s.chat || s.src!=null || s.blocks?.some(b=>["dialogue","reading","mission"].includes(b.t))));
    const at = Math.min(last+4, stop<0 ? out.length-1 : stop);
    out.splice(Math.max(last+1,at),0,...later);
  }
  return out;
}

// Явная связь с карточкой или точный самостоятельный ответ. Не начисляем балл за все слова условия.
function practiceTargets(st) {
  if(st.targets)return st.targets;
  if(st.word?.srs)return [st.word.es];
  const candidates = st.type==="match" ? st.pairs.map(p=>p[2]||p[0])
    : st.type==="write" ? [st.a[0]] : st.type==="build" ? [st.es]
    : st.type==="mc" ? [st.plain?.[st.correct]] : [];
  return candidates.filter(es=>es && WORDS.get(es)?.srs && (P.words[es] || WORDS.get(es).li===S.li));
}
// Короткая тренировка после затруднений. Она не пересдаёт урок и не меняет его оценку.
function extraPractice(i, outcomes) {
  const L = LESSONS[i];
  const missed = outcomes.filter(o => o.outcome !== "first");
  const tags = new Set(missed.flatMap(o => o.skill || []));
  const words = new Set(missed.flatMap(o => o.targets || []));
  const bank = L.blocks.filter(b => b.bank && ["choose","write","match","build","sort"].includes(b.t))
    .flatMap(b => blockSteps(b,i)).filter(st => !isCtx(st) && !st.mission && !outcomes.some(o => o.key === st.key));
  const bySkill = st => st.skill?.some(tag => tags.has(tag)) ? 1 : 0;
  const steps = shuffle(bank).sort((a,b) => bySkill(b)-bySkill(a)).slice(0,2);
  const cards = shuffle(L.words.filter(w => w.srs)).sort((a,b) => Number(words.has(b.es))-Number(words.has(a.es)));
  for (const w of cards) {
    if (steps.length === 2) break;
    steps.push(practicePrompt(w, steps.length ? 1 : 2, i));
  }
  return steps;
}
function startExtraPractice() {
  if (S?.kind !== "result" || !S.extra?.length) return;
  S = newSession({kind:"review",pool:knownPool(S.li),steps:balance(S.extra),noAudio:!!S.noaudio});
  render(); enterStep();
}

function startScript(i, opts) {
  const L = LESSONS[i], pool = knownPool(i), authored = (L.version || 1) >= 2;
  const screens = authored ? authoredScreens(L) : theoryScreens(L);
  const steps = [];
  // Слова без порции (из вводного урока сайта) — в начале, как раньше.
  const placed = new Set(L.blocks.filter(b => b.t === "learn").flatMap(b => b.words));
  L.words.filter(w => !placed.has(w.es)).forEach(w => steps.push({ type: "word", word: w }));
  // Слова, которые спрашивают задания урока: recap проверяет только остальные.
  const asked = askedTexts(L.blocks.flatMap(b => !b.bank && ["choose", "write", "match", "sort", "build"].includes(b.t) ? blockSteps(b, i) : []).concat(quizSteps(L, i)));
  let mission = "";
  for (const sc of screens) {
    if (Array.isArray(sc)) {
      steps.push({ type: "theory", blocks: sc });
      const m = sc.find(b => b.t === "mission");
      if (m) mission = m.title || "Миссия";
      continue;
    }
    const b = sc.ex;
    if (b.bank) continue;   // банк заданий используется в блоках review других уроков
    if (b.t === "learn") { b.words.forEach(es => { const w = L.words.find(x => x.es === es); if (w) steps.push({ type: "word", word: w }); }); continue; }
    if (b.t === "recap") { steps.push(...recapSteps(i, b, asked)); continue; }
    if (b.t === "review") { steps.push(...reviewSteps(i, b)); continue; }
    const made = b.t === "exercise" ? exerciseSteps(L, pool, b).slice(0, 6) : ["compose", "chat"].includes(b.t) ? openSteps(b, i, sc.k) : blockSteps(b, i);
    made.forEach(st => { if (mission) st.mission = mission; });
    steps.push(...made);
  }
  steps.push(...(authored ? quizSteps(L, i) : scriptPractice(i, steps)));
  S = newSession({ kind: "lesson", li: i, pool, steps: balance(smallPortions(steps, i)), check: L.check || "" });
  applyLessonDraft(L, opts);
  render(); enterStep();
}

// Ввод ответа: точное совпадение — верно; без значка ударения — «почти» (засчитывается), кроме слов,
// где ударение меняет смысл, и заданий на само ударение (accents: strict). ñ ≠ n всегда.
function accentChangesMeaning(answer, typed) {
  const a = wNorm(answer).split(" "), t = wNorm(typed).split(" ");
  return a.some((w, k) => w !== t[k] && wFlat(w) === wFlat(t[k] || "") && (ACCENT_MEANING.has(w) || ACCENT_MEANING.has(t[k])));
}
// Почему ответ неверен. Сначала — авторская карта ожидаемых ошибок (mistakes: «el cafe por favor» → пояснение),
// потом разбор по ближайшему допустимому ответу: ударение, ñ, артикль (с ударением вместе), та же основа в другой
// форме (FORMS), порядок слов, опечатка в одну букву, лишнее или недостающее слово. Причину называем, только
// если она определена надёжно; иначе — честное «Пока не так» и подсказка по шагам.
const INDEF = new Set(["un", "una", "unos", "unas"]), DEF = new Set(["el", "la", "los", "las"]);
function lev(a, b) {
  const d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } }
  return d[b.length];
}
const flatW = w => wFlat(w);
// Все принимаемые ответы: образцы автора (a — их показываем и озвучиваем) и ещё верные варианты (also — только сравниваем).
const accepted = st => st.also?.length ? st.a.concat(st.also) : st.a.slice();
function nearestAnswer(st, got) {
  const gw = got.split(" ");
  const cost = x => { const aw = wNorm(x).split(" "); return lev(aw.map(flatW).join(" "), gw.map(flatW).join(" ")) + Math.abs(aw.length - gw.length); };
  return accepted(st).filter(x => !x.includes("{")).sort((x, y) => cost(x) - cost(y))[0];
}
function articleWhy(aw, gw) {
  const want = aw[0], had = gw[0], many = /s$/.test(want);
  if (INDEF.has(want) && DEF.has(had)) return `Здесь нужен неопределённый артикль (${many ? "unos, unas" : "un, una"}), а не ${had}.`;
  if (DEF.has(want) && INDEF.has(had)) return `Здесь нужен определённый артикль (${many ? "los, las" : "el, la"}), а не ${had}.`;
  return "Слово верное, а артикль другой: проверьте род и число слова.";
}
const whyHTML = w => w && typeof w === "object" ? w.html : esc(w || "");
const knownMistake = (st, got) => Object.entries(st.mistakes || {}).find(([k]) => wFlat(wNorm(k)) === wFlat(got))?.[1] || "";
function writeWhy(st, typed) {
  const got = wNorm(typed), gw = got.split(" "), all = accepted(st);
  const known = knownMistake(st, got);
  if (known) return { html: known };
  if (all.some(x => accentChangesMeaning(x, typed) && wFlat(wNorm(x)) === wFlat(got))) return "Здесь знак ударения меняет смысл слова.";
  if (all.some(x => wFlat(wNorm(x)) === wFlat(got))) return "Проверьте знак ударения: где он нужен, а где нет.";
  if (all.some(x => wFlat(wNorm(x)).replace(/ñ/g, "n") === wFlat(got).replace(/ñ/g, "n"))) return "Посмотрите на букву ñ: n и ñ — разные буквы.";
  const best = nearestAnswer(st, got), a = wNorm(best), aw = a.split(" ");
  const same = (x, y) => x.map(flatW).join(" ") === y.map(flatW).join(" ");
  const accentToo = (x, y) => x.join(" ") !== y.join(" ") ? " И проверьте знак ударения." : "";
  if (aw.length === gw.length && ARTS.has(aw[0]) && ARTS.has(gw[0]) && aw[0] !== gw[0] && same(aw.slice(1), gw.slice(1)))
    return articleWhy(aw, gw) + accentToo(aw.slice(1), gw.slice(1));
  if (ARTS.has(aw[0]) && same(aw.slice(1), gw)) return "Нужен артикль: напишите слово вместе с артиклем." + accentToo(aw.slice(1), gw);
  if (ARTS.has(gw[0]) && !ARTS.has(aw[0]) && same(gw.slice(1), aw)) return "Здесь артикль не нужен." + accentToo(gw.slice(1), aw);
  if (/\d/.test(a)) return st.say ? "Пока не так. Послушайте ещё раз." : "Пока не так.";
  if (aw.length === gw.length) {
    const diff = aw.map((w, k) => flatW(w) !== flatW(gw[k]) ? k : -1).filter(k => k >= 0);
    if (diff.length === 1) {
      const k = diff[0], lemma = FORMS[aw[k]], typedLemma = FORMS[gw[k]];
      if (lemma && lemma === typedLemma) {
        const pos = WORDS.get(lemma)?.pos;
        return pos === "verb" ? "Слово верное, но нужна другая форма глагола: посмотрите, кто действует."
          : pos === "adj" ? "Слово верное, но нужна другая форма: проверьте род и число."
          : "Слово верное, но нужна другая форма слова.";
      }
      if (gw[k].length >= 4 && lev(flatW(aw[k]), flatW(gw[k])) === 1) return `Почти: проверьте, как пишется слово «${gw[k]}».`;
    }
    if ([...aw].map(flatW).sort().join(" ") === [...gw].map(flatW).sort().join(" ")) return "Все слова верные. Измените порядок слов.";
  }
  // Число слов называем, только если ни один допустимый ответ не совпадает по длине с ответом ученика.
  const lens = all.map(x => wNorm(x).split(" ").length);
  // …и только если слова ученика есть в верном ответе: иначе он написал другое выражение, а не потерял слово.
  const flat = x => wNorm(x).split(" ").map(flatW), mine = new Set(gw.map(flatW)), theirs = new Set(all.flatMap(flat));
  const related = [...mine].every(w => theirs.has(w)) || all.some(x => flat(x).every(w => mine.has(w)));
  if (related && !lens.includes(gw.length)) {
    if (gw.length < Math.min(...lens)) return "Не хватает слов. Проверьте, все ли части ответа на месте.";
    if (gw.length > Math.max(...lens)) return "В ответе лишние слова. Проверьте, какие можно убрать.";
  }
  if (/^(только пропущенное слово или выражение|(слово|выражение) без артикля)$/.test(st.format)) {
    const initial = wNorm(st.a[0]).match(/[a-záéíóúüñ]/i)?.[0];
    if (initial) return `Для этого пропуска подойдёт ответ на «${initial}». Перечитайте реплику с русской подсказкой.`;
  }
  return "Пока не так.";
}
// Ответ цифрами (answer: number | time | phone | date): сравниваем смысл, а не запись. Время — час по 12-часовому
// циферблату и минуты (3:30 = 03:30 = 3.30 = 15:30 = 330), телефон и число — только цифры (648 20 71 93 = 648207193),
// дата — день и месяц (3.5 = 03/05).
const AS_NORM = {
  number: t => t.replace(/\D/g, ""), phone: t => t.replace(/\D/g, ""),
  time: t => { const d = t.match(/\d+/g) || []; let [h, m] = d.length >= 2 ? d : d[0]?.length >= 3 ? [d[0].slice(0, -2), d[0].slice(-2)] : [d[0], "0"];
               return h === undefined || +m > 59 ? "" : `${+h % 12}:${+m}`; },
  date: t => { const d = t.match(/\d+/g) || []; return d.length >= 2 ? `${+d[0]}.${+d[1]}` : ""; },
};
// Артикль, который стоит в фразе прямо перед пропуском: «¿La ___?» → «la».
const shownArticle = q => String(q || "").replace(/<[^>]*>/g, " ").match(/(?:^|[^\p{L}])(el|la|los|las|un|una|unos|unas)\s+_{2,}/iu)?.[1].toLowerCase() || "";
function writeResult(st, typed) {
  const got = wNorm(typed), all = accepted(st);
  const exact = all.find(x => wNorm(x) === got);
  if (exact) return { ok: true, match: exact };
  const norm = AS_NORM[st.as];
  if (norm && /\d/.test(typed) && norm(typed)) {
    const same = all.find(x => /\d/.test(x) && norm(x) === norm(typed));
    if (same) return { ok: true, match: same };
  }
  if (st.accents !== "strict") {
    const near = all.find(x => wFlat(wNorm(x)) === wFlat(got) && !accentChangesMeaning(x, typed));
    if (near) return { ok: true, almost: true, match: near };
  }
  // Артикль уже стоит в фразе перед пропуском («¿La ___?»), а ученик написал его ещё раз: ответ верный.
  const shown = shownArticle(st.q);
  if (shown && got.startsWith(shown + " ")) {
    const r = writeResult({ ...st, q: "" }, got.slice(shown.length + 1));
    if (r.ok) return { ...r, twice: shown };
  }
  // Та же фраза, записанная иначе (answer_forms.js). Ошибку, которую предусмотрел автор, это не отменяет.
  const loose = knownMistake(st, got) ? null : sameAnswer(st, typed, all);
  if (loose) return loose;
  return { ok: false, why: writeWhy(st, typed) };
}
// Только одно пропущенное слово. Сначала writeResult проверяет все допустимые ответы.
function missingArticle(st, typed) {
  const got = wNorm(typed).split(" ");
  for (const match of accepted(st)) {
    const words = wNorm(match).split(" ");
    if (words.length !== got.length + 1) continue;
    const i = words.findIndex((w, k) => w !== got[k]);
    const article = words[i], nextWord = words[i + 1];
    if (!ARTS.has(article) || !nextWord || !got.slice(i).every((w, k) => w === words[i + k + 1])) continue;
    // Перед глаголом la/los/las могут быть местоимениями («la veo»).
    if (["la", "los", "las"].includes(article) && WORDS.get(FORMS[nextWord])?.pos === "verb"
        && !WORDS.has(article + " " + nextWord) && !WORDS.has(words.slice(i - 1, i + 2).join(" "))) continue;
    return { article, match };
  }
  return null;
}
function writeCheck() {
  const st = S.steps[S.at], s = S.state;
  if (s.result || !wNorm(s.value)) return;
  const r = writeResult(st, s.value);
  s.tries = (s.tries || 0) + 1;
  if (r.ok) { s.almost = !!r.almost; s.match = r.match; s.twice = r.twice || ""; return answer(s.tries === 1, st, { solved: true, requeue: false }); }
  if (S.kind === "placement") {
    const omission = missingArticle(st, s.value);
    if (omission) {
      s.match = omission.match;
      s.why = `Пропущен артикль «${omission.article}».`;
      return answer(false, st, { partial: true, requeue: false });
    }
  }
  s.why = r.why;
  if (S.kind !== "placement" && s.tries < 2) { s.flash = true; render(); sfx(false); focusWrite(); return; }
  answer(false, st);
}
function addReport(st, typed) {
  const L = S.kind === "lesson" ? LESSONS[S.li] : null, a = String(typed || "").trim().slice(0, 200);
  const r = { k: st.key || "", l: L ? L.id : "", q: String(st.q || "").replace(/<[^>]*>/g, "").slice(0, 160), a, m: String(st.a?.[0] || ""), d: dayStr() };
  P.reports = [...(P.reports || []).filter(x => !(x.k === r.k && x.a === r.a)), r].slice(-50);
  save();
}
function writeGive() {
  const st = S.steps[S.at], s = S.state;
  if (s.result) return;
  s.gave = true;
  answer(false, st, { revealed: true });
}
// Подсказка по шагам, не сразу ответ: 1 — сколько слов и букв, 2 — первые буквы слов; дальше — «Показать ответ».
function writeHint() {
  const st = S.steps[S.at], s = S.state;
  if (s.result) return;
  if ((s.helps || 0) >= 2) return writeGive();
  s.helps = (s.helps || 0) + 1;
  render(); focusWrite();
}
function writeHintHTML(st, s) {
  if (!s.helps) return "";
  const words = String(st.a[0]).split(" ");
  const mask = w => w.replace(/[\p{L}\d]/gu, (c, k) => s.helps >= 2 && k === w.search(/[\p{L}\d]/u) ? c : "_");
  return `<div class="whint" role="status">💡 ${s.helps === 1 ? `${words.length} ${plural(words.length, "слово", "слова", "слов")}: ` : ""}<span class="mask">${esc(words.map(mask).join(" "))}</span></div>`;
}
function focusWrite() { const f = $("#wans"); if (f && !matchMedia("(pointer: coarse)").matches) f.focus({ preventScroll: true }); }
function wInsert(ch) {
  const f = $("#wans") || $("#coans");
  if (!f || f.disabled) return;
  const a = f.selectionStart ?? f.value.length, b = f.selectionEnd ?? a;
  f.value = f.value.slice(0, a) + ch + f.value.slice(b);
  f.setSelectionRange(a + ch.length, a + ch.length); f.focus();
  S.state.value = f.value; wSync();
}
function wSync() { const btn = $("[data-primary]"); if (btn && ["write", "compose"].includes(S.steps[S.at]?.type)) btn.disabled = !wNorm(S.state.value); }

// Пары: нажали слева, потом справа (или наоборот). Неверная пара мигает, ошибки считаются.
function matchPick(side, k) {
  const st = S.steps[S.at], s = S.state;
  if (s.result || s.done.includes(k)) return;
  s.bad = null;
  const text = st.pairs[k][side === "l" ? 2 : 3];
  if (!s.sel || s.sel.side === side) { s.sel = { side, k }; if (text) say(text); return render(); }
  const other = s.sel; s.sel = null;
  if (other.k === k) {
    s.done.push(k); if (text) say(text);
    if (s.done.length === st.pairs.length) return answer(s.err === 0, st, { requeue: false, solved: true });
    return render();
  }
  (s.missed ||= []).push(st.pairs[side === "l" ? k : other.k][0]);
  s.err++; s.miss = (s.miss || 0) + 1; s.bad = side === "l" ? { l: k, r: other.k } : { l: other.k, r: k };
  render(); sfx(false);
}
// Группы: одна карточка за раз; нажатие на группу кладёт её туда. После двух ошибок подсвечивается верная группа.
// Звучит карточка, которая сейчас на экране (решение автора), а не та, которую только что разложили.
function saySortItem() {
  const next = S.state?.order?.[S.state.k];
  if (!S.noAudio && next?.[0][1]) say(next[0][1]);
}
function sortPick(g) {
  const st = S.steps[S.at], s = S.state;
  if (s.result) return;
  const [item, want] = s.order[s.k];
  if (g === want) {
    s.placed[g].push(item[0]); s.k++; s.here = 0; s.flash = null; s.hint = null;
    if (s.k >= s.order.length) return answer(s.err === 0, st, { requeue: false, solved: true, helped: s.helps > 0 });
    render();
    return saySortItem();
  }
  s.err++; s.miss++; s.here++; s.flash = g;
  if (s.here >= 2 && s.hint == null) { s.hint = want; s.helps++; }   // после двух промахов группа подсвечена — это подсказка
  render(); sfx(false);
}
// Правая колонка пар не совпадает с левой ни в одной строке, иначе пары видны без чтения
// (случайная перестановка без неподвижных точек — алгоритм Саттоло).
function matchOrder(n) {
  const r = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * i); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
// «📖 Повторить правило» — объяснение, к которому привязано задание (rule: блоки своего урока). Нет привязки —
// нет кнопки: ближайший экран теории может быть совсем о другом. Работает и в повторении (урок задания — st.li).
const ruleOf = st => (st.rule || []).map(k => LESSONS[st.li]?.blocks[k]).filter(b => b && !["dialogue", "reading", "mission"].includes(b.t));
const ruleHTML = st => {
  const blocks = ruleOf(st);
  return blocks.length ? `<details class="why"><summary>📖 Повторить правило</summary><div class="theory">${blocks.map(blockHTML).join("")}</div></details>` : "";
};
// Источник задания (диалог, текст или условие миссии) прямо в задании: «Слушать ещё раз» и «Показать диалог».
// Повторное прослушивание ошибкой не считается. Текст скрытого (слухового) диалога до ответа — только явная
// подсказка (исход helped). Перевод — после ответа. Открытие не сбрасывает ответ (S.state).
const srcOf = st => st.src != null ? LESSONS[st.li]?.blocks[st.src] : null;
function srcPanel(st) {
  const b = srcOf(st);
  if (!b) return "";
  const s = S.state, done = !!s.result;
  const hidden = b.t === "dialogue" && b.hidden && !done && !s.peek && !S.noAudio;
  const what = b.t === "dialogue" ? "диалог" : b.t === "reading" ? "текст" : "условие миссии";
  const audible = !S.noAudio && (b.t === "dialogue" ? b.lines.some(l => canSay(l[3], b.cast?.[l[0]]?.v)) : b.t === "reading" && canSay(b.say));
  // Условие миссии раскрыто, если экран высокий; на низком (меньше 700 px — UX-02) свёрнуто: его только что показал
  // экран миссии, а задание должно помещаться без прокрутки.
  const open = s.srcOpen ?? ((b.t === "mission" && !SHORT?.matches) || WIDE?.matches);
  const body = b.t === "dialogue" ? dialogueHTML({ ...b, hidden }, false)
    : b.t === "reading" ? `<div class="reading"><div class="text">${b.html}</div>${done ? readingTranslationHTML(b.tr) : ""}</div>`
    : `<p>${b.html}</p>`;
  return `<aside class="srcbox" aria-label="Источник задания">
    ${audible ? `<button class="btn ghost sm" data-src-play>▶ Слушать ещё раз</button>` : ""}
    <details class="src${b.t === "reading" && b.html.length > 1400 ? " long" : ""}" data-src${open ? " open" : ""}><summary>${b.t === "mission" ? "🎯" : "📖"} Показать ${what}${b.title ? ` «${b.title}»` : ""}</summary>
      ${hidden ? `<p class="muted">Текст спрятан: сначала послушайте. Открыть его можно как подсказку.</p><button class="btn ghost sm" data-src-peek>Показать текст (подсказка)</button>` : ""}
      ${body}
      ${done && b.t === "dialogue" ? `<button class="btn ghost sm" data-src-tr aria-pressed="false">Перевод</button>` : ""}
    </details></aside>`;
}
// Тот же порог, что у вида «Карточка» в styles/lesson_stage.css: рядом с вопросом источник стоит только там.
const WIDE = matchMedia?.("(min-width: 1000px)"), SHORT = matchMedia?.("(max-height: 699px)");

/* ================================================================ звук в заданиях на слух */
// Задание на слух нельзя засчитать, если его нельзя послушать. Нет записи и испанского голоса, запись не загрузилась
// или браузер не дал включить звук — понятный статус, «Попробовать снова» и «Нет возможности слушать»: явная
// альтернатива автора (noaudio) или задание откладывается до звука и не оценивается. Урок, пройденный так, — «без звука».
const listenText = st => st.type === "mf" ? st.es : st.say;
const audioOK = st => S.noAudio || st.noaudioUsed || (canSay(listenText(st)) && !["fail", "none"].includes(S.state?.audio));
function listenHTML(text) {
  const st = S.steps[S.at], s = S.state || {};
  if (!audioOK(st)) {
    const why = s.audio === "fail" ? "Запись не загрузилась. Проверьте интернет."
      : s.audio === "none" || !canSay(text) ? "Звука нет: записи этой фразы нет, и в телефоне нет испанского голоса." : "";
    return `<div class="listen off" role="status"><p>🔇 ${why}</p><div class="two">
      <button class="btn ghost" data-audio-retry>Попробовать снова</button><button class="btn ghost" data-noaudio>Нет возможности слушать</button></div></div>`;
  }
  return `<div class="listen"><div class="row2">${playBtn(text, "big")}${slowBtn(text)}</div>
    ${s.audio === "blocked" ? `<p class="muted">Браузер не дал включить звук сам — нажмите ▶.</p>` : ""}
    ${s.result ? "" : `<button class="linkbtn" data-noaudio>Нет возможности слушать</button>`}</div>`;
}
// Альтернатива заданию на слух: вопрос автора без звука (та же цель письменно) или «отложено до звука».
function altStep(st) {
  const na = st.noaudio;
  if (st.type === "mf") return st.ru ? { ...st, noaudioUsed: true, orig: st } : { type: "deferred", orig: st };
  if (!na) return { type: "deferred", orig: st };
  if (st.type === "mc") {
    const order = shuffle(na.o.map((_, k) => k));
    return { ...st, say: "", title: "", q: na.q, explain: na.explain || st.explain, options: order.map(k => na.o[k][0]), plain: order.map(k => na.o[k][1]),
             correct: order.indexOf(0), mistakes: st.mistakes || {}, noaudioUsed: true, orig: st };
  }
  return { ...st, say: "", title: na.title || "", img: na.img || st.img, q: na.q, a: na.a, also: na.also, show: na.show, format: na.format || st.format, explain: na.explain || st.explain,
           mistakes: {}, noaudioUsed: true, orig: st };
}
function useNoAudio() {
  S.noAudio = true; stopSpeech();
  const st = S.steps[S.at];
  if (isListen(st) && !st.noaudioUsed) { S.steps[S.at] = altStep(st); S.state = null; }
  render();
}
function audioBack() {   // «Звук снова есть»: текущее задание — снова на слух
  S.noAudio = false;
  const st = S.steps[S.at];
  if (st.orig) { S.steps[S.at] = st.orig; S.state = null; }
  render(); enterStep();
}
function retryAudio() {
  const st = S.steps[S.at], text = listenText(st);
  pickVoice(); player = null; S.state.audio = null;
  if (!canSay(text)) { S.state.audio = "none"; render(); return toast("Звука по-прежнему нет"); }
  render();
  playClip(text, { onfail: () => { if (S?.steps[S.at] === st) { S.state.audio = "fail"; render(); } },
                   onblock: () => { if (S?.steps[S.at] === st) { S.state.audio = "blocked"; render(); } } });
}
// Звук задания при входе на шаг: с записью — через плеер с проверкой ошибки загрузки.
function sayStep(text) {
  const st = S.steps[S.at];
  if (!canSay(text)) return;
  playClip(text, { onfail: () => { if (S?.steps[S.at] === st && S.state && !S.state.result) { S.state.audio = "fail"; render(); } },
                   onblock: () => { if (S?.steps[S.at] === st && S.state) { S.state.audio = "blocked"; render(); } } });
}
function srcPlay() {
  const st = S.steps[S.at], b = srcOf(st);
  if (!b) return;
  if (b.t === "reading") return say(b.say);
  const box = document.querySelector(".srcbox .dlg[data-dlg]");
  if (box) dlgStart(box);
}
function chatHTML(st) {
  const names = [...new Set(st.lines.map(l => l[0]))];
  return `<div class="mini-dlg">${st.lines.map(([who, es, ru, sp]) => {
    const c = st.cast?.[who] || { a: "" }, n = names.indexOf(who);
    const play = canSay(sp, c.v) ? `<button class="play lplay" data-say="${esc(sp)}" data-voice="${esc(c.v || "")}" aria-label="Послушать реплику">▶</button>` : "";
    return `<div class="msg t${n % 4}${n % 2 ? " r" : ""}">${avaHTML(c.a)}<span class="who">${esc(who)}</span><div class="bubble"><span class="es">${es}</span>${play}</div></div>`;
  }).join("")}<div class="msg gap${names.length % 2 ? " r" : ""}"><span class="ava" aria-hidden="true">${AVA_ICON}</span><span class="who">Вы</span><div class="bubble">…</div></div></div>`;
}
const kickerOf = (st, fallback) => st.chat ? `<span class="kicker">💬 ${st.chat.title || "Разговор"} · ${Math.min(st.chat.k + 1, st.chat.n)} из ${st.chat.n}</span>`
  : st.bare && !st.review && !st.mission ? ""
  : `<span class="kicker">${st.noaudioUsed ? "🔇 Без звука · " : ""}${st.review ? `🔁 Повторим${SKILLS[st.reviewTag] ? ": " + esc(SKILLS[st.reviewTag].title) : ""} · ` : st.mission ? `🎯 ${st.mission} · ` : ""}${st.title || fallback}</span>`;
// Задание на слух без своего вопроса получает явную инструкцию, если заголовок блока её не даёт: «Диктант и перевод»
// не говорит, что делать с записью (просьба автора, 27 декабря 2026). Вариант «Нет возможности слушать» берёт свой вопрос.
function listenTask(st, fallback) {
  if (!st.say || st.q) return "";
  const t = (st.chat ? "" : bareTitle(st.title) || fallback || "").toLowerCase();
  let text;
  if (st.type === "write") {
    if (/напишите|запишите|escribe/.test(t)) return "";
    text = st.as ? "Запишите цифрами, что вы слышите." : "Напишите, что вы слышите.";
  } else {
    const ru = (st.plain || st.options || []).some(o => /[А-Яа-яЁё]/.test(o));
    if (ru ? /перевод|traducción/.test(t) : /услыш|послушайте и выберите|escucha y elige/.test(t)) return "";
    text = ru ? "Выберите перевод." : "Выберите, что вы слышите.";
  }
  return `<div class="q qtext">${text}</div>`;
}
// Ввод с пропуском «___»: если заголовок не говорит, что делать, к нему добавляется «Заполните пропуск»
// (у карточек слов заголовка нет вовсе — тогда это и есть заголовок). Просьба автора, 27 декабря 2026.
const FILL_VERB = /вставьте|впишите|напишите|запишите|поставьте|дополните|допишите|заполните|восстановите|образуйте|согласуйте|completa|escribe \p{L}|rellena|\bpon\b/iu;
function gapTitle(st) {
  if (st.type !== "write" || st.say || !String(st.q || "").includes("___")) return null;
  const shown = st.bare && !st.review && !st.mission ? "" : st.title || "";
  if (FILL_VERB.test(bareTitle(shown))) return null;   // одно «Escribe» не говорит, что вставить
  const fill = (st.li != null && LESSONS[st.li] ? practiceTexts(st.li) : PRACTICE_RU).fill;
  return shown ? `${shown} · ${fill}` : fill;
}
// Испанская фраза и русский текст задания — на разных строках (просьба автора, 28 декабря 2026). В данных они идут подряд:
// «Как дела? ¿Qué ___?» или «¿Qué ___? — Как дела?». Только показ: сам st.q остаётся ключом задания и прогресса.
//   перевод            → испанская фраза крупно, под ней перевод помельче, как у пропуска из карточки слова;
//   ситуация к пропуску → помельче над фразой: её читают первой («Пабло упал со стула. ¡Que no te ___ mucho!»);
//   реплика и просьба  → просьба с новой строки («Ana: ¿Adónde vas? — Ответьте: …»).
// Подсказка в скобках остаётся в строке: «Salgo ___ Madrid. (из Мадрида)».
const CYR = /[а-яё]/i, LAT = /[a-záéíóúüñ]/i;
const blank = (s, re, by = " ") => s.replace(re, x => by.repeat(x.length));
const bareHints = s => blank(blank(s, /\([^()]*\)/g), /\([^()]*\)/g);   // скобка в скобке: «(человек (всегда женского рода))»
const sentenceMarks = s => bareHints(s).replace(/…/g, ".").replace(/[^.?!:;]/g, "");
const lettersOf = s => s.replace(/<[^>]*>/g, "").toLowerCase().replace(/[^a-zа-яё\d]/g, "");
const wholeTags = s => (s.match(/<[a-z]/gi) || []).length === (s.match(/<\//g) || []).length;
function splitTask(q, explain = "") {
  const html = String(q || ""), text = blank(html, /<[^>]*>|&[#\w]+;/g, "\u0001"), bare = blank(bareHints(text), /«[^«»]*»(?= en español)/g), gap = text.includes("___");
  if (/<br|<small|→/.test(html) || !CYR.test(bare) || !LAT.test(bare)) return null;
  const cut = (at, skip = 0) => [html.slice(0, at).trim(), html.slice(at + skip).trim()];
  const ok = parts => parts.every(x => x && wholeTags(x));
  // «ES — RU»: слева нет русских слов, справа — русский текст без пропуска.
  for (let at = text.indexOf(" — "); at >= 0; at = text.indexOf(" — ", at + 1)) {
    if (CYR.test(blank(bare.slice(0, at), /«[^«»]*»/g))) break;
    if (!LAT.test(text.slice(0, at)) || !/^[^\p{L}_]*[а-яё]/iu.test(text.slice(at + 3)) || text.slice(at).includes("___")) continue;
    const [es, ru] = cut(at, 3);
    // Без пропуска делим только реплику и просьбу, а не «Nacionalidad: — вы украинка».
    if (ok([es, ru]) && (gap || /^[«А-ЯЁ]/.test(ru))) return {kind: gap ? "translation" : "reply", es, ru};
  }
  if (!gap) return null;
  // «RU ES»: граница — конец предложения после последнего русского слова, а если его нет («апельсиновый сок un zumo de ___»), первая испанская буква.
  const last = bare.search(/[а-яё][^а-яё]*$/i) + 1, rest = bare.slice(last);
  const end = rest.match(/^[^¿¡_]*?[.?!…:][»”"\u0001]*\s+/), word = rest.search(/[¿¡«\u0001]*[a-záéíóúüñ_]/i);
  const at = last + (end && (rest.slice(0, end[0].length).match(/[a-záéíóúüñ]+/gi) || []).length < 2 ? end[0].length : word);
  if (word < 0 || !text.slice(at).includes("___") || text.slice(0, at).includes("___")) return null;
  const [ru, es] = cut(at);
  if (!ok([ru, es])) return null;
  const same = lettersOf(explain).includes(lettersOf(ru)) || sentenceMarks(blank(ru, /<[^>]*>/g)) === sentenceMarks(blank(es, /<[^>]*>/g));
  return {kind: same ? "translation" : "context", es, ru};
}
function taskHTML(st) {
  const t = splitTask(st.q, st.explain);
  if (!t) return st.q;
  if (t.kind === "translation") return `${t.es}<br><small>${t.ru}</small>`;
  return t.kind === "context" ? `<small>${t.ru}</small><br>${t.es}` : `${t.es}<span class="qask">${t.ru}</span>`;
}
// Серый текст поля должен помещаться целиком на телефоне 360 px (просьба автора, 28 декабря 2026). Частые подсказки сокращаем,
// а длинную, которую сократить нельзя («me gustaría que + decir (usted)»), показываем полностью строкой под полем.
// st.format остаётся прежним: по нему проверка подбирает пояснение, его же читает экранный диктор.
const FIELD_FITS = 21;   // «слово или выражение» и всё, что не длиннее, помещается в поле
function fieldHint(format) {
  let text = (format || "Ответ").replace(/^только пропущенное (?=слово или выражение$)/, "")
    .replace(/^(?:выражение: )?(.+), начинается на (?=«)/, "$1 на ").replace(/^(.+), empieza por (?=«)/, "$1 con ");
  if (text.length > FIELD_FITS) text = text.replace(/ по-испански$/, "");
  return {text, long: text.length > FIELD_FITS};
}
// Картинки ещё нет — серый квадрат (эмодзи у слов не показываем, решение автора); имя файла — в data-ph (content/art/zaglushki.json).
const blankPic = (w, cls) => `<span class="${cls} qph" data-ph="${esc(w.ph || "")}" aria-hidden="true"></span>`;
const wordPic = es => { const w = WORDS.get(es); return !w ? "" : w.img ? `<img class="qpic" src="${w.img}" alt="">` : blankPic(w, "qpic"); };

let S = null;   // текущее занятие
let view = { tab: "home", level: null };

function startLesson(i, opts) {
  store.set(courseLevelKey,levelOf(i));
  if (COURSE.resources && dataWait([COURSE.resources.common, LESSONS[i]._data, ...completedLevelRefs()], () => startLesson(i, opts))) return;
  const L = LESSONS[i];
  if (L.scripted) return startScript(i, opts);
  const screens = theoryScreens(L);
  // Короткое вступление («Давайте проверим, как вы освоили чтение») — на первом экране, а не отдельным слайдом.
  const lead = screens.length && Array.isArray(screens[0]) && screens[0].every(b => b.t === "text") && visLen(screens[0]) < 400 ? screens.shift() : [];
  const learn = [{ type: "intro", lead }];
  L.words.forEach(w => learn.push({ type: "word", word: w }));
  const pool = knownPool(i);
  screens.forEach(sc => Array.isArray(sc) ? learn.push({ type: "theory", blocks: sc }) : learn.push(...exerciseSteps(L, pool, sc.ex).slice(0, 6)));
  const asked = new Set(learn.filter(s => s.type === "mc" && s.plain).map(s => norm(s.plain[s.correct])));
  const practice = practiceFor(i, asked).map(st => st.mode === "quiz" ? { ...st, ...quizRefs(L, i, st) } : st);   // задания сразу после объяснения, без заставки
  S = newSession({ kind: "lesson", li: i, pool: knownPool(i), steps: learn.concat(practice), check: L.check || "" });
  applyLessonDraft(L, opts);
  render(); enterStep();
}
// Вопрос теста прежнего пути (уроки quiz): навык и источник — по тексту вопроса из данных урока.
function quizRefs(L, i, st) {
  const q = L.quiz.find(x => x.q === st.q);
  return q ? { li: i, src: q.src, free: !!q.free, rule: q.rule || [], skill: q.skill || [], key: `${L.id}|${norm(q.q)}` } : { li: i };
}

const isGraded = st => ["mc", "build", "mf", "write", "match", "sort", "compose"].includes(st.type);
const NEXT_MODE = { rec: "prod", prod: "listen", listen: "rec" };

// Самостоятельная ошибка возвращается в конце урока в другом виде, как в Busuu: «Что значит» → «Как по-испански»
// → на слух; у викторины перемешиваются варианты. Верный ответ на повторе засчитывает задание (of — его исход).
// Вопрос к источнику в конец урока не уходит: он повторяется сразу после своей группы, с открытым источником.
function retryOf(st) {
  if (!st.practice && st.word && NEXT_MODE[st.mode]) {
    const q = wordQuestion(st.word, S.pool, NEXT_MODE[st.mode]);
    if (q) return { ...q, retry: true, of: st.of };
  }
  if (st.type === "mc") {
    const order = shuffle(st.options.map((_, k) => k));
    return { ...st, options: order.map(k => st.options[k]), plain: st.plain && order.map(k => st.plain[k]),
             correct: order.indexOf(st.correct), retry: true };
  }
  return { ...st, retry: true };
}
// Итог задания — то, что ученик в итоге сделал, а не первая ошибка:
//   good     — ответ верный, в том числе после своей ошибки или подсказки: зелёный, звук успеха, без счёта ошибок
//              и подсказок (просьба автора 27 декабря 2026: случайное нажатие — не ошибка);
//   helped   — письмо не выполнило условия и со второй попытки, показан образец: жёлтый;
//   revealed — ответ показала система, ученик его не дал;
//   bad      — ошибка.
// solved — ответ в итоге верный: по нему процент и звёзды урока и тестов тем. Исход первой попытки (first / fixed /
// helped / revealed / bad) ученику в уроке не показываем: он нужен для балла контроля и повторения навыков.
function answer(ok, st, { requeue = true, solved = ok, helped = false, revealed = false, partial = false } = {}) {
  const s = S.state;
  helped = helped || !!s.peek || !!s.helps;
  s.result = revealed ? "revealed" : partial ? "partial" : !solved ? "bad" : st.type === "compose" && !s.passed ? "helped" : "good";
  if (ok && helped) ok = false;
  if (st.chat) { requeue = false; chatRecord(st, s); }
  const right = s.result === "good";
  const outcome = ok ? "first" : right ? (helped ? "helped" : "fixed") : partial && helped ? "helped" : s.result;
  if (st.of && right && !S.check) st.of.solved = true;   // в тестах неверный ответ остаётся неверным и после повтора
  if (!st.retry && !S.seen.has(st)) {
    S.seen.add(st); S.graded++;
    if (st.noaudioUsed || (S.noAudio && srcOf(st)?.hidden)) S.noAudioUsed++;
    if (S.noAudio && srcOf(st)?.hidden) st.noaudioUsed = true;   // скрытый диалог прочитан, а не услышан
    S.outcomes.push({ outcome, solved: right, targets: practiceTargets(st), missed:s.missed, skill: st.skill || [], key: st.key, ctx: isCtx(st), title: st.title, noaudio: !!st.noaudioUsed });
    st.of = S.outcomes.at(-1);
  }
  s.requeued = "";
  // Контроль — проверка, ошибки в нём не переспрашиваются; в тренировке ошибка возвращается один раз, не по кругу.
  if (!right && requeue && !st.retry && S.check !== "control") {
    const again = retryOf(st);
    if (isCtx(st)) {
      let at = S.at + 1;   // сразу после своей группы вопросов к тому же источнику
      // (повторы уже ошибочных вопросов этой группы — тоже её часть: порядок повторов совпадает с порядком вопросов)
      while (at < S.steps.length && isCtx(S.steps[at]) && S.steps[at].src === st.src && S.steps[at].li === st.li) at++;
      S.steps.splice(at, 0, { ...again, srcOpen: true });
      s.requeued = "near";
    } else { S.steps.push(again); s.requeued = "end"; }
  }
  if (right) say(solvedSay(st));
  render();
  sfx(right ? (s.almost ? "almost" : true) : partial || s.result === "helped" ? "almost" : s.result === "revealed" ? null : false);
  // Автор просил без автоперехода: и после верного ответа — «Продолжить» и пояснение (пример, «На заметку»).
}
// Что прозвучит после верного ответа: собранная фраза, слово, введённый ответ или испанский вариант.
function solvedSay(st) {
  const s = S.state;
  if (st.type === "build") {   // записи нет только у вариантов карточек слов: тогда звучит сама карточка
    const made = builtPhrase(st, s);
    return audioId(made) || !Object.keys(AUDIO).length ? made : st.es;
  }
  if (st.type === "compose") return "";
  if (st.type === "mf") return st.es;
  if (st.type === "write") {
    // Шаблон ответа даёт десятки вариантов, записаны первые: прозвучит принятый вариант, а без записи — образец.
    const m = /[А-Яа-яЁё]/.test(s.match || "") ? "" : s.match || "";
    return !m || audioId(m) || !Object.keys(AUDIO).length ? m : st.a.find(x => audioId(x)) || m;
  }
  if (st.type === "mc" && st.mode === "choose") { const o = st.plain[st.correct]; return /[А-Яа-яЁё]/.test(o) ? "" : o; }
  return st.mode === "prod" || st.mode === "listen" ? st.word?.say : "";
}
let autoTimer = null;
/* ================================================================ звуки (Web Audio, без файлов) */
let audioCtx = null;
function sfx(ok) {
  if (!P.sound || ok === null) return;   // null — ответ показан системой: без звука успеха и без звука ошибки
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    const t0 = audioCtx.currentTime;
    // Success rises brightly, almost-correct uses two soft sine tones, errors fall low.
    const notes = ok==='almost' ? [[523,0,.13],[587,.11,.25]] : ok ? [[659, 0, .12], [988, .09, .22]] : [[196, 0, .16], [147, .12, .26]];
    for (const [freq, start, end] of notes) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = ok==='almost' ? "sine" : ok ? "triangle" : "sawtooth";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(ok==='almost' ? 0.10 : ok ? 0.25 : 0.09, t0 + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0 + start); o.stop(t0 + end + 0.02);
    }
  } catch (e) {}
}
// Назад — к ближайшему экрану с объяснением (слово, теория): уже отвеченные вопросы не пересдаём.
function prevIndex() {
  if (!S || S.kind === "result") return -1;
  for (let k = S.at - 1; k >= 0; k--) if (!isGraded(S.steps[k]) && !["task", "deferred"].includes(S.steps[k].type)) return k;
  return -1;
}
function prev() {
  const k = prevIndex();
  if (k < 0) return;
  clearTimeout(autoTimer);
  S.at = k; S.state = null; S.resumed = false;
  saveLessonDraft();
  render();
  window.scrollTo(0, 0);
}
function next() {
  clearTimeout(autoTimer);
  S.at++; S.state = null; S.resumed = false;
  if (S.at >= S.steps.length) return finish();
  saveLessonDraft();
  render(); enterStep();
}
// Вход на шаг (и первый шаг урока тоже): звук карточки или задания на слух. «Нет возможности слушать» —
// задание на слух сразу заменяется альтернативой, и звук не включается.
function enterStep() {
  if (!S || S.kind === "result") return;
  const st = S.steps[S.at];
  if (!st) return;
  if (S.noAudio) { if (isListen(st) && !st.noaudioUsed) useNoAudio(); return; }
  if (!S.state) render();
  if (st.type === "word") say(st.word.say);
  if (st.chat && st.line) say(st.line[3], { voice: chatVoice(st).v });
  if (st.type === "chatlog") (st.end || []).forEach((l, k) => say(l[3], { voice: chatVoice(st).v, queue: k > 0 }));
  if (st.type === "mc" && (st.mode === "listen" || st.mode === "rec")) say(st.say);
  if (st.type === "mc" && st.mode === "choose" && st.say) sayStep(st.say);
  if (st.type === "write" && st.say) sayStep(st.say);
  if (st.type === "mf") sayStep(st.es);
  if (st.type === "sort") saySortItem();
}
// Итог занятия. Ноль оценённых заданий — не 100 %, а «не засчитано» (например, урок только на слух без звука).
// Контроль (check: control — итоги уровней): балл 1 / 0,5 / 0,25 / 0 за первую попытку
// (с первого раза / исправил сам / с подсказкой / показан ответ или ошибка), порог PASS. Не сдан control — урок
// не засчитан, следующий закрыт с объяснением. Уроки и тесты тем (soft) — по итоговому ответу: доля заданий, где
// он верный (isSolved); не сдан soft — честная оценка, но дальше пускаем.
const PASS = 0.8;
const isSolved = o => o.solved ?? ["first", "fixed", "helped"].includes(o.outcome);   // черновики до 27 декабря — без solved
const solvedShare = outcomes => outcomes.length ? outcomes.filter(isSolved).length / outcomes.length : 0;
const scoreOf = outcomes => outcomes.length ? outcomes.reduce((a, o) => a + OUTCOME_SCORE[o.outcome], 0) / outcomes.length : 0;
// «По темам» на экране итога: строка на навык. Навыки, которые проверены одними и теми же заданиями, — одна строка
// (с двумя заголовками). Ошибка в контроле — задание с баллом меньше 0,5 (с подсказкой, показан ответ, неверно);
// исправил сам — верно. В тесте темы ошибка — только ответ, который остался неверным. Тема слабая (красная, ✗), только
// когда ошибок в ней не меньше двух и верно не больше одного задания: одна
// случайная ошибка из двух — «повторить» (жёлтая, ↻), а не «слабо» (аудит MYTHOS, SYS-06). Без ошибок — ✓.
function topics(outcomes, exam) {
  const isWrong = o => exam ? OUTCOME_SCORE[o.outcome] < 0.5 : !isSolved(o);
  const by = {}, rows = new Map();
  outcomes.forEach((o, k) => { for (const tag of o.skill?.length ? o.skill : ["_"]) (by[tag] = by[tag] || []).push(k); });
  for (const [tag, ks] of Object.entries(by)) {
    if (tag === "_" || !SKILLS[tag]) continue;
    const key = ks.join(","), row = rows.get(key), li = skillLesson(tag);
    if (row) { row.tags.push(tag); row.title += " · " + SKILLS[tag].title; if (row.li < 0) row.li = li; continue; }
    const list = ks.map(k => outcomes[k]), wrong = list.filter(isWrong).length;
    rows.set(key, { tag, tags: [tag], title: SKILLS[tag].title, score: exam ? scoreOf(list) : solvedShare(list), n: list.length, wrong,
                    weak: wrong >= 2 && list.length - wrong <= 1, li });
  }
  return [...rows.values()].sort((a, b) => b.weak - a.weak || !a.wrong - !b.wrong || a.score - b.score);
}
// Короткая проверка темы не заменяет итоговый экзамен уровня.
function placementScope(key) {
  const whole = LEVELS.includes(key);
  const indices = LESSONS.map((_, i) => i).filter(i => whole ? levelOf(i) === key : String(LESSONS[i].unit) === key);
  if (!indices.length || indices.some(unitClosed)) return null;
  const gate = whole ? -1 : indices.findIndex(i => LESSONS[i].check === "control");
  const targets = gate < 0 ? indices : indices.slice(0, gate);
  const first = targets.find(i => !isDone(i));
  if (first == null || (!whole && !isOpen(first))) return null;
  const units = [...new Set(indices.map(i => LESSONS[i].unit))];
  return { key, whole, indices, targets, units, gate, level: levelOf(first), count: whole ? units.length * 2 : 8 };
}

// Берём только самостоятельные вопросы. По возможности чередуем уроки внутри темы.
function placementSteps(scope) {
  const steps = [], seen = new Set();
  for (const unit of scope.units) {
    const pool = [], exam = [];
    for (const li of scope.indices) {
      const L = LESSONS[li];
      if (L.unit !== unit || L.supplemental) continue;
      for (const b of L.blocks) {
        if (b.ctx || !["choose", "write"].includes(b.t)) continue;
        for (const st of blockSteps(b, li)) {
          if (st.q && st.src == null && !st.say && !st.img && !st.lines?.length) {
            (L.check === "control" ? exam : pool).push(st);
          }
        }
      }
    }
    // Итоговые темы с небольшим банком дополняем вопросами экзамена.
    const used = new Set(), candidates = shuffle(pool);
    if (!scope.whole && new Set(pool.map(st => st.q)).size < scope.count) candidates.push(...shuffle(exam));
    for (let k = 0; k < (scope.whole ? 2 : scope.count); k++) {
      const type = k % 2 ? "write" : "mc";
      const available = candidates.filter(st => !seen.has(st.q));
      const item = available.find(st => st.type === type && !used.has(st.li))
        || available.find(st => st.type === type) || available[0];
      if (!item) return [];
      used.add(item.li);
      seen.add(item.q);
      steps.push(item);
    }
  }
  return balance(shuffle(steps));
}

function startPlacement(key) {
  const scope = placementScope(key);
  if (!scope) return toast("Проверка сейчас недоступна");
  if (COURSE.resources && dataWait([COURSE.resources.common, ...scope.indices.map(i => LESSONS[i]._data)], () => startPlacement(key))) return;
  const steps = placementSteps(scope);
  if (steps.length !== scope.count) return toast("Недостаточно заданий для проверки");
  S = newSession({ kind: "placement", scope, pool: [], steps, check: "control" });
  render();
}

function finishPlacement() {
  const { scope, outcomes, steps } = S;
  const score = scoreOf(outcomes);
  const passed = outcomes.length === scope.count && score >= PASS && !scope.indices.some(unitClosed);
  const review = [...new Set(outcomes.flatMap((o, k) => o.outcome === "first" ? [] : [LESSONS[steps[k].li].unit]))];
  if (passed) {
    for (const i of scope.targets) {
      P.done[LESSONS[i].id] ??= { placement: true, stars: 0, acc: 0, at: dayStr() };
    }
    save();
    if (token && Date.now() - sync.last > 60e3) push(true);
  }
  S = { kind: "result", from: "placement", scope, passed, score, review };
  render();
}

function finish() {
  if (S.kind === "placement") return finishPlacement();
  const n = S.outcomes.length, exam = S.check === "control", acc = solvedShare(S.outcomes), score = exam ? scoreOf(S.outcomes) : acc;
  const noaudio = S.noAudioUsed + S.steps.filter(x => x.type === "deferred").length;
  let learned = [], stars = acc >= .9 ? 3 : acc >= .7 ? 2 : 1, passed = n > 0;
  if (S.kind === "lesson") {
    const L = LESSONS[S.li], prev = P.done[L.id], check = S.check;
    if (check) {
      stars = score >= .9 ? 3 : score >= PASS ? 2 : 1;
      const c = P.ctl[L.id] || { n: 0, best: 0 };
      P.ctl[L.id] = { n: c.n + 1, best: Math.max(c.best || 0, Math.round(score * 100)), last: Math.round(score * 100), at: dayStr() };
      if (check === "control") passed = passed && score >= PASS;
    }
    if (passed) {
      const v = L.version || 1, pv = P.ver[L.id];
      P.done[L.id] = { stars: Math.max(stars, prev?.joined ? 0 : prev?.stars || 0), acc: Math.round(acc * 100), at: dayStr() };
      const keepFull = pv && pv.v === v && !pv.noaudio;   // уже пройден со звуком — пометка «без звука» не нужна
      // Высокий балл за текстовую замену не подтверждает аудирование при слабой повторной попытке.
      const fullAcc = Math.max(keepFull ? pv.acc || 0 : 0, noaudio ? 0 : Math.floor(acc * 100 + 1e-8));
      P.ver[L.id] = { v, stars: Math.max(stars, pv && pv.v === v ? pv.stars || 0 : 0), acc: noaudio && !keepFull ? Math.round(acc * 100) : fullAcc, at: dayStr(),
                      ...(noaudio && !keepFull ? { noaudio } : {}) };
      L.words.filter(w => w.srs).forEach(w => { if (!P.words[w.es]) { P.words[w.es] = { s: 0, due: 0, t: nowMin() }; learned.push(w); } });
    }
  }
  updateSkills(S.outcomes.filter(o => !o.noaudio));
  if (S.kind === "lesson") clearLessonDraft();
  save();
  // Конец занятия — сразу копия на сервер (не чаще раза в минуту): при закрытии страницы досылать почти нечего.
  if (token && Date.now() - sync.last > 60e3) push(true);
  S = { kind: "result", from: S.kind, li: S.li, acc, stars, learned, passed, graded: n, score, check: S.check, noaudio,
        extra: S.kind === "lesson" && passed && !S.check && acc < .7 ? extraPractice(S.li, S.outcomes) : [],
        topics: topics(S.outcomes, exam), reduced: exam && S.outcomes.some(o => ["fixed", "helped"].includes(o.outcome)) };
  render();
}

