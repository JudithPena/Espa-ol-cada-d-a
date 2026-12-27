function placementOffer(key) {
  const scope = placementScope(key);
  if (!scope) return "";
  const label = scope.whole ? "уровень " + key : "тему " + key;
  return `<details class="placement">
    <summary>Пропустить ${label} по тесту</summary>
    <p>${scope.count} заданий${scope.whole ? " · по два из каждой темы" : ""} · выбор ответа и письмо · без аудио. Для зачёта нужно ${PASS * 100} %.</p>
    ${scope.whole ? "<p>Тест открывает весь уровень. Аудирование, проект и итоговый экзамен отмечаются отдельно.</p>" : ""}
    <p>На каждый вопрос одна попытка. Верный ответ — 1 балл. Если пропущен только артикль — 0,5 балла. С подсказкой можно получить до 0,25 балла. При ошибке сразу покажем правильный ответ.</p>
    ${scope.gate >= 0 ? "<p>Итоговый экзамен уровня останется отдельным шагом.</p>" : ""}
    <button class="btn wide" data-placement="${key}">Начать тест</button>
  </details>`;
}

function placementResult({ scope, score, passed, review }) {
  const label = scope.whole ? "Уровень " : "Тема ";
  const next = LESSONS.findIndex((_, i) => i > scope.targets.at(-1) && !isDone(i));
  return `<div class="wrap result">
    <div class="rtop"><span class="eyebrow">${label}${scope.whole ? scope.key : topicNumber(scope.units[0])} · Проверка знаний</span>
    <h2>${passed ? "Тест сдан" : "Попробуйте ещё раз"}</h2>
    <p class="verdict">${Number((score * 100).toFixed(1))} % · нужно ${PASS * 100} %</p>
    <p>${passed ? (scope.whole ? "Уровень зачтён по тесту. Экзамен и аудирование можно подтвердить отдельно." : "Уроки зачтены. Их можно пройти в любое время.") : "Прогресс не изменился. Можно повторить материал или пересдать тест."}</p></div><div class="rbody">
    ${passed && next >= 0 && isOpen(next) ? `<button class="btn wide" data-lesson="${next}">Продолжить ${levelOf(next)} · ${esc(LESSONS[next].title)}</button>` : ""}
    ${!passed ? `<button class="btn wide" data-placement="${scope.key}">Пересдать тест</button>` : ""}
    <button class="btn ghost wide" data-placement-map="${scope.units[0]}">На карту ${scope.level}</button>
    ${review.length ? `<h3>Что повторить</h3>${review.map(n => `<button class="btn ghost wide" data-placement-map="${n}">${topicNumber(n)}. ${esc(COURSE.units.find(u => u.number === n).title)}</button>`).join("")}` : ""}</div>
  </div>`;
}

