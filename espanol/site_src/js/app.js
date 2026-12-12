/* ================================================================ отрисовка и события */
/*__GRAMMAR_PLAYER__*/
const app = $("#app");
let unmountStudyVideo;
/* Content-addressed static data. No writes to progress, scores or session keys. */
const dataRequests = new Map(), dataLoaded = new Set();
let dataGeneration = 0, dataRetry = null, pendingBookRoute = null, dataPending = false;
const DATA_CACHE = "ecd-learning-data-v1";
function dataRefs() {
  const refs = [];
  if (COURSE.resources?.common) refs.push(COURSE.resources.common);
  if (BOOK_TABS.includes(view.tab) && COURSE.resources?.books) refs.push(COURSE.resources.books);
  if (view.tab === "book") {
    const text = bookCurrentText();
    if (text?._data) refs.push(text._data);
  }
  if (view.tab === "grammar" && view.grammar) {
    const unit = COURSE.grammar.find(u => u.id === view.grammar);
    if (unit?._data) refs.push(unit._data);
  }
  if (view.tab === "grammar-reference" && COURSE.resources?.reference) refs.push(COURSE.resources.reference);
  if (view.tab === "video") {
    const video = COURSE.videos.find(v => v.id === view.video);
    if (video?._data) refs.push(video._data);
  }
  return refs;
}
function completedLevelRefs() {
  const seen = new Set();
  return LESSONS.filter(L => P.done[L.id] && L._data && !seen.has(L._data.url) && seen.add(L._data.url)).map(L => L._data);
}
function dataValidate(ref, value) {
  const array = v => Array.isArray(v);
  let valid = value && typeof value === "object" && !array(value);
  if (ref.kind === "books") valid = array(value) && value.every(b => typeof b.id === "string" && array(b.chapters));
  else if (ref.kind === "common") valid &&= array(value.words) && value.words.length === LESSONS.length && value.words.every(array) && value.audio && value.avatars;
  else if (ref.kind === "level") {
    const expected = LESSONS.filter(L => L._data?.url === ref.url).map(L => L.id);
    valid &&= array(value.lessons) && value.lessons.length === expected.length && value.lessons.every((L, i) => L.id === expected[i] && array(L.words) && array(L.blocks) && array(L.quiz) && array(L.sentences));
  } else if (ref.kind === "grammar") valid &&= COURSE.grammar.some(u => u.id === value.id && u._data?.url === ref.url) && array(value.sections) && array(value.exercises) && value.exercises.every(g => array(g.questions));
  else if (ref.kind === "reference") valid &&= array(value.cards) && array(value.categories) && array(value.people) && value.people.length === 6 && value.verbs && value.tenseNames && value.cards.every(c=>typeof c.id === "string" && array(c.blocks));
  else if (ref.kind === "text") valid &&= array(value.blocks) && value.blocks.length > 0;
  else if (ref.kind === "video") valid &&= array(value.segments) && (!value.interactive ||
    (array(value.player?.cues) && (typeof value.player.src === "string" ||
      (typeof value.player.youtube === "string" && Number.isFinite(value.player.duration)))));
  else valid = false;
  if (!valid) throw new Error("Неверный формат материала");
  return value;
}
async function dataFetch(ref) {
  let cache;
  try {
    cache = siteAccount ? null : await globalThis.caches?.open(DATA_CACHE);
    const stored = await cache?.match(ref.url);
    if (stored) {
      try { return dataValidate(ref, await stored.json()); }
      catch (_) { await cache.delete(ref.url); }
    }
  } catch (_) { /* Private mode / full disk: network and memory cache still work. */ }
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(ref.url, {signal: controller.signal});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // The approved account never uses persistent CacheStorage; avoid teeing large JSON streams.
    const value = dataValidate(ref, await (cache ? response.clone() : response).json());
    if (cache) {
      try {
        await cache.put(ref.url, response);
        const keys = await cache.keys();
        for (const key of keys.slice(0, Math.max(0, keys.length - 64))) await cache.delete(key);
      } catch (_) { /* Cache is optional, never a prerequisite for learning. */ }
    }
    return value;
  } finally { clearTimeout(timer); }
}
function dataApply(ref, value) {
  if (ref.kind === "books") {
    COURSE.books.splice(0, COURSE.books.length, ...value);
  } else if (ref.kind === "common") {
    WORDS.clear();
    value.words.forEach((list, i) => {
      LESSONS[i].words = list;
      list.forEach(w => { if (!WORDS.has(w.es)) WORDS.set(w.es, {...w, li: i}); });
    });
    Object.assign(AUDIO, value.audio); Object.assign(AVATARS, value.avatars);
    TTS.ok = HAS_AUDIO || Object.keys(AUDIO).length > 0 || SPEECH;
  } else if (ref.kind === "level") {
    const byId = new Map(LESSONS.map(meta => [meta.id, meta]));
    value.lessons.forEach(L => Object.assign(byId.get(L.id), L));
  } else if (ref.kind === "grammar") {
    Object.assign(COURSE.grammar.find(u => u._data?.url === ref.url), value);
  } else if (ref.kind === "reference") {
    COURSE.grammarReference = value;
  } else if (ref.kind === "video") {
    Object.assign(COURSE.videos.find(v => v._data?.url === ref.url), value);
  } else if (ref.kind === "text") {
    for (const book of COURSE.books) for (const text of [...book.chapters, ...(book.story ? [book.story] : [])]) {
      if (text._data?.url === ref.url) Object.assign(text, value);
    }
  }
}
function dataLoad(ref) {
  if (dataLoaded.has(ref.url)) return Promise.resolve();
  if (dataRequests.has(ref.url)) return dataRequests.get(ref.url);
  const pending = dataFetch(ref).then(value => { dataApply(ref, value); dataLoaded.add(ref.url); })
    .finally(() => dataRequests.delete(ref.url));
  dataRequests.set(ref.url, pending);
  return pending;
}
// Return synchronously for portable fragments and already hydrated resources.
// A newer navigation invalidates only the screen callback, not useful cached data.
function dataLeave() {
  if (!dataPending) return;
  ++dataGeneration; dataPending = false; dataRetry = null;
  if (G) { gSave(); G = null; }
  clearTimeout(autoTimer); stopSpeech(); S = null;
}
function dataWait(refs, resume) {
  const generation = ++dataGeneration;
  dataRetry = null;
  refs = [...new Map(refs.filter(Boolean).map(ref => [ref.url, ref])).values()].filter(ref => !dataLoaded.has(ref.url));
  dataPending = !!refs.length;
  if (!refs.length) return false;
  stopSpeech();
  app.innerHTML = `${topBar()}<main><div class="wrap"><section class="panel" role="status"><h2>Загружаем материал…</h2><p>Это может занять несколько секунд.</p><button class="btn ghost" data-tab="home">На главную</button></section></div></main>${tabsBar()}`;
  Promise.all(refs.map(dataLoad)).then(() => {
    if (generation === dataGeneration) resume();
  }).catch(() => {
    if (generation !== dataGeneration) return;
    dataRetry = () => { if (!dataWait(refs, resume)) resume(); };
    app.innerHTML = `${topBar()}<main><div class="wrap"><section class="panel" role="alert"><h2>Не удалось загрузить материал</h2><p>Проверьте соединение и попробуйте ещё раз. Ваш прогресс сохранён.</p><button class="btn" data-retry-data>Повторить загрузку</button> <button class="btn ghost" data-refresh-data>Обновить страницу</button> <button class="btn ghost" data-tab="home">На главную</button></section></div></main>${tabsBar()}`;
  });
  return true;
}

