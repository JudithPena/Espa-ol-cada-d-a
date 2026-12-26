const grammarAttempts = new Map();
const grammarDrafts = new Map();
const grammarKey = (u, g) => `${u.id}/${g.id}`;
// Keep ñ and stress significant; ∅ and dashes represent an omitted article only.
const grammarNormalize = (value, caseSensitive=false) => {
  const normalized=String(value).normalize("NFC").trim().replace(/\s+/g, " ");
  if(['∅','—','–','-'].includes(normalized))return 'без артикля';
  return caseSensitive ? normalized : normalized.toLocaleLowerCase("es");
};
const grammarCorrect = (q, value) => q.answers.some(a => grammarComparisonValue(q,a) === grammarComparisonValue(q,value));
function grammarAcceptedResult(q, answer) {
  const warning=q.answerWarnings?.[answer];
  return warning ? {status:'almost',good:true,reason:'variant',warning} : {status:'correct',good:true};
}
function grammarFeedbackTitle(result) {
  return result.status==='almost' ? (result.warning?.message || 'Почти правильно!') : result.good ? '✓ Верно' : 'Пока неверно';
}
function grammarFeedbackExplanation(q, result) {
  if(result?.explanation)   // своё пояснение к ошибке (mistakes) заменяет общее
    return result.reason==='mistake' ? result.explanation : result.explanation+(q.explain ? ' '+q.explain : '');
  return result?.warning?.explanation || q.explain;
}
function grammarChoiceClass(q, value, selected, checked, group={}) {
  if(!checked) return '';
  const result=grammarResult(q,value,group,false);
  return result.good ? result.status==='almost'?'almost':'right' : grammarComparisonValue(q,value)===grammarComparisonValue(q,selected)?'wrong':'';
}
function grammarChoiceNote(q, value, checked) {
  if(!checked || !q.answerWarnings || !grammarCorrect(q,value))return '';
  return `<small class="goption-status">${grammarResult(q,value,{},false).status==='almost'?'Допустимо':'Рекомендуется'}</small>`;
}
// Stage 3: explicit policy for acute accents, with legacy behaviour for unannotated lessons.
// Never fold ñ or ü into n or u: they are different Spanish letters/sounds.
const G_ACCENT_PAIRS = {'á':'a','é':'e','í':'i','ó':'o','ú':'u'};
const G_ACCENT_MEANING = new Set([
  'sí','tú','él','mí','té','dé','sé','más','aún','qué','quién','quiénes',
  'cuál','cuáles','cómo','cuándo','cuánto','cuánta','cuántos','cuántas',
  'dónde','adónde','está','estás','esté','estés','estén','habló'
]);
const G_ACCENT_EXPLANATIONS = {
  'sí':'«sí» означает «да», а «si» — «если».',
  'tú':'«tú» — личное местоимение, а «tu» — притяжательное.',
  'él':'«él» — личное местоимение, а «el» — артикль.',
  'está':'«está» — форма глагола estar, а «esta» — указательное слово.',
  'habló':'«habló» — прошедшее время (он/она говорил), а «hablo» — настоящее (я говорю).',
  'más':'«más» выражает количество или сравнение, а «mas» — противительный союз.'
};
function grammarComparisonValue(q,value) {
  const normalized=grammarNormalize(value,q.caseSensitive);
  // Remove only framing punctuation; interior punctuation and all letters stay significant.
  // Запятую из плиток не поставить, поэтому в сборке она не сравнивается: в answers фраза пишется как положено.
  return q.normalize==='phrase'
    ? (q.tiles ? normalized.replace(/,/g,'') : normalized).replace(/^[¿¡]+/u,'').replace(/[.!?]+$/u,'').trim()
    : normalized;
}
function grammarAccentPolicy(q,group={}) {
  group=group||{};
  if(q.accentSensitive===true)return 'strict';
  if(q.accentPolicy)return q.accentPolicy;
  if(group.accentSensitive===true)return 'strict';
  if(group.accentPolicy)return group.accentPolicy;
  return 'legacy'; // Keep old saved lessons stable unless explicitly annotated.
}
function grammarMissingAccents(expected,value) {
  const reference=[...expected],candidate=[...value];
  if(reference.length!==candidate.length)return null;
  const missing=[];
  for(let i=0;i<reference.length;i++) {
    if(reference[i]===candidate[i])continue;
    const plain=G_ACCENT_PAIRS[reference[i].toLocaleLowerCase('es')];
    const sameCase=reference[i]===reference[i].toLocaleUpperCase('es') ? plain?.toLocaleUpperCase('es') : plain;
    if(sameCase!==candidate[i])return null;
    missing.push({index:i,char:reference[i]});
  }
  return missing.length?missing:null;
}
function grammarAccentContrast(q,group,answer,value) {
  group=group||{};
  const listed=[...(group.accentContrasts||[]),...(q.accentContrasts||[])];
  if(!listed.length)return null;
  const tokens=text=>grammarNormalize(text).match(/[\p{L}\p{M}]+/gu)||[];
  const original=tokens(answer),entered=tokens(value);
  if(original.length!==entered.length)return null;
  return listed.find(pair=>original.some((token,i)=>
    token===grammarNormalize(pair.expected)&&entered[i]===grammarNormalize(pair.entered)))||null;
}
function grammarSemanticAccent(answer,missing) {
  const normalized=grammarNormalize(answer);
  for(const match of normalized.matchAll(/[\p{L}\p{M}]+/gu)) {
    if(G_ACCENT_MEANING.has(match[0])&&missing.some(m=>m.index>=match.index&&m.index<match.index+match[0].length))
      return match[0];
  }
  return null;
}
function grammarResult(q,value,group={},manual=!q.options&&!q.tiles&&!q.guidedGaps) {
  group=group||{};
  if(q.own)return grammarOwnResult(q,value);
  const entered=grammarComparisonValue(q,value);
  const accepted=q.answers.find(a=>grammarComparisonValue(q,a)===entered);
  if(accepted!==undefined)return grammarAcceptedResult(q,accepted);
  const variant=gPractice(group) && q.gapParts && gGapVariant(q,value);
  if(variant)return variant;
  const known=grammarMistake(q,value,group), wrong={status:'wrong',good:false};
  if(!manual || known?.reason==='mistake')return {...wrong,...known};
  if(q.caseSensitive && q.answers.some(answer=>grammarComparisonValue(q,answer).toLocaleLowerCase('es')===entered.toLocaleLowerCase('es')))
    return {...wrong,reason:'case',explanation:'Проверь, какие буквы должны быть заглавными, а какие строчными.'};
  const policy=grammarAccentPolicy(q,group);
  // Preserve the original strictness of unannotated lessons that teach written accents.
  if(policy==='legacy' && /ударени|тильд|acento|tilde/i.test([q.prompt,group.title,group.instruction].join(' ')))return wrong;
  for(const answer of q.answers) {
    const expected=grammarComparisonValue(q,answer);
    const missing=grammarMissingAccents(expected,entered);
    if(!missing)continue;
    const contrast=grammarAccentContrast(q,group,expected,entered);
    if(contrast)return {...wrong,reason:'accent-contrast',explanation:contrast.explanation};
    const semantic=grammarSemanticAccent(expected,missing);
    if(semantic)return {...wrong,reason:'accent-meaning',
      explanation:G_ACCENT_EXPLANATIONS[semantic]||'Без ударения здесь меняется значение или грамматическая форма слова «'+semantic+'».'};
    if(policy==='strict')return {...wrong,reason:'accent-strict',
      explanation:'В этом задании правильное написание с ударением обязательно: «'+answer+'».'};
    if(policy==='contextual'&&!(q.accentContrasts?.length||group.accentContrasts?.length))
      return wrong; // No evidence for a contextual judgement: do not guess.
    // soft and vetted contextual answers are accepted without consuming a life.
    // Unannotated legacy questions preserve the previous forgiving behaviour.
    return {...grammarAcceptedResult(q,answer),status:'almost',good:true,reason:'accent',corrected:q.normalize==='phrase'?expected:answer,missing};
  }
  // ñ/n and ü/u are not accent-only typos. Explain these errors without accepting them.
  for(const answer of q.answers) {
    const expected=grammarComparisonValue(q,answer);
    const skeleton=s=>s.replace(/ñ/g,'n').replace(/Ñ/g,'N').replace(/ü/g,'u').replace(/Ü/g,'U');
    if(expected!==entered&&skeleton(expected)===skeleton(entered))
      return {...wrong,reason:'letter',explanation:'В испанском ñ отличается от n, а ü от u. Правильная форма: «'+answer+'».'};
  }
  return {...wrong,...known};
}
function grammarAccentHint(result) {
  if(result.status!=='almost' || !result.missing?.length)return '';
  const positions=new Set(result.missing.map(m=>m.index));
  const canonical=String(result.corrected).normalize('NFC').trim().replace(/\s+/g,' ');
  const marked=[...canonical].map((c,i)=>positions.has(i)?`<mark class="gmissing-accent">${esc(c)}</mark>`:esc(c)).join('');
  const letters=[...new Set(result.missing.map(m=>m.char))];
  return `<p class="gaccent-hint">Правильно по смыслу, но не забудь ударение: <b lang="es">${marked}</b>. ${letters.length===1?'Нужен знак над':'Нужны знаки над'} <b lang="es">${letters.map(esc).join(', ')}</b>.</p>`;
}
function gCharsPanel(q, field='g-answer') {
  return `<span class="gaccents" role="group" aria-label="Испанские буквы">${gInputChars(q).map(c=>`<button type="button" class="btn ghost sm" data-gchar="${c}" data-gfield="${field}" aria-label="Вставить ${c}">${c}</button>`).join('')}</span>`;
}
function gInsertChar(button) {
  const d=button.dataset;
  const input=d.gaccent ? button.closest('form')?.elements.namedItem(d.ginput) : document.getElementById(d.gfield || 'g-answer');
  if(!input || input.disabled || !['INPUT','TEXTAREA'].includes(input.tagName))return;
  input.focus({preventScroll:true});
  input.setRangeText(d.gchar || d.gaccent,input.selectionStart,input.selectionEnd,'end');
  input.dispatchEvent(new Event('input',{bubbles:true}));
}
const grammarInputFormat = (q, group) => q.inputFormat || group.inputFormat;
function grammarInputHelp(q, group, id) {
  const format = grammarInputFormat(q, group);
  return format ? `<div class="ginput-format" id="${esc(id)}"><p>${esc(format.instruction)}</p>${format.example ? `<p class="muted">Пример формата: <b lang="es">${esc(format.example)}</b></p>` : ''}</div>` : '';
}
const grammarInputPlaceholder = (q, group) => grammarInputFormat(q, group)?.placeholder || q.answerPlaceholder || group.answerPlaceholder || 'Ответ';
const gOptionLabel = (q, value) => q.optionLabels?.[value] || (value === 'Без артикля' ? '∅' : value);
function gInputChars(q) {
  const chars=q.inputChars || [...['á','é','í','ó','ú','ñ'], ...(/[üÜ]/.test([q.prompt,...q.answers].join(' '))?['ü']:[])];
  return q.caseSensitive ? [...chars,...chars.map(c=>c.toLocaleUpperCase('es'))] : chars;
}
function grammarTable(t) {
  return `<div class="tbl" tabindex="0" role="region" aria-label="Таблица примеров"><table><thead><tr>${t.heads.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function grammarWordGroups(groups) {
  return `<div class="gword-groups">${groups.map(g => `<section class="gword-group${g.exception ? " is-exception" : ""}"><h3>${esc(g.title)}</h3>${g.label ? `<small>${esc(g.label)}</small>` : ""}<ul>${g.words.map(([es,ru]) => `<li><b lang="es">${esc(es)}</b><span>(${esc(ru)})</span></li>`).join("")}</ul></section>`).join("")}</div>`;
}
function grammarSchemes(schemes) {
  return `<div class="gschemes">${schemes.map(s => s.translations ? grammarChangeScheme(s) : `<div class="gscheme"><div class="gscheme-label">${esc(s.label)}</div>
    <div class="gscheme-pair"><div>${s.fromLabel ? `<small>${esc(s.fromLabel)}</small>` : ""}<b lang="es">${esc(s.from)}</b></div><span class="gscheme-arrow" role="img" aria-label="сравни"><svg viewBox="0 0 48 32" aria-hidden="true" focusable="false"><path d="M4 16H43M33 6L43 16L33 26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div>${s.toLabel ? `<small>${esc(s.toLabel)}</small>` : ""}<b lang="es">${esc(s.to)}</b></div></div>
    ${s.note ? `<div class="gscheme-note">${esc(s.note)}</div>` : ""}</div>`).join("")}</div>`;
}
function grammarChangeScheme(s) {
  const word = (text, ending, fresh) => {
    const split = text.indexOf(" "), article = text.slice(0,split), noun = text.slice(split+1);
    const marked = ending && noun.endsWith(ending) ? `${esc(noun.slice(0,-ending.length))}<span class="gchange-ending${fresh ? " is-new" : ""}">${esc(ending)}</span>` : esc(noun);
    return `<b lang="es">${esc(article)} <span class="gchange-word${noun.includes(" ") ? " is-phrase" : ""}">${marked}</span></b>`;
  };
  const targets = s.to.split("\n");
  const translation = text => esc(s.inlineTranslation ? `(${text})` : text);
  return `<div class="gscheme gchange${s.inlineTranslation ? " gchange-inline" : ""}"><div class="gscheme-label">${esc(s.label)}</div><div class="gscheme-pair gchange-head"><span>${esc(s.fromLabel || "Мужской род")}</span><span></span><span>${esc(s.toLabel || "Женский род")}</span></div>${s.from.split("\n").map((from,i) => `<div class="gchange-row"><div class="gscheme-pair"><div>${word(from,s.change?.from,false)}<span class="gchange-translation">${translation(s.translations[i][0])}</span></div><span class="gscheme-arrow" aria-hidden="true"><svg viewBox="0 0 48 32" focusable="false"><path d="M4 16H43M33 6L43 16L33 26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div>${word(targets[i],s.change?.to,true)}<span class="gchange-translation">${translation(s.translations[i][1])}</span></div></div></div>`).join("")}</div>`;
}
function grammarFamily(f) {
  if (f.portraits && f.branches.length === 2) {
    const positions = [[f.parents[0],225,10],[f.parents[1],375,10]];
    const links = [], couples = ['M260 45H340'];
    f.branches.forEach((b,i) => {
      const x = i ? 390 : 90, spouse = b.couple.find(n => n !== b.child), center = x + 60;
      positions.push([b.child,x,170],[spouse,x+120,170]);
      links.push(`<path data-kinship-child="${esc(b.child)}" data-kinship-parents="${esc(f.parents.join(', '))}" d="M300 45V130H${x}V170"/>`);
      couples.push(`M${x+35} 205H${x+85}`);
      b.children.forEach((name,k) => {
        const cx = center + (k ? 95 : -95);
        positions.push([name,cx,330]);
        links.push(`<path data-kinship-child="${esc(name)}" data-kinship-parents="${esc(b.couple.join(', '))}" d="M${center} 205V285H${cx}V330"/>`);
      });
    });
    return `<div class="gfamily gfamily-portraits" aria-label="Семейное дерево"><div class="gtree">
      <svg class="gtree-lines" viewBox="0 0 600 440" aria-hidden="true">${links.join('')}${couples.map(d => `<path class="gtree-couple" d="${d}"/>`).join('')}</svg>
      ${positions.map(([name,x,y]) => `<figure class="gperson gtree-person ${f.activeName === name ? 'is-active' : ''}" style="left:${x/6}%;top:${y/4.4}%"><img src="${esc(f.portraits[name])}" alt="Портрет ${esc(name)}" width="96" height="96" loading="lazy"><figcaption>${esc(name)}</figcaption></figure>`).join('')}</div></div>`;
  }
  return `<div class="gfamily" aria-label="Семейное дерево"><b>${f.parents.map(esc).join(" + ")}</b><small>Их дети — Julio и Laura</small><div class="gfamily-branches">${f.branches.map(b => `<div><b>${b.couple.map(esc).join(" + ")}</b><small>${esc(b.child)} — ${b.child === "Julio" ? "сын" : "дочь"} Luis и Ana</small><span aria-hidden="true">↓</span><div>${b.children.map(esc).join(" · ")}</div><small>их дети</small></div>`).join("")}</div></div>`;
}
function grammarForm(unit, group) {
  const key = grammarKey(unit, group), attempt = grammarAttempts.get(key), best = P.grammar?.[key];
  const optionAttempt=gAttempt(unit,group) || gNewAttempt(group);
  if(gEnsureChoiceOrders(group,optionAttempt) || !gAttempt(unit,group))gStoreAttempt(unit,group,optionAttempt);
  return `<form data-grammar-form="${esc(group.id)}" class="gform">
    ${best ? `<p class="muted">Лучший результат: ${best.correct} из ${best.total}</p>` : ""}
    ${group.referenceTable ? gReferenceTable(group.referenceTable) : ""}
    ${group.questions.map((q, i) => {
      const value = (attempt?.values || grammarDrafts.get(key) || [])[i] || "", result=attempt && grammarResult(q,value,group,!q.options), good=result?.good;
      const block = (group.questionBlocks || []).find(b => b.at === i);
      return `${block ? `<div class="gquestion-block">${group.family?.portraits?.[block.person] ? `<img src="${esc(group.family.portraits[block.person])}" alt="${esc(block.person)}" width="54" height="54">` : ""}<div><h4>${esc(block.title)}</h4><p>${esc(block.instruction)}</p></div></div>` : ""}
        <fieldset class="gquestion"><legend>${esc(q.context || q.prompt)}</legend>
        ${q.context ? `<p class="gquestion-sentence" lang="es">${esc(q.prompt)}</p>` : ""}
        ${q.image ? `<img class="gillustration" src="${esc(q.image)}" alt="${esc(q.imageAlt || "")}" width="384" height="384" loading="lazy">` : ""}
        ${q.options ? `<div class="gchoices">${gOrderedChoices(group,i,null,optionAttempt).map(o => `<label class="gchoice ${grammarChoiceClass(q,o,value,!!attempt,group)}"><input type="radio" name="q${i}" value="${esc(o)}" aria-label="${esc(o === 'Без артикля' ? 'Ничего не вставлять' : gOptionLabel(q,o))}" required ${value === o ? "checked" : ""} ${attempt ? "disabled" : ""}><span class="goption-label"><span lang="es">${esc(gOptionLabel(q,o))}</span>${grammarChoiceNote(q,o,!!attempt)}</span></label>`).join("")}</div>`
          : `${grammarInputHelp(q,group,`g-format-${group.id}-${i}`)}<input class="ginput" name="q${i}" aria-describedby="g-format-${esc(group.id)}-${i}" placeholder="${esc(grammarInputPlaceholder(q,group))}" aria-label="${esc(q.context ? q.context + " " + q.prompt : q.prompt)}" lang="es" autocomplete="off" autocapitalize="none" spellcheck="false" required value="${esc(value)}" ${attempt ? "disabled" : ""}>${attempt ? "" : `<div class="gaccents" aria-label="Испанские буквы">${gInputChars(q).map(c => `<button type="button" class="btn ghost sm" data-gaccent="${c}" data-ginput="q${i}" aria-label="Вставить ${c}">${c}</button>`).join("")}</div>`}`}
        ${attempt ? `<div class="gfeedback ${result.status==='almost'?'almost':good ? "good" : ""}"><b>${result.status==='almost'?esc(grammarFeedbackTitle(result)):good ? "✓ Верно" : `✗ Верный ответ: ${esc(q.answers.join(" / "))}`}</b>${grammarAccentHint(result)}<p>${esc(grammarFeedbackExplanation(q,result))}</p></div>` : ""}</fieldset>`;
    }).join("")}
    <div class="gsummary" role="status" tabindex="-1">${attempt ? `Правильно: ${attempt.correct} из ${group.questions.length}` : ""}</div>
    ${attempt ? `<button type="button" class="btn ghost" data-gretry="${esc(group.id)}">Пройти ещё раз</button>` : '<button type="submit" class="btn">Проверить ответы</button>'}
    </form>`;
}
function gradeGrammar(unit, group, values) {
  const key=grammarKey(unit,group), attempt=gAttempt(unit,group);
  const correct=group.questions.filter((q,i)=>grammarResult(q,values[i] || "",group,gQuestionMode(q,{...attempt?.responses[i],value:values[i] || "",checked:false})==='input').good).length;
  grammarAttempts.set(key, {values, correct});
  if(gOutOfLives(group,group.questions.length-correct) || (attempt && attempt.status!=='passed')) return;
  P.grammar ||= {};
  const previous = P.grammar[key]?.correct || 0;
  if (!P.grammar[key] || correct > previous) P.grammar[key] = {correct, total: group.questions.length};
  save();
}

