/* ================================================================ отрисовка: главная */
/* Значки интерфейса одной толщины: панели, списки и дорожки уроков. */
const UI_ICONS = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  theory: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13"/>',
  practice: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  recap: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  course: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>',
  stats: '<path d="M4 20h16M7 16v-4M12 16V7M17 16v-7"/>',
  streak: '<path d="M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2.300-4.500.2 1.500.9 2.300 1.700 2.500C10 9 10.500 5.500 12 3z"/>',
  xp: '<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M10 9l5 3-5 3z"/>',
};
const uiIcon = name => `<svg class="gi" aria-hidden="true" viewBox="0 0 24 24">${UI_ICONS[name]}</svg>`;
/* Тёмная карточка «что делать сейчас»: одна на экран, с одной главной кнопкой. art — эмодзи или готовый <img>. */
function heroCard({kicker, title, text, art = "", done, total, label, actions, tag = "h2"}) {
  return `<section class="ghero" aria-label="Текущий урок"><div class="ghero-text"><p class="ghero-kicker">${kicker}</p><${tag}>${esc(title)}</${tag}><p>${esc(text)}</p></div><span class="ghero-art" aria-hidden="true">${art}</span>
    <div class="ghero-progress"><progress max="${total}" value="${done}" aria-label="${label}"></progress><span>${done} из ${total}</span></div><div class="ghero-actions">${actions}</div></section>`;
}
function topBar() {
  const g = Math.min(1, todayXP() / P.goal), c = 2 * Math.PI * 12, st = streakNow();
  return `<header class="top"><div class="wrap">
    <button class="brand" data-tab="home" aria-label="${esc(COURSE.title)}${COURSE.preview ? " тест" : ""} — на главную">${esc(COURSE.title).replace("cada día", "<span>cada día</span>")}${COURSE.preview ? ' <span class="tag">тест</span>' : ""}</button>
    <span class="chip ${st ? "fire" : "off"}" title="Дней подряд">${uiIcon("streak")}<span class="gsr">Дней подряд: </span>${st}</span>
    <span class="chip xp" title="Опыт">${uiIcon("xp")}<span class="gsr">Опыт: </span>${P.xp}</span>
    <svg class="ring" viewBox="0 0 30 30" role="img" aria-label="Цель дня: ${todayXP()} из ${P.goal} опыта"><circle class="bgc" cx="15" cy="15" r="12"/><circle class="fg" cx="15" cy="15" r="12" stroke-dasharray="${g * c} ${c}"/></svg>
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
const LEVEL_NAMES = {A0: "Первые шаги", A1: "Повседневная жизнь", A2: "Свободнее по-испански"};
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
function homeHero() {
  const last = lastLevel(), chosen = last && nextLesson(last), here = chosen != null && isOpen(chosen) && !isDone(chosen);
  const i = here ? chosen : currentIndex(), L = LESSONS[i];
  if (!L) return "";
  const lv = levelOf(i), topics = COURSE.units.filter(u => u.level === lv && LESSONS.some(l => l.unit === u.number));
  const ids = LESSONS.flatMap((l, k) => l.unit === L.unit ? [k] : []), stats = levelStats(lv);
  const action = isOpen(i) ? `<button class="btn" data-lesson="${i}">${isDone(i) ? "Повторить" : stats.done ? "Продолжить" : "Начать урок"}</button>` : '<button class="btn" data-tab="course">Открыть курс</button>';
  return heroCard({kicker: `Курс ${lv}, тема ${topics.findIndex(u => u.number === L.unit) + 1} из ${topics.length}`, title: briefTitle(L), text: L.goal || L.title, art: `<img src="academy/topic-${L.unit}.webp" alt="">`,
    done: ids.filter(isDone).length, total: ids.length, label: "Пройдено уроков темы", actions: action});
}
function homeView() {
  const stats = LEVELS.map(lv => ({lv, ...levelStats(lv)})), ready = stats.filter(s => s.n && !s.closed), soon = stats.filter(s => !ready.includes(s));
  const level = ({lv, n, done}) => `<li><button class="glesson${done === n ? " gcomplete" : ""}" data-level="${lv}"><span class="gdot">${lv}</span><span><b>${LEVEL_NAMES[lv] || lv}</b><small>${done} из ${n} ${plural(n, "урока", "уроков", "уроков")}</small><progress max="${n}" value="${done}" aria-hidden="true"></progress></span>${uiIcon(done === n ? "check" : "next")}</button></li>`;
  const section = (tab, icon, title, text) => `<li><button class="glesson" data-tab="${tab}"><span class="gdot">${uiIcon(icon)}</span><span><b>${title}</b><small>${text}</small></span>${uiIcon("next")}</button></li>`;
  const grammar = COURSE.grammar || [], videos = COURSE.videos;
  return `<div class="home">${homeHero()}${dailyButton()}
    <section class="home-card home-levels"><h2>Курс по уровням</h2><ol class="gtrack">${ready.map(level).join("")}</ol>${soon.length ? `<p class="home-soon">Скоро: ${soon.map(s => s.lv).join(", ")}</p>` : ""}</section>
    <section class="home-card home-sections"><h2>Разделы</h2><ul class="gtrack">
      ${section("grammar", "practice", "Грамматика", `${grammar.filter(gUnitComplete).length} из ${grammar.length} ${plural(grammar.length, "урока", "уроков", "уроков")}`)}
      ${videos.length ? section("videos", "video", "Разбор видео", videos.some(v => v.interactive) ? "Интерактивные субтитры и разборы видео" : `${videos.length} ${plural(videos.length, "разбор", "разбора", "разборов")}: фразы, слова и перевод`) : ""}
      ${section("books", "theory", "Разбор книг", "Книги, перевод и объяснения")}
    </ul></section></div>`;
}

function lessonRow(i, free = false) {
  const L = LESSONS[i], d = P.done[L.id], open = free || isOpen(i), cur = i === currentIndex() && !d;
  const cls = d ? "done" : cur ? "current" : open ? "open" : "locked";
  const right = d ? `<span class="stars" aria-label="${d.stars} из 3">${"★".repeat(d.stars)}${"☆".repeat(3 - d.stars)}</span>` : cur ? `<span class="go">Начать</span>` : open ? "" : "🔒";
  return `<li><button class="step ${cls}" data-lesson="${i}"${free ? " data-free" : ""}><span class="node">${d ? "✓" : L.emoji}</span>
    <span class="t"><b>${lessonNumber(L)}. ${esc(L.title)}</b><small>${rowNote(L)}</small></span>${right}</button></li>`;
}

