function placementOffer(key) {
  const scope = placementScope(key);
  if (!scope) return "";
  const label = scope.whole ? "уровень " + key : "тему " + key;
  return `<details class="placement">
    <summary>Пропустить ${label} по тесту</summary>
    <p>${scope.count} заданий${scope.whole ? " · по два из каждой темы" : ""} · выбор ответа и письмо · без аудио. Для зачёта нужно ${PASS * 100} %.</p>
    ${scope.whole ? "<p>Успешная сдача засчитывает весь уровень, включая итоговый экзамен.</p>" : ""}
    <p>На каждый вопрос одна попытка. Верный ответ — 1 балл. Если пропущен только артикль — 0,5 балла. С подсказкой можно получить до 0,25 балла. При ошибке сразу покажем правильный ответ.</p>
    ${scope.gate >= 0 ? "<p>Итоговый экзамен уровня останется отдельным шагом.</p>" : ""}
    <button class="btn wide" data-placement="${key}">Начать тест</button>
  </details>`;
}

function placementResult({ scope, score, passed, review }) {
  const label = scope.whole ? "Уровень " : "Тема ";
  const next = LESSONS.findIndex((_, i) => i > scope.targets.at(-1) && !isDone(i));
  return `<div class="wrap result">
    <span class="eyebrow">${label}${scope.key} · Проверка знаний</span>
    <h2>${passed ? "Тест сдан" : "Попробуйте ещё раз"}</h2>
    <p class="verdict">${Number((score * 100).toFixed(1))} % · нужно ${PASS * 100} %</p>
    <p>${passed ? "Уроки зачтены. Их можно пройти в любое время." : "Прогресс не изменился. Можно повторить материал или пересдать тест."}</p>
    ${passed && next >= 0 && isOpen(next) ? `<button class="btn wide" data-lesson="${next}">Продолжить ${levelOf(next)} · ${esc(LESSONS[next].title)}</button>` : ""}
    ${!passed ? `<button class="btn wide" data-placement="${scope.key}">Пересдать тест</button>` : ""}
    <button class="btn ghost wide" data-placement-map="${scope.units[0]}">На карту ${scope.level}</button>
    ${review.length ? `<h3>Что повторить</h3>${review.map(n => `<button class="btn ghost wide" data-placement-map="${n}">${n}. ${esc(COURSE.units.find(u => u.number === n).title)}</button>`).join("")}` : ""}
  </div>`;
}