// Перерисовка убрала диалог с экрана (следующий слайд, другая вкладка) — его озвучка останавливается.
function render() {
  unmountStudyVideo?.();
  unmountStudyVideo = null;
  if (!BOOK_TABS.includes(view.tab)) pendingBookRoute = null;
  if (view.tab !== "book") pendingBookResume = null;
  if (view.tab !== "grammar") pendingGrammarResume = null;
  if (pendingBookRoute && dataLoaded.has(COURSE.resources.books.url)) bookRoute(pendingBookRoute);
  const folio = !S && !G && bookFolioActive();
  const rootData = document.documentElement.dataset;
  if (rootData) {
    if (folio) {
      rootData.bookFolio = "books";
      rootData.bookLayout = bookLayout();
    } else {
      delete rootData.bookFolio;
      delete rootData.bookLayout;
    }
  }
  if (dataWait(dataRefs(), render)) { if (!pendingBookRoute) navSync(); return; }
  if (pendingGrammarResume) {
    const unitId = pendingGrammarResume;
    const saved = typeof gSaved === "function" && gSaved();
    if (saved?.unit === unitId && !G) {
      if (token && !sync.done) {
        app.innerHTML = `${topBar()}<main><div class="wrap"><section class="panel" role="status"><h2>Загружаем материал…</h2><p>Это может занять несколько секунд.</p><button class="btn ghost" data-tab="home">На главную</button></section></div></main>${tabsBar()}`;
        syncNow(false).then(render);
        return;
      }
      pendingGrammarResume = null;
      gStart(unitId, "all", true);
      return;
    }
    pendingGrammarResume = null;
  }
  renderView();
  if (pendingBookResume !== null) {
    const block = pendingBookResume;
    pendingBookResume = null;
    bookScrollToPart(block);
  }
  navSync();
  if (DLG.box && !DLG.box.isConnected) stopSpeech();
  dlgAutoplay();
}
/* ---------------- «Назад» браузера: сайт одностраничный, переходы между разделами пишем в history.
   Адрес экрана — вкладка, уровень, юнит грамматики, видео и режим (урок / плеер грамматики); слайды урока
   адрес не меняют. В уроке и в плеере «Назад» — предыдущий слайд, с первого слайда — туда, откуда урок открыли.
   URL меняется только в разделе книг (#books/уровень/книга/глава), остальное — в history.state и sessionStorage. */