// Внутренние номера остаются в данных и адресах, видимые считаем внутри уровня и темы.
function topicNumber(n) {
  const u = COURSE.units.find(t => t.number === n);
  return u ? COURSE.units.filter(t => t.level === u.level && LESSONS.some(l => l.unit === t.number)).indexOf(u) + 1 : n;
}
const lessonNumber = L => LESSONS.filter(l => l.unit === L.unit).indexOf(L) + 1;
const briefTitle = L => L.title.replace(/\s+\([^()]*,[^()]*\)\s*$/, "");
const mastered = i => isCurrent(i) && (P.ver[LESSONS[i].id]?.acc ?? P.done[LESSONS[i].id]?.acc) >= 70 && !P.ver[LESSONS[i].id]?.noaudio;
const stepCount = L => {
  const n = LESSON_STEPS[L.n-1];
  return n ? " · ≈ " + n + " " + plural(n,"шаг","шага","шагов") : "";
};
const stepsAbout = L => { const n = LESSON_STEPS[L.n-1]; return n ? `Около ${n} ${n % 10 === 1 && n % 100 !== 11 ? "шага" : "шагов"}` : ""; };
// Расчёт по картам сценариев, до индивидуальных повторов и попыток.
const LESSON_STEPS = [30,27,4,21,9,33,30,4,16,30,13,32,2,4,12,9,6,15,12,18,29,13,4,30,13,10,2,7,4,5,6,5,9,17,23,28,5,11,27,10,18,1,4,10,14,4,6,9,16,22,18,4,14,20,16,36,24,4,4,6,13,11,5,6,8,17,22,19,4,25,34,5,18,8,12,4,4,10,6,4,5,15,18,25,32,21,24,4,15,12,15,1,3,4,11,6,4,4,5,6,15,24,22,28,20,8,4,21,14,2,1,12,4,6,4,5,6,15,28,40,5,16,5,12,8,12,2,12,5,4,5,10,15,24,18,26,20,19,27,23,3,11,4,7,26,23,9,3,7,9,4,5,14,26,22,21,18,3,14,26,9,25,22,4,20,9,10,5,9,4,5,14,27,17,22,13,5,8,25,21,6,9,8,8,5,8,4,5,14,27,29,25,26,8,27,5,26,23,9,14,9,3,3,8,4,5,15,12,20,23,23,25,22,25,14,3,7,25,23,9,22,9,5,11,9,4,2,5,14,21,23,21,24,8,19,6,18,25,26,9,9,6,8,12,4,3,5,14,25,26,26,8,4,21,5,19,7,2,4,17,7,6,4,8,4,5,14,20,19,27,8,28,7,6,10,8,26,10,9,3,4,1,6,5,14,11,23,14,1,28,26,5,8,29,26,9,2,4,7,4,8,5,14,27,23,27,11,4,20,25,9,4,8,25,8,7,9,4,5,14,19,23,14,5,19,16,4,25,9,8,22,18,8,6,8,7,8,4,5,14,24,21,30,21,5,11,1,1,5,4,5,14,11,21,14,3,4,18,8,9,4,8,1,5,14,14,15,2,8,6,21,13,7,9,3,4,3,5,14,36,15,2,6,5,9,2,2,5,32,11,24,21,22,25,33,23,20,20,2,24,23,9,2,22,9,26,9,25,9,26,9,8,16,28,33,32,24,17,8,23,15,6,21,25,9,9,8,24,6,22,9,22,9,8,17,32,34,32,25,8,9,30,22,16,8,8,22,24,9,25,6,9,9,7,22,4,27,9,9,17,24,23,27,8,27,5,15,8,15,22,4,22,9,9,4,8,25,21,9,7,9,8,24,5,20,9,7,17,33,29,33,8,28,35,6,8,27,19,5,8,24,22,9,6,9,8,22,5,22,9,9,5,6,25,8,17,29,32,32,26,8,32,20,5,15,8,25,25,10,6,25,9,9,8,25,25,7,9,28,9,9,8,7,25,26,9,12,9,17,27,26,28,8,31,29,6,8,22,15,5,8,25,25,8,9,9,8,5,26,25,9,6,9,8,11,16,26,27,8,24,29,5,8,25,8,5,20,14,8,6,25,9,8,6,29,29,9,5,9,8,11,16,30,22,26,8,10,24,20,8,5,15,25,9,4,8,25,8,25,9,9,4,8,11,16,26,21,8,27,4,21,9,5,15,8,5,14,25,5,9,8,6,25,9,5,8,11,16,25,30,8,20,5,26,8,24,4,15,8,25,6,25,9,9,7,8,11,16,24,21,22,8,24,6,19,8,15,8,14,25,9,4,8,25,25,6,9,9,8,7,19,11,7,16,28,28,21,20,21,15,6,8,14,25,25,6,9,26,9,9,6,6,25,26,9,4,20,9,4,16,23,25,17,17,8,18,8,15,14,8,27,6,25,9,26,9,4,9,4,25,19,5,9,11,7,16,25,19,8,23,21,5,8,14,14,5,8,25,9,8,4,25,21,9,6,7,8,11,16,25,24,21,8,20,7,16,8,14,28,8,9,8,28,6,25,9,9,8,5,25,11,9,16,23,20,8,15,5,22,8,14,7,14,8,26,5,25,9,9,6,8,11,16,25,18,8,23,15,6,8,16,8,7,15,28,9,4,8,20,7,4,8,20,5,16,20,6,6,6,16,8,8,8,14,4,2,4,8,6,4,10,4,7,2,30,14,22,15,35,12,15,33,17,10,16,33,28,10,12,16,10,9,14,10,10,16,21,15,35,12,19,35,10,10,36,10,27,12,12,10,7,11,6,9,16,16,18,35,12,13,35,13,10,21,34,10,35,25,12,10,10,8,14,10,10,16,22,17,35,12,13,35,10,9,35,10,35,12,28,11,10,9,11,10,8,16,22,17,35,12,17,35,10,21,35,10,13,35,12,35,33,10,18,12,7,13,8,8,16,31,14,35,12,15,34,10,25,36,15,12,33,12,10,35,10,18,12,7,12,10,8,16,19,22,22,35,22,12,35,10,21,35,12,14,10,35,35,10,36,11,12,7,12,10,7,16,22,18,35,12,18,35,10,24,35,12,10,18,36,10,24,12,10,8,13,10,8,16,21,16,32,12,35,10,22,35,12,10,35,35,10,34,21,12,17,10,7,11,8,16,22,16,35,12,19,36,10,23,17,35,12,10,35,30,10,19,12,7,13,10,7,16,23,20,35,12,22,35,10,24,20,35,12,10,35,14,10,25,12,7,12,10,8,16,20,15,34,12,35,10,19,35,35,12,10,26,14,36,37,10,18,12,7,11,10,8,16,18,23,22,35,12,15,35,10,25,20,35,10,12,33,36,27,10,21,25,12,7,12,10,8,16,22,16,37,12,18,38,10,25,15,27,10,12,22,10,10,7,11,10,8,16,22,19,37,12,34,10,14,37,36,10,12,22,36,37,10,24,27,10,12,7,11,10,8,16,22,16,36,12,22,37,10,26,20,37,10,12,28,37,10,25,37,12,7,10,10,8,16,22,22,38,12,24,35,10,25,20,37,10,24,32,10,12,39,24,12,7,11,10,8,16,19,23,18,36,12,40,10,20,36,10,25,36,12,36,10,26,11,12,7,9,10,8,16,22,20,37,12,27,10,36,37,10,12,26,37,10,25,38,25,12,18,7,10,10,8,16,22,21,38,12,38,10,21,38,15,10,19,37,12,18,10,19,6,7,8,10,8,16,21,17,34,12,38,10,22,28,25,10,19,37,12,21,28,10,11,12,7,10,10,8,16,22,20,38,12,38,10,21,38,38,10,12,18,38,14,10,11,12,7,9,10,8,16,19,22,20,39,12,38,10,18,39,39,10,12,18,19,38,10,33,10,12,7,9,10,8,16,22,21,39,12,40,10,21,39,19,12,10,17,28,10,10,10,7,9,10,8,16,11,14,10,15,16,10,15,15,10,11,8,10,33,13];
function checkpointStatus(ids) {
  const exam = ids.find(i=>LESSONS[i].check==="control");
  const project = ids.find(i=>LESSONS[i].id==="fin_de_nivel/proyecto");
  const credited=ids.filter(i=>P.done[LESSONS[i].id]?.placement).length;
  if (exam==null || (!credited && !isDone(exam) && !isDone(project ?? exam))) return "";
  const item=(i,title,ok,again)=>i==null ? "" : `<button class="btn ghost wide" data-lesson="${i}" ${isOpen(i)?"":"disabled"}>${title} · ${ok?"✓ Подтверждено":again}</button>`;
  return `<section class="milestones"><h2>Проверка уровня</h2>${credited ? `<p>По тесту зачтено ${credited} занятий. Навыки можно подтвердить отдельно.</p>` : ""}
    ${item(exam,"Экзамен",isCurrent(exam),"Пройти")}
    ${item(exam,"Аудирование на экзамене",isCurrent(exam)&&!P.ver[LESSONS[exam].id]?.noaudio,"Пройти со звуком")}
    ${item(project,"Проект о поездке",project!=null && mastered(project),"Рассказать о поездке")}</section>`;
}
function courseView() {
  const ci = currentIndex(), lv = view.level || lastLevel() || levelOf(ci);
  const topics = COURSE.units.filter(u => u.level === lv).map(u => {
    const ids = LESSONS.flatMap((l,i) => l.unit === u.number ? [i] : []);
    return {u, ids, done:ids.filter(isDone).length};
  }).filter(t => t.ids.length);
  if (!topics.length) return '<button class="btn ghost" data-tab="home">← Уровни</button>';
  const selected = topics.find(t => String(t.u.number) === view.academyTopic);
  const stats = levelStats(lv);
  const ids = topics.flatMap(t => t.ids);
  const next = nextLesson(lv);
  const active = LESSONS[next];
  const topic = topics.find(t=>t.u.number===active.unit);
  const where = `Тема ${topics.indexOf(topic)+1} из ${topics.length} · Урок ${topic.ids.indexOf(next)+1} из ${topic.ids.length}`;
  const entry = (i,label) => isOpen(i) ? `<button class="btn" data-lesson="${i}">${label}</button>`
    : unitClosed(i) ? "<p>Скоро</p>"
    : lv==="A1" && !isOpen(ids[0]) ? `<p>Чтобы начать A1, завершите A0 или сдайте тест по A0.</p>
      <button class="btn" data-level="A0">Продолжить A0</button>${placementScope("A0")?placementOffer("A0").replace("Пропустить уровень A0 по тесту","Проверить знания A0"):""}`
    : `<button class="btn" data-lesson="${next}">К доступному уроку · ${esc(briefTitle(active))}</button>`;
  const image = u => `<img src="academy/topic-${u.number}.webp" alt="" loading="lazy">`;
  const progress = (done,total,label=lv) => `<progress aria-label="Пройдено уроков · ${esc(label)}" value="${done}" max="${total}"></progress>`;
  const levels = LEVELS.filter(level => COURSE.units.some(u => u.level === level));
  let html = "";
  if (!selected) {
    html = `<header class="ac-header"><h1>Мой курс</h1><nav aria-label="Выбор уровня">${levels.map(l => `<button data-level="${l}" ${l===lv?'aria-current="page"':""}>${l}</button>`).join("")}</nav></header>
      <section class="ac-cover">
        <img src="academy/${lv}.webp" alt="" fetchpriority="high">
        <div><small>${lv} · ${LEVEL_NAMES[lv] || ""}</small>
          <h2>${esc(briefTitle(active))}</h2>
          <p>${where}</p>
          <p>${active.goal ? esc(active.goal) + stepCount(active) : stepsAbout(active)}</p>
          ${entry(next,stats.done===stats.n?"Повторить":stats.done?"Продолжить":"Начать урок")}
        </div>
      </section>
      <div class="ac-progress"><b>${lv}</b>${progress(stats.done,stats.n)}<span>${stats.done} из ${stats.n} уроков</span></div>
      ${checkpointStatus(ids)}
      <div class="ac-caption"><h2>Темы курса</h2><span>${topics.filter(t => t.done === t.ids.length).length} из ${topics.length} пройдено</span></div>
      <div class="ac-grid">${topics.map(({u,ids,done}) => `<button data-ac-topic="${u.number}" ${u.number===active.unit?'aria-current="step"':""}>
        <span class="ac-art">${image(u)}<small>${String(topics.findIndex(t=>t.u===u)+1).padStart(2,"0")}</small></span>
        <b>${esc(u.title)}</b>
        <span class="ac-count">${unitClosed(ids[0]) ? "Скоро" : done===ids.length ? "✓ Пройдено" : done + " / " + ids.length + " уроков"}</span>
        ${progress(done,ids.length,u.title)}</button>`).join("")}</div>
      ${placementOffer(lv)}`;
    if (lv !== levelOf(ci) && !isDone(ci)) html += `<button class="btn ghost wide" data-lesson="${ci}">Вернуться к уроку ${levelOf(ci)} · ${esc(LESSONS[ci].title)}</button>`;
    const old = ids.filter(isOutdated);
    if (old.length) html += `<button class="btn ghost wide" data-lesson="${old[0]}">Урок обновлён — пройти новую версию · ${esc(LESSONS[old[0]].title)}</button>`;
  } else {
    const {u:U, ids:idx, done} = selected;
    const first = idx.find(i => !isDone(i)) ?? idx[0], all = done === idx.length;
    const extra = idx.filter(i => LESSONS[i].supplemental).length, main = idx.length - extra;
    const stars = n => `<span class="stars" role="img" aria-label="${n} из 3">${[1,2,3].map(k => `<span${k > n ? ' class="off"' : ""}>${uiIcon("star")}</span>`).join("")}</span>`;
    const row = (i, k) => {
      const L = LESSONS[i], d = P.done[L.id], open = isOpen(i);
      const recommended = i === first && !d;
      const cls = d ? "done" : recommended && open ? "current" : open ? "open" : "locked";
      const right = d?.placement ? `<span class="map-state">Зачёт</span>` : d ? stars(d.stars) : recommended && open ? `<span class="go">Начать</span>` : open ? uiIcon("next") : `<span class="map-state" role="img" aria-label="Закрыт">${uiIcon("lock")}</span>`;
      const prevL = LESSONS[i - 1], gate = !d && !open && prevL?.check === "control" && !P.done[prevL.id];
      const note = isOutdated(i) ? "Урок обновлён. Пройти новую версию"
        : d && P.ver[L.id]?.noaudio ? "Пройден без звука. Пройти со звуком"
        : gate ? `Откроется после итога «${esc(prevL.title)}»: нужно ${PASS * 100} %`
        : L.check === "control" && !d && P.ctl[L.id] ? `Лучший результат ${P.ctl[L.id].best} %, нужно ${PASS * 100} %` : "";
      return `<li><button class="step ${cls}" data-lesson="${i}"${recommended && open ? ' aria-current="step"' : ""}><span class="node">${d ? uiIcon("check") : k + 1}</span>
          <span class="t"><b>${esc(briefTitle(L))}</b>${L.supplemental && !L.goal ? "" : `<small class="goal-line">${rowNote(L)}</small>`}<small class="meta-line">${d ? `<span class="phone-mark">${right}</span>` : ""}<span>${[L.supplemental ? "Тренировка" : "", stepsAbout(L)].filter(Boolean).join(", ").replace(", О", ", о")}</span></small>${note ? `<small class="upd">${note}</small>` : ""}</span>${right}</button></li>`;
    };
    const wide = matchMedia?.("(min-width: 640px)").matches;
    html += `<section class="ac-topic" id="unit-${U.number}">
      <button class="ac-back" data-ac-back>${uiIcon("back")}Все темы ${lv}</button>
      <section class="ghero ac-hero" aria-label="Тема"><span class="ghero-art">${image(U)}</span>
        <div class="ac-name"><p class="ghero-kicker">${lv}, тема ${topics.indexOf(selected)+1} из ${topics.length}</p><h1>${esc(U.title)}</h1></div>
        <div class="ghero-progress">${progress(done,idx.length,U.title)}<span>${done} из ${idx.length}</span></div>
        <div class="ac-next">${isOpen(first) ? `<p>${all ? "Тема пройдена. Можно повторить" : done ? "Дальше" : "Начните с урока"} ${all || done ? "урок " : ""}${idx.indexOf(first)+1}: <b>${esc(briefTitle(LESSONS[first]))}</b></p>` : ""}
          ${entry(first,all?"Повторить":done?"Продолжить":"Начать урок")}</div></section>
      ${U.goals.length ? `<details class="ac-fold ac-goals"${wide ? " open" : ""}><summary><h2>Чему вы научитесь</h2></summary><ul>${U.goals.map(g => `<li><span>${esc(g)}</span></li>`).join("")}</ul></details>` : ""}
      <section class="ac-lessons"><div class="ac-lessons-head"><h2>Уроки</h2><span>${main} ${plural(main,"основной","основных","основных")}${extra ? `, ${extra} ${plural(extra,"тренировка","тренировки","тренировок")}` : ""}</span></div>
        <ol class="path">${idx.map(row).join("")}</ol></section>
      ${placementOffer(String(U.number)).replace("Пропустить тему "+U.number+" по тесту","Пройти тему тестом").replace('class="placement"','class="placement ac-fold"')}</section>`;
  }
  return `<div class="academy">${html}</div>`;
}