function courseView() {
  const ci = currentIndex(), lv = view.level || levelOf(ci);
  const topics = COURSE.units.filter(u => u.level === lv).map(u => {
    const ids = LESSONS.flatMap((l,i) => l.unit === u.number ? [i] : []);
    return {u, ids, done:ids.filter(isDone).length};
  }).filter(t => t.ids.length);
  if (!topics.length) return '<button class="btn ghost" data-tab="home">← Уровни</button>';
  const selected = topics.find(t => String(t.u.number) === view.academyTopic);
  const stats = levelStats(lv);
  const ids = topics.flatMap(t => t.ids);
  const next = lv === levelOf(ci) ? ci : ids.find(i => !isDone(i) && isOpen(i)) ?? ids.find(i => !isDone(i)) ?? ids[0];
  const active = LESSONS[next];
  const image = u => `<img src="academy/topic-${u.number}.webp" alt="" loading="lazy">`;
  const progress = (done,total) => `<progress aria-label="Пройдено уроков" value="${done}" max="${total}"></progress>`;
  const levels = ["A0","A1","A2"].filter(level => COURSE.units.some(u => u.level === level));
  const heading = {A0:"Первые шаги", A1:"Повседневная жизнь", A2:"Свободнее по-испански"};
  let html = "";
  if (!selected) {
    html = `<header class="ac-header"><h1>Мой курс</h1><nav aria-label="Выбор уровня">${levels.map(l => `<button data-level="${l}" ${l===lv?'aria-current="page"':""}>${l}</button>`).join("")}</nav></header>
      <section class="ac-cover">
        <img src="academy/${lv}.webp" alt="" fetchpriority="high">
        <div><small>${lv} · ${heading[lv] || ""}</small>
          <h2>${esc(active.title)}</h2>
          <p>Тема ${active.unit} · Урок ${active.n}</p>
          <button class="btn" data-lesson="${next}" ${unitClosed(next) ? "disabled" : ""}>${unitClosed(next) ? "Скоро" : stats.done === stats.n ? "Повторить" : stats.done ? "Продолжить" : "Начать урок"} <span aria-hidden="true">→</span></button>
        </div>
      </section>
      <div class="ac-progress"><b>${lv}</b>${progress(stats.done,stats.n)}<span>${stats.done} из ${stats.n} уроков</span></div>
      <button class="ac-city" data-open-pass="${lv}">✦ Паспорт · ${esc(passportCity(topics.find(t=>t.u.number===active.unit).u))} →</button>
      <div class="ac-caption"><h2>Темы курса</h2><span>${topics.filter(t => t.done === t.ids.length).length} из ${topics.length} пройдено</span></div>
      <div class="ac-grid">${topics.map(({u,ids,done}) => `<button data-ac-topic="${u.number}" ${u.number===active.unit?'aria-current="step"':""}>
        <span class="ac-art">${image(u)}<small>${String(u.number).padStart(2,"0")}</small></span>
        <b>${esc(u.title)}</b><span class="card-city" lang="es">${esc(passportCity(u))}</span>
        <span class="ac-count">${unitClosed(ids[0]) ? "Скоро" : done===ids.length ? "✓ Пройдено" : done + " / " + ids.length + " уроков"}</span>
        ${progress(done,ids.length)}</button>`).join("")}</div>
      ${placementOffer(lv)}`;
    if (lv !== levelOf(ci) && !isDone(ci)) html += `<button class="btn ghost wide" data-lesson="${ci}">Вернуться к уроку ${levelOf(ci)} · ${esc(LESSONS[ci].title)}</button>`;
    if (!Object.keys(P.done).length && !P.joined) html += '<button class="btn ghost wide" data-join>Я уже учусь в канале</button>';
    const old = ids.filter(isOutdated);
    if (old.length) html += `<button class="btn ghost wide" data-lesson="${old[0]}">Урок обновлён — пройти новую версию · ${esc(LESSONS[old[0]].title)}</button>`;
  } else {
    const {u:U, ids:idx, done} = selected;
    const first = idx.find(i => !isDone(i)) ?? idx[0];
    html += `<section class="ac-topic" id="unit-${U.number}">
      <button class="ac-back" data-ac-back>← Все темы ${lv}</button>
      <div class="ac-intro"><div><small>${lv} · ${esc(passportCity(U))} · Тема ${U.number}</small><h1>${esc(U.title)}</h1>
      <p>${done} из ${idx.length} уроков</p>${progress(done,idx.length)}</div>${image(U)}</div>
      ${U.goals.length ? `<h2>Чему вы научитесь</h2><ul class="goals">${U.goals.map(g => `<li>${esc(g)}</li>`).join("")}</ul>` : ""}
      ${placementOffer(String(U.number))}
      <h2>Уроки</h2>
      <ol class="path">${idx.map(i => {
        const L = LESSONS[i], d = P.done[L.id], open = isOpen(i);
        const recommended = i === first && !d;
        const cls = d ? "done" : recommended && open ? "current" : open ? "open" : "locked";
        const right = d?.placement ? `<span class="map-state">Зачёт</span>` : d ? `<span class="stars" aria-label="${d.stars} из 3">${"★".repeat(d.stars)}${"☆".repeat(3 - d.stars)}</span>` : recommended && open ? `<span class="go">Начать</span>` : open ? `<span class="map-state">›</span>` : `<span class="map-state">🔒 Закрыт</span>`;
        const prevL = LESSONS[i - 1], gate = !d && !open && prevL?.check === "control" && !P.done[prevL.id];
        const note = isOutdated(i) ? `<small class="upd">🆕 Урок обновлён — пройти новую версию</small>`
          : d && P.ver[L.id]?.noaudio ? `<small class="upd">🔇 Пройден без звука — аудирование не подтверждено</small>`
          : gate ? `<small class="upd">🔒 Откроется после итога «${esc(prevL.title)}»: нужно ${PASS * 100} %</small>`
          : L.check === "control" && !d && P.ctl[L.id] ? `<small class="upd">Лучший результат ${P.ctl[L.id].best} %, нужно ${PASS * 100} %</small>` : "";
        return `<li><button class="step ${cls}" data-lesson="${i}"${recommended && open ? ' aria-current="step"' : ""}><span class="node">${d ? "✓" : L.emoji}</span>
          <span class="t"><b>${L.n}. ${esc(L.title)}</b><small>${rowNote(L)}</small>${note}</span>${right}</button></li>`;
      }).join("")}</ol></section>`;
  }
  return `<div class="academy">${html}</div>`;
}