const NAV_STATE_KEY = "espanol_nav_state";
let navCur = null, navRestoring = false, navSkipPop = false, pendingGrammarResume = null;
function navKey() {
  const inVideoCatalog = VIDEO_TABS.includes(view.tab);
  return { tab: view.tab, academyTopic: view.tab === "course" ? view.academyTopic ?? null : null, level: view.level || null, grammar: view.grammar || null,
    reference: view.tab === "grammar-reference" ? view.reference || null : null,
    video: inVideoCatalog ? view.video || null : null, videoLevel: inVideoCatalog ? view.videoLevel || null : null,
    videoSeries: inVideoCatalog ? view.videoSeries || null : null,
    bookSeries: view.bookSeries || null, bookLevel: view.bookLevel || null, book: view.book || null, bookChapter: view.bookChapter || null, mode: G ? "grammar" : S ? "lesson" : "" };
}
const NAV_KEYS = ["tab", "academyTopic", "level", "grammar", "reference", "video", "videoLevel", "videoSeries", "bookSeries", "bookLevel", "book", "bookChapter", "mode"];
const navSame = (a, b) => !!a && !!b && NAV_KEYS.every(k => (a[k] || null) === (b[k] || null));
const navUrl = () => location.pathname + location.search + (refHash() || bookHash());
function navSave(key) {
  if (pendingGrammarResume) return;
  try { if (typeof sessionStorage !== "undefined") sessionStorage.setItem(NAV_STATE_KEY, JSON.stringify(key)); } catch (_) {}
}
function navSaved() {
  try {
    const st = (typeof history !== "undefined" && history.state?.tab) ? history.state
      : JSON.parse((typeof sessionStorage !== "undefined" && sessionStorage.getItem(NAV_STATE_KEY)) || "null");
    return st && typeof st === "object" ? st : null;
  } catch (_) { return null; }
}
function navMigrate(state) {
  if (state?.tab === "review" || state?.tab === "words") return { tab: "home" };
  if (state?.tab === "local-video") return {...state, tab: "videos"};
  return state?.tab === "online-video" ? {...state, tab: "video", video: "lesson-extra-01"} : state;
}
function navRestore() {
  const st = navMigrate(navSaved());
  if (!st || BOOK_TABS.includes(st.tab) || st.tab === "grammar-reference") return;
  const validTabs = ["home", "passport", "course", "grammar", ...VIDEO_TABS, "stats"];
  view.tab = validTabs.includes(st.tab) ? st.tab : "home";
  view.academyTopic = st.academyTopic ?? null; view.level = st.level || null;
  view.grammar = st.grammar && COURSE.grammar?.some(u => u.id === st.grammar) ? st.grammar : null;
  restoreVideoRoute(st);
  if (view.tab === "grammar" && view.grammar && st.mode === "grammar") pendingGrammarResume = view.grammar;
}
function navSync() {
  const key = navKey();
  navSave(key);
  try {
    if (!navCur || navRestoring) { navCur = { ...key, back: navRestoring ? navCur?.back || null : null }; history.replaceState(navCur, "", navUrl()); return; }
    if (navSame(key, navCur)) return;
    if (navCur.mode && !key.mode) {
      // Вышли из урока кнопкой: вернулись туда же, откуда открыли, — шаг назад по истории, иначе запись урока заменяем.
      if (navSame(key, navCur.back)) { navSkipPop = true; navCur = navCur.back; history.back(); return; }
      navCur = { ...key, back: null }; history.replaceState(navCur, "", navUrl()); return;
    }
    const back = key.mode && !navCur.mode ? navCur : key.mode ? navCur.back : null;
    navCur = { ...key, back: back && { ...back, back: null } }; history.pushState(navCur, "", navUrl());
  } catch (e) { /* history недоступна (предпросмотр во фрейме) — сайт работает и без неё */ }
}
// Шаг «Назад» внутри урока или плеера: остаёмся в нём, запись урока ставим обратно.
function navStay(fn) { fn(); try { history.pushState(navCur, ""); } catch (e) {} }
window.addEventListener("popstate", e => {
  if (navSkipPop) { navSkipPop = false; return; }
  const st = navMigrate(e.state) || { tab: "home" };
  closeSheet();
  document.querySelector("#g-art-modal[open]")?.close();
  if (S && S.kind !== "result" && prevIndex() >= 0) return navStay(prev);
  if (gCanBack()) return navStay(() => gMove(-1));
  if (S) { clearTimeout(autoTimer); stopSpeech(); S = null; }
  if (G) { gSave(); G = null; }
  if (st.mode) { navCur = st; history.back(); return; }   // запись урока, в который уже не вернуться (вперёд после выхода)
  if (!refSync() && !bookSync()) {
    view.tab = BOOK_TABS.includes(st.tab) || st.tab === "grammar-reference" ? "home" : st.tab || "home";
    view.academyTopic = st.academyTopic ?? null; view.level = st.level || null; view.grammar = st.grammar || null;
    restoreVideoRoute(st);
    view.bookSeries = view.bookLevel = view.book = view.bookChapter = null;
  }
  view.confirmReset = false;
  navCur = st; navRestoring = true;
  try { render(); } finally { navRestoring = false; }
  window.scrollTo(0, 0);
});
function renderView() {
  if (typeof closeBookPopover === "function") closeBookPopover();
  document.documentElement.classList.toggle("grammar-playing", !!G);
  if (G) {
    app.innerHTML = gPlayerView();
    gSyncViewport();
    const input = $("#g-answer:not(:disabled)");
    if (input && !matchMedia("(pointer: coarse)").matches) input.focus({preventScroll:true});
    else $("#g-title")?.focus({preventScroll:true});
    return;
  }
  document.documentElement.classList.toggle("no-tts", !TTS.ok);
  if (S && S.kind === "result") { app.innerHTML = resultView(); window.scrollTo(0, 0); return; }
  if (S) {
    app.innerHTML = playerView(); $(".pbody")?.scrollTo(0, 0); $("#letter")?.focus();
    if (S.steps[S.at]?.type === "write" && !S.state.result) focusWrite();
    // Перевод по нажатию — в карточках и объяснениях, а в заданиях только после ответа, чтобы не подсказывать.
    const st = S.steps[S.at];
    if (["intro", "word", "theory", "task"].includes(st.type)) wrapWords($(".pbody .theory") || $(".pbody"));
    if (S.state?.result) wrapWords($(".pfoot .fb"));
    return;
  }
  const body = { home: homeView, passport: passportView, course: courseView, grammar: grammarView, "grammar-reference":refView, videos: videosView,
    "video-level": videoLevelView, "video-series": videoSeriesView, video: videoView,
    books: booksView, "book-series": bookSeriesRouteView, "book-level": bookLevelView, "book-chapters": bookChaptersView, book: bookView, stats: statsView }[view.tab]();
  app.innerHTML = `${topBar()}<main><div class="wrap">${body}</div></main>${tabsBar()}`;
  if (view.tab === "grammar-reference") refFilter();
  if (view.tab === "video") {
    const player = app.querySelector("[data-study-video]");
    if (player) unmountStudyVideo = mountStudyVideo(player, videoById(view.video).player);
  }
  mountLogin();
}
let bookScrollFrame = 0;
window.addEventListener("scroll", () => {
  if (view.tab !== "book" || bookScrollFrame) return;
  bookScrollFrame = requestAnimationFrame(() => {
    bookScrollFrame = 0;
    bookSavePosition();
  });
}, {passive: true});
function toast(text) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = document.createElement("div"); t.className = "toast"; t.textContent = text; t.setAttribute("role", "status");
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