// Только цели, подтверждённые прохождением текущей версии урока; уроки старой версии — отдельной строкой.
function skillsPanel() {
  const units = COURSE.units.map(U => [U, LESSONS.map((L, i) => i).filter(i => LESSONS[i].unit === U.number && LESSONS[i].goal && mastered(i))]).filter(([, ls]) => ls.length);
  const old = LESSONS.filter((_, i) => isOutdated(i) && LESSONS[i].goal).length;
  if (!units.length && !old) return "";
  return `<section class="panel"><h2>Что вы уже умеете</h2>${units.length ? `<div class="skills">${units.reverse().map(([U, ls], k) =>
    `<details${k ? "" : " open"}><summary><b>${esc(U.title)}</b><small>${U.level} · ${ls.length} ${plural(ls.length, "умение", "умения", "умений")}</small></summary><ul>${ls.map(i => `<li>${uiIcon("check")}<span>${esc(LESSONS[i].goal)}</span></li>`).join("")}</ul></details>`).join("")}</div>` : ""}
    ${old ? `<span class="muted">Ещё ${old} ${plural(old, "урок обновлён", "урока обновлены", "уроков обновлены")}: эти умения подтвердятся после новой версии.</span>` : ""}</section>`;
}
// Спорные ответы ввода, отмеченные учеником: вопрос, его ответ и принятый образец — чтобы дополнить ответы курса.
function reportsPanel() {
  const list = P.reports || [];
  if (!list.length) return "";
  return `<section class="panel"><h2>Спорные ответы</h2><span class="muted">Ответы, которые вы отметили как верные. Пришлите их автору курса — верные добавим в принятые.</span>
    <ul class="reports">${list.slice().reverse().map(r => `<li><small class="muted">${esc(r.d)} · ${esc(r.l)}</small><br>${esc(r.q)}<br>Ваш ответ: <b lang="es">${esc(r.a)}</b> · образец: <span lang="es">${esc(r.m)}</span></li>`).join("")}</ul>
    <button class="btn ghost" data-reports-clear>Очистить список</button></section>`;
}
function practicePanel() {
  const items = LESSONS.filter((L,i)=>isCurrent(i) && !mastered(i) && (L.goal || L.supplemental));
  if (!items.length) return "";
  const row = L => `<li><button data-lesson="${LESSONS.indexOf(L)}"><span><span class="st-goal">${esc(L.goal || briefTitle(L))}</span>${P.ver[L.id]?.noaudio ? "<small>Задания на слух не проверены</small>" : ""}</span>${uiIcon("next")}</button></li>`;
  return `<section class="panel"><h2>Стоит потренировать</h2><p class="muted">Пройдите эти уроки ещё раз</p><ul class="st-train">${items.slice(0, 4).map(row).join("")}</ul>
    ${items.length > 4 ? `<details class="st-more"><summary>Ещё ${items.length - 4}</summary><ul class="st-train">${items.slice(4).map(row).join("")}</ul></details>` : ""}</section>`;
}
function statsView() {
  const credited = LESSONS.filter(L => P.done[L.id]?.placement).length;
  const doneN = LESSONS.filter((_, i) => isDone(i)).length, learned = Object.keys(P.words).length;
  const current = LESSONS.filter((_, i) => isCurrent(i)).length;
  const here = levelOf(hereLesson()), grammar = COURSE.grammar || [], gDone = grammar.filter(gUnitComplete).length;
  const notes = [credited ? `По тесту зачтено: ${credited}` : "", current < doneN - credited ? `В новой версии пройдено: ${current}` : ""].filter(Boolean);
  const stop = lv => { const s = levelStats(lv); return `<li${lv === here ? ' class="st-here"' : ""}><button data-level="${lv}"><img src="academy/${LEVEL_NAMES[lv] ? lv : "A2"}-card.webp" alt=""><span class="st-stop"><b>${lv}</b>${lv === here ? "<em>вы здесь</em>" : ""}<span>${LEVEL_NAMES[lv] || ""}</span>
      <span class="st-bar"><progress max="${s.n}" value="${s.done}" aria-hidden="true"></progress><small>${s.done} из ${s.n}</small></span></span></button></li>`; };
  const training = practicePanel(), able = skillsPanel(), reports = reportsPanel();
  return `<div class="progress-page"><h1>Ваш прогресс</h1>
  <section class="st-route"><h2>${plural(doneN, "Пройден", "Пройдено", "Пройдено")} ${doneN}&nbsp;${plural(doneN, "урок", "урока", "уроков")} из&nbsp;${LESSONS.length}</h2>${notes.length ? `<p>${notes.join(". ")}</p>` : ""}
    <ol>${LEVELS.filter(lv => { const s = levelStats(lv); return s.n && !s.closed; }).map(stop).join("")}</ol></section>
  <div class="st-tiles"><button class="st-tile" data-tab="grammar"><span><b>Грамматика</b><span><strong>${gDone}</strong> из ${grammar.length} ${plural(grammar.length, "урока", "уроков", "уроков")}</span><progress max="${grammar.length || 1}" value="${gDone}" aria-hidden="true"></progress></span><span class="home-tiles" aria-hidden="true"></span></button>
    <div class="st-tile st-words"><span><b>Слов встретилось</b><span><strong>${learned}</strong></span></span><span class="st-letter" lang="es" aria-hidden="true">ñ</span></div></div>
  <div class="st-main">${able}${training}${able || training ? "" : '<section class="panel"><h2>Что вы уже умеете</h2><p class="muted">Пройдите первый урок, и здесь появится, чему вы научились.</p></section>'}${reports}</div>
  <section class="panel settings"><h2>Аккаунт и настройки</h2>${accountPanel()}
    ${siteAccount ? `<form class="row" method="post" action="/english/">
      <span id="course-edition">Версия курса</span>
      <span class="seg edition-control" role="group" aria-labelledby="course-edition">
        <span aria-current="true">Испанский</span><button name="edition" value="english">Английский</button>
      </span>
    </form>` : ""}
    <div class="row"><span>Звуки ответов</span><button class="switch" data-sound aria-pressed="${P.sound !== false}" aria-label="Звуки ответов"></button></div>
    <div class="row"><span>Автовоспроизведение диалогов</span><button class="switch" data-auto-dlg aria-pressed="${P.autoDlg !== false}" aria-label="Автовоспроизведение диалогов"></button></div>
    <div class="row"><span>Сбросить прогресс</span>${view.confirmReset ? `<span class="confirm"><button class="btn bad" data-reset="yes">Да, сбросить</button><button class="btn ghost" data-reset="no">Отмена</button></span>` : `<button class="btn ghost" data-reset="ask">Сбросить</button>`}</div>
  </section></div>`;
}

