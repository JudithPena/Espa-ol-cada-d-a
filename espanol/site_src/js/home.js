/* ================================================================ отрисовка: главная */
/* Значки интерфейса одной толщины: панели, списки и дорожки уроков. */
const UI_ICONS = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  star: '<path d="M12 3.2l2.700 5.600 6.100.8-4.500 4.300 1.100 6.100L12 17.100 6.600 20l1.100-6.100L3.200 9.600l6.100-.8z"/>',
  theory: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>',
  practice: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  recap: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  course: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>',
  stats: '<path d="M4 20h16M7 16v-4M12 16V7M17 16v-7"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  pause: '<path d="M8.500 5v14M15.500 5v14"/>',
  repeat: '<path d="M4 5v5h5"/><path d="M4.500 10a8 8 0 1 1-.5 4"/>',
  captions: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M7 11h6M16 11h1M7 15h2M12 15h5"/>',
  speed: '<path d="M4 17a8.500 8.500 0 1 1 16 0"/><path d="M12 15l4-5"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  silent: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
  expand: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M10 9l5 3-5 3z"/>',
};
const uiIcon = name => `<svg class="gi" aria-hidden="true" viewBox="0 0 24 24">${UI_ICONS[name]}</svg>`;
/* Тёмная карточка «что делать сейчас»: одна на экран, с одной главной кнопкой. art — эмодзи или готовый <img>. */
function heroCard({kicker, title, text, art = "", done, total, label, actions, tag = "h2"}) {
  return `<section class="ghero" aria-label="Текущий урок"><div class="ghero-text"><p class="ghero-kicker">${kicker}</p><${tag}>${esc(title)}</${tag}><p>${esc(text)}</p></div><span class="ghero-art" aria-hidden="true">${art}</span>
    <div class="ghero-progress"><progress max="${total}" value="${done}" aria-label="${label}"></progress><span>${done} из ${total}</span></div><div class="ghero-actions">${actions}</div></section>`;
}
function topBar() {
  return `<header class="top"><div class="wrap">
    <button class="brand" data-tab="home" aria-label="${esc(COURSE.title)}${COURSE.preview ? " тест" : ""} — на главную">${esc(COURSE.title).replace("cada día", "<span>cada día</span>")}${COURSE.preview ? ' <span class="tag">тест</span>' : ""}</button>
  </div></header>`;
}
function tabsBar() {
  const tab = (id, label, current) => `<button class="tab" data-tab="${id}" ${current ? 'aria-current="page"' : ""}>${uiIcon(id)}${label}</button>`;
  return `<nav class="tabs" aria-label="Разделы"><div class="wrap">
    ${tab("home", "Главная", !["course", "stats"].includes(view.tab))}${tab("course", "Курс", view.tab === "course")}${tab("stats", "Прогресс", view.tab === "stats")}
  </div></nav>`;
}
function stepTitle(L) { return `${L.emoji} ${L.kindLabel}${L.words.length ? " · " + words(L.words.length) : ""}`; }
const rowNote = L => L.goal ? esc(L.goal) : stepTitle(L);

const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1"];   // C2 в курсе не будет (решение автора 13.11.2026)
const LEVEL_NAMES = {A0: "Первые шаги", A1: "Повседневная жизнь", A2: "Свободнее по‑испански", B1: "Уверенный разговор", B2: "Говорить обо всём"};
const levelOf = i => COURSE.units.find(u => u.number === LESSONS[i].unit)?.level;
function levelStats(lv) {
  const idx = LESSONS.map((L, i) => levelOf(i) === lv ? i : -1).filter(i => i >= 0);
  return { n: idx.length, done: idx.filter(isDone).length, closed: idx.every(unitClosed) };
}