function primary() {
  const st = S.steps[S.at], s = S.state;
  if (s.result) return next();
  if (st.type === "mc") { if (s.pick != null) answer(s.pick === st.correct, st); return; }
  if (st.type === "write") return writeCheck();
  if (st.type === "compose") return composeCheck();
  if (["build", "mf", "match", "sort"].includes(st.type)) return;
  next();
}

/* ================================================================ перевод по нажатию на слово */
const WORD_RE = /(?<![\p{L}\d-])[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?![\p{L}\d-])/gu;
// Фразы курса ищем раньше отдельных слов, самые длинные первыми: «buenos días» — одна фраза.
const PHRASE_ES = new Map((COURSE.phrases || []).map(([ws, es]) => [ws.join(" "), es]));
const PHRASE_RE = PHRASE_ES.size ? new RegExp("(?<![\\p{L}\\d-])(?:" + (COURSE.phrases || [])
  .map(([ws]) => ws.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s,]+")).join("|") + ")(?![\\p{L}\\d-])", "giu") : null;
// Куски текста: [кусок, слово курса или null].
function lookupParts(text) {
  const parts = []; let last = 0;
  const words = chunk => {
    let at = 0;
    for (const m of chunk.matchAll(WORD_RE)) {
      const es = FORMS[m[0].toLowerCase()];
      if (!es || !WORDS.has(es)) continue;
      parts.push([chunk.slice(at, m.index), null], [m[0], es]); at = m.index + m[0].length;
    }
    parts.push([chunk.slice(at), null]);
  };
  if (PHRASE_RE) for (const m of text.matchAll(PHRASE_RE)) {
    const es = PHRASE_ES.get(m[0].toLowerCase().split(/[\s,]+/).join(" "));
    if (!es || !WORDS.has(es)) continue;
    words(text.slice(last, m.index)); parts.push([m[0], es]); last = m.index + m[0].length;
  }
  words(text.slice(last));
  return parts;
}
function wrapWords(root) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.parentElement.closest("code, .lw, .play, .btn, .kicker, .lbl, h3, .word, .who, .dlg-head, .dlg-panel, .lplay") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const parts = lookupParts(node.nodeValue);
    if (!parts.some(([, es]) => es)) continue;
    const box = document.createElement("span");
    box.innerHTML = parts.map(([t, es]) => es ? `<span class="lw" data-w="${esc(es)}">${esc(t)}</span>` : esc(t)).join("");
    node.replaceWith(...box.childNodes);
  }
}
/* ================================================================ «Я уже учусь в канале» */
// Уроки до выбранного отмечаются пройденными, а их слова встают в повторение не все сразу:
// по 12 слов в день, сначала слова самых свежих уроков. Иначе в первый же день набралось бы несколько сотен.
const JOIN_PER_DAY = 12;
function joinFrom(n) {
  const at = LESSONS.findIndex(L => L.n === n);
  if (at < 1) return 0;
  let lessons = 0, queue = [];
  for (let i = 0; i < at; i++) {
    const L = LESSONS[i];
    if (!P.done[L.id]) { P.done[L.id] = { stars: 1, acc: 0, at: dayStr(), joined: true }; lessons++; }
    L.words.filter(w => w.srs && !P.words[w.es]).forEach(w => queue.push(w));
  }
  queue.reverse().forEach((w, k) => { P.words[w.es] = { s: 1, due: dayNum() + 1 + Math.floor(k / JOIN_PER_DAY), t: nowMin() }; });
  P.joined = true; save();
  return lessons;
}
function joinSheet() {
  closeSheet();
  const el = document.createElement("div"); el.className = "sheet-wrap"; el.dataset.closeSheet = "";
  el.innerHTML = `<div class="sheet" role="dialog" aria-label="Начать с урока"><div class="wrap">
    <div class="word" style="font-family:var(--display);font-size:20px;font-weight:600">С какого урока продолжить?</div>
    <select id="joinfrom" class="search">${LESSONS.map(L => `<option value="${L.n}">Урок ${L.n}. ${esc(L.title)}</option>`).join("")}</select>
    <div class="two"><button class="btn ghost" data-close-sheet>Отмена</button><button class="btn" data-join-go>Продолжить</button></div>
  </div></div>`;
  document.body.appendChild(el);
  const sel = $("#joinfrom"); sel.value = String(LESSONS[Math.min(LESSONS.length - 1, currentIndex())].n);
}