/* ================================================================ отрисовка: занятие */
// Примеры крупными плитками: по нажатию слово звучит, под ним транскрипция.
// Плитка примера: фраза (с озвучкой), под ней транскрипция или перевод. Длинные фразы — во всю ширину.
const exChips = ex => ex?.length ? `<span class="exs">${ex.map(([h, say, pron, ru]) => `<button class="exw${say.length > 16 ? " wide" : ""}" data-say="${esc(say)}"><span>${h}</span>${pron ? `<small>[${esc(pron)}]</small>` : ""}${ru ? `<small>${esc(ru)}</small>` : ""}</button>`).join("")}</span>` : "";
const pairsHTML = ps => ps?.length ? `<div class="pairs">${ps.map(([w, say, mid, ru, note]) => `<button class="pair" data-say="${esc(say)}"><span class="pw${say.length > 9 ? " long" : ""}">${w}</span>${mid ? `<small>${mid}</small>` : ""}<span class="pr">«${esc(ru)}»</span>${note ? `<small class="pn">${note}</small>` : ""}</button>`).join("")}</div>` : "";
const cardsHTML = cs => `<div class="cards">${cs.map(c => c.lead ? `<p class="lead">${c.html}</p>`
  : `<div class="sent${c.key ? " key" : ""}">${c.html ? `<span>${c.html}</span>` : ""}${pairsHTML(c.pairs)}${exChips(c.ex)}</div>`).join("")}</div>`;
const stepsOl = items => `<ol class="steps">${items.map(it => `<li><span class="cond">${it.html}</span>${pairsHTML(it.pairs)}${exChips(it.ex)}</li>`).join("")}</ol>`;
// Сравнение карточками рядом (уроки сайта): big — крупные цветные карточки (одна — во всю ширину), small — компактные плитки.
const compareHTML = b => `<div class="cmp ${b.style === "small" ? "small" : "big"}">${b.title ? `<h4>${b.title}</h4>` : ""}${b.lead ? `<p class="cmp-lead">${b.lead}</p>` : ""}
  <div class="cmp-row n${b.cards.length}${b.cards.some(c => c.ex.some(e => e[1].length > 16)) ? " hasex" : ""}">${b.cards.map(c => `<div class="cmp-card ${esc(c.tone || "")}">
    ${c.say ? `<button class="cmp-head${c.say.length > 9 ? " long" : ""}" data-say="${esc(c.say)}">${c.head}</button>` : `<span class="cmp-head${c.head.replace(/<[^>]*>/g, "").length > 12 ? " long" : ""}">${c.head}</span>`}
    ${c.label ? `<b class="cmp-label">${c.label}</b>` : ""}${c.html ? `<span class="cmp-text">${c.html}</span>` : ""}${exChips(c.ex)}</div>`).join("")}</div>
  ${b.note ? `<p class="cmp-note">${b.note}</p>` : ""}</div>`;
// Пункты с эмодзи — шкала: значок на линии, мысль и плитки примеров рядом.
const stepsHTML = st => `<ol class="tline">${st.map(c => `<li${c.icon ? "" : ' class="noicon"'}><span class="ti" aria-hidden="true">${c.icon ? esc(c.icon) : ""}</span><div class="tb">${c.html ? `<span>${c.html}</span>` : ""}${pairsHTML(c.pairs)}${exChips(c.ex)}</div></li>`).join("")}</ol>`;
function readingTranslationHTML(translation) {
  if (!translation) return "";
  return `<details class="reading-translation"><summary>Перевод на русский</summary><div class="tr" lang="ru">${translation}</div></details>`;
}

function blockHTML(b) {
  // titled: подпись или название блока уже стоит в верхней части экрана (theoryStage).
  const lbl = text => b.titled ? "" : `<span class="lbl">${text}</span>`;
  const box = (cls, text, html) => `<div class="box ${cls}">${lbl(text)}${html}</div>`;
  switch (b.t) {
    case "text": return b.items ? stepsOl(b.items) : b.cards ? cardsHTML(b.cards) : `<p>${b.html}</p>`;
    case "header": return `<h3>${b.html}</h3>`;
    case "rule": return b.items ? box("rule", "Правило", stepsOl(b.items)) : box("rule", "Правило", b.html);
    case "tip": return b.items ? `<div class="cardsbox tip">${lbl("💡 Подсказка")}${stepsOl(b.items)}</div>` : b.cards ? `<div class="cardsbox tip">${lbl("💡 Подсказка")}${cardsHTML(b.cards)}</div>` : box("tip", "Подсказка", b.html);
    case "note": return b.items ? `<div class="cardsbox">${lbl("👀 Обратите внимание")}${stepsOl(b.items)}</div>` : b.cards ? `<div class="cardsbox">${lbl("👀 Обратите внимание")}${cardsHTML(b.cards)}</div>` : box("note", "Обратите внимание", b.html);
    case "latam": return box("latam", "🌎 В Латинской Америке", b.html);
    case "culture": return box("culture", "Культура", b.html);
    case "task": return box("task", "Задание", b.html);
    case "compare": return compareHTML(b);
    case "mission": return `<div class="mission"><span class="lbl">🎯 Миссия</span>${b.title ? `<h3>${b.title}</h3>` : ""}<p>${b.html}</p></div>`;
    case "more": return `<details class="more-box"><summary>${b.title || "Подробнее"}</summary><div>${b.html}</div></details>`;
    case "list": return b.steps ? stepsHTML(b.steps) : `<ul>${b.items.map(x => `<li>${x}</li>`).join("")}</ul>`;
    case "cando": return box("cando-box", "Теперь вы умеете", `<ul class="cando">${b.items.map(x => `<li>${x}</li>`).join("")}</ul>`);
    case "examples": return `<div class="box">${b.title ? `<span class="lbl">${b.title}</span>` : ""}<ul class="exl">${b.items.map(([es, ru, sp]) => `<li>${playBtn(sp)}<span><span class="es">${es}</span><small>${ru}</small></span></li>`).join("")}</ul></div>`;
    case "table": return `<div class="tbl${b.rows.every(r => /^<code>/.test(r[0])) ? " tbl-letters" : ""}"><table>${b.title ? `<caption>${b.title}</caption>` : ""}${b.rows.map((r, ri) => `<tr>${r.map((c, ci) => `<td>${ci === 0 && b.rowpics?.[ri] ? folioArtwork(b.rowpics[ri], "rowpic") : ""}${c}</td>`).join("")}</tr>`).join("")}</table></div>`;
    case "conjugation": {
      const who = ["yo", "tú", "él / ella / usted", "nosotros", "vosotros", "ellos / ustedes"];
      const practice = S?.kind === "lesson";
      const stem = (b.verb || "").replace(/(ar|er|ir)$/i, "");
      const regular = stem && stem !== b.verb && b.forms.every(f => f.startsWith(stem) && f.length > stem.length);
      const form = f => !practice ? esc(f) : `<button class="ac-form" data-form-toggle aria-expanded="true"><span>${regular ? esc(stem) + "<strong>" + esc(f.slice(stem.length)) + "</strong>" : esc(f)}</span></button>`;
      return `<div class="tbl"><table><caption>${b.title || `${esc(b.verb)}${b.ru ? " — " + b.ru : ""}`}${practice ? '<button class="ac-practice" data-practice>Скрыть формы</button>' : ""}</caption>${b.forms.map((f, k) => `<tr><td class="muted">${who[k]}</td><td class="es">${form(f)}</td><td style="width:44px">${playBtn(f)}</td></tr>`).join("")}</table></div>`;
    }
    case "dialogue": return dialogueHTML(b);
    case "reading": return `<div class="reading"><div class="row">${b.titled ? "" : `<span class="ttl es">${b.title || "Текст"}</span>`}
        ${playBtn(b.say)}</div>
        <div class="text">${b.html}</div>${readingTranslationHTML(b.tr)}</div>`;
  }
  return "";
}

// Карточка слова: картинка или значок (wordArt — в верхней части экрана), слово, транскрипция, «Слушать» и
// «Медленно», перевод. «На заметку» — только важное (noteMain), остальное свёрнуто в «Подробнее» (noteMore).
// ECD 2.0: only real A0/A1 lessons and their results; other study modes retain their UI.
function courseFolio(session = S) {
  return !!session && (session.kind === "lesson" || (session.kind === "result" && session.from === "lesson")) &&
    !!LESSONS[session.li]?.id && ["A0", "A1"].includes(levelOf(session.li));
}

function folioArtwork(src, cls, label = "") {
  const picture = `<img class="${cls}" src="${esc(src)}" alt="">`;
  return courseFolio() ? `<button type="button" class="folio-art ${cls === "pic" ? "folio-art-big" : cls === "wpic" ? "folio-art-small" : `folio-art-${cls}`}" data-folio-art aria-haspopup="dialog" aria-label="Увеличить иллюстрацию${label ? `: ${esc(label)}` : ""}">${picture}<span aria-hidden="true">⊕</span></button>` : picture;
}

function questionPic(es) {
  const w = WORDS.get(es);
  // Do not expose the answer in the name of an exercise illustration.
  return courseFolio() && w?.img ? folioArtwork(w.img, "qpic") : wordPic(es);
}

