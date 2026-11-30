/* ================================================================ отрисовка: главная */
function topBar() {
  const g = Math.min(1, todayXP() / P.goal), c = 2 * Math.PI * 12, st = streakNow();
  return `<header class="top"><div class="wrap">
    <button class="brand" data-tab="home" aria-label="${esc(COURSE.title)}${COURSE.preview ? " тест" : ""} — на главную">${esc(COURSE.title).replace("cada día", "<span>cada día</span>")}${COURSE.preview ? ' <span class="tag">тест</span>' : ""}</button>
    <span class="chip ${st ? "fire" : "off"}" title="Дней подряд">🔥 ${st}</span>
    <span class="chip" title="Опыт">⚡ ${P.xp}</span>
    <svg class="ring" viewBox="0 0 30 30" role="img" aria-label="Цель дня: ${todayXP()} из ${P.goal} опыта"><circle class="bgc" cx="15" cy="15" r="12"/><circle class="fg" cx="15" cy="15" r="12" stroke-dasharray="${g * c} ${c}"/></svg>
  </div></header>`;
}
function tabsBar() {
  const due = dueWords().length;
  const t = (id, ico, label, badge = "") => `<button class="tab" data-tab="${id}" ${view.tab === id ? 'aria-current="page"' : ""}><span class="ico">${ico}</span>${label}${badge}</button>`;
  const homeTab = `<button class="tab" data-tab="home" ${["home", "grammar", "grammar-reference", "videos", "video-level", "video-series", "video", "books", "book-level", "book-chapters", "book"].includes(view.tab) ? 'aria-current="page"' : ""}><span class="ico">🏠</span>Главная</button>`;
  return `<nav class="tabs" aria-label="Разделы"><div class="wrap">
    ${homeTab}${t("course", "🗺️", "Курс")}${t("review", "🔁", "Повторить", due ? `<span class="badge">${due > 99 ? "99+" : due}</span>` : "")}
    ${t("words", "📚", "Слова")}${t("stats", "📈", "Прогресс")}
  </div></nav>`;
}
function stepTitle(L) { return `${L.emoji} ${L.kindLabel}${L.words.length ? " · " + words(L.words.length) : ""}`; }
const rowNote = L => L.goal ? esc(L.goal) : stepTitle(L);

const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1"];   // C2 в курсе не будет (решение автора 13.11.2026)
const levelOf = i => COURSE.units.find(u => u.number === LESSONS[i].unit)?.level;
function levelStats(lv) {
  const idx = LESSONS.map((L, i) => levelOf(i) === lv ? i : -1).filter(i => i >= 0);
  return { n: idx.length, done: idx.filter(isDone).length, closed: idx.every(unitClosed) };
}

function homeView() {
  let html = `<h2 class="sech">Курс по уровням</h2><div class="levels">${LEVELS.map(lv => {
    const st = levelStats(lv);
    if (!st.n || st.closed) return `<div class="lvl soon" aria-label="Уровень ${lv}, скоро"><b>${lv}</b><small>скоро</small></div>`;
    return `<button class="lvl" data-level="${lv}"><b>${lv}</b><small>${st.done} из ${st.n} уроков</small><div class="bar"><i style="width:${Math.round(st.done / st.n * 100)}%"></i></div></button>`;
  }).join("")}</div>`;
  html += `<h2 class="sech">Ещё</h2><div class="menu">
    <button class="mcard" data-tab="grammar"><span class="mi">📐</span><span><b>Грамматика</b><small>${(COURSE.grammar || []).length} ${plural((COURSE.grammar || []).length, "урок", "урока", "уроков")}</small></span><span aria-hidden="true">›</span></button>
    ${COURSE.videos.length ? `<button class="mcard" data-tab="videos"><span class="mi">🎬</span><span><b>Разбор видео</b><small>${COURSE.videos.some(v => v.interactive) ? "Интерактивные субтитры и разборы видео" : `${COURSE.videos.length} ${plural(COURSE.videos.length, "разбор", "разбора", "разборов")}: фразы, слова и перевод`}</small></span><span aria-hidden="true">›</span></button>` : ""}
    <button class="mcard" data-tab="books"><span class="mi">📚</span><span><b>Разбор книг</b><small>Книги, перевод и объяснения</small></span><span aria-hidden="true">›</span></button>
  </div>`;
  return html;
}

function lessonRow(i, free = false) {
  const L = LESSONS[i], d = P.done[L.id], open = free || isOpen(i), cur = i === currentIndex() && !d;
  const cls = d ? "done" : cur ? "current" : open ? "open" : "locked";
  const right = d ? `<span class="stars" aria-label="${d.stars} из 3">${"★".repeat(d.stars)}${"☆".repeat(3 - d.stars)}</span>` : cur ? `<span class="go">Начать</span>` : open ? "" : "🔒";
  return `<li><button class="step ${cls}" data-lesson="${i}"${free ? " data-free" : ""}><span class="node">${d ? "✓" : L.emoji}</span>
    <span class="t"><b>${L.n}. ${esc(L.title)}</b><small>${rowNote(L)}</small></span>${right}</button></li>`;
}

