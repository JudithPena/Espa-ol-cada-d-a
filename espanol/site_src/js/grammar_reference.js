/* Read-only reference: the course state/XP/access rules are not part of this module. */
const refData = () => COURSE.grammarReference || {};
const refAvailable = () => !!(refData().available || refData().cards?.length);
let refPerson = 0, refQuery = "";
try { const n = Number(localStorage.getItem("ecd-reference-person")); if (Number.isInteger(n) && n >= 0 && n < 6) refPerson = n; } catch (_) {}
const refNormalize = s => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const refMatches = (text, query) => refNormalize(text).includes(refNormalize(query));
const refCard = () => refData().cards?.find(c => c.id === view.reference);
const REF_PRONOUNS = ["me","te","se","nos","os","se"];
function refForm(verb, tense, person, allImpersonal = false, data = refData()) {
  const v = data.verbs?.[verb]; if (!v) return null;
  if (v.impersonal) {
    if (!allImpersonal && person !== 2) return null;
    const es=v[tense]?.[0];return es?{es, parts:[[es,"special"]]}:null;
  }
  if (verb === "haber-aux") { const es = v.presente[person]; return {es,parts:[[es,"special"]]}; }
  const reflexive = verb.endsWith("se"), inf = reflexive ? verb.slice(0,-2) : verb;
  const ending = inf.slice(-2).replace("ír","ir"), stem = inf.slice(0,-2);
  const prefix = reflexive ? REF_PRONOUNS[person] + " " : "";
  if (tense === "perfecto") {
    const aux = data.verbs["haber-aux"].presente[person];
    const suffix = ending === "ar" ? "ado" : "ido", part = v.part || stem + suffix;
    const parts = [[prefix + aux + " ", "plain"]];
    if (refNormalize(part) === refNormalize(stem + suffix)) parts.push([part.slice(0,-3),"plain"],[part.slice(-3),"ending"]);
    else parts.push([part,"special"]);
    return {es:prefix + aux + " " + part,parts};
  }
  const suffix = data.regularEndings?.[tense]?.[ending]?.[person];
  if (!suffix) {const es=v[tense]?.[person];return es?{es,parts:[[es,"special"]]}:null;}
  const normal = stem + suffix, form = v[tense]?.[person] || normal;
  const parts = [[prefix,"plain"]];
  if (form === normal) parts.push([stem,"plain"],[suffix,"ending"]);
  else if (form.endsWith(suffix)) parts.push([form.slice(0,-suffix.length),"special"],[suffix,"ending"]);
  else parts.push([form,"special"]);
  return {es:prefix + form,parts};
}
function refTextParts(parts) {
  return parts.map(([text,kind]) => {
    const highlighted = esc(text).replace(/[áéíóúÁÉÍÓÚ]/g, c=>`<span class="ref-accent">${c}</span>`);
    return kind === "plain" ? highlighted : `<span class="ref-${esc(kind)}">${highlighted}</span>`;
  }).join("");
}
function refSpeak(text, markup = null) {
  const exact = !!audioId(text), possible = exact || canSay(text);
  const label = exact ? "Запись" : possible ? "Синтез речи (записи нет)" : "Озвучка недоступна";
  const body = markup ?? esc(text);
  return possible ? `<button type="button" class="ref-say" data-say="${esc(text)}" aria-label="${esc(text)} — ${label}" title="${label}"><span lang="es">${body}</span><span class="ref-audio" aria-hidden="true">${exact ? "▶" : "♪"}</span></button>` : `<span class="ref-say-unavailable"><span lang="es">${body}</span><span class="ref-audio" role="img" title="${label}" aria-label="${label}">—</span></span>`;
}
function refCell(cell) {
  if (cell == null) return '<span class="muted" role="img" aria-label="Не употребляется">—</span>';
  if (typeof cell === "string") return esc(cell);
  let rendered;
  if (cell.parts) rendered = refSpeak(cell.es,refTextParts(cell.parts));
  else {
    const parts = String(cell.es ?? "").split(/( · | \/ | → )/);
    rendered = parts.map((s,i) => i%2 ? esc(s) : s.includes("+") ? `<span lang="es">${esc(s)}</span>` : refSpeak(s,refTextParts([[s,cell.special?"special":"plain"]]))).join("");
  }
  return rendered + (cell.ru ? `<small class="ref-translation">${esc(cell.ru)}</small>` : "");
}
function refVerbCell(verb) { const v=refData().verbs[verb]; return {es:v.label || verb,ru:v.ru}; }
function refTableData(block) {
  const d = refData(), people = d.people;
  if (block.type === "table") return {columns:block.columns, rows:block.rows};
  if (block.type === "paradigm") return {columns:["Лицо",...(block.labels || block.verbs.map(v=>d.verbs[v].label || v))], rows:people.map((p,i)=>[p,...block.verbs.map(v=>refForm(v,block.tense,i))]), rowPeople:true};
  if (block.type === "verbs") return {columns:["Инфинитив",...people], rows:block.verbs.map(v=>[refVerbCell(v),...people.map((_,i)=>refForm(v,block.tense,i))]), columnPeople:true};
  return {columns:["Инфинитив",...block.tenses.map(t=>d.tenseNames[t])], rows:block.verbs.map(v=>[refVerbCell(v),...block.tenses.map(t=>refForm(v,t,refPerson,true))])};
}
function refRowSearch(row) { return row.map(cell => typeof cell === "string" ? cell : cell ? `${cell.es || ""} ${cell.ru || ""}` : "").join(" "); }
function refBlockHTML(block, card) {
  const {columns,rows,rowPeople,columnPeople}=refTableData(block);
  const personAttr=i=>i===refPerson ? ' class="ref-current-person"' : "";
  const keywords=block.type === "comparison" ? "" : `${block.title} ${block.note || ""} ${columns.join(" ")}`;
  return `<section class="ref-block${block.wide ? ' ref-wide' : ''}${rows.length>12?' ref-long':''}" id="ref-block-${esc(block.id)}" data-ref-section data-ref-keywords="${esc(keywords)}"><h3>${esc(block.title)}</h3>
    <div class="ref-scroll" tabindex="0" role="region" aria-label="${esc(block.title)} — таблица"><table class="ref-table" aria-label="${esc(block.title)}"><thead><tr>${columns.map((c,i)=>`<th scope="col"${columnPeople && i>0?personAttr(i-1):""}>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((row,i)=>`<tr data-ref-row data-ref-search="${esc(block.type==='comparison'?refRowSearch(row.slice(0,1)):refRowSearch(row))}"${rowPeople?personAttr(i):""}>${row.map((c,j)=>j===0?`<th scope="row">${refCell(c)}</th>`:`<td${columnPeople?personAttr(j-1):""}>${refCell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${block.note?`<p class="ref-note">${esc(block.note)}</p>`:""}</section>`;
}
function grammarDirections(active) {
  if (!refAvailable()) return "";
  return `<nav class="ref-directions" aria-label="Разделы грамматики"><button class="btn ${active==='course'?'':'ghost'}" data-tab="grammar"${active==='course'?' aria-current="page"':''}>Грамматический курс</button><button class="btn ${active==='reference'?'':'ghost'}" data-ref-open=""${active==='reference'?' aria-current="page"':''}>Справочник грамматики</button></nav>`;
}
function refView() {
  const d=refData(); if (!Array.isArray(d.cards)) return '<p class="muted">Справочник пока недоступен.</p>';
  const card=refCard(); if (!card) view.reference=null;
  const search=`<label for="ref-search" class="ref-label">${card?'Поиск в таблицах':'Поиск по справочнику'}</label><input id="ref-search" type="search" class="search" value="${esc(refQuery)}" placeholder="Глагол, перевод или правило" autocomplete="off"><p class="ref-status" role="status" id="ref-status"></p>`;
  const person=`<label class="ref-label" for="ref-person">Грамматическое лицо</label><select id="ref-person" class="ref-select">${d.people.map((p,i)=>`<option value="${i}"${i===refPerson?' selected':''}>${esc(p)}</option>`).join("")}</select>`;
  const hero=`<div class="ref-kicker">Справочник грамматики</div><h2>${card?esc(card.title):"Таблицы и правила"}</h2><p>${card?esc(card.subtitle):"Быстрое повторение без замков и оценки. Выберите тему."}</p>`;
  const head=`<button class="btn ghost sm back" ${card?'data-ref-open=""':'data-tab="grammar"'}>← ${card?'Все карты':'Грамматика'}</button>${card?`<div class="ref-hero">${hero}</div>`:sectionCover("reference",hero)}`;
  if (!card) {
    return `<article class="ref-page">${head}${grammarDirections('reference')}${search}<div class="ref-catalog">${d.categories.map(c=>{const cards=d.cards.filter(k=>k.category===c.id);if(!cards.length)return "";return `<section data-ref-category><h3>${esc(c.title)}</h3><div class="menu">${cards.map(k=>{const ids=k.blocks.flatMap(b=>b.verbs||[]);const hay=JSON.stringify(k)+ids.map(v=>JSON.stringify(d.verbs[v])).join(" ");return `<button class="mcard ref-card" data-ref-open="${esc(k.id)}" data-ref-card data-ref-search="${esc(hay)}"><span class="mi" aria-hidden="true">${k.category==='comparison'?'⇄':'▤'}</span><span><b>${esc(k.title)}</b><small>${esc(k.subtitle)}</small></span><span aria-hidden="true">›</span></button>`;}).join("")}</div></section>`;}).join("")}</div></article>`;
  }
  const unitLinks=card.units.map(n=>COURSE.grammar?.find(u=>u.number===n)).filter(Boolean).map(u=>`<button class="btn ghost sm" data-grammar="${esc(u.id)}">${u.number}. ${esc(u.title)}</button>`).join("");
  return `<article class="ref-page" data-ref-map="${esc(card.id)}">${head}<div class="ref-actions"><div>${search}</div><div>${person}</div><div class="ref-tools"><button class="btn ghost sm" data-ref-full aria-pressed="false">Во весь экран</button><button class="btn ghost sm" data-ref-print>Печать / PDF</button></div></div><div class="ref-legend"><span class="ref-ending">Обычное окончание</span><span class="ref-special">Особая форма / основа</span><span class="ref-accent">Ти́льда (ударение)</span><span>▶ запись · ♪ синтез · — нет озвучки</span></div><nav class="ref-jumps" aria-label="Блоки карты">${card.blocks.map(b=>`<button class="btn ghost sm" data-ref-jump="${esc(b.id)}">${esc(b.title)}</button>`).join("")}</nav><div class="ref-content">${card.blocks.map(b=>refBlockHTML(b,card)).join("")}</div>${unitLinks?`<section class="ref-related"><h3>Связанные юниты курса</h3><div>${unitLinks}</div></section>`:""}<details class="ref-sources"><summary>Нормативные источники</summary>${d.sources.map(u=>`<p><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></p>`).join("")}</details></article>`;
}
function refFilter() {
  if (view.tab !== "grammar-reference") return;
  const root=document.querySelector(".ref-page"); if (!root) return;
  let count=0;
  root.querySelectorAll("[data-ref-card]").forEach(el=>{el.hidden=!refMatches(el.dataset.refSearch,refQuery);if(!el.hidden)count++;});
  root.querySelectorAll("[data-ref-category]").forEach(el=>{el.hidden=![...el.querySelectorAll("[data-ref-card]")].some(c=>!c.hidden);});
  root.querySelectorAll("[data-ref-section]").forEach(section=>{
    const all=!!section.dataset.refKeywords && refMatches(section.dataset.refKeywords,refQuery);let visible=0;
    section.querySelectorAll("[data-ref-row]").forEach(row=>{row.hidden=!!refQuery&&!all&&!refMatches(row.dataset.refSearch,refQuery);if(!row.hidden)visible++;});
    section.hidden=visible===0;count+=visible;
  });
  const status=root.querySelector("#ref-status"); if(status)status.textContent=refQuery?`Найдено: ${count}`:"";
}
function refChangePerson(value) {
  const n=Number(value);if(!Number.isInteger(n)||n<0||n>=6)return;
  refPerson=n;try{localStorage.setItem("ecd-reference-person",String(n));}catch(_){}
  const card=refCard(), content=document.querySelector(".ref-content");if(card&&content){content.innerHTML=card.blocks.map(b=>refBlockHTML(b,card)).join("");refFilter();}
}
function refGo(id = null) {
  refQuery="";view.tab="grammar-reference";view.grammar=null;view.reference=id||null;render();window.scrollTo(0,0);
}
function refHash() { return view.tab==="grammar-reference" ? "#grammar-reference"+(view.reference?"/"+encodeURIComponent(view.reference):"") : ""; }
function refSync() {
  const hash=typeof location==="undefined"?"":location.hash||"";
  if(hash!=="#grammar-reference"&&!hash.startsWith("#grammar-reference/"))return false;
  let id=null;try{id=decodeURIComponent(hash.split("/")[1]||"")||null;}catch(_){}
  refQuery="";view.tab="grammar-reference";view.grammar=null;view.reference=id;return true;
}
function refJump(id) { const section=document.getElementById(`ref-block-${id}`);if(!section)return;if(section.hidden){refQuery="";const input=document.querySelector("#ref-search");if(input)input.value="";refFilter();}section.scrollIntoView({block:"start",behavior:"instant"});const heading=section.querySelector("h3");heading.tabIndex=-1;heading.focus({preventScroll:true}); }
function refFullScreen(button) {
  const page=button.closest(".ref-page");if(!page)return;
  if(document.fullscreenElement===page){document.exitFullscreen?.();return;}
  if(page.classList.contains("ref-expanded")){page.classList.remove("ref-expanded");button.setAttribute("aria-pressed","false");return;}
  const fallback=()=>{page.classList.add("ref-expanded");button.setAttribute("aria-pressed","true");};
  if(page.requestFullscreen)page.requestFullscreen().then(()=>button.setAttribute("aria-pressed","true"),fallback);else fallback();
}
document.addEventListener("fullscreenchange",()=>{const button=document.querySelector("[data-ref-full]"); if(button)button.setAttribute("aria-pressed",String(!!document.fullscreenElement));});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const page=document.querySelector(".ref-expanded");if(page){page.classList.remove("ref-expanded");page.querySelector("[data-ref-full]")?.setAttribute("aria-pressed","false");}}});