const wordArt = w => w.img ? folioArtwork(w.img, "pic", w.es) : blankPic(w, "pic");
function wordCard(w) {
  const more = w.noteMore || [];
  const pilot = courseFolio();
  return `<div class="wcard">
    <div class="wbody"><span class="word${w.es.length > 18 ? " long" : ""}">${esc(w.es).replace(/\//g, "/<wbr>")}</span>${w.pron ? `<span class="pron">[${esc(w.pron)}]</span>` : ""}${w.reg ? `<span class="reg">${esc(w.reg)}</span>` : ""}</div>
    ${canSay(w.say) ? `<div class="aud"><button data-say="${esc(w.say)}" aria-label="${pilot ? "Слушать — послушать" : "Послушать"}">▶ Слушать</button><button data-slow data-say="${esc(w.say)}" aria-label="${pilot ? "Медленно — послушать медленно" : "Послушать медленно"}">Медленно</button></div>` : ""}
    ${S?.kind === "lesson" ? `<details class="ac-translation" open><summary>Перевод</summary><div class="tr">${esc(w.ru)}</div></details>` : `<div class="tr">${esc(w.ru)}</div>`}
    ${w.ex?.length ? `<div class="sec"><b>Пример</b><div lang="es">${esc(w.ex[0][0])}</div><div>${esc(w.ex[0][1])}</div></div>` : ""}
    ${w.noteMain ? `<div class="sec trap"><b>На заметку</b><div>${w.noteMain}</div></div>` : ""}
    ${more.length ? `<details class="more"><summary>Подробнее</summary>${more.map(([t, x]) => `<p><b>${t}.</b> ${x}</p>`).join("")}</details>` : ""}
  </div>`;
}

// Экран урока — две части: сверху задание (.prompt), под ним ответ или объяснение (.answers). На телефоне и планшете
// верхняя часть — тёмная сцена, на компьютере обе части лежат на одной карточке (styles/lesson_stage.css).
const stage = (ask, body = "") => `<div class="prompt">${ask}</div>${body ? `<div class="answers">${body}</div>` : ""}`;

// Объяснение: в верхнюю часть уходят подпись, название и короткая вводная фраза, остальное остаётся ниже.
const THEORY_LABELS = { rule: "Правило", tip: "Подсказка", note: "Обратите внимание", culture: "Культура", dialogue: "Разговор", reading: "Чтение",
  mission: "Миссия", cando: "Теперь вы умеете", examples: "Примеры", conjugation: "Формы глагола" };
function theoryStage(blocks) {
  let [b, ...rest] = blocks, title = "", lead = "";
  const plainText = h => String(h || "").replace(/<[^>]*>/g, ""), plain = h => plainText(h).length;
  const later = !["dialogue", "reading"].includes(b.t) && ["text", "header"].includes(b.t) ? rest.find(x => ["dialogue", "reading"].includes(x.t)) : null;
  const label = THEORY_LABELS[(later || (b.t === "header" && rest[0]) || b).t] || "Объяснение";
  if (b.t === "header") { title = b.html; b = null; }
  else if (b.t === "mission") { title = b.title || ""; lead = b.html; b = null; }
  else if (b.title && ["dialogue", "reading", "table", "compare", "examples"].includes(b.t) && !(b.t === "dialogue" && rest.some(x => x.t === "dialogue"))) {
    title = b.title; b = b.t === "dialogue" ? { ...b, titled: true } : { ...b, title: "", titled: true };
  } else if (["text", "tip", "note", "rule"].includes(b.t) && !b.items) {
    // Соседние фразы без примеров держим вместе: абзац урока разбит на карточки по предложениям.
    const cards = [...(b.cards || [b])];
    while (cards[0]?.html && !cards[0].pairs?.length && !cards[0].ex?.length && plain(lead) + plain(cards[0].html) <= 190) {
      const next = cards.shift().html, stop = lead && /[\p{L}\d»)]$/u.test(plainText(lead)) && /^[«"¿¡]?\p{Lu}/u.test(plainText(next));
      lead += `${stop ? "." : ""}${lead ? " " : ""}${next}`;
    }
    if (lead) b = cards.length ? { ...b, cards } : null;
  }
  const own = b && THEORY_LABELS[b.t] === label && !["dialogue", "reading"].includes(b.t);
  const body = b || rest.length ? theoryHTML([...(b ? [own ? { ...b, titled: true } : b] : []), ...rest]) : "";
  return stage(`<span class="kicker">${label}</span>${title ? `<h2>${title}</h2>` : ""}${lead ? `<div class="theory slead"><p>${lead}</p></div>` : ""}`, body);
}

