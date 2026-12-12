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
  const t = (id, ico, label) => `<button class="tab" data-tab="${id}" ${view.tab === id ? 'aria-current="page"' : ""}><span class="ico">${ico}</span>${label}</button>`;
  const homeTab = `<button class="tab" data-tab="home" ${["home", "passport", "grammar", "grammar-reference", "videos", "video-level", "video-series", "video", "books", "book-series", "book-level", "book-chapters", "book"].includes(view.tab) ? 'aria-current="page"' : ""}><span class="ico">🏠</span>Главная</button>`;
  return `<nav class="tabs" aria-label="Разделы"><div class="wrap">
    ${homeTab}${t("course", "🗺️", "Курс")}${t("stats", "📈", "Прогресс")}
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

// A stamp belongs to a course topic, including topics credited by placement tests.
const passportCities = [
  "Madrid","Toledo","Segovia","Salamanca","Valladolid","Burgos","Logroño","Zaragoza","Barcelona",
  "Girona","Tarragona","Castellón","Valencia","Alicante","Murcia","Cartagena","Almería","Granada",
  "Málaga","Marbella","Algeciras","Cádiz","Sevilla","Córdoba",
  "Jaén","Ciudad Real","Cuenca","Teruel","Huesca","Pamplona","San Sebastián","Bilbao","Santander",
  "Oviedo","Gijón","Lugo","A Coruña","Santiago de Compostela","Vigo","León","Ávila","Cáceres","Mérida"
];
const passportCity = u => passportCities[u.number] || u.title;
function passportTopics() {
  const byUnit = new Map();
  LESSONS.forEach((lesson,i) => {
    const t = byUnit.get(lesson.unit) || {count:0, done:0};
    t.count++;
    if (isDone(i)) t.done++;
    byUnit.set(lesson.unit,t);
  });
  return COURSE.units.filter(u => byUnit.has(u.number)).map(u => {
    const {count, done} = byUnit.get(u.number);
    return {u, city:passportCity(u), count, done, earned:count === done};
  });
}
function passportSeal(t) {
  const {u, city, earned} = t;
  const designs = [
    "M5 34h54M10 34V18h13v16m18 0V18h13v16M23 18l9-8 9 8M26 34v-7a6 6 0 0 1 12 0v7M16 23v4m32-4v4M32 10V4h6",
    "M7 34h50M12 34V14l5-9 5 9v20m20 0V14l5-9 5 9v20M22 19l10-8 10 8M27 34v-6a5 5 0 0 1 10 0v6M16 18h2m28 0h2",
    "M5 9h54M5 13h54M7 34V13m50 0v21M7 24a5 5 0 0 1 10 0v10V24a5 5 0 0 1 10 0v10V24a5 5 0 0 1 10 0v10V24a5 5 0 0 1 10 0v10V24a5 5 0 0 1 10 0",
    "M4 34h56M9 34V16h46v18M6 16l26-11 26 11M15 20v10m8-10v10m9-10v10m9-10v10m8-10v10M30 11h4",
    "M5 34h54M9 31V19l10-6 9 6v12M36 31V11h11v20M34 11l8-7 7 7M40 16h3m-3 6h3M16 31v-7h5v7m26-11 9 5v6",
    "M7 34h50M13 34V17h6l1-10 3 10h5l4-15 4 15h5l3-10 1 10h6v17M26 34v-5l6-7 6 7v5M19 22v5m26-5v5"
  ];
  const sail = "M5 34q6-4 12 0t12 0t12 0t12 0h6M16 26h34l-5 5H21ZM31 23V4L17 23Zm5-15v15h11Z";
  const coast = [8,10,12,13,15,16,18,19,20,21,30,32,34,36,38].includes(u.number);
  const line = u.number === 8 ? designs[5] : coast ? sail : designs[u.number % designs.length];
  return `<span class="stamp-ink stamp-${u.level}${earned ? " stamped" : ""}" aria-hidden="true">
    <small>ESPAÑA · ${pad(u.number)}</small>
    <svg viewBox="0 0 64 39" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="${line}"/></svg>
    <b lang="es">${esc(city)}</b></span>`;
}
function passportView() {
  const all = passportTopics(), earned = all.filter(t=>t.earned).length;
  const levels = [...new Set(all.map(t=>t.u.level))];
  const lv = levels.includes(view.level) ? view.level : levelOf(currentIndex());
  const topics = all.filter(t=>t.u.level===lv);
  return `<div class="passport-page">
    <button class="ac-back" data-tab="home">← Мой день</button>
    <div class="passport-head"><small lang="es">PASAPORTE · ESPAÑOL CADA DÍA</small><h1>Мой паспорт</h1>
    <p>${earned} из ${all.length} штампов · ${lv}  ${topics.filter(t=>t.earned).length}/${topics.length}</p></div>
    <p>Каждая тема — новый город. Пройдите все уроки темы или сдайте тест за неё, чтобы получить штамп.</p>
    <nav aria-label="Страницы паспорта">${levels.map(level=>`<button data-pass-level="${level}" ${level===lv?'aria-current="page"':""}>${level}</button>`).join("")}</nav>
    <div class="passport-grid">${topics.map(t=>`<button data-city-topic="${t.u.number}" data-city-level="${lv}">
      ${passportSeal(t)}<strong lang="es">${esc(t.city)}</strong><span>Тема ${t.u.number} · ${esc(t.u.title)}</span>
      <small>${t.earned ? "✓ Штамп получен" : t.done + " из " + t.count + " уроков"}</small>
    </button>`).join("")}</div></div>`;
}
function passportAward(lesson) {
  const topic = passportTopics().find(t => t.u.number === lesson.unit);
  return topic?.earned ? `<button class="passport-award" data-open-pass="${topic.u.level}">${passportSeal(topic)}<span>Тема пройдена<b>Штамп · ${esc(topic.city)}</b>Открыть паспорт →</span></button>` : "";
}
function dailyPlan() {
  let draft = -1;
  try {
    const id = JSON.parse(localStorage.getItem(LESSON_DRAFT_KEY))?.id;
    if (id) draft = LESSONS.findIndex((l,i)=> l.id === id && isOpen(i) && loadLessonDraft(l));
  } catch {}
  const next = draft >= 0 ? draft : currentIndex();
  const learned = [...WORDS.values()].filter(w => P.words[w.es]);
  const due = learned.filter(w => P.words[w.es].due <= dayNum()).sort((a,b)=>P.words[a.es].due-P.words[b.es].due);
  const completed = LESSONS.map((l,i)=>i).filter(i=>isCurrent(i) && isOpen(i));
  const weak = completed.filter(i=> P.done[LESSONS[i].id].acc < 80 && !LESSONS[i].check)
    .sort((a,b)=>P.done[LESSONS[a].id].acc - P.done[LESSONS[b].id].acc)[0];
  const listen = completed.find(i=>P.ver[LESSONS[i].id]?.noaudio) ??
    LESSONS.findIndex((l,i)=>l.kind==="dialogue" && !isDone(i) && isOpen(i) && levelOf(i)===levelOf(next));
  return {next, draft, learned, due, weak, listen, completed};
}
function startDailyPractice(mode) {
  const {learned, due} = dailyPlan();
  const pool = learned.length >= 6 ? learned : [...WORDS.values()];
  const target = mode === "listen" ? shuffle(learned.filter(w=>canSay(w.say))) : due;
  const steps = target.slice(0, mode === "listen" ? 5 : 10).map((w,i)=>
    wordQuestion(w,pool,mode === "listen" ? "listen" : i%2 ? "prod" : "rec")).filter(Boolean);
  if (!steps.length) return toast("Пока нет подходящих заданий");
  S = newSession({kind:"review", pool, steps});
  render();
  enterStep();
}
function dailyWeek() {
  const today = dayNum();
  return Array.from({length:7},(_,i)=>{
    const date = numDay(today-6+i);
    const xp = P.days[date] || 0;
    const name = new Date(date+"T12:00:00").toLocaleDateString("ru",{weekday:"short"});
    return `<span class="${xp >= P.goal ? "reached" : xp ? "active" : ""}" ${i===6?'aria-current="date"':""} aria-label="${esc(name)}, ${xp} опыта">
      ${esc(name)}<b>${xp || "·"}</b></span>`;
  }).join("");
}
function practiceBreakdown(level) {
  const groups = {vocab:"Лексика",grammar:"Грамматика",listening:"Аудирование",dialogue:"Диалоги",reading:"Чтение"};
  return `<details class="day-breakdown"><summary>Уроки по навыкам · ${level}</summary>${Object.entries(groups).map(([kind,title])=>{
    const lessons=LESSONS.filter((l,i)=>l.kind===kind && levelOf(i)===level);
    if (!lessons.length) return "";
    const n=lessons.filter(l=>P.done[l.id]).length;
    return `<label>${title}<progress value="${n}" max="${lessons.length}"></progress><span>${n} / ${lessons.length}</span></label>`;
  }).join("")}</details>`;
}
function dayView() {
  const {next,draft,learned,due,weak,listen,completed} = dailyPlan();
  const lesson = LESSONS[next], lv = levelOf(next), today = todayXP();
  const all = passportTopics(), current = all.find(t=>t.u.number===lesson.unit);
  const earned = all.filter(t=>t.earned).length;
  const done = completed.filter(i=>P.done[LESSONS[i].id].at===dayStr());
  const strong = learned.filter(w=>P.words[w.es].s>=3).length;
  const progress = Math.min(100,Math.round(today*100/P.goal));
  const row = (attr,icon,title,detail)=>`<button class="daily-task" ${attr}><span aria-hidden="true">${icon}</span><span><b>${esc(title)}</b><small>${esc(detail)}</small></span><i aria-hidden="true">›</i></button>`;
  const practice = [];
  if (due.length) practice.push(row('data-daily="words"', "Aa", "Повторить слова", words(Math.min(10,due.length))+" на сегодня"));
  if (weak != null) practice.push(row(`data-lesson="${weak}"`, "↻", "Разобрать ошибки", LESSONS[weak].title+" · "+P.done[LESSONS[weak].id].acc+"% с первой попытки"));
  if (listen >= 0 && listen !== next) practice.push(row(`data-lesson="${listen}"`, "▶", P.ver[LESSONS[listen].id]?.noaudio ? "Пройти со звуком" : "Послушать диалог", LESSONS[listen].title));
  else if (learned.some(w=>canSay(w.say))) practice.push(row('data-daily="listen"', "▶", "Тренировать слух", "Узнайте знакомые слова по звучанию"));
  const following = LESSONS.findIndex((l,i)=> i>next && isOpen(i) && !isDone(i) && l.unit===lesson.unit && i!==listen);
  if (following>=0 && practice.length<2) practice.unshift(row(`data-lesson="${following}"`, "→", "Следующий урок", LESSONS[following].title));
  if (!practice.length) practice.push(row(`data-city-topic="${lesson.unit}" data-city-level="${lv}"`, "≡", "Изучить программу темы", current.u.title));
  const date = new Date().toLocaleDateString("ru",{weekday:"long",day:"numeric",month:"long"});
  return `<div class="day-page">
    <header class="day-header"><div><small>${esc(date)}</small><h1 lang="es">¡Hola!</h1></div>
    <button class="day-pass" data-open-pass="${lv}">✦ Паспорт <b>${earned}/${all.length}</b></button></header>
    <div class="day-layout">
      <section class="day-focus"><img src="academy/hoy.webp" alt="">
      <div><small>${lv} · ${esc(current.city)} · Тема ${lesson.unit}</small>
        <h2>${esc(lesson.title)}</h2><p>${esc(lesson.goal || lesson.kindLabel)}</p>
        <button class="btn" data-lesson="${next}" ${unitClosed(next)?"disabled":""}>${unitClosed(next)?"Скоро":draft>=0?"Продолжить урок":isDone(next)?"Повторить урок":completed.length?"Следующий урок":"Начать урок"} →</button></div>
      </section>
      <section class="day-target day-panel">
        <div class="target-head"><span class="target-ring" style="--fill:${progress}%"><b>${progress}%</b></span>
        <div><h2>${today>=P.goal?"Цель достигнута":"Цель на день"}</h2><small>${today} из ${P.goal} опыта</small></div></div>
        <div class="day-week" aria-label="Опыт за последние семь дней">${dailyWeek()}</div>
        <div class="daily-goals"><span>Цель</span>${[20,30,50].map(g=>`<button data-goal="${g}" aria-pressed="${P.goal===g}">${g}</button>`).join("")}</div>
      </section>
      <section class="day-plan day-panel"><h2>План на сегодня</h2>
        ${done.length ? `<p class="day-done">✓ Пройдено уроков сегодня · ${done.length}</p>` : ""}
        ${row(`data-lesson="${next}" ${unitClosed(next)?"disabled":""}`,"01",lesson.title,"Урок "+lesson.n+" · "+current.u.title)}
        ${practice.join("")}
      </section>
      <button class="day-destination" data-open-pass="${lv}">
        <span><small>${current.earned?"Штамп получен":"Ближайший штамп"}</small><b>${esc(current.city)}</b>
          <span>${current.done} из ${current.count} уроков темы</span><strong>Мой паспорт →</strong></span>${passportSeal(current)}
      </button>
    </div>
    <div class="day-summary"><h2>Мой прогресс</h2><button data-tab="stats">Подробнее →</button></div>
    <div class="day-metrics"><span><b>${learned.length}</b>слов изучено</span><span><b>${strong}</b>закреплено</span><span><b>${streakNow()}</b>дней подряд</span></div>
    ${practiceBreakdown(lv)}
    <div class="day-summary"><h2>Курс по уровням</h2><button data-tab="course">Все темы →</button></div>
    <div class="day-levels">${["A0","A1","A2"].filter(l=>COURSE.units.some(u=>u.level===l)).map(l=>{
      const st=levelStats(l);
      return `<button data-level="${l}"><img src="academy/${l}.webp" loading="lazy" alt=""><b>${l}</b><small>${st.done} / ${st.n}</small></button>`;
    }).join("")}</div></div>`;
}

function homeView() {
  let html = LESSONS.length ? dayView() : "";
  html += `<h2 class="sech">Ещё</h2><div class="menu">
    <button class="mcard" data-tab="grammar"><span class="mi">📐</span><span><b>Грамматика</b><small>${(COURSE.grammar || []).length} ${plural((COURSE.grammar || []).length, "урок", "урока", "уроков")}</small></span><span aria-hidden="true">›</span></button>
    ${COURSE.videos?.length ? `<button class="mcard" data-tab="videos"><span class="mi">🎬</span><span><b>Разбор видео</b><small>${COURSE.videos.some(v => v.interactive) ? "Интерактивные субтитры и разборы видео" : `${COURSE.videos.length} ${plural(COURSE.videos.length, "разбор", "разбора", "разборов")}: фразы, слова и перевод`}</small></span><span aria-hidden="true">›</span></button>` : ""}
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