function closeSheet() {
  document.querySelectorAll(".sheet-wrap").forEach(x => x.remove());
  if (typeof closeBookPopover === "function") closeBookPopover();
}
function lookup(es) {
  const w = WORDS.get(es); if (!w) return;
  closeSheet();
  const ex = w.ex?.[0];
  const el = document.createElement("div"); el.className = "sheet-wrap"; el.dataset.closeSheet = "";
  el.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(w.es)}"><div class="wrap">
    ${w.img ? `<img class="pic" src="${w.img}" alt="">` : ""}
    <div class="head${w.img ? " noemo" : ""}">${w.img ? "" : `<span class="emo">${esc(w.emoji)}</span>`}<span><span class="word">${esc(w.es)}</span>${w.pron ? `<br><span class="pron">[${esc(w.pron)}]</span>` : ""}</span>${playBtn(w.say)}</div>
    <div class="tr">${esc(w.ru)}</div>
    ${ex ? `<ul class="exl"><li>${playBtn(ex[0])}<span><span class="es">${esc(ex[0])}</span><small>${esc(ex[1])}</small></span></li></ul>` : ""}
    <button class="btn ghost wide" data-close-sheet>Закрыть</button>
  </div></div>`;
  document.body.appendChild(el);
  say(w.say);
}

document.addEventListener("submit", e => {
  const form = e.target.closest("[data-grammar-form]");
  if (!form) return;
  e.preventDefault();
  const unit = COURSE.grammar.find(u => u.id === view.grammar);
  const group = [...unit.sections.map(s => s.check).filter(Boolean), ...unit.exercises].find(g => g.id === form.dataset.grammarForm);
  if (grammarAttempts.has(grammarKey(unit, group))) return;
  const data = new FormData(form);
  gSubmitGrammarForm(unit,group,group.questions.map((_,i)=>data.get(`q${i}`) || ''));
});
document.addEventListener('pointerdown', e => {
  if(e.target.closest('[data-gchar], [data-gaccent], [data-gno-article], [data-wchar]') && document.activeElement?.matches?.('input, textarea')) e.preventDefault();
});
document.addEventListener("click", e => {
  if (e.target.closest("[data-book-popover-close]")) return closeBookPopover();
  if (!e.target.closest(".book-popover, .book-term-link") && typeof closeBookPopover === "function") closeBookPopover();
  const closed = e.target.closest(".spoiler:not(.open)");
  if (closed) return closed.classList.add("open");
  const lw = e.target.closest(".lw");
  if (lw) return lookup(lw.dataset.w);
  if (e.target.classList.contains("sheet-wrap")) return closeSheet();
  const mask = e.target.closest?.("[data-gcheat-mask]");
  if (mask) return gCheatAction(mask);
  const el = e.target.closest("button, .spoiler, [data-say], [data-line]");
  if (!el) return;
  const d = el.dataset;
  if (courseFolio() && "folioArt" in d) {
    const modal = el.closest(".course-folio")?.querySelector(".folio-art-dialog");
    const picture = el.querySelector("img");
    if (modal && picture && !modal.open) {
      modal.querySelector("img").src = picture.src;
      modal.setAttribute("aria-label", el.getAttribute("aria-label").replace("Увеличить иллюстрацию", "Иллюстрация"));
      modal.querySelector("img").alt = modal.getAttribute("aria-label");
      modal.addEventListener("close", () => { if (el.isConnected) el.focus({preventScroll: true}); }, {once: true});
      modal.showModal();
    }
    return;
  }
  if (courseFolio() && "folioArtClose" in d) return el.closest("dialog")?.close();
  if ("daily" in d) return startDailyPractice(d.daily);
  if ("dailyHome" in d || "openPass" in d || "passLevel" in d || "cityTopic" in d) {
    if (S?.kind === "result") S = null;
    view.tab = "dailyHome" in d ? "home" : "cityTopic" in d ? "course" : "passport";
    view.level = d.cityLevel || d.passLevel || d.openPass || null;
    view.academyTopic = d.cityTopic ?? null;
    render();
    window.scrollTo(0,0);
    return;
  }
  if ("acTopic" in d || "acBack" in d) {
    const previous = view.academyTopic;
    view.academyTopic = d.acTopic ?? null;
    view.level = view.level || levelOf(currentIndex());
    render();
    window.scrollTo(0,0);
    if ("acBack" in d) {
      const card = document.querySelector(`[data-ac-topic="${previous}"]`);
      card?.focus({preventScroll:true});
      card?.scrollIntoView({block:"nearest"});
    } else document.querySelector(".ac-back")?.focus({preventScroll:true});
    return;
  }
  if ("practice" in d || "formToggle" in d) {
    const table = el.closest("table");
    const forms = [...table.querySelectorAll("[data-form-toggle]")];
    const toggle = table.querySelector("[data-practice]");
    const hide = forms.every(btn => btn.getAttribute("aria-expanded") === "true");
    for (const btn of forms) {
      if (el !== toggle && btn !== el) continue;
      const show = el === toggle ? !hide : btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(show));
      btn.querySelector("span").hidden = !show;
      if (!show) btn.setAttribute("aria-label", "Показать форму");
      else btn.removeAttribute("aria-label");
    }
    toggle.textContent = forms.some(btn => btn.getAttribute("aria-expanded") === "false") ? "Показать все" : "Скрыть формы";
    return;
  }
  if ("acLine" in d) {
    const open = el.getAttribute("aria-expanded") !== "true";
    el.setAttribute("aria-expanded", String(open));
    el.textContent = open ? "Скрыть перевод" : "Перевод";
    el.closest(".bubble").classList.toggle("ac-translated", open);
    return;
  }
  if ("gcheatRecall" in d || d.gcheatBlock != null) return gCheatAction(el);
  if ("ctx" in d) { const open = el.closest(".pctx").classList.toggle("full"); return el.setAttribute("aria-expanded", String(open)); }
  if ("retryData" in d) return dataRetry?.();
  if ("refreshData" in d) return location.reload();
  if (d.tab) dataLeave();
  if ("refOpen" in d) { dataLeave();return refGo(d.refOpen); }
  if ("refJump" in d) return refJump(d.refJump);
  if ("refFull" in d) return refFullScreen(el);
  if ("refPrint" in d) return window.print();
  if (d.bookJump) return el.classList.contains("book-term-link") ? bookPopover(el, d.bookJump) : bookJump(d.bookJump);
  if ("bookCopy" in d) return bookCopyBlock(el);
  if (d.bookRate != null) return bookSetAudioRate(el);
  if (d.bookLayout) return bookSetLayout(d.bookLayout);
  if ("bookMarkRead" in d) return bookFinishReading(el);
  if ("bookToggleRead" in d) return bookToggleRead(el);
  if ("bookToggleAll" in d) return bookToggleBookRead(el);
  if ("bookResume" in d) return bookResume();
  if ("bookSaveReflection" in d) {
    const box = el.closest("[data-book-exercise]");
    const chapter = bookCurrentText();
    const ex = chapter?.exercises?.find(x => x.id === box?.dataset.bookExercise);
    if (!chapter || !ex) return;
    try {
      localStorage.setItem(bookReflectionKey(chapter, ex, Number(box.dataset.bookQuestion)), box.querySelector("textarea").value);
      box.querySelector(".book-feedback").textContent = "Ответ сохранён на этом устройстве.";
    } catch { box.querySelector(".book-feedback").textContent = "Не удалось сохранить ответ на этом устройстве."; }
    return;
  }
  if (d.bookPanelTab) { bookSetPanel(d.bookPanelTab); return; }
  if (d.bookChoice != null) {
    const box = el.closest("[data-book-exercise]");
    if (box.dataset.bookCorrect === "true") return;
    box.querySelectorAll("[data-book-choice]").forEach(button => {
      button.setAttribute("aria-pressed", String(button === el));
      button.classList.remove("book-correct", "book-incorrect");
      button.querySelector("[data-book-choice-status]").textContent = button === el ? "Выбрано" : "";
    });
    const feedback = box.querySelector(".book-feedback");
    feedback.textContent = "Ответ выбран. Нажмите «Проверить»."; delete feedback.dataset.result;
    box.querySelector("[data-book-check]").disabled = false;
    return;
  }
  if ("bookCheck" in d) {
    const box = el.closest("[data-book-exercise]");
    const chosen = box.querySelector('[data-book-choice][aria-pressed="true"]');
    const chapter = bookCurrentText();
    const ex = chapter?.exercises?.find(x => x.id === box?.dataset.bookExercise);
    const q = ex?.questions[Number(box?.dataset.bookQuestion)];
    if (!q || !chosen || box.dataset.bookCorrect === "true") return;
    const answer = Number(chosen.dataset.bookChoice);
    const correct = Array.isArray(q.answer) ? q.answer.includes(answer) : answer === q.answer;
    chosen.classList.toggle("book-correct", correct); chosen.classList.toggle("book-incorrect", !correct);
    chosen.querySelector("[data-book-choice-status]").textContent = correct ? "✓ Правильно" : "✕ Неверно";
    const feedback = box.querySelector(".book-feedback");
    feedback.dataset.result = correct ? "correct" : "incorrect";
    feedback.textContent = correct ? `✓ Правильно! ${q.explanation || ""}`.trim() : "✕ Неверно. Выберите другой вариант и проверьте ещё раз.";
    el.disabled = true;
    if (correct) {
      box.dataset.bookCorrect = "true";
      box.querySelectorAll("[data-book-choice]").forEach(button => { button.disabled = true; });
      const root = box.closest("[data-book-chapter-view]"), progress = root.querySelector("[data-book-progress]");
      if (progress) {
        const done = root.querySelectorAll('[data-book-correct="true"]').length;
        const total = root.querySelectorAll("[data-book-check]").length;
        progress.textContent = `Выполнено: ${done} из ${total}`;
      }
    }
    return;
  }
  if ("gmain" in d) { stopSpeech(); gSave(); G = null; view.grammar = null; view.tab = "home"; view.confirmReset = false; render(); window.scrollTo(0,0); return; }
  if (d.gnextUnit) return gStartNextUnit(d.gnextUnit);
  if (d.gstart) return gStart(G?.unit || view.grammar, d.gstart);
  if ("gresume" in d) return gStart(view.grammar, "all", true);
  if ("gexit" in d) return gExit();
  if ("greviewTheory" in d) return gReviewTheory();
  if ("greviewMistake" in d) return gReturnToMistake();
  if ("greviewBack" in d) return gReviewMove(-1);
  if ("greviewNext" in d) return gReviewMove(1);
  if ("grepeatExercise" in d) return gRepeatExercise();
  if (d.gslot != null) return gSelectGap(+d.gslot);
  if (d.gslotValue != null) return gSelectGapValue(+d.slot,d.gslotValue);
  if (d.gslotChoice != null) return gSelectGap(+d.slot,+d.gslotChoice);
  if (d.gadd != null) return gBuild('add',+d.gadd);
  if (d.gremove != null) return gBuild('remove',+d.gremove);
  if ("gart" in d) return gOpenArt();
  if ("gartClose" in d) return document.querySelector('#g-art-modal')?.close();
  if ("gback" in d) return gMove(-1);
  if ("gnext" in d) return gMove(1);
  if ("gcheck" in d) return gCheck();
  if ("gnoArticle" in d) return gNoArticle();
  if ("gfeedbackToggle" in d) return gToggleFeedback();
  if ("ghideKeyboard" in d) return gHideKeyboard();
  if ("gretryMistakes" in d) return gRetry();
  if (d.gvalue != null && G) return gPickValue(d.gvalue);
  if (d.gpick != null && G) return gPick(+d.gpick);
  if (d.gchar && G) return gInsertChar(el);
  if (d.gsec != null) { document.getElementById(`gsec-${d.gsec}`)?.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"}); return; }
  if (d.grammar) { view.grammar = d.grammar; view.tab = "grammar"; render(); window.scrollTo(0, 0); return; }
  if ("grammarList" in d) { gSave(); G = null; view.grammar = null; view.tab = "grammar"; render(); window.scrollTo(0, 0); return; }
  if (d.gretry) {
    grammarAttempts.delete(`${view.grammar}/${d.gretry}`);
    grammarDrafts.delete(`${view.grammar}/${d.gretry}`);
    render();
    document.querySelector(`[data-grammar-form="${d.gretry}"] input`)?.focus();
    return;
  }
  if (d.gaccent) return gInsertChar(el);
  if (el.classList.contains("spoiler")) return el.classList.remove("open");
  if ("closeSheet" in d) return closeSheet();
  if ("join" in d) return joinSheet();
  if ("joinGo" in d) {
    const lessons = joinFrom(+$("#joinfrom").value); closeSheet(); view.tab = "course"; render();
    return toast(lessons ? `Пройдено уроков: ${lessons}` : "Начнём с первого урока");
  }
  if (d.say != null) return say(d.say, { slow: "slow" in d, voice: d.voice || null });
  if ("dlgAll" in d) return dlgMain();
  if ("dlgPick" in d) return dlgPick(el.closest("[data-dlg]"));
  if ("dlgTr" in d) return dlgTranslate(el);
  if (d.dlgRate) return dlgSetRate(+d.dlgRate);
  if (d.line != null) return dlgSolo(el.closest("[data-dlg]"), +d.line);
  if ("toggleTr" in d) {
    const box = el.closest("[data-dlg]"), hidden = box.querySelector("[data-hidden-text]");
    if (hidden && hidden.hidden) { hidden.hidden = false; el.textContent = "Перевод"; return; }
    el.setAttribute("aria-pressed", box.classList.contains("hide-tr"));
    box.classList.toggle("hide-tr"); return;
  }
  if (d.level) { view.academyTopic = null; view.level = d.level; view.tab = "course"; render(); window.scrollTo(0, 0); return; }
  if (d.bookSeries) return bookSeriesGo(d.bookSeries);
  if (d.startVolume) {
    const book = bookById(d.startVolume);
    if (!book) return;
    const pos = bookResumePosition(book);
    return bookGo(book.level, book.id, pos?.chapter || book.chapters[0]?.id, pos?.block ?? null);
  }
  if (d.seriesResume) {
    const book = bookById(d.seriesResume);
    const pos = book && bookResumePosition(book);
    if (pos) return bookGo(book.level, book.id, pos.chapter, pos.block);
  }
  if (d.bookLevel) return bookGo(d.bookLevel);
  if (d.bookId) return bookGo(bookById(d.bookId)?.level || view.bookLevel, d.bookId);
  if (d.bookChapter) return bookGo(view.bookLevel, view.book, d.bookChapter);
  if (d.bookNav === "levels") return bookGo();
  if (d.bookNav === "level") return bookGo(view.bookLevel);
  if (d.bookNav === "chapters") return bookGo(view.bookLevel, view.book);
  if (d.videoLevel) return videoGo(d.videoLevel);
  if (d.videoSeries) return videoGo(null, d.videoSeries);
  if (d.video) return videoGo(null, null, d.video);
  if (d.tab === "videos") return videoGo();
  if (d.tab) { if (d.tab === "books") return bookGo(); if (d.tab === "course") view.academyTopic = view.level = null; if (d.tab === "grammar") view.grammar = null; view.tab = d.tab; view.confirmReset = false; render(); window.scrollTo(0, 0); return; }
  if (d.placement != null) return startPlacement(d.placement);
  if (d.placementMap != null) {
    view.academyTopic = d.placementMap;
    view.level = S.scope.level;
    S = null;
    render();
    document.getElementById("unit-" + d.placementMap)?.scrollIntoView({ block: "start" });
    return;
  }
  if (d.lesson != null) {
    const i = +d.lesson;
    if (unitClosed(i)) return toast("Эта тема скоро откроется");
    if (!isOpen(i) && !("free" in d)) return toast(`Сначала пройдите урок ${LESSONS[i - 1].n}`);
    return startLesson(i);
  }
  if ("home" in d) { S = null; view.tab = "course"; view.level = null; view.academyTopic = null; render(); window.scrollTo(0,0); return; }
  if ("quit" in d) { clearTimeout(autoTimer); stopSpeech(); S = null; render(); return; }
  if (d.goal) { P.goal = +d.goal; save(); render(); return; }
  if ("sync" in d) { push(true).then(() => toast("Сохранено")); return; }
  if ("logout" in d) return signOut();
  if ("autoDlg" in d) { P.autoDlg = P.autoDlg === false; save(); render(); return; }
  if ("sound" in d) { P.sound = P.sound === false; save(); render(); if (P.sound) sfx(true); return; }
  if ("reportsClear" in d) { P.reports = []; save(); render(); return; }
  if (d.reset) {
    if (d.reset === "ask") view.confirmReset = true;
    else { if (d.reset === "yes") { resetProgress(); toast("Прогресс сброшен"); } view.confirmReset = false; }
    return render();
  }
  if (!S || S.kind === "result") return;
  if ("restartLesson" in d) { clearLessonDraft(); return startLesson(S.li, { fresh: true }); }
  if ("prev" in d) return prev();
  if ("noaudio" in d) return useNoAudio();
  if ("audioOn" in d) return audioBack();
  if ("audioRetry" in d) return retryAudio();
  if ("srcPlay" in d) return srcPlay();
  const st = S.steps[S.at], s = S.state;
  if ("srcPeek" in d && s && !s.result) { s.peek = true; s.srcOpen = true; return render(); }
  if ("srcTr" in d) { const box = el.closest(".srcbox")?.querySelector(".dlg"); const on = el.getAttribute("aria-pressed") !== "true";
    el.setAttribute("aria-pressed", on); box?.classList.toggle("hide-tr", !on); return; }
  if ("whint" in d && s && !s.result) return writeHint();
  if ("cosample" in d && s && !s.result) return composeGive();
  if (d.opt != null && !s.result) { s.pick = +d.opt; return answer(s.pick === st.correct, st); }
  if (d.pick != null && !s.result) return buildPick(+d.pick);
  if (d.m && !s.result) { const [side, k] = d.m.split(":"); return matchPick(side, +k); }
  if (d.sg != null && !s.result) return sortPick(+d.sg);
  if (d.wchar && !s.result) return wInsert(d.wchar);
  if ("wgive" in d) return writeGive();
  if ("report" in d && s?.result && !s.reported) { addReport(st, s.value); s.reported = true; return render(); }
  if ("hint" in d && !s.result) return hint();
  if ("primary" in d || "next" in d) return primary();
});
document.addEventListener("input", e => {
  if (e.target.id === "ref-search") { refQuery=e.target.value;return refFilter(); }
  if (e.target.id === "ref-person") return refChangePerson(e.target.value);
  if (e.target.dataset.ggap != null && G) {
    const response = gResponse(G.steps[G.at]);
    if (!response.checked) {
      response.gapValues = [...document.querySelectorAll('[data-ggap]')].map(input=>input.value.trim());
      response.value = response.gapValues.every(Boolean) ? response.gapValues.join(' ') : '';
      gSave(); const check = $('[data-gcheck]'); if(check) check.disabled = !response.value;
    }
    return;
  }
  if (e.target.id === "g-answer" && G) {
    const response = gResponse(G.steps[G.at]);
    if (!response.checked) { response.value = e.target.value; gSave(); const check = $("[data-gcheck]"); if (check) check.disabled = !response.value.trim(); document.querySelector('[data-gno-article]')?.setAttribute('aria-pressed',String(grammarNormalize(response.value)==='без артикля')); }
    if(e.target.tagName === 'TEXTAREA') gSyncViewport();
    return;
  }
  const grammarForm = e.target.closest("[data-grammar-form]");
  if (grammarForm) {
    const key = `${view.grammar}/${grammarForm.dataset.grammarForm}`, values = grammarDrafts.get(key) || [];
    if (/^q\d+$/.test(e.target.name)) { values[+e.target.name.slice(1)] = e.target.value; grammarDrafts.set(key, values); }
    return;
  }
  if (e.target.id === "letter") { const v = e.target.value; e.target.value = ""; return mfLetter(v.slice(-1)); }
  if ((e.target.id === "wans" || e.target.id === "coans") && S?.state && !S.state.result) { S.state.value = e.target.value; S.state.flash = false; return wSync(); }
  if (e.target.id === "book-shelf-search") return bookFilterShelf(e.target);
});
document.addEventListener("focusout", () => { if(G) setTimeout(gSyncViewport,0); });
document.addEventListener("focusin", e => {
  if(G && e.target.dataset?.ggap != null) {
    G.gapIndex = +e.target.dataset.ggap;
    e.target.closest?.('.gfill-sentence')?.querySelectorAll('[data-gchar]').forEach(button=>button.dataset.gfield=e.target.id);
  }
  if(G) { gSyncViewport(); setTimeout(gSyncViewport,0); }
});
document.addEventListener("keydown", e => {
  // Do not let the lesson's global Enter shortcut advance behind the image modal,
  // or replace native keyboard activation of controls in the folio.
  if (document.querySelector(".folio-art-dialog[open]")) return;
  if (courseFolio() && e.key === "Enter" && e.target.closest?.(".course-folio button, .course-folio summary")) return;
  const bookTab = e.target.closest?.("[data-book-panel-tab]");
  if (bookTab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const name = e.key === "Home" ? "analysis" : e.key === "End" ? "exercises" : bookTab.dataset.bookPanelTab === "analysis" ? "exercises" : "analysis";
    bookSetPanel(name, true); return;
  }
  if (document.querySelector('#g-art-modal[open]')) return;
  if (e.key === "Escape") closeSheet();
  if (G && !G.ended) {
    if(e.key === 'Enter' && e.target.dataset?.ggap != null && !e.shiftKey) {
      const allGaps = [...document.querySelectorAll('[data-ggap]')];
      const cur = +e.target.dataset.ggap;
      const next = $(`[data-ggap="${cur + 1}"]`) || allGaps.find(el => !el.value.trim() && +el.dataset.ggap !== cur);
      if(next) { e.preventDefault(); next.focus(); return; }
    }
    if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.gcheatMask) { e.preventDefault(); gCheatAction(e.target); return; }
    if (e.key === "Enter" && !e.shiftKey && !e.target.closest("summary,button,[data-gcheat-mask]")) { e.preventDefault(); const s = G.steps[G.at]; return s.type === "question" && !gResponse(s).checked ? gCheck() : gMove(1); }
    if (!["INPUT","TEXTAREA"].includes(e.target.tagName) && /^[1-9]$/.test(e.key)) { const option = $(`[data-gposition="${+e.key - 1}"]`); if (option && !option.disabled) option.click(); }
    return;
  }
  if (!S || S.kind === "result") return;
  const st = S.steps[S.at], s = S.state;
  if (e.key === "Enter" && e.target.id === "coans") return;   // в письме Enter — новая строка
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    const btn = $("[data-primary], [data-next]"); if (btn && !btn.disabled) primary();
    return;
  }
  if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
  if (st.type === "mc" && !s.result && /^[1-9]$/.test(e.key) && +e.key <= st.options.length) { s.pick = +e.key - 1; answer(s.pick === st.correct, st); }
});

document.addEventListener("toggle", e => {
  if (G && e.target.classList?.contains("gplay-family")) { G.treeOpen = e.target.open; gSave(); }
  if (S?.state && e.target.matches?.("details[data-src]")) S.state.srcOpen = e.target.open;   // источник открыт — так и останется после ответа
}, true);
document.addEventListener("play", e => {
  if (!e.target?.classList?.contains("book-audio-el")) return;
  audioQueue = []; dlgReset(); hush();
  stopBookAudio(e.target);
}, true);
const academyPreview = COURSE.preview && typeof location !== "undefined" && /^#academy(?:\/(A[012])(?:\/(\d+))?)?$/.exec(location.hash);
if (COURSE.preview && typeof location !== "undefined" && ["#today","#passport"].includes(location.hash)) {
  view.tab = location.hash === "#today" ? "home" : "passport";
} else if (academyPreview) {
  view.tab = "course";
  view.level = academyPreview[1] || null;
  view.academyTopic = academyPreview[2] || null;
} else if (!refSync() && !bookSync()) navRestore();
render();
