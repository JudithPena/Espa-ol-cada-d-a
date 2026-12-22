/* Справочник грамматики: только чтение. Прогресс, замки и оценки сюда не входят.
   Адреса: #grammar-reference, /presente (время), /ser-o-estar (сравнение), /articulos, /pronombres и /preposiciones (темы), /verbos (все глаголы), /verbo-querer. */
const refData = () => COURSE.grammarReference || {};
const refAvailable = () => !!(refData().available || refData().cards?.length);
let refQuery = "", refTense = "presente";
const refNormalize = s => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const refMatches = (text, query) => refNormalize(text).includes(refNormalize(query));
const refCard = () => refData().cards?.find(c => c.id === view.reference);
const refVerbId = () => { const v = String(view.reference || ""); return v.startsWith("verbo-") && refIsVerb(v.slice(6)) ? v.slice(6) : null; };
const refIsVerb = v => v !== "haber-aux" && Object.hasOwn(refData().verbs || {}, v);
const refVerbs = () => Object.keys(refData().verbs).filter(refIsVerb);
const REF_PRONOUNS = ["me", "te", "se", "nos", "os", "se"];

/* Чем форма отличается от обычной: выделяем только изменившиеся буквы, а у коротких слов — всё слово. */
function refDiff(normal, form, letters = false) {
  let a = 0, z = 0;
  while (a < normal.length && a < form.length && normal[a] === form[a]) a++;
  if (a < 2 && !letters) return [[form, "special"]];
  while (z < normal.length - a && z < form.length - a && normal[normal.length - 1 - z] === form[form.length - 1 - z]) z++;
  let end = form.length - z;
  const mid = form.slice(a, end), next = form[end];
  if ((mid === "i" && next === "e") || (mid === "z" && next === "c")) end++;
  return [[form.slice(0, a), "plain"], [form.slice(a, end), "special"], [form.slice(end), "plain"]].filter(p => p[0]);
}
function refForm(verb, tense, person, data = refData()) {
  const v = data.verbs?.[verb];
  if (!v) return null;
  if (v.impersonal) return person === 2 ? {es: v[tense][0], parts: [[v[tense][0], "special"]]} : null;
  if (verb === "haber-aux") return {es: v.presente[person], parts: [[v.presente[person], "plain"]]};
  const reflexive = verb.endsWith("se"), inf = reflexive ? verb.slice(0, -2) : verb;
  const ending = inf.slice(-2).replace("ír", "ir"), stem = inf.slice(0, -2), prefix = reflexive ? REF_PRONOUNS[person] + " " : "";
  const lead = prefix ? [[prefix, "plain"]] : [];
  if (tense === "perfecto") {
    const aux = data.verbs["haber-aux"].presente[person] + " ", normal = stem + (ending === "ar" ? "ado" : "ido"), part = v.part || normal;
    const parts = part === normal ? [[stem, "plain"], [part.slice(stem.length), "ending"]] : [[part, "special"]];
    return {es: prefix + aux + part, parts: [...lead, [aux, "plain"], ...parts]};
  }
  if (tense === "futuro") { // окончание прибавляем к целому глаголу или к особой основе fut
    const base = v.fut || stem + ending, tail = data.regularEndings.futuro[ending][person];
    return {es: prefix + base + tail, parts: [...lead, [base, v.fut ? "special" : "plain"], [tail, v.fut ? "plain" : "ending"]]};
  }
  const suffix = data.regularEndings[tense][ending][person], normal = stem + suffix, form = v[tense]?.[person] || normal;
  if (form === normal) return {es: prefix + form, parts: [...lead, [stem, "plain"], [suffix, "ending"]]};
  // Своя основа прошедшего (tuve, hizo, dijeron): выделяем основу, окончания у всех таких глаголов общие.
  const strong = tense === "indefinido" && !/[éí]$/.test(v[tense][0]) && v[tense][0].endsWith("e") && data.strongEndings[person];
  if (strong) { const tail = form.endsWith(strong) ? strong : "eron"; return {es: prefix + form, parts: [...lead, [form.slice(0, -tail.length), "special"], [tail, "plain"]]}; }
  return {es: prefix + form, parts: [...lead, ...(v.group === "whole" ? [[form, "special"]] : refDiff(normal, form, v.group === "vowel"))]};
}
// Окончание вроде «-ado» не отрываем от дефиса при переносе строки.
const refText = s => esc(s).replace(/(^|[\s*(])(-[a-záéíóú]+)/g, '$1<span class="ref-nb">$2</span>').replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
const refParts = parts => parts.map(([text, kind]) => kind === "plain" ? esc(text) : `<span class="ref-${kind}">${esc(text)}</span>`).join("");
/* Нажатие на испанский текст произносит его; без записи и голоса в браузере остаётся обычный текст. */
function refSpeak(text, markup = null) {
  const body = markup ?? esc(text);
  return canSay(text) ? `<button type="button" class="ref-say" lang="es" data-say="${esc(text)}" title="Послушать">${body}</button>` : `<span lang="es">${body}</span>`;
}
const refExample = (es, ru) => `<p class="ref-ex">${refSpeak(es)}<span>${esc(ru)}</span></p>`;

/* Шесть форм столбиком. Строка подсвечена, если особенная только часть форм. */
function refForms(verb, tense) {
  const forms = refData().people.map((p, i) => [p, refForm(verb, tense, i)]).filter(f => f[1]);
  const special = f => f[1].parts.some(p => p[1] === "special"), n = forms.filter(special).length, mixed = n > 0 && n < forms.length;
  return `<dl class="ref-forms${n ? " has-special" : ""}">${forms.map(f => `<div${mixed && special(f) ? ' class="ref-mark"' : ""}><dt lang="es">${refData().verbs[verb].impersonal ? "" : esc(f[0])}</dt><dd>${refSpeak(f[1].es, refParts(f[1].parts))}</dd></div>`).join("")}</dl>`;
}
function refTable(verbs, tense, headings) {
  const d = refData();
  const special = verbs.some(v => d.people.some((_, i) => refForm(v, tense, i).parts.some(p => p[1] === "special")));
  return `<table class="ref-table${special ? " has-special" : ""}"><thead><tr><td></td>${verbs.map((v, i) => `<th scope="col"><span lang="es">${esc(headings?.[i] || v)}</span><small>${esc(headings?.[i]?.includes(",") ? "быть; идти" : d.verbs[v].ru.split(",")[0])}</small></th>`).join("")}</tr></thead>
    <tbody>${d.people.map((p, i) => `<tr><th scope="row" lang="es">${esc(p)}</th>${verbs.map(v => { const f = refForm(v, tense, i); return `<td>${refSpeak(f.es, refParts(f.parts))}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
}
const refPick = spec => spec.verbs || refVerbs().filter(v => refData().verbs[v][spec.change ? "change" : "group"] === (spec.change || spec.group));
function refVerbLink(verb, form = null) {
  return `<button type="button" class="ref-verb" data-ref-open="verbo-${esc(verb)}"><b lang="es">${esc(verb)}</b>${form ? `<span lang="es">${refParts(form.parts)}</span>` : ""}<small>${esc(refData().verbs[verb].ru)}</small></button>`;
}
function refGroupForm(verb, group, tense) {
  const v = refData().verbs[verb];
  if (group.show === "part") { const es = v.part2 ? `${v.part} / ${v.part2}` : v.part; return {es, parts: [[es, "special"]]}; }
  return refForm(verb, tense, v.impersonal ? 2 : group.person ?? 0);
}
function refGroup(group, tense, open) {
  const lists = (group.lists || []).map(l => ({title: l.title, verbs: refPick(l)})), all = lists.flatMap(l => l.verbs);
  const links = verbs => `<div class="ref-verbs">${verbs.map(v => refVerbLink(v, refGroupForm(v, group, tense))).join("")}</div>`;
  const body = lists.map(l => `${l.title ? `<h4 lang="es">${esc(l.title)}</h4>` : ""}${links(l.verbs)}`).join("");
  // Длинный список не показываем сразу: сначала образец или шесть самых нужных глаголов.
  const more = all.length <= 8 || (!group.model && lists.length > 1) ? body
    : group.model ? `<details class="ref-more"><summary>Все такие глаголы: ${all.length}</summary>${body}</details>`
      : `${links(all.slice(0, 6))}<details class="ref-more"><summary>Ещё глаголы: ${all.length - 6}</summary>${links(all.slice(6))}</details>`;
  return `<details class="ref-group"${open ? " open" : ""}><summary><span><b>${esc(group.title)}</b><span lang="es">${esc(group.sample)}</span></span>${uiIcon("next")}</summary>
    <div class="ref-group-body"><p>${refText(group.text)}</p>${group.model ? refForms(group.model, tense) : ""}${group.table ? refTable(group.table, tense, group.headings) : ""}${(group.examples || []).map(e => refExample(...e)).join("")}${group.note ? `<p class="ref-note">${refText(group.note)}</p>` : ""}${more}</div></details>`;
}
function refPractice(units) {
  const found = units.map(n => COURSE.grammar?.find(u => u.number === n)).filter(Boolean);
  return found.length ? `<details class="ref-practice"><summary><span><b>Потренировать</b><span>${found.length} ${plural(found.length, "урок", "урока", "уроков")} по этой теме</span></span>${uiIcon("next")}</summary>
    <div>${found.map(u => `<button type="button" data-grammar="${esc(u.id)}">${u.number}. <span lang="es">${esc(u.title)}</span></button>`).join("")}</div></details>` : "";
}
const refHead = (n, title) => `<h2 class="ref-h"><span aria-hidden="true">${n}</span>${title}</h2>`;
const refBack = (id, label) => `<button class="btn ghost sm back" data-ref-open="${id}">← ${label}</button>`;
const refTools = () => '<p class="ref-tools"><button type="button" class="btn ghost sm" data-ref-print>Печать</button></p>';

const refMistake = (m, head) => `<section class="ref-box ref-mistake">${head}<p class="ref-wrong"><s lang="es">${esc(m.wrong)}</s></p><p class="ref-right">${refSpeak(m.right)}</p><p>${esc(m.ru)} ${esc(m.why)}</p></section>`;
function refTenseView(card) {
  const form = card.form;
  const how = form.participles
    ? `<div class="ref-build">${refForms("haber-aux", "presente")}<ul>${form.participles.map(v => { const p = refForm(v, "perfecto", 0).parts.slice(-2); return `<li lang="es">${esc(v)} → <b>${refParts(p)}</b></li>`; }).join("")}</ul></div>`
    : refTable(form.verbs, card.id);
  return `${refBack("", "Справочник")}<header class="ref-title"><h1 lang="es">${esc(card.title)}</h1><p>${esc(card.lead)}</p></header>
    <section class="ref-box">${refHead(1, "Когда говорим")}<div class="ref-uses">${card.uses.map(([label, es, ru]) => `<div><h3>${esc(label)}</h3>${refExample(es, ru)}</div>`).join("")}</div>
      <details class="ref-more"><summary>Слова-подсказки</summary><ul class="ref-markers">${card.markers.map(([es, ru]) => `<li>${refSpeak(es)}<span>${esc(ru)}</span></li>`).join("")}</ul><p class="ref-note">${esc(card.markersNote)}</p></details></section>
    <div class="ref-cols"><div>
      <section class="ref-box">${refHead(2, "Как образовать")}<p>${refText(form.text)}</p>${how}<p class="ref-note">${refText(form.note)}</p></section>
      ${refMistake(card.mistake, refHead(4, "Частая ошибка"))}
    </div><div>
      <section class="ref-box">${refHead(3, "Особые глаголы")}<div class="ref-groups">${card.groups.map((g, i) => refGroup(g, card.id, i === 0)).join("")}</div></section>
      ${refPractice(card.units)}
    </div></div>${refTools()}`;
}
/* Тема не про глагол (артикли, местоимения, предлоги): случаи, таблица форм, раскрывающиеся правила. */
const refMore = id => `<button type="button" class="ref-link" data-ref-open="${esc(id)}">${esc(refData().cards.find(c => c.id === id).title)}${uiIcon("next")}</button>`;
function refTopicTable(f) {
  // У местоимений выделены особые формы: перечисленные в special либо те, что различаются между столбцами.
  const cell = (es, forms) => {
    if (f.pronouns || f.special) return refSpeak(es, (f.special ? f.special.includes(es) : new Set(forms).size > 1) ? `<span class="ref-special">${esc(es)}</span>` : null);
    const [a, ...rest] = es.split(" ");
    return refSpeak(es, `<span class="ref-ending">${esc(a)}</span> ${esc(rest.join(" "))}`);
  };
  const lang = s => /[а-яё]/i.test(s) ? "" : ' lang="es"';
  return `<table class="ref-table ref-topic-table" style="--ref-n:${f.heads.length}"><thead><tr><td></td>${f.heads.map(h => `<th scope="col"${lang(h)}>${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${f.rows.map(([label, ...forms]) => `<tr><th scope="row"${lang(label)}>${esc(label)}</th>${forms.map(x => `<td>${cell(x, forms)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function refTopicView(card) {
  const f = card.form;
  return `${refBack("", "Справочник")}<header class="ref-title"><h1>${esc(card.title)}</h1></header>
    <section class="ref-short"><h2>Коротко</h2><p>${esc(card.lead)}</p></section>
    <section class="ref-box">${refHead(1, "Как выбрать")}<div class="ref-uses ref-cases">${card.uses.map(u => `<div><h3${u.ru ? "" : ' lang="es"'}>${esc(u.title)}</h3><p>${esc(u.text)}</p>${u.examples.map(e => refExample(...e)).join("")}</div>`).join("")}</div><p class="ref-note">${refText(card.usesNote)}</p>${card.link ? refMore(card.link) : ""}</section>
    <div class="ref-cols"><div>
      <section class="ref-box">${refHead(2, f.title ? `<span lang="es">${esc(f.title)}</span>` : "Формы")}<p>${refText(f.text)}</p>${refTopicTable(f)}<p class="ref-note">${refText(f.note)}</p></section>
      ${refMistake(card.mistake, refHead(4, "Частая ошибка"))}
    </div><div>
      <section class="ref-box">${refHead(3, "Особые случаи")}<div class="ref-groups">${card.groups.map((g, i) => refGroup(g, null, i === 0)).join("")}</div></section>
      ${refPractice(card.units)}
    </div></div>${refTools()}`;
}
function refChoiceView(card) {
  const side = s => `<section class="ref-box"><h2 lang="es">${esc(s.title)}</h2><p>${esc(s.when)}</p>${s.examples.map(e => refExample(...e)).join("")}
    ${!s.link && !s.verb ? "" : `<button type="button" class="ref-link" data-ref-open="${esc(s.link || `verbo-${s.verb}`)}">${s.link ? `<span lang="es">${esc(refData().tenseNames[s.link])}</span>` : `<span>Все формы <span lang="es">${esc(s.verb)}</span></span>`}${uiIcon("next")}</button>`}</section>`;
  return `${refBack("", "Справочник")}<header class="ref-title"><h1>${esc(card.title)}</h1></header>
    <section class="ref-short"><h2>Коротко</h2><p>${esc(card.lead)}</p></section><div class="ref-sides">${card.sides.map(side).join("")}</div>
    ${card.mistake ? refMistake(card.mistake, "<h2>Частая ошибка</h2>") : ""}
    ${card.together ? `<section class="ref-box ref-mistake"><h2>${esc(card.together.title)}</h2>${refExample(card.together.es, card.together.ru)}<p>${esc(card.together.text)}</p></section>` : ""}
    ${card.pairs ? `<section class="ref-box"><h2>${esc(card.pairs.title)}</h2><div class="ref-pairs">${card.pairs.rows.map(r => `<div>${refExample(r[0], r[1])}${refExample(r[2], r[3])}</div>`).join("")}</div></section>` : ""}
    ${card.note ? `<section class="ref-box"><h2>Обратите внимание</h2><p>${esc(card.note)}</p></section>` : ""}${refPractice(card.units)}${refTools()}`;
}
function refVerbView(verb) {
  const d = refData(), v = d.verbs[verb], tenses = Object.keys(d.tenseNames);
  const similar = refVerbs().filter(x => x !== verb && (v.change ? d.verbs[x].change === v.change : d.verbs[x].group === v.group && v.group !== "whole"));
  const group = d.verbGroups.find(g => g.id === v.group), text = [v.impersonal ? "" : d.changes[v.change], v.note || (v.change ? "" : group.text)].filter(Boolean).join(" ");
  return `${refBack("verbos", "Все глаголы")}<section class="ref-short ref-verb-head"><div><h1 lang="es">${esc(verb)}</h1><p>${esc(v.ru)}</p></div>${text ? `<p>${esc(text)}</p>` : ""}</section>
    <div class="ref-chips" role="group" aria-label="Время">${tenses.map(t => `<button type="button" lang="es" data-ref-tense="${t}" aria-pressed="${t === refTense}">${esc(d.tenseNames[t])}</button>`).join("")}</div>
    <div class="ref-tenses">${tenses.map(t => `<section class="ref-box${t === refTense ? " is-on" : ""}" data-ref-panel="${t}"><h2 lang="es">${esc(d.tenseNames[t])}</h2>${refForms(verb, t)}</section>`).join("")}</div>
    <section class="ref-box ref-mistake"><h2>Примеры</h2><div class="ref-uses">${v.examples.map(e => refExample(...e)).join("")}</div></section>
    ${similar.length ? `<section class="ref-list"><h2>${v.change ? "Так же в Presente" : group.id === "regular" ? "Другие обычные глаголы" : "Из той же группы"}</h2><div class="ref-tiles">${similar.slice(0, 6).map(x => refVerbLink(x)).join("")}</div></section>` : ""}${refTools()}`;
}
const refSearch = () => `<label class="bk-search ref-search">${uiIcon("search")}<input id="ref-search" type="search" value="${esc(refQuery)}" placeholder="querer, quiero или артикль" aria-label="Найти глагол или тему" autocomplete="off"></label><p class="ref-status" role="status" id="ref-status"></p><div id="ref-results" class="ref-list" hidden></div>`;
function refVerbsView() {
  const d = refData();
  return `${refBack("", "Справочник")}<header class="ref-title"><h1>Глаголы</h1><p>Найдите глагол и посмотрите все его формы.</p></header>${refSearch()}
    <div id="ref-sections">${d.verbGroups.map(g => `<section class="ref-list"><h2>${esc(g.title)}</h2><p>${esc(g.text)}</p><div class="ref-tiles">${refPick({group: g.id}).map(v => refVerbLink(v)).join("")}</div></section>`).join("")}</div>`;
}
const refLink = (id, title, text, es = false) => `<button type="button" class="ref-row" data-ref-open="${esc(id)}"><span><b${es ? ' lang="es"' : ""}>${esc(title)}</b><span>${esc(text)}</span></span>${uiIcon("next")}</button>`;
function refHomeView() {
  const d = refData(), of = kind => d.cards.filter(c => c.kind === kind);
  return `<button class="btn ghost sm back" data-tab="grammar">← Грамматика</button>${sectionCover("reference", "<h2>Справочник</h2><p>Откройте тему и вспомните правило за минуту.</p>")}${refSearch()}
    <div id="ref-sections"><section class="ref-list"><h2>Времена</h2><div class="ref-times">${of("tense").map(c => `<button type="button" class="ref-time" data-ref-open="${c.id}"><b lang="es">${esc(c.title)}</b><span lang="es">${esc(c.example[0])}</span><span>${esc(c.example[1])}</span><small>${esc(c.when)}</small></button>`).join("")}</div></section>
    <section class="ref-list"><h2>Что выбрать</h2><div class="ref-rows">${d.cards.filter(c => c.kind !== "tense").map(c => refLink(c.id, c.title, c.subtitle)).join("")}</div></section>
    <section class="ref-list"><h2>Самые нужные глаголы</h2><div class="ref-tiles">${d.mainVerbs.map(v => refVerbLink(v)).join("")}</div><button type="button" class="ref-link" data-ref-open="verbos">Все глаголы: ${refVerbs().length}${uiIcon("next")}</button></section></div>
    <details class="ref-sources"><summary>Источники</summary><p>Формы и правила глаголов сверены с материалами Королевской академии испанского языка. Страницы об артиклях, местоимениях, предлогах и будущем времени собраны по урокам грамматики.</p><ul>${d.sources.map(u => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(decodeURIComponent(u.replace("https://", "")))}</a></li>`).join("")}</ul></details>`;
}
function refView() {
  if (!Array.isArray(refData().cards)) return '<p class="muted">Справочник пока недоступен.</p>';
  const card = refCard(), verb = refVerbId();
  if (!card && !verb && view.reference !== "verbos") view.reference = null;
  const body = card ? ({tense: refTenseView, topic: refTopicView}[card.kind] || refChoiceView)(card) : verb ? refVerbView(verb) : view.reference ? refVerbsView() : refHomeView();
  return `<article class="ref-page">${body}</article>`;
}

/* Поиск: глагол по инфинитиву, любой форме или переводу; тема по названию и словам-подсказкам. Точные совпадения выше. */
let refIndexFor = null, refIndex = [];
function refBuildIndex() {
  const d = refData();
  if (refIndexFor === d) return refIndex;
  refIndexFor = d;
  refIndex = [
    ...refVerbs().map(v => ({verb: v, words: [v, ...Object.keys(d.tenseNames).flatMap(t => d.people.map((_, i) => refForm(v, t, i)?.es).filter(Boolean)), d.verbs[v].part, d.verbs[v].part2, ...d.verbs[v].ru.split(", ")].filter(Boolean).map(refNormalize)})),
    ...d.cards.map(c => ({card: c, words: [c.title, c.subtitle, c.when, ...(c.markers || []).flat(), ...(c.sides || []).map(s => s.title), ...(c.keywords || [])].filter(Boolean).map(refNormalize)})),
  ];
  return refIndex;
}
function refFind(query) {
  const q = refNormalize(query);
  if (!q) return [];
  const score = item => Math.min(...item.words.map((w, i) => w === q ? (i ? 1 : 0) : w.startsWith(q) ? 2 : w.split(" ").some(p => p.startsWith(q)) ? 3 : q.length > 3 && w.includes(q) ? 4 : 9));
  return refBuildIndex().map(item => ({...item, score: score(item)})).filter(x => x.score < 9).sort((a, b) => a.score - b.score || (a.score < 2 ? !!b.card - !!a.card : 0)); // «se»: сначала тема, потом saber (sé)
}
function refFilter() {
  if (view.tab !== "grammar-reference") return;
  const results = document.querySelector("#ref-results");
  if (!results) return;
  const found = refFind(refQuery), verbs = found.filter(x => x.verb), cards = found.filter(x => x.card), busy = !!refNormalize(refQuery);
  results.hidden = !busy;
  document.querySelector("#ref-sections").hidden = busy;
  const shown = verbs.slice(0, 24);
  const tiles = shown.length ? `<div class="ref-tiles">${shown.map(x => refVerbLink(x.verb)).join("")}</div>` : "";
  const rows = cards.length ? `<div class="ref-rows">${cards.map(x => refLink(x.card.id, x.card.title, x.card.subtitle || x.card.when)).join("")}</div>` : "";
  results.innerHTML = found[0]?.card ? rows + tiles : tiles + rows; // выше то, что подошло точнее
  document.querySelector("#ref-status").textContent = !busy ? "" : found.length ? `Найдено: ${found.length}` : "Ничего не нашлось. Попробуйте начальную форму глагола или перевод.";
}
/* На телефоне видно одно время, на широком экране — все. */
function refShowTense(tense) {
  refTense = tense;
  document.querySelectorAll("[data-ref-tense]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.refTense === tense)));
  document.querySelectorAll("[data-ref-panel]").forEach(p => p.classList.toggle("is-on", p.dataset.refPanel === tense));
}
function refPrintPage() {
  const closed = [...document.querySelectorAll(".ref-page details:not([open])")];
  closed.forEach(d => { d.open = true; });
  window.addEventListener("afterprint", () => closed.forEach(d => { d.open = false; }), {once: true});
  window.print();
}
function refGo(id = null) {
  refQuery = ""; refTense = "presente"; view.tab = "grammar-reference"; view.grammar = null; view.reference = id || null; render(); window.scrollTo(0, 0);
}
function refHash() { return view.tab === "grammar-reference" ? "#grammar-reference" + (view.reference ? "/" + encodeURIComponent(view.reference) : "") : ""; }
function refSync() {
  const hash = typeof location === "undefined" ? "" : location.hash || "";
  if (hash !== "#grammar-reference" && !hash.startsWith("#grammar-reference/")) return false;
  let id = null; try { id = decodeURIComponent(hash.split("/")[1] || "") || null; } catch (_) {}
  refQuery = ""; refTense = "presente"; view.tab = "grammar-reference"; view.grammar = null; view.reference = id; return true;
}