// Только цели, подтверждённые прохождением текущей версии урока; уроки старой версии — отдельной строкой.
function skillsPanel() {
  const units = COURSE.units.map(U => [U, LESSONS.map((L, i) => i).filter(i => LESSONS[i].unit === U.number && LESSONS[i].goal && isCurrent(i))]).filter(([, ls]) => ls.length);
  const old = LESSONS.filter((_, i) => isOutdated(i) && LESSONS[i].goal).length;
  if (!units.length && !old) return "";
  return `<section class="panel"><h2>Что вы уже умеете</h2><div class="skills">${units.map(([U, ls]) =>
    `<div><b>Тема ${U.number}. ${esc(U.title)}</b><ul>${ls.map(i => `<li>✓ ${esc(LESSONS[i].goal)}${P.ver[LESSONS[i].id]?.noaudio ? ` <small class="muted">(без звука — пройти со звуком)</small>` : ""}</li>`).join("")}</ul></div>`).join("")}</div>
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
function statsView() {
  const credited = LESSONS.filter(L => P.done[L.id]?.placement).length;
  const doneN = LESSONS.filter((_, i) => isDone(i)).length, learned = Object.keys(P.words).length;
  const strong = Object.values(P.words).filter(s => s.s >= 3).length, current = LESSONS.filter((_, i) => isCurrent(i)).length;
  const days = [...Array(7)].map((_, k) => numDay(dayNum() - 6 + k));
  const max = Math.max(P.goal, ...days.map(d => P.days[d] || 0));
  const wd = d => new Date(d + "T12:00:00").toLocaleDateString("ru", { weekday: "short" });
  return `<section class="panel"><h2>Ваш прогресс</h2>
    <div class="stats">
      <div class="stat"><b>${doneN}<small class="muted" style="font-size:14px"> / ${LESSONS.length}</small></b><span>уроков пройдено${credited ? `, по тесту — ${credited}` : ""}${current < doneN - credited ? `, из них в новой версии ${current}` : ""}</span></div>
      <div class="stat"><b>${learned}</b><span>слов изучено</span></div>
      <div class="stat"><b>${strong}</b><span>слов закреплено</span></div>
      <div class="stat"><b>${streakNow()} 🔥</b><span>дней подряд, рекорд ${P.streak.best || 0}</span></div>
    </div></section>
  <section class="panel"><h2>Опыт за неделю</h2>
    <div class="week">${days.map(d => { const v = P.days[d] || 0; return `<div class="col ${v ? "" : "zero"}"><span>${v || ""}</span><i style="height:${Math.max(3, v / max * 90)}px"></i><span>${wd(d)}</span></div>`; }).join("")}</div>
    <div class="level-bar"><div class="lb"><span>Сегодня</span><span>${todayXP()} из ${P.goal} опыта</span></div><div class="bar sun"><i style="width:${Math.min(100, todayXP() / P.goal * 100)}%"></i></div></div>
  </section>
  ${skillsPanel()}
  ${reportsPanel()}
  ${accountPanel()}
  <section class="panel settings"><h2>Настройки</h2>
    ${siteAccount && ownerAccess ? `<form class="row" method="post" action="/english/">
      <span id="course-edition">Версия курса</span>
      <span class="seg edition-control" role="group" aria-labelledby="course-edition">
        <span aria-current="true">Испанский</span><button name="edition" value="english">Английский</button>
      </span>
      <small class="edition-note muted">Английская версия пока доступна только вам.</small>
    </form>` : ""}
    <div class="row"><span>Звуки ответов</span><button class="switch" data-sound aria-pressed="${P.sound !== false}" aria-label="Звуки ответов"></button></div>
    <div class="row"><span>Автовоспроизведение диалогов</span><button class="switch" data-auto-dlg aria-pressed="${P.autoDlg !== false}" aria-label="Автовоспроизведение диалогов"></button></div>
    <div class="row"><span>Цель на день</span><span class="seg">${[20, 30, 50].map(g => `<button data-goal="${g}" aria-pressed="${P.goal === g}">${g}</button>`).join("")}</span></div>
    <div class="row"><span>Сбросить прогресс</span>${view.confirmReset ? `<span class="confirm"><button class="btn bad" data-reset="yes">Да, сбросить</button><button class="btn ghost" data-reset="no">Отмена</button></span>` : `<button class="btn ghost" data-reset="ask">Сбросить</button>`}</div>
  </section>`;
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
function blockHTML(b) {
  const box = (cls, lbl, html) => `<div class="box ${cls}"><span class="lbl">${lbl}</span>${html}</div>`;
  switch (b.t) {
    case "text": return b.items ? stepsOl(b.items) : b.cards ? cardsHTML(b.cards) : `<p>${b.html}</p>`;
    case "header": return `<h3>${b.html}</h3>`;
    case "rule": return b.items ? box("rule", "Правило", stepsOl(b.items)) : box("rule", "Правило", b.html);
    case "tip": return b.items ? `<div class="cardsbox tip"><span class="lbl">💡 Подсказка</span>${stepsOl(b.items)}</div>` : b.cards ? `<div class="cardsbox tip"><span class="lbl">💡 Подсказка</span>${cardsHTML(b.cards)}</div>` : box("tip", "Подсказка", b.html);
    case "note": return b.items ? `<div class="cardsbox"><span class="lbl">👀 Обратите внимание</span>${stepsOl(b.items)}</div>` : b.cards ? `<div class="cardsbox"><span class="lbl">👀 Обратите внимание</span>${cardsHTML(b.cards)}</div>` : box("note", "Обратите внимание", b.html);
    case "latam": return box("latam", "🌎 В Латинской Америке", b.html);
    case "culture": return box("culture", "Культура", b.html);
    case "task": return box("task", "Задание", b.html);
    case "compare": return compareHTML(b);
    case "mission": return `<div class="mission"><span class="lbl">🎯 Миссия</span>${b.title ? `<h3>${b.title}</h3>` : ""}<p>${b.html}</p></div>`;
    case "more": return `<details class="more-box"><summary>${b.title || "Подробнее"}</summary><div>${b.html}</div></details>`;
    case "list": return b.steps ? stepsHTML(b.steps) : `<ul>${b.items.map(x => `<li>${x}</li>`).join("")}</ul>`;
    case "cando": return box("cando-box", "Теперь вы умеете", `<ul class="cando">${b.items.map(x => `<li>${x}</li>`).join("")}</ul>`);
    case "examples": return `<div class="box">${b.title ? `<span class="lbl">${b.title}</span>` : ""}<ul class="exl">${b.items.map(([es, ru, sp]) => `<li>${playBtn(sp)}<span><span class="es">${es}</span><small>${ru}</small></span></li>`).join("")}</ul></div>`;
    case "table": return `<div class="tbl"><table>${b.title ? `<caption>${b.title}</caption>` : ""}${b.rows.map((r, ri) => `<tr>${r.map((c, ci) => `<td>${ci === 0 && b.rowpics?.[ri] ? folioArtwork(b.rowpics[ri], "rowpic") : ""}${c}</td>`).join("")}</tr>`).join("")}</table></div>`;
    case "conjugation": {
      const who = ["yo", "tú", "él / ella / usted", "nosotros", "vosotros", "ellos / ustedes"];
      const practice = S?.kind === "lesson";
      const stem = (b.verb || "").replace(/(ar|er|ir)$/i, "");
      const regular = stem && stem !== b.verb && b.forms.every(f => f.startsWith(stem) && f.length > stem.length);
      const form = f => !practice ? esc(f) : `<button class="ac-form" data-form-toggle aria-expanded="true"><span>${regular ? esc(stem) + "<strong>" + esc(f.slice(stem.length)) + "</strong>" : esc(f)}</span></button>`;
      return `<div class="tbl"><table><caption>${b.title || `${esc(b.verb)}${b.ru ? " — " + b.ru : ""}`}${practice ? '<button class="ac-practice" data-practice>Скрыть формы</button>' : ""}</caption>${b.forms.map((f, k) => `<tr><td class="muted">${who[k]}</td><td class="es">${form(f)}</td><td style="width:44px">${playBtn(f)}</td></tr>`).join("")}</table></div>`;
    }
    case "dialogue": return dialogueHTML(b);
    case "reading": return `<div class="reading hide-tr" data-dlg><div class="row"><span class="ttl es">${b.title || "Текст"}</span>
        <span class="row" style="gap:8px">${playBtn(b.say)}<button class="btn ghost sm" data-toggle-tr>Перевод</button></span></div>
        <div class="text">${b.html}</div>${b.tr ? `<div class="tr">${b.tr}</div>` : ""}</div>`;
  }
  return "";
}

// Карточка слова: картинка (рядом или над словом — по типу слова) или значок, слово, транскрипция, «Слушать» и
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

function wordCard(w) {
  const compact = w.img && !w.imgBig && ["noun", "adj", "word", "num"].includes(w.pos) && w.es.length <= 20;
  const kind = !w.img ? "emo" : compact ? "compact" : "big";
  const more = w.noteMore || [];
  const pilot = courseFolio();
  const artwork = cls => folioArtwork(w.img, cls, w.es);
  return `<div class="wcard ${kind}">
    ${kind === "big" ? artwork("pic") : ""}
    <div class="whead">${kind === "compact" ? artwork("wpic") : kind === "emo" ? `<span class="emo" aria-hidden="true">${esc(w.emoji)}</span>` : ""}
      <div class="wbody"><span class="word${w.es.length > 18 ? " long" : ""}">${esc(w.es).replace(/\//g, "/<wbr>")}</span>${w.pron ? `<span class="pron">[${esc(w.pron)}]</span>` : ""}
      </div></div>
    ${canSay(w.say) ? `<div class="aud"><button data-say="${esc(w.say)}" aria-label="${pilot ? "Слушать — послушать" : "Послушать"}">▶ Слушать</button><button data-slow data-say="${esc(w.say)}" aria-label="${pilot ? "Медленно — послушать медленно" : "Послушать медленно"}">🐢 Медленно</button></div>` : ""}
    ${S?.kind === "lesson" ? `<details class="ac-translation" open><summary>Перевод</summary><div class="tr">${esc(w.ru)}</div></details>` : `<div class="tr">${esc(w.ru)}</div>`}
    ${w.ex?.length ? `<div class="sec"><b>Пример</b><div lang="es">${esc(w.ex[0][0])}</div><div>${esc(w.ex[0][1])}</div></div>` : ""}
    ${w.noteMain ? `<div class="sec trap"><b>На заметку</b><div>${w.noteMain}</div></div>` : ""}
    ${more.length ? `<details class="more"><summary>Подробнее</summary>${more.map(([t, x]) => `<p><b>${t}.</b> ${x}</p>`).join("")}</details>` : ""}
  </div>`;
}

function stepBody(st) {
  const L = S.kind === "lesson" ? LESSONS[S.li] : null;
  switch (st.type) {
    case "intro": {
      return `<span class="kicker">Урок ${L.n} · Тема ${L.unit}</span><h2>${esc(L.title)}</h2>
        <div class="theory leadin">${st.lead.map(blockHTML).join("")}</div>`;
    }
    case "word": return `<span class="kicker">Новое слово</span>${wordCard(st.word)}`;
    case "theory": return theoryHTML(st.blocks);
    case "mc": {
      const s = S.state, locked = s.result ? "locked" : "";
      let prompt;
      if (st.mode === "quiz") prompt = `${srcPanel(st)}<span class="kicker">Тест</span><div class="q" style="font-family:var(--body);font-weight:700;font-size:20px">${esc(st.q)}</div>`;
      else if (st.mode === "ex") prompt = `<span class="kicker">${st.title || "Упражнение"}</span><div class="q" style="font-family:var(--body);font-weight:700;font-size:20px">${st.q}</div>`;
      else if (st.mode === "rec") prompt = `<span class="kicker">Что значит</span><div class="q"><span>${esc(st.word.emoji)} ${esc(st.word.es)}</span>${playBtn(st.say)}</div>`;
      else if (st.mode === "prod") prompt = `<span class="kicker">Как по-испански</span><div class="q">${esc(st.word.ru)}</div>`;
      else if (st.mode === "choose") prompt = `${srcPanel(st)}${kickerOf(st, st.say ? "Послушайте и выберите" : st.lines?.length ? "Что ответить?" : "Выберите ответ")}
        ${st.img ? questionPic(st.img) : ""}${convHTML(st)}${st.q && st.lines?.length ? `<div class="q qtext">${st.q}</div>` : ""}${st.lines?.length ? chatHTML(st) : ""}
        ${st.say ? listenHTML(st.say) : ""}
        ${st.q && !st.lines?.length ? `<div class="q qtext">${st.q}</div>` : ""}`;
      else prompt = `<span class="kicker">Послушайте и выберите</span><div class="listen"><div class="row2">${playBtn(st.say, "big")}${slowBtn(st.say)}</div></div>`;
      if (st.mode === "choose" && st.say && !audioOK(st) && !s.result) return `<div class="prompt">${prompt}</div>`;   // без звука варианты не показываем: угадывать нечего
      const long = (st.plain || st.options).some(o => o.length > 24);
      return `<div class="prompt">${prompt}</div>
        <div class="opts ${long ? "" : "grid2"} ${locked}" role="group">${st.options.map((o, k) => {
          let cls = "";
          if (s.result) cls = k === st.correct ? "right" : k === s.pick ? "wrong" : "";
          const mark = s.result && k === st.correct ? "✓" : s.result && k === s.pick ? "✗" : k + 1;
          return `<button class="opt ${cls}" data-opt="${k}" aria-pressed="${s.pick === k}" ${s.result ? "disabled" : ""}><span class="k">${mark}</span><span>${st.html ? o : esc(o)}</span></button>`;
        }).join("")}</div>`;
    }
    case "build": {
      const s = S.state;
      return `<div class="prompt">${srcPanel(st)}${kickerOf(st, "Соберите фразу")}${convHTML(st)}<div class="q" style="font-size:19px">${st.task || esc(st.ru)}</div></div>
        <div class="answer-line">${(s.cands?.[0] || tokens(st)).slice(0, s.n).map(w => `<span class="tok">${esc(w)}</span>`).join("")}</div>
        <div class="bank">${s.tiles.map((t, k) => `<button class="tok ${s.used[k] ? "used" : ""} ${s.flash === k ? "bad" : ""} ${s.hint === k ? "hint" : ""}" data-pick="${k}" ${s.result || s.used[k] ? "disabled" : ""}>${esc(t)}</button>`).join("")}</div>`;
    }
    case "mf":
      if (!st.noaudioUsed && !audioOK(st) && !S.state.result) return `<div class="prompt"><span class="kicker">Мастер фраз</span>${listenHTML(st.es)}</div>`;
      return `<div class="prompt"><span class="kicker">${st.noaudioUsed ? "🔇 Без звука · " : ""}Мастер фраз</span>${st.noaudioUsed ? `<div class="q qtext">Соберите по-испански: ${esc(st.ru)}</div>` : ""}</div>
        ${st.noaudioUsed ? "" : `<div class="listen"><div class="row2">${playBtn(st.es, "big")}${slowBtn(st.es)}</div></div>`}
        ${mfSlots(st, S.state)}
        ${S.state.result ? "" : `<input class="field letter" id="letter" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Первая буква слова" aria-label="Первая буква следующего слова">`}`;
    case "write": {
      const s = S.state, done = !!s.result, cls = done ? (s.result === "good" ? "right" : ["helped", "partial"].includes(s.result) ? "almost" : "wrong") : s.flash ? "wrong" : "";
      const chars = ["á", "é", "í", "ó", "ú", "ü", "ñ"];
      const head = `${srcPanel(st)}${kickerOf(st, st.say ? "Послушайте и напишите" : "Напишите")}${st.img ? questionPic(st.img) : ""}${convHTML(st)}
          ${st.say ? listenHTML(st.say) : ""}
          ${st.q ? `<div class="q qtext">${st.q}</div>` : ""}`;
      if (st.say && !audioOK(st) && !done) return `<div class="prompt">${head}</div>`;
      return `<div class="prompt">${head}</div>
        <div class="wbox"><input class="field wfield ${cls}" id="wans" type="text" value="${esc(s.value || "")}" ${done ? "disabled" : ""}
            autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="es" enterkeyhint="done"
            ${st.as ? `inputmode="${{ phone: "tel", number: "numeric" }[st.as] || "decimal"}"` : ""}
            placeholder="${esc(st.format || "Ответ")}" aria-label="${esc(st.format || "Ответ")}">
          ${done || !st.chars ? "" : `<div class="chars" role="group" aria-label="Испанские буквы">${chars.map(c => `<button type="button" data-wchar="${c}" aria-label="Вставить ${c}">${c}</button>`).join("")}</div>`}
          ${s.why && !done ? `<div class="wwhy" role="status">${whyHTML(s.why)} Попробуйте ещё раз.</div>${ruleHTML(st)}` : ""}
          ${done ? "" : writeHintHTML(st, s)}</div>`;
    }
    case "match": {
      const s = S.state, cell = (side, k) => {
        const p = st.pairs[k], ok = s.done.includes(k), sel = s.sel?.side === side && s.sel.k === k, bad = s.bad && s.bad[side] === k;
        return `<button class="mt${ok ? " ok" : ""}${bad ? " bad" : ""}" data-m="${side}:${k}" aria-pressed="${sel}" ${ok || s.result ? "disabled" : ""}>${ok ? "✓ " : bad ? "✗ " : ""}${esc(p[side === "l" ? 0 : 1])}</button>`;
      };
      return `<div class="prompt">${srcPanel(st)}${kickerOf(st, "Соедините пары")}</div>
        <div class="match"><div class="mcol">${s.left.map(k => cell("l", k)).join("")}</div><div class="mcol">${s.right.map(k => cell("r", k)).join("")}</div></div>`;
    }
    case "sort": {
      const s = S.state, cur = s.order[s.k];
      return `<div class="prompt">${srcPanel(st)}${kickerOf(st, "Распределите по группам")}</div>
        ${cur && !s.result ? `<div class="scard"><span>${esc(cur[0][0])}</span>${cur[0][1] && canSay(cur[0][1]) ? playBtn(cur[0][1]) : ""}</div><div class="scount" role="status">${s.k + 1} из ${s.order.length}${s.flash != null ? " · ✗ не в эту группу" : ""}</div>` : ""}
        <div class="sgroups">${st.groups.map(([name], g) => `<button class="sg${s.flash === g ? " bad" : ""}${s.hint === g ? " hint" : ""}" data-sg="${g}" ${s.result ? "disabled" : ""}>
          <b>${name}${s.hint === g ? " 👈" : ""}</b><span class="sg-items">${s.placed[g].map(x => `<i>${esc(x)}</i>`).join("")}</span></button>`).join("")}</div>`;
    }
    case "compose":
      return `<div class="prompt">${srcPanel(st)}${kickerOf(st, "Напишите своими словами")}${convHTML(st)}${st.q ? `<div class="q qtext">${st.q}</div>` : ""}</div>${composeHTML(st)}`;
    case "chatlog":
      return `<div class="prompt"><span class="kicker">💬 ${st.chat.title || "Разговор"} · весь разговор</span></div>${convHTML(st, true)}
        <p class="muted">Прочитайте разговор целиком. ${(S.chats?.[st.chat.id] || []).some(r => r?.model) ? "Там, где ответ не получился, стоит образец." : "Все ответы — ваши."}</p>`;
    case "deferred":
      return `<div class="prompt"><span class="kicker">🔇 Без звука</span><div class="q qtext">Это задание проверяет понимание на слух. Оно отложено до звука и в итог урока не входит.</div></div>
        <button class="btn ghost wide" data-audio-on>🔊 Звук снова есть</button>`;
    case "task":
      return `<div class="prompt"><span class="kicker">${st.title ? st.title : "Упражнение"}</span><div class="q" style="font-family:var(--body);font-weight:700;font-size:20px">${st.q}</div></div>
        ${st.a ? `<div class="box"><span class="lbl">Ответ</span><span class="spoiler" tabindex="0">${st.a}</span></div>` : ""}`;
  }
  return "";
}

function mfSlots(st, s) {
  return `<div class="mf">${st.es.split(" ").map((t, k) => {
    if (k < s.n || s.result) return `<span class="slot open">${esc(t)}</span>`;
    const len = Math.max(2, t.replace(/[^\p{L}\d]/gu, "").length);
    const shown = k === s.n && s.hint ? firstLetter(t).toUpperCase() + "·".repeat(len - 1) : "·".repeat(len);
    return `<span class="slot ${k === s.n ? "cur" : ""} ${k === s.n && s.flash ? "bad" : ""}">${shown}</span>`;
  }).join("")}</div>`;
}
const tokens = st => st.es.split(" ");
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
const tileKey = t => String(t).toLowerCase().replace(/^[¿¡"«]+|[.,;:!?"»…]+$/g, "");
// Плитки задания сценария: без точек и заглавной буквы в начале, чтобы первое и последнее слово не выдавали
// себя и любой допустимый порядок (alt) собирался из тех же плиток. Имена (Pablo, España) остаются с заглавной.
const COMMON_WORDS = new Set("el la los las un una unos unas en de y o es son hay no sí está están qué cómo dónde".split(" "));
const bareTok = t => String(t).replace(/^[¿¡"«]+|[.,;:!?"»…]+$/g, "");
function shuffleBuildTiles(arr, cands) {
  const keys = (cands || []).map(c => c.map(tileKey)).filter(w => w.length >= 2 && new Set(w).size > 1);
  const isSubseq = (seq, ans) => { let k = 0; for (let i = 0; i < seq.length && k < ans.length; i++) if (tileKey(seq[i]) === ans[k]) k++; return k === ans.length; };
  const isBad = seq => keys.some(a => isSubseq(seq, a));
  for (let i = 0; i < 20; i++) { const out = shuffle(arr); if (!isBad(out)) return out; }
  const rev = [...arr].reverse();
  return isBad(rev) ? [...rev.slice(1), rev[0]] : rev;
}
function buildTiles(st, cands) {
  const show = t => { const b = bareTok(t), low = b.toLowerCase(); return b !== low && (FORMS[low] || COMMON_WORDS.has(low) || WORDS.has(low)) ? low : b; };
  return shuffleBuildTiles(st.es.split(" ").map(show).concat((st.extra || []).map(show)), cands);
}
function buildPick(k) {
  const st = S.steps[S.at], s = S.state, cands = s.cands || [tokens(st)], want = cands[0][s.n];
  if (s.used[k]) return;   // уже стоит во фразе: второе касание (двойной тап) ошибкой не считаем
  const fit = cands.filter(c => tileKey(c[s.n]) === tileKey(s.tiles[k]));
  if (fit.length) {
    const raw = fit[0][s.n];
    s.cands = fit; s.used[k] = true; s.n++; s.here = 0; s.hint = null; s.flash = null;
    if (/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(raw)) say(raw);   // русскую плитку «пиво» испанским голосом не читаем
    if (s.n >= fit[0].length) return answer(s.err === 0, st, { requeue: false, solved: true, helped: s.helps > 0 });
  } else {
    s.err++; s.miss++; s.here++; s.flash = k;
    if (s.here >= 2 && s.hint == null) { s.hint = s.tiles.findIndex((w, j) => tileKey(w) === tileKey(want) && !s.used[j]); s.helps++; }
  }
  render();
}
// Нейтральная пометка к итогу задания: сколько ошибок ученик исправил сам и сколько было подсказок.
function fixNote(st, s) {
  const parts = [];
  const miss = st.type === "write" ? (s.tries > 1 ? 1 : 0) : s.miss || 0;
  if (miss) parts.push(`${st.type === "mf" ? "исправлено букв" : "исправлено ошибок"}: ${miss}`);
  if (s.helps) parts.push(`подсказок: ${s.helps}`);
  if (s.peek) parts.push("текст открыт как подсказка");
  return parts.length ? `<span class="fix">${parts.join(" · ").replace(/^./, c => c.toUpperCase())}</span>` : "";
}
function hint() {
  const st = S.steps[S.at], s = S.state;
  s.err++; s.helps++;
  if (st.type === "build") { s.hint = s.tiles.findIndex((w, j) => tileKey(w) === tileKey((s.cands || [tokens(st)])[0][s.n]) && !s.used[j]); return render(); }
  s.n++; s.opened = (s.opened || 0) + 1; s.here = 0; s.flash = false; s.hint = false; mfSkip(st, s);   // мастер фраз: открыть слово
  // Все слова открыла система — ответ показан; иначе фраза собрана с подсказкой.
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
    if (["build", "mf"].includes(st.type)) right = `<span class="ans">${esc(st.type === "build" ? (s.cands?.[0] || tokens(st)).join(" ") : st.es)}</span><span class="ex">${esc(st.ru)}</span>`;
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
    const ex = st.explain ? `<span class="ex">${st.explain}</span>` : "";
    const praise = ["Отлично!", "Верно!", "¡Muy bien!", "¡Perfecto!"][Math.floor(Math.random() * 4)];
    const co = st.type === "compose";
    const title = good ? (s.almost ? "Почти! Не хватает знака ударения" : st.type === "write" && s.tries > 1 ? "Верно со второй попытки" : co && s.tries > 1 ? "Готово: все условия выполнены" : praise)
      : partial ? `Частично верно · ${s.helps ? "0,25 балла с подсказкой" : "0,5 балла"}`
      : helped ? (co ? "Сравните с образцом" : "Готово с подсказкой")
      : shown ? (co ? "Образец" : "Ответ показан")
      : "Ошибка";
    const again = s.requeued === "near" ? `<span class="ex">Посмотрите ${srcOf(st)?.t === "reading" ? "текст" : "диалог"} ещё раз — вопрос повторится сразу.</span>`
      : s.requeued === "end" ? `<span class="ex">Это задание вернётся в конце урока.</span>` : "";
    const rule = !good || (["write", "compose"].includes(st.type) && s.tries > 1) ? ruleHTML(st) : "";
    const cls = good ? "good" : helped || partial ? "almost" : shown ? "shown" : "bad";
    return `<div class="pfoot ${cls}"><div class="wrap">
      <div class="fb"><h3>${title}</h3>${solved && !co ? fixNote(st, s) : ""}${right}${ex}${again}${rule}</div>
      <button class="btn wide ${good ? "good" : ""}" data-next>Продолжить</button></div></div>`;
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
    if (st.type === "build") { const cands = [st.es, ...(st.alt || [])].map(x => x.split(" ")); Object.assign(S.state, { tiles: Array.isArray(st.alt) ? buildTiles(st, cands) : shuffleBuildTiles(tokens(st), cands), used: [], cands }); }
    if (st.type === "mf") mfSkip(st, S.state);
    if (st.type === "write" || st.type === "compose") Object.assign(S.state, { value: "", tries: 0 });
    if (st.type === "match") Object.assign(S.state, { left: shuffle(st.pairs.map((_, k) => k)), done: [], sel: null, bad: null });
    if (st.type === "match") S.state.right = matchOrder(st.pairs.length).map(k => S.state.left[k]);
    if (st.type === "sort") Object.assign(S.state, { order: shuffle(st.groups.flatMap(([, items], g) => items.map(it => [it, g]))), k: 0, placed: st.groups.map(() => []) });
    if (st.srcOpen) S.state.srcOpen = true;   // повтор вопроса к источнику — с открытым источником
  }
  const L = S.kind === "lesson" ? LESSONS[S.li] : null;
  // Шапка вместо титульного слайда: уровень, тема, номер и название урока, цель — одной-двумя строками.
  const ctx = L ? `${esc(levelOf(S.li) || "")} · Тема ${L.unit} · Урок ${L.n} · ${esc(L.title)}${L.goal ? `<span class="pgoal">🎯 ${esc(L.goal)}</span>` : ""}` : S.kind === "placement" ? `Тест · ${S.scope.level} · Тема ${LESSONS[st.li].unit} · порог ${PASS * 100} %` : "Повторение";
  const total = S.steps.length, pct = Math.round(S.at / total * 100);
  const pilot = courseFolio();
  const resumeBar = S.resumed ? `<div class="note" role="status">Продолжаем с шага ${S.at + 1} из ${total}. <button class="linkbtn" data-restart-lesson>Начать сначала</button></div>` : "";
  return `<div class="player${pilot ? " course-folio" : ""}"${L ? ' data-academy-player' : ""}>
    <div class="ptop"><div class="wrap"><button class="x" data-quit aria-label="Выйти из урока">×</button>${prevIndex() >= 0 ? '<button class="x prev" data-prev aria-label="Назад">←</button>' : ""}<div class="bar"><i style="width:${pct}%"></i></div><span class="pcount">${S.at + 1}/${total}</span></div>
      <div class="wrap pctx"><button class="pctx-b" data-ctx aria-expanded="false"${pilot ? "" : ' aria-label="Тема, урок и цель — показать полностью"'}>${ctx}</button></div></div>
    <div class="pbody"${pilot ? ' tabindex="0" role="region" aria-label="Материал урока"' : ""}><div class="wrap">${resumeBar}${stepBody(st)}</div></div>
    ${stepFoot(st)}${pilot ? `\n    <dialog class="folio-art-dialog" aria-label="Иллюстрация"><button type="button" class="btn ghost" data-folio-art-close autofocus>Закрыть</button><img alt="Иллюстрация"></dialog>` : ""}
  </div>`;
}

function resultView() {
  if (S.from === "placement") return placementResult(S);
  const r = S, L = r.li != null ? LESSONS[r.li] : null, lesson = r.from === "lesson";
  const nextI = lesson && r.passed && r.li + 1 < LESSONS.length ? r.li + 1 : null;
  const pct = Math.round(r.score * 100);
  const again = lesson ? `<button class="btn ${r.passed ? "ghost " : ""}wide" data-lesson="${r.li}" data-free>Пройти ещё раз</button>` : "";
  const home = `<button class="btn ghost wide" data-daily-home>К плану на сегодня</button>${lesson ? '<button class="btn ghost wide" data-home>К темам курса</button>' : ""}`;
  const pilotClass = courseFolio() ? " course-folio" : "";
  // Ничего не оценено (все задания на слух отложены): урок не засчитан, это не ошибка ученика.
  if (!r.graded) return `<div class="wrap result${pilotClass}"><span class="medal">🔇</span><h2>${lesson ? "Урок не засчитан" : "Повторение не засчитано"}</h2>
    <p class="muted">Здесь нечего было проверить без звука: задания на слух отложены. Пройдите урок, когда звук заработает.</p>${again}${home}</div>`;
  const control = r.check && lesson;
  // «По темам» (UX-05): темы с ошибками — сразу, темы без ошибок — свёрнутым списком, если их больше трёх.
  const topicRow = t => `<li class="${!t.wrong ? "ok" : t.weak ? "weak" : "mid"}"><span>${!t.wrong ? "✓" : t.weak ? "✗" : "↻"} ${esc(t.title)} — верно ${t.n - t.wrong} из ${t.n}</span>${t.wrong && t.li >= 0 ? `<button class="btn ghost sm" data-lesson="${t.li}" data-free>Урок ${LESSONS[t.li].n}</button>` : ""}</li>`;
  const missed = control ? r.topics.filter(t => t.wrong) : [], clean = control ? r.topics.filter(t => !t.wrong) : [];
  const cleanHTML = clean.length > 3 ? `<details><summary>✓ ${missed.length ? "Без ошибок" : "Все темы без ошибок"} — ${clean.length} ${plural(clean.length, "тема", "темы", "тем")}</summary><ul>${clean.map(topicRow).join("")}</ul></details>`
    : clean.length ? `<ul>${clean.map(topicRow).join("")}</ul>` : "";
  const topicsHTML = control && r.topics.length ? `<div class="panel topics"><b>По темам</b>${missed.length ? `<ul>${missed.map(topicRow).join("")}</ul>` : ""}${cleanHTML}</div>` : "";
  const failed = control && r.score < PASS;   // как в finish(): по точному баллу, а не по округлённым процентам
  const title = !lesson ? "Повторение закончено!" : failed ? "Нужно повторить" : r.check === "control" ? `${esc(L.title)}: сдано!` : `Урок ${L.n} пройден!`;
  const lead = failed ? `<p class="verdict">Результат ${pct}&nbsp;% — нужно ${PASS * 100}&nbsp;%. ${r.check === "control" ? "Следующий урок откроется, когда итог будет сдан." : "Урок засчитан, но эти темы стоит повторить."}</p>`
    : control ? `<p class="verdict">Результат ${pct}&nbsp;% (нужно ${PASS * 100}&nbsp;%).</p>` : "";
  return `<div class="wrap result${failed ? " retry" : ""}${pilotClass}"${lesson ? " data-academy-result" : ""}>
    <span class="medal">${failed ? "💪" : r.stars === 3 ? "🏆" : r.stars === 2 ? "🎉" : "💪"}</span>
    <h2>${title}</h2>${lesson && L.goal && !(r.passed && !failed) ? `<p class="muted rgoal">🎯 ${esc(L.goal)}</p>` : ""}${lead}
    ${failed ? "" : `<span class="stars-big" aria-label="${r.stars} из 3">${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</span>`}
    <div class="cells"><div class="cell"><b>+${r.xp}</b><span>опыта</span></div><div class="cell"><b>${Math.round(r.acc * 100)}%</b><span>с первой попытки</span></div><div class="cell"><b>${streakNow()} 🔥</b><span>дней подряд</span></div></div>
    ${r.noaudio && lesson && r.passed ? `<div class="panel noaudio"><b>🔇 Пройдено без звука</b><span class="muted">Задания на слух не проверены: пройдите урок со звуком, чтобы подтвердить аудирование.</span></div>` : ""}
    ${lesson && r.passed ? passportAward(L) : ""}
    ${topicsHTML}
    ${L?.goal && lesson && r.passed && !failed ? `<div class="panel goal"><b>✅ Теперь вы можете</b><span>${esc(L.goal)}</span>${L.blocks.filter(b => b.t === "mission").map(b => `<span>🎯 Миссия «${b.title}» выполнена</span>`).join("")}</div>` : ""}
    ${r.learned.length ? `<div class="panel learned"><b>Новые слова урока</b><span class="muted">${r.learned.map(w => esc(w.es)).join(", ")}</span></div>` : ""}
    ${failed ? again : ""}
    ${nextI != null ? `<button class="btn wide" data-lesson="${nextI}">Следующий урок: ${esc(LESSONS[nextI].title)}</button>` : ""}
    ${home}
  </div>`;
}