/* Урок, который открывает «Мой курс» на этом уровне: первый непройденный по порядку. */
function nextLesson(lv) {
  const ci = currentIndex(), ids = LESSONS.flatMap((_, i) => levelOf(i) === lv ? [i] : []);
  return lv === levelOf(ci) ? ci : ids.find(i => !isDone(i) && isOpen(i)) ?? ids.find(i => !isDone(i)) ?? ids[0];
}
/* Урок «вы здесь»: на уровне, который ученик открывал последним, иначе первый непройденный. */
function hereLesson() {
  const last = lastLevel(), chosen = last && nextLesson(last);
  return chosen != null && isOpen(chosen) && !isDone(chosen) ? chosen : currentIndex();
}
/* Картина главной и оттенок фона меняются по местному времени ученика. */
const homeTime = hour => hour < 5 || hour >= 22 ? "night" : hour < 11 ? "morning" : hour < 17 ? "day" : "evening";
const homePhoto = hour => `home-${homeTime(hour)}`;
/* Картина раздела с заголовком на карточке, как на главной. */
const sectionCover = (art, card) => `<div class="scover"><img src="academy/${art}.webp" alt="" fetchpriority="high"><div class="scover-card">${card}</div></div>`;
/* Продолжение урока — одна строка под уровнями: сами уровни на главной важнее. */
function homeResume() {
  const i = hereLesson(), L = LESSONS[i];
  if (!L) return "";
  const lv = levelOf(i), topics = COURSE.units.filter(u => u.level === lv && LESSONS.some(l => l.unit === u.number));
  const ids = LESSONS.flatMap((l, k) => l.unit === L.unit ? [k] : []);
  const action = isOpen(i) ? `<button class="btn" data-lesson="${i}">${isDone(i) ? "Повторить" : levelStats(lv).done ? "Продолжить" : "Начать урок"}</button>` : '<button class="btn" data-tab="course">Открыть курс</button>';
  return `<section class="home-resume" aria-label="Текущий урок"><p><small>${lv}, тема ${topics.findIndex(u => u.number === L.unit) + 1} · ${ids.filter(isDone).length} из ${ids.length}</small><b>${esc(briefTitle(L))}</b></p>${action}</section>`;
}
/* «Открытка»: картина времени суток во всю ширину, на ней уровни курса, ниже текущий урок и остальные разделы. */
function homeView() {
  const stats = LEVELS.map(lv => ({lv, ...levelStats(lv)})), ready = stats.filter(s => s.n && !s.closed), soon = stats.filter(s => !ready.includes(s));
  const level = ({lv, n, done}) => `<li><button data-level="${lv}"><img src="academy/${LEVEL_NAMES[lv] ? lv : "A2"}-card.webp" alt=""><span class="home-level"><b>${lv}</b><strong>${LEVEL_NAMES[lv] || ""}</strong>
    <small>${done} из ${n}<span class="gsr"> ${plural(n, "урока", "уроков", "уроков")}</span></small><progress max="${n}" value="${done}" aria-hidden="true"></progress></span></button></li>`;
  const soonLevel = ({lv}) => `<li><div class="home-next"><span class="home-next-art" aria-hidden="true"><img src="academy/${lv}-card.webp" alt=""><i>${uiIcon("lock")}</i></span><span class="home-level"><b>${lv}</b><small>Скоро</small></span></div></li>`;
  const door = (tab, title, text, art) => `<li><button class="home-door" data-tab="${tab}"><span><b>${title}</b><small>${text}</small></span>${art}</button></li>`;
  const grammar = COURSE.grammar || [], videos = COURSE.videos;
  const time = homeTime(new Date().getHours());
  return `<div class="home" data-time="${time}"><img class="home-photo" src="academy/home-${time}.webp" alt="" fetchpriority="high">
    <section class="home-course"><div class="home-head"><h1>Курс по уровням</h1></div><ul class="home-levels">${ready.map(level).join("")}${soon.map(soonLevel).join("")}</ul></section>
    ${homeResume()}
    <section><h2>Больше испанского</h2><ul class="home-doors">
      ${door("grammar", "Грамматика", `${grammar.filter(gUnitComplete).length} из ${grammar.length} ${plural(grammar.length, "урока", "уроков", "уроков")}`, '<span class="home-tiles" aria-hidden="true"></span>')}
      ${door("books", "Разбор книг", "С переводом и объяснениями", '<img class="home-covers" src="academy/books.webp" alt="">')}
      ${videos.length ? door("videos", "Разбор видео", videos.some(v => v.interactive) ? "С живыми субтитрами" : `${videos.length} ${plural(videos.length, "разбор", "разбора", "разборов")} с переводом`, `<span class="home-round" aria-hidden="true">${uiIcon("video")}</span>`) : ""}
    </ul></section>
    <p class="home-credit">Озвучка: <a href="https://elevenlabs.io" target="_blank" rel="noopener">elevenlabs.io</a></p></div>`;
}

function lessonRow(i, free = false) {
  const L = LESSONS[i], d = P.done[L.id], open = free || isOpen(i), cur = i === currentIndex() && !d;
  const cls = d ? "done" : cur ? "current" : open ? "open" : "locked";
  const right = d ? `<span class="stars" aria-label="${d.stars} из 3">${"★".repeat(d.stars)}${"☆".repeat(3 - d.stars)}</span>` : cur ? `<span class="go">Начать</span>` : open ? "" : "🔒";
  return `<li><button class="step ${cls}" data-lesson="${i}"${free ? " data-free" : ""}><span class="node">${d ? "✓" : L.emoji}</span>
    <span class="t"><b>${lessonNumber(L)}. ${esc(L.title)}</b><small>${rowNote(L)}</small></span>${right}</button></li>`;
}