function stepBody(st) {
  const L = S.kind === "lesson" ? LESSONS[S.li] : null;
  switch (st.type) {
    case "intro": {
      return stage(`<span class="kicker">Урок ${lessonNumber(L)} · Тема ${topicNumber(L.unit)}</span><h2>${esc(L.title)}</h2>`,
        `<div class="theory leadin">${st.lead.map(blockHTML).join("")}</div>`);
    }
    case "word": return stage(wordArt(st.word), `<span class="kicker">Новое слово${st.portionSize>1?` · ${st.within} из ${st.portionSize}`:""}</span>${wordCard(st.word)}`);
    case "theory": return theoryStage(st.blocks);
    case "mc": {
      const s = S.state, locked = s.result ? "locked" : "";
      let prompt;
      if (st.mode === "quiz") prompt = `${srcPanel(st)}<span class="kicker">Тест</span><div class="q qtext">${esc(st.q)}</div>`;
      else if (st.mode === "ex") prompt = `<span class="kicker">${st.title || "Упражнение"}</span><div class="q qtext">${st.q}</div>`;
      else if (st.mode === "rec") prompt = `<span class="kicker">Что значит</span><div class="q"><span>${esc(st.word.es)}</span>${playBtn(st.say)}</div>`;
      else if (st.mode === "prod") prompt = `<span class="kicker">Как по-испански</span><div class="q">${esc(st.word.ru)}</div>`;
      else if (st.mode === "choose") prompt = `${srcPanel(st)}${kickerOf(st, st.say ? "Послушайте и выберите" : st.lines?.length ? "Что ответить?" : "Выберите ответ")}
        ${st.img ? questionPic(st.img) : ""}${convHTML(st)}${st.q && st.lines?.length ? `<div class="q qtext">${taskHTML(st)}</div>` : ""}${st.lines?.length ? chatHTML(st) : ""}
        ${st.say ? listenHTML(st.say) : ""}
        ${st.q && !st.lines?.length ? `<div class="q qtext">${taskHTML(st)}</div>` : listenTask(st, "Послушайте и выберите")}`;
      else prompt = `<span class="kicker">Послушайте и выберите</span><div class="listen"><div class="row2">${playBtn(st.say, "big")}${slowBtn(st.say)}</div></div>`;
      if (st.mode === "choose" && st.say && !audioOK(st) && !s.result) return stage(prompt);   // без звука варианты не показываем: угадывать нечего
      // Колонки — только когда ряд выходит полным: три коротких варианта в ряд, два или четыре — парами.
      const n = st.options.length, len = Math.max(...(st.plain || st.options).map(o => o.length));
      const cols = n === 3 && len <= 14 ? "grid3" : n % 2 === 0 && len <= 24 ? "grid2" : "";
      return stage(prompt, `<div class="opts ${cols} ${locked}" role="group">${st.options.map((o, k) => {
          let cls = "";
          if (s.result) cls = k === st.correct ? "right" : k === s.pick ? "wrong" : "";
          const mark = s.result && k === st.correct ? "✓" : s.result && k === s.pick ? "✗" : k + 1;
          return `<button class="opt ${cls}" data-opt="${k}" aria-pressed="${s.pick === k}" ${s.result ? "disabled" : ""}><span class="k">${mark}</span><span>${st.html ? o : esc(o)}</span></button>`;
        }).join("")}</div>`);
    }
    case "build": {
      const s = S.state;
      return stage(`${srcPanel(st)}${kickerOf(st, "Соберите фразу")}${convHTML(st)}<div class="q qtext">${st.task || esc(st.ru)}</div>`,
        `<div class="answer-line">${builtHTML(st, s)}</div>
        <div class="bank">${s.tiles.map((t, k) => `<button class="tok ${s.used[k] ? "used" : ""} ${s.flash === k ? "bad" : ""} ${s.hint === k ? "hint" : ""}" data-pick="${k}" ${s.result || s.used[k] ? "disabled" : ""}>${esc(t)}</button>`).join("")}</div>`);
    }
    case "mf":
      if (!st.noaudioUsed && !audioOK(st) && !S.state.result) return stage(`<span class="kicker">Мастер фраз</span>${listenHTML(st.es)}`);
      return stage(`<span class="kicker">${st.noaudioUsed ? "🔇 Без звука · " : ""}Мастер фраз</span>${st.noaudioUsed ? `<div class="q qtext">Соберите по-испански: ${esc(st.ru)}</div>` : `<div class="listen"><div class="row2">${playBtn(st.es, "big")}${slowBtn(st.es)}</div></div><div class="q qtext">Соберите услышанную фразу: вводите первую букву каждого слова.</div>`}`,
        `${mfSlots(st, S.state)}
        ${S.state.result ? "" : `<input class="field letter" id="letter" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Первая буква слова" aria-label="Первая буква следующего слова">`}`);
    case "write": {
      const s = S.state, done = !!s.result, cls = done ? (s.result === "good" ? "right" : s.result === "partial" ? "almost" : "wrong") : s.flash ? "wrong" : "";
      const chars = ["á", "é", "í", "ó", "ú", "ü", "ñ"], hint = fieldHint(st.format);
      const pic = st.img ? questionPic(st.img) : "", q = st.q ? `<div class="q qtext">${taskHTML(st)}</div>` : listenTask(st, "Послушайте и напишите");
      const row = st.practice && pic && q;   // слово из карточки: картинка слева, перевод справа
      const gt = gapTitle(st), head = `${srcPanel(st)}${kickerOf(gt ? {...st, title: gt, bare: false} : st, st.say ? "Послушайте и напишите" : "Напишите")}${row ? `<div class="qrow">${pic}${q}</div>` : pic}${convHTML(st)}
          ${st.say ? listenHTML(st.say) : ""}
          ${row ? "" : q}`;
      if (st.say && !audioOK(st) && !done) return stage(head);
      return stage(head, `<div class="wbox"><input class="field wfield ${cls}" id="wans" type="text" value="${esc(s.value || "")}" ${done ? "disabled" : ""}
            autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="es" enterkeyhint="done"
            ${st.as ? `inputmode="${{ phone: "tel", number: "numeric" }[st.as] || "decimal"}"` : ""}
            placeholder="${hint.long ? "Ответ" : esc(hint.text)}" aria-label="${esc(st.format || "Ответ")}">
          ${hint.long && !done ? `<div class="wformat" aria-hidden="true">${esc(st.format)}</div>` : ""}
          ${done || !st.chars ? "" : `<div class="chars" role="group" aria-label="Испанские буквы">${chars.map(c => `<button type="button" data-wchar="${c}" aria-label="Вставить ${c}">${c}</button>`).join("")}</div>`}
          ${s.why && !done ? `<div class="wwhy" role="status">${whyHTML(s.why)} Попробуйте ещё раз.</div>${ruleHTML(st)}` : ""}
          ${done ? "" : writeHintHTML(st, s)}</div>`);
    }
    case "match": {
      const s = S.state, cell = (side, k) => {
        const p = st.pairs[k], ok = s.done.includes(k), sel = s.sel?.side === side && s.sel.k === k, bad = s.bad && s.bad[side] === k;
        return `<button class="mt${ok ? " ok" : ""}${bad ? " bad" : ""}" data-m="${side}:${k}" aria-pressed="${sel}" ${ok || s.result ? "disabled" : ""}>${ok ? "✓ " : bad ? "✗ " : ""}${esc(p[side === "l" ? 0 : 1])}</button>`;
      };
      return stage(`${srcPanel(st)}${kickerOf(st, "Соедините пары")}`, `<div class="match"><div class="mcol">${s.left.map(k => cell("l", k)).join("")}</div><div class="mcol">${s.right.map(k => cell("r", k)).join("")}</div></div>`);
    }
    case "sort": {
      const s = S.state, cur = s.order[s.k];
      return stage(`${srcPanel(st)}${kickerOf(st, "Распределите по группам")}
        ${cur && !s.result ? `<div class="scard"><span>${esc(cur[0][0])}</span>${cur[0][1] && canSay(cur[0][1]) ? playBtn(cur[0][1]) : ""}</div><div class="scount" role="status">${s.k + 1} из ${s.order.length}${s.flash != null ? " · ✗ не в эту группу" : ""}</div>` : ""}`,
        `<div class="sgroups">${st.groups.map(([name], g) => `<button class="sg${s.flash === g ? " bad" : ""}${s.hint === g ? " hint" : ""}" data-sg="${g}" ${s.result ? "disabled" : ""}>
          <b>${name}${s.hint === g ? " 👈" : ""}</b><span class="sg-items">${s.placed[g].map(x => `<i>${esc(x)}</i>`).join("")}</span></button>`).join("")}</div>`);
    }
    case "compose":
      return stage(`${srcPanel(st)}${kickerOf(st, "Напишите своими словами")}${convHTML(st)}${st.q ? `<div class="q qtext">${st.q}</div>` : ""}`, composeHTML(st));
    case "chatlog":
      return stage(`<span class="kicker">💬 ${st.chat.title || "Разговор"} · весь разговор</span>
        <p class="muted">Прочитайте разговор целиком. ${(S.chats?.[st.chat.id] || []).some(r => r?.model) ? "Там, где ответ не получился, стоит образец." : "Все ответы — ваши."}</p>`, convHTML(st, true));
    case "deferred":
      return stage(`<span class="kicker">🔇 Без звука</span><div class="q qtext">Это задание проверяет понимание на слух. Оно отложено до звука и в итог урока не входит.</div>`,
        `<button class="btn ghost wide" data-audio-on>🔊 Звук снова есть</button>`);
    case "task":
      return stage(`<span class="kicker">${st.title ? st.title : "Упражнение"}</span><div class="q qtext">${st.q}</div>`,
        st.a ? `<div class="box"><span class="lbl">Ответ</span><span class="spoiler" role="button" tabindex="0">${st.a}</span></div>` : "");
  }
  return "";
}

function mfSlots(st, s) {
  return `<div class="mf">${st.es.split(" ").map((t, k) => {
    if (isMark(t)) return `<span class="tok-mark">${esc(t)}</span>`;
    if (k < s.n || s.result) return `<span class="slot open">${esc(t)}</span>`;
    const len = Math.max(2, t.replace(/[^\p{L}\d]/gu, "").length);
    const shown = k === s.n && s.hint ? firstLetter(t).toUpperCase() + "·".repeat(len - 1) : "·".repeat(len);
    return `<span class="slot ${k === s.n ? "cur" : ""} ${k === s.n && s.flash ? "bad" : ""}">${shown}</span>`;
  }).join("")}</div>`;
}
const tokens = st => st.es.split(" ");
// «Слова» без букв и цифр (тире между репликами) — не плитки: ученик собирает только слова, а знаки страница ставит сама.
const isMark = t => !/[\p{L}\p{N}]/u.test(t);
const buildWords = text => text.split(" ").filter(t => !isMark(t));
const buildPhrases = st => [st.es, ...(st.alt || [])];
// Верная фраза бывает короче образца: «Hola, soy Ana, ¿y tú?» собирается и без yo, а плитка yo остаётся в наборе.
// Поэтому собранной считаем любую фразу, которая сложилась целиком, а подсказка ведёт по той, где слова ещё есть.
const buildReady = s => s.cands?.find(c => s.n > 0 && c.length === s.n);
const buildNext = s => (s.cands.find(c => c.length > s.n) || [])[s.n] || "";
// Собранная фраза целиком, со знаками: она звучит и стоит в образце.
function builtPhrase(st, s) {
  const words = s.cands?.[0]?.join(" ");
  return buildPhrases(st).find(x => buildWords(x).join(" ") === words) || st.es;
}
// Строка ответа: поставленные слова, а знак появляется сам сразу после слова перед ним.
function builtHTML(st, s) {
  let n = 0;
  const out = [];
  for (const t of builtPhrase(st, s).split(" ")) {
    if (isMark(t)) out.push(`<span class="tok-mark">${esc(t)}</span>`);
    else if (n++ < s.n) out.push(`<span class="tok">${esc(t)}</span>`);
    else break;
  }
  return out.join("");
}
// Пропускаем «слова» без букв и цифр (тире): их угадывать не нужно.
function mfSkip(st, s) { const t = tokens(st); while (s.n < t.length && !firstLetter(t[s.n])) s.n++; }
function mfLetter(ch) {
  const st = S.steps[S.at], s = S.state, t = tokens(st);
  if (s.result || !ch.trim()) return;
  if (deaccent(ch.toLowerCase()) === firstLetter(t[s.n])) { s.n++; s.here = 0; s.flash = false; s.hint = false; mfSkip(st, s); }
  else { s.err++; s.miss++; s.here++; s.flash = true; if (s.here >= 2 && !s.hint) { s.hint = true; s.helps++; } }
  if (s.n >= t.length) return answer(s.err === 0, st, { requeue: false, solved: true, helped: s.helps > 0 });
  $(".mf").outerHTML = mfSlots(st, s);
}
// Плитка сравнивается без регистра и знаков по краям: «En» и «en», «mesa.» и «mesa» — одна плитка.
const tileKey = t => bareTok(t).toLowerCase();
// Плитки задания сценария: без точек и заглавной буквы в начале, чтобы первое и последнее слово не выдавали
// себя и любой допустимый порядок (alt) собирался из тех же плиток. Имена (Pablo, España) остаются с заглавной.
const COMMON_WORDS = new Set("el la los las un una unos unas en de y o es son hay no sí está están qué cómo dónde".split(" "));
const bareTok = t => String(t).replace(/^[¿¡"«—–]+|[.,;:!?"»…—–]+$/g, "");
function shuffleBuildTiles(arr, cands) {
  const keys = (cands || []).map(c => c.map(tileKey)).filter(w => w.length >= 2 && new Set(w).size > 1);
  const isSubseq = (seq, ans) => { let k = 0; for (let i = 0; i < seq.length && k < ans.length; i++) if (tileKey(seq[i]) === ans[k]) k++; return k === ans.length; };
  const isBad = seq => keys.some(a => isSubseq(seq, a));
  for (let i = 0; i < 20; i++) { const out = shuffle(arr); if (!isBad(out)) return out; }
  const rev = [...arr].reverse();
  return isBad(rev) ? [...rev.slice(1), rev[0]] : rev;
}
// Заглавная в середине фразы — имя или название (Lucía, España, Navidad): остаётся, даже если такое слово есть и
// среди обычных (lucía — форма lucir). В начале фразы имя узнаём по словарю курса или по NAME_FORMS.
const NAME_FORMS = new Set(["lucía", "rosa"]);
function tileText(tok, starts) {
  const b = bareTok(tok), low = b.toLowerCase();
  if (b === low || !starts || NAME_FORMS.has(low) || /^\p{Lu}/u.test(FORMS[low] || "")) return b;
  return FORMS[low] || COMMON_WORDS.has(low) || WORDS.has(low) ? low : b;
}
const startsPhrase = (toks, k) => k === 0 || /^[¿¡"«—–]/.test(toks[k]) || /[.!?…:]["»]?$/.test(toks[k - 1]) || /^[—–-]$/.test(toks[k - 1]);
function buildTiles(st, cands) {
  const toks = st.es.split(" ");
  const words = toks.map((t, k) => isMark(t) ? null : tileText(t, startsPhrase(toks, k))).filter(t => t !== null);
  return shuffleBuildTiles(words.concat((st.extra || []).filter(t => !isMark(t)).map(t => tileText(t, true))), cands);
}
function buildPick(k) {
  const st = S.steps[S.at], s = S.state, cands = s.cands || (s.cands = [buildWords(st.es)]), want = buildNext(s);
  if (s.used[k]) return;   // уже стоит во фразе: второе касание (двойной тап) ошибкой не считаем
  const fit = cands.filter(c => s.n < c.length && tileKey(c[s.n]) === tileKey(s.tiles[k]));
  if (fit.length) {
    const raw = fit[0][s.n];
    s.cands = fit; s.used[k] = true; s.n++; s.here = 0; s.hint = null; s.flash = null;
    if (/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(raw)) say(raw);   // русскую плитку «пиво» испанским голосом не читаем
    if (fit.every(c => s.n >= c.length)) return buildFinish(st, s);   // дальше ставить нечего; иначе решает ученик — «Готово»
  } else {
    s.err++; s.miss++; s.here++; s.flash = k;
    if (s.here >= 2 && s.hint == null) { s.hint = s.tiles.findIndex((w, j) => tileKey(w) === tileKey(want) && !s.used[j]); s.helps++; }
  }
  render();
}
function buildFinish(st, s) {
  const done = buildReady(s);
  if (!done || s.result) return;
  s.cands = [done];   // в ответе, образце и озвучке — та фраза, которую собрал ученик
  answer(s.err === 0, st, { requeue: false, solved: true, helped: s.helps > 0 });
}
function hint() {
  const st = S.steps[S.at], s = S.state;
  s.err++; s.helps++;
  if (st.type === "build") { s.hint = s.tiles.findIndex((w, j) => tileKey(w) === tileKey(buildNext(s)) && !s.used[j]); return render(); }
  s.n++; s.opened = (s.opened || 0) + 1; s.here = 0; s.flash = false; s.hint = false; mfSkip(st, s);   // мастер фраз: открыть слово
  // Все слова открыла система — ответ показан; иначе фразу собрал ученик.
  const words = tokens(st).filter(firstLetter).length;
  if (s.n >= tokens(st).length) return answer(false, st, { requeue: false, solved: true, helped: true, revealed: s.opened >= words });
  $(".mf").outerHTML = mfSlots(st, s); $("#letter")?.focus();
}

function stepFoot(st) {
  const s = S.state;
  if (s.result) {
    const good = s.result === "good", helped = s.result === "helped", shown = s.result === "revealed";
    const solved = good || helped, partial = s.result === "partial";
    let right = "";
    if (st.type === "mc" && !solved) right = `<span class="ans">Верно: ${st.html ? st.options[st.correct] : esc(st.options[st.correct])}</span>`;
    if (["build", "mf"].includes(st.type)) right = `<span class="ans">${esc(st.type === "build" ? builtPhrase(st, s) : st.es)}</span><span class="ex">${esc(st.ru)}</span>`;
    if (st.type === "write" && (!good || s.almost)) {
      const label = solved ? "Правильно" : S.kind === "placement" ? "Правильный ответ" : "Верно";
      right = `<span class="ans">${label}: ${solved || partial ? esc(s.match) : st.show}</span>${!solved && s.why && !s.gave ? `<span class="ex">${whyHTML(s.why)}</span>` : ""}`;
    }
    if (st.type === "mc" && !solved && s.pick != null && st.mistakes?.[st.plain?.[s.pick]]) right += `<span class="ex">${st.mistakes[st.plain[s.pick]]}</span>`;
    // Спорный ответ: ученик может отметить, что его вариант тоже верный. Оценка не меняется — ответ попадает
    // в список «Спорные ответы» (вкладка «Прогресс»), автор дополняет допустимые ответы.
    if (st.type === "write" && !solved && !s.gave && wNorm(s.value || ""))
      right += s.reported ? `<span class="ex">✓ Ответ сохранён в «Спорных ответах»: если он верный, его добавят в принятые.</span>`
        : `<button class="btn ghost report" data-report>Мой ответ тоже верный?</button>`;
    if (s.twice) right += `<span class="ex">Артикль «${esc(s.twice)}» уже стоит в фразе, в пропуск пишем только слово.</span>`;
    const ex = st.explain ? `<span class="ex">${st.explain}</span>` : "";
    const praise = ["Отлично!", "Верно!", "¡Muy bien!", "¡Perfecto!"][Math.floor(Math.random() * 4)];
    const co = st.type === "compose";
    const title = good ? (s.almost ? "Почти! Не хватает знака ударения" : co && s.tries > 1 ? "Готово: все условия выполнены" : praise)
      : partial ? `Частично верно · ${s.helps ? "0,25 балла с подсказкой" : "0,5 балла"}`
      : helped ? "Сравните с образцом"
      : shown ? (co ? "Образец" : "Ответ показан")
      : "Ошибка";
    const again = s.requeued === "near" ? `<span class="ex">Посмотрите ${srcOf(st)?.t === "reading" ? "текст" : "диалог"} ещё раз — вопрос повторится сразу.</span>`
      : s.requeued === "end" ? `<span class="ex">Это задание вернётся в конце урока.</span>` : "";
    const rule = !good || s.helps || s.peek || (["write", "compose"].includes(st.type) && s.tries > 1) ? ruleHTML(st) : "";
    const cls = good ? "good" : helped || partial ? "almost" : shown ? "shown" : "bad";
    return `<div class="pfoot ${cls}"><div class="wrap">
      <div class="fb"><h3>${title}</h3>${right}${ex}${again}${rule}</div>
      <button class="btn wide ${good ? "good" : ""}" data-next>Продолжить</button></div></div>`;
  }
  // Фраза уже верная, но её можно и продолжить («¿Cuántos años tiene?» — «… tiene usted?»): ученик заканчивает сам.
  if (st.type === "build" && buildReady(s)) {
    return `<div class="pfoot"><div class="wrap"><div class="two"><button class="btn ghost" data-hint>Подсказка</button><button class="btn" data-primary>Готово</button></div></div></div>`;
  }
  if (st.type === "build" || st.type === "mf") {
    return `<div class="pfoot"><div class="wrap"><button class="btn ghost wide" data-hint>${st.type === "mf" ? "Не знаю — открыть слово" : "Подсказка"}</button></div></div>`;
  }
  if (st.type === "write") {
    if (st.say && !audioOK(st)) return "";
    return `<div class="pfoot"><div class="wrap"><div class="two">
      <button class="btn ghost" data-whint>${(s.helps || 0) >= 2 ? "Показать ответ" : "Подсказка"}</button><button class="btn" data-primary ${wNorm(s.value) ? "" : "disabled"}>Проверить</button></div></div></div>`;
  }
  if (st.type === "match" || st.type === "sort") return "";
  if (st.type === "compose") return `<div class="pfoot"><div class="wrap"><div class="two">
      <button class="btn ghost" data-cosample>Показать образец</button><button class="btn" data-primary ${wNorm(s.value) ? "" : "disabled"}>Проверить</button></div></div></div>`;
  let label = "Дальше", dis = "";
  if (st.type === "intro") label = "Начать";
  if (st.type === "mc") return "";   // ответ — нажатием на вариант
  if (st.type === "task") label = "Готово";
  return `<div class="pfoot"><div class="wrap"><button class="btn wide" data-primary ${dis}>${label}</button></div></div>`;
}

function playerView() {
  const st = S.steps[S.at];
  if (!S.state) {
    S.state = { n: 0, err: 0, miss: 0, helps: 0, here: 0 };
    if (st.type === "build") { const cands = buildPhrases(st).map(buildWords); Object.assign(S.state, { tiles: Array.isArray(st.alt) ? buildTiles(st, cands) : shuffleBuildTiles(buildWords(st.es), cands), used: [], cands }); }
    if (st.type === "mf") mfSkip(st, S.state);
    if (st.type === "write" || st.type === "compose") Object.assign(S.state, { value: "", tries: 0 });
    if (st.type === "match") Object.assign(S.state, { left: shuffle(st.pairs.map((_, k) => k)), done: [], sel: null, bad: null });
    if (st.type === "match") S.state.right = (st.practice ? shuffle(st.pairs.map((_,k)=>k)) : matchOrder(st.pairs.length)).map(k => S.state.left[k]);
    if (st.type === "sort") Object.assign(S.state, { order: shuffle(st.groups.flatMap(([, items], g) => items.map(it => [it, g]))), k: 0, placed: st.groups.map(() => []) });
    if (st.srcOpen) S.state.srcOpen = true;   // повтор вопроса к источнику — с открытым источником
  }
  const L = S.kind === "lesson" ? LESSONS[S.li] : null;
  // Шапка вместо титульного слайда: уровень, тема и номер, название урока, счётчик шагов и полоса прохождения.
  // Цель раскрыта на первом шаге, дальше открывается нажатием на название. Списки испанских слов в скобках
  // («Уборка (limpieza, planchar)») здесь не показываем: шапка видна во время заданий.
  const brief = s => esc(s.replace(/\s*\([^()]*[a-záéíóúüñ][^()]*\)$/i, ""));
  const [over, title] = L ? [`${esc(levelOf(S.li) || "")} · Тема ${topicNumber(L.unit)} · Урок ${lessonNumber(L)}`, brief(L.title)]
    : S.kind === "placement" ? [`${S.scope.level} · Тема ${topicNumber(LESSONS[st.li].unit)} · порог ${PASS * 100} %`, "Проверка знаний"] : ["", "Повторение"];
  const total = S.steps.length, pct = Math.round(S.at / total * 100);
  const pilot = courseFolio();
  const resumeBar = S.resumed ? `<div class="wrap presume" role="status">Продолжаем с шага ${S.at + 1} из ${total}. <button class="linkbtn" data-restart-lesson>Начать сначала</button></div>` : "";
  const open = S.at === 0, heading = `${over ? `<small>${over}</small>` : ""}<b>${title}</b>`;
  return `<div class="player${pilot ? " course-folio" : ""}" data-lesson-view="${st.type}">
    <div class="ptop${open ? " ctx-open" : ""}"><div class="wrap phead"><button class="x" data-quit aria-label="Выйти из урока">×</button>${prevIndex() >= 0 ? '<button class="x prev" data-prev aria-label="Назад">←</button>' : ""}
        ${L?.goal ? `<button class="ptitle" data-ctx aria-expanded="${open}" aria-controls="pctx">${heading}</button>` : `<div class="ptitle">${heading}</div>`}
        <span class="pcount" aria-label="Шаг ${S.at + 1} из ${total}"><b>${S.at + 1}</b> из ${total}</span></div>
      ${L?.goal ? `<div class="wrap pctx" id="pctx"><b>Цель:</b> ${brief(L.goal)}</div>` : ""}${resumeBar}<div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div></div>
    <div class="pbody"${pilot ? ' tabindex="0" role="region" aria-label="Материал урока"' : ""}><div class="wrap">${stepBody(st)}</div></div>
    ${stepFoot(st)}${pilot ? `\n    <dialog class="folio-art-dialog" aria-label="Иллюстрация"><button type="button" class="btn ghost" data-folio-art-close autofocus>Закрыть</button><img alt="Иллюстрация"></dialog>` : ""}
  </div>`;
}

function resultView() {
  if (S.from === "placement") return placementResult(S);
  const r = S, L = r.li != null ? LESSONS[r.li] : null, lesson = r.from === "lesson";
  const nextI = lesson && r.passed && r.li + 1 < LESSONS.length ? r.li + 1 : null;
  const pct = Math.round(r.score * 100);
  const again = lesson ? `<button class="btn ${r.passed ? "ghost " : ""}wide" data-lesson="${r.li}" data-free>Пройти ещё раз</button>` : "";
  const home = `<button class="btn ghost wide" data-home>К темам курса</button>`;
  const pilotClass = courseFolio() ? " course-folio" : "";
  // Ничего не оценено (все задания на слух отложены): урок не засчитан, это не ошибка ученика.
  if (!r.graded) return `<div class="wrap result${pilotClass}"><div class="rtop"><span class="medal">🔇</span><h2>${lesson ? "Урок не засчитан" : "Тренировка не засчитана"}</h2>
    <p class="muted">Здесь нечего было проверить без звука: задания на слух отложены. Пройдите урок, когда звук заработает.</p></div><div class="rbody">${again}${home}</div></div>`;
  const control = r.check && lesson;
  // «По темам» (UX-05): темы с ошибками — сразу, темы без ошибок — свёрнутым списком, если их больше трёх.
  const topicRow = t => `<li class="${!t.wrong ? "ok" : t.weak ? "weak" : "mid"}"><span>${!t.wrong ? "✓" : t.weak ? "✗" : "↻"} ${esc(t.title)} — верно ${t.n - t.wrong} из ${t.n}</span>${t.wrong && t.li >= 0 ? `<button class="btn ghost sm" data-lesson="${t.li}" data-free>Урок ${lessonNumber(LESSONS[t.li])}</button>` : ""}</li>`;
  const missed = control ? r.topics.filter(t => t.wrong) : [], clean = control ? r.topics.filter(t => !t.wrong) : [];
  const cleanHTML = clean.length > 3 ? `<details><summary>✓ ${missed.length ? "Без ошибок" : "Все темы без ошибок"} — ${clean.length} ${plural(clean.length, "тема", "темы", "тем")}</summary><ul>${clean.map(topicRow).join("")}</ul></details>`
    : clean.length ? `<ul>${clean.map(topicRow).join("")}</ul>` : "";
  const topicsHTML = control && r.topics.length ? `<div class="panel topics"><b>По темам</b>${missed.length ? `<ul>${missed.map(topicRow).join("")}</ul>` : ""}${cleanHTML}</div>` : "";
  const confirmed = r.acc >= .7 && !r.noaudio;
  const failed = control && r.score < PASS;   // как в finish(): по точному баллу, а не по округлённым процентам
  const title = !lesson ? "Тренировка закончена!" : failed ? "Нужно повторить" : r.check === "control" ? `${esc(L.title)}: сдано!` : `Урок ${lessonNumber(L)} пройден!`;
  const lead = failed ? `<p class="verdict">Результат ${pct}&nbsp;% — нужно ${PASS * 100}&nbsp;%. ${r.check === "control" ? "Следующий урок откроется, когда итог будет сдан." : "Урок засчитан, но эти темы стоит повторить."}</p>`
    : control ? `<p class="verdict">Результат ${pct}&nbsp;% (нужно ${PASS * 100}&nbsp;%).</p>` : "";
  return `<div class="wrap result${failed ? " retry" : ""}${pilotClass}">
    <div class="rtop"><span class="medal">${failed ? "💪" : r.stars === 3 ? "🏆" : r.stars === 2 ? "🎉" : "💪"}</span>
    <h2>${title}</h2>${lesson && L.goal && !(r.passed && !failed) ? `<p class="muted rgoal">🎯 ${esc(L.goal)}</p>` : ""}${lead}${r.reduced ? `<p class="muted">В итоговой проверке ответ с исправлением даёт половину балла, с подсказкой — четверть.</p>` : ""}
    ${failed || !r.acc ? "" : `<span class="stars-big" aria-label="${r.stars} из 3">${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</span>`}
    ${control ? "" : `<div class="cells"><div class="cell"><b>${Math.round(r.acc * 100)}%</b><span>верных ответов</span></div></div>`}</div>
    <div class="rbody">
    ${r.noaudio && lesson && r.passed ? `<div class="panel noaudio"><b>🔇 Пройдено без звука</b><span class="muted">Задания на слух не проверены: пройдите урок со звуком, чтобы подтвердить аудирование.</span></div>` : ""}
    ${topicsHTML}
    ${lesson && r.passed && !failed && !confirmed ? `<div class="panel goal"><b>${r.acc?"Тренирую":"Вы познакомились с темой"}</b><span>${esc(L.goal || L.title)}</span><span>${mastered(r.li) ? "Ранее подтверждённый результат сохранён." : (L.goal ? "Для подтверждения цели" : "Чтобы подтвердить результат,") + " нужно верно ответить минимум на 70 % заданий и выполнить задания на слух."}</span>
      ${r.extra?.length ? `<button class="btn wide" data-extra-practice>Потренироваться · ${r.extra.length === 2 ? "2 задания" : "1 задание"}</button>` : ""}${again}</div>` : ""}
    ${L?.goal && lesson && r.passed && !failed && confirmed ? `<div class="panel goal"><b>✅ Теперь вы можете</b><span>${esc(L.goal)}</span>${L.blocks.filter(b => b.t === "mission").map(b => `<span>🎯 Миссия «${b.title}» выполнена</span>`).join("")}</div>` : ""}
    ${r.learned.length ? `<div class="panel learned"><b>Новые слова урока</b><span class="muted">${r.learned.map(w => esc(w.es)).join(", ")}</span></div>` : ""}
    ${failed ? again : ""}
    ${nextI != null ? `<button class="btn wide" data-lesson="${nextI}">Следующий урок: ${esc(LESSONS[nextI].title)}</button>` : ""}
    ${home}</div>
  </div>`;
}

