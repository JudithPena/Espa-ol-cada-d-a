/* Пошаговый урок грамматики. Данные и проверка ответов общие с остальным сайтом. */
let G = null;
const G_SESSION_KEY = "espanol-cada-dia.grammar-session.v1";
const G_ATTEMPTS_KEY = "espanol-cada-dia.grammar-attempts.v1";
const G_CHOICE_ORDER_VERSION = 2;
// Soft mode without lives: students complete every exercise and review mistakes at the end.
const gHasLives = _group => false;
const gErrorLimit = _group => 0;
const gOutOfLives = (_group, _errors) => false;
function gAttempts() {
  try { const records=JSON.parse(store.get(G_ATTEMPTS_KEY) || '{}'); return records && typeof records==='object' && !Array.isArray(records) ? records : {}; }
  catch (_) { return {}; }
}
const gAttempt = (unit, group) => gAttempts()[grammarKey(unit,group)];
function gStoreAttempt(unit, group, attempt) {
  const records=gAttempts(); records[grammarKey(unit,group)]=attempt;
  store.set(G_ATTEMPTS_KEY,JSON.stringify(records));
}
function gChoiceSpecs(group) {
  const specs=[];
  group.questions.forEach((q,qi)=>{
    const fixed=group.shuffleOptions===false || q.shuffleOptions===false;
    // A guided task can retain an old full-answer list for saved legacy responses only.
    if(q.options) specs.push({key:String(qi),values:q.options,answer:q.answers.find(a=>!q.answerWarnings?.[a]) || q.answers[0],answers:q.options.filter(value=>grammarCorrect(q,value)),fixed:fixed || !!q.guidedGaps});
    if(q.guidedGaps) {
      const {parts,choices}=q.guidedGaps, matches=[];
      const visit=values=>{
        if(values.length===choices.length) {
          const answer=gComposeGaps(parts,values);
          const rank=q.answers.findIndex(a=>grammarComparisonValue(q,a)===grammarComparisonValue(q,answer));
          if(rank>=0)matches.push({rank,values});
        } else choices[values.length].forEach(value=>visit([...values,value]));
      };
      visit([]); matches.sort((a,b)=>a.rank-b.rank);
      choices.forEach((values,slot)=>specs.push({key:`${qi}:${slot}`,values,answer:matches[0]?.values[slot],answers:[...new Set(matches.map(m=>m.values[slot]))],fixed}));
    }
  });
  return specs;
}
function gChoicePermutation(order, values) {
  return Array.isArray(order) && order.length===values.length
    && values.every(value=>order.filter(v=>v===value).length===values.filter(v=>v===value).length);
}
function gShuffleChoices(values, random=Math.random) {
  const result=values.slice();
  for(let i=result.length-1;i>0;i--) {const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function gChoiceBucketIssues(specs, orders) {
  const issues=[], size=specs[0]?.values.length;
  if(!size)return issues;
  const positions=specs.map(s=>orders[s.key]?.indexOf(s.answer)), counts=Array(size).fill(0);
  positions.forEach(p=>{if(p>=0)counts[p]++;});
  if(specs.some(s=>!gChoicePermutation(orders[s.key],s.values)) || positions.some(p=>!(p>=0)))return ['invalid'];
  // Small samples must not promise the learner a remaining position by an exact quota.
  if(specs.length>=Math.max(5,size)) {
    const expected=specs.length/size, tolerance=Math.max(1.5,Math.ceil(expected/4));
    if(counts.some(n=>Math.abs(n-expected)>tolerance))issues.push('imbalance');
    const accepted=Array(size).fill(0);
    specs.forEach(s=>orders[s.key].forEach((value,i)=>{if(s.answers.includes(value))accepted[i]++;}));
    const acceptedExpected=accepted.reduce((n,k)=>n+k,0)/size, acceptedTolerance=Math.max(1.5,Math.ceil(acceptedExpected/4));
    if(accepted.some(n=>Math.abs(n-acceptedExpected)>acceptedTolerance))issues.push('accepted-imbalance');
  }
  if(specs.length>=5 && Math.max(...counts)>=Math.ceil(specs.length*.8) && !issues.includes('imbalance'))issues.push('imbalance');
  for(let i=3;i<positions.length;i++)if(positions.slice(i-3,i+1).every(p=>p===positions[i])){issues.push('run');break;}
  for(let i=0;i+5<positions.length;i++) {
    const six=positions.slice(i,i+6);
    if([2,3].some(period=>six.every((p,k)=>p===six[k%period]))) {issues.push('cycle');break;}
    if(size>=3 && [1,size-1].some(delta=>six.slice(1).every((p,k)=>(p-six[k]+size)%size===delta))) {issues.push('cycle');break;}
  }
  return issues;
}
function gChoiceSequenceIssues(specs, orders) {
  const positions=specs.filter(s=>!s.fixed).map(s=>orders[s.key]?.indexOf(s.answer)), issues=[];
  for(let i=3;i<positions.length;i++)if(positions.slice(i-3,i+1).every(p=>p===positions[i])){issues.push('run');break;}
  for(let i=0;i+5<positions.length;i++) {
    const six=positions.slice(i,i+6), size=Math.max(...six)+1;
    if([2,3].some(period=>six.every((p,k)=>p===six[k%period]))
       || (size>=3 && [1,size-1].some(delta=>six.slice(1).every((p,k)=>(p-six[k]+size)%size===delta)))){issues.push('cycle');break;}
  }
  return issues;
}
function gChoiceOrderIssues(group, orders) {
  const buckets=new Map(), issues=[], specs=gChoiceSpecs(group);
  for(const spec of specs) {
    if(!gChoicePermutation(orders?.[spec.key],spec.values))issues.push({kind:'invalid',key:spec.key});
    if(spec.fixed)continue;
    const bucket=buckets.get(spec.values.length) || [];bucket.push(spec);buckets.set(spec.values.length,bucket);
  }
  for(const [size,items] of buckets)for(const kind of gChoiceBucketIssues(items,orders || {}))issues.push({kind,size});
  for(const kind of gChoiceSequenceIssues(specs,orders || {}))issues.push({kind,scope:'exercise'});
  return issues;
}
function gPlanChoiceOrders(group, random=Math.random, round=0) {
  if(round===0) {
    // Expand one random seed into a stream, so a low-entropy draw cannot repeat a layout per question.
    let state=Math.floor(random()*4294967296)>>>0;
    random=()=>{state=(state+0x6D2B79F5)>>>0;let x=state;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};
  }
  const orders={}, buckets=new Map();
  for(const spec of gChoiceSpecs(group)) {
    orders[spec.key]=spec.values.slice();
    if(!spec.fixed) {const bucket=buckets.get(spec.values.length) || [];bucket.push(spec);buckets.set(spec.values.length,bucket);}
  }
  for(const [size,specs] of buckets) {
    let best=null, bestScore=Infinity;
    for(let trial=0;trial<256;trial++) {
      let slots;
      if(specs.length<Math.max(5,size))slots=specs.map(()=>Math.floor(random()*size));
      else {
        const expected=specs.length/size, tolerance=Math.max(1.5,Math.ceil(expected/4));
        const counts=Array(size).fill(Math.floor(expected));
        gShuffleChoices(Array.from({length:size},(_,i)=>i),random).slice(0,specs.length%size).forEach(i=>counts[i]++);
        // Vary the counts within the allowed range: balanced does not mean a fixed quota.
        for(let i=0;i<specs.length;i++) {
          const from=Math.floor(random()*size),to=Math.floor(random()*size);
          if(from!==to && counts[from]>0 && Math.abs(counts[from]-1-expected)<=tolerance && Math.abs(counts[to]+1-expected)<=tolerance){counts[from]--;counts[to]++;}
        }
        slots=gShuffleChoices(counts.flatMap((n,i)=>Array(n).fill(i)),random);
      }
      const candidate={};
      specs.forEach((s,i)=>{const rest=s.values.slice();rest.splice(rest.indexOf(s.answer),1);const shuffled=gShuffleChoices(rest,random);shuffled.splice(slots[i],0,s.answer);candidate[s.key]=shuffled;});
      const score=gChoiceBucketIssues(specs,candidate).length;
      if(score<bestScore){best=candidate;bestScore=score;}
      if(!score)break;
    }
    Object.assign(orders,best);
  }
  // Different option counts can be interleaved in one exercise; inspect their combined sequence too.
  if(round<64 && gChoiceOrderIssues(group,orders).length)return gPlanChoiceOrders(group,random,round+1);
  return orders;
}
function gEnsureChoiceOrders(group, attempt) {
  const specs=gChoiceSpecs(group), previous=attempt.optionOrders;
  const valid=previous && typeof previous==='object' && !Array.isArray(previous) ? previous : {};
  const migrating=attempt.choiceOrderVersion!==G_CHOICE_ORDER_VERSION;
  if(!migrating && specs.every(s=>gChoicePermutation(valid[s.key],s.values)))return false;
  const seen=new Set(Object.keys(attempt.responses || {}));
  const current=G?.steps[G.at];
  if(current?.type==='question' && current.group===group.id && gGroups(gUnit()).includes(group))seen.add(String(current.qi));
  const lockedQuestions=new Set(), locked={};
  for(const spec of specs) {
    const qi=spec.key.split(':')[0], saved=gChoicePermutation(valid[spec.key],spec.values);
    // Old attempts keep every visited question; current plans keep every valid order.
    // Missing plans for unseen questions must never fall back to the biased source array.
    if(spec.fixed || seen.has(qi) || (!migrating && saved)) {
      locked[spec.key]=saved?valid[spec.key]:spec.values.slice();
      // A fixed legacy full-answer list must not freeze unseen guided slots.
      if(!spec.fixed)lockedQuestions.add(+qi);
    }
  }
  const remaining={...group,questions:group.questions.map((q,i)=>lockedQuestions.has(i)?{...q,shuffleOptions:false}:q)};
  attempt.optionOrders={...valid,...gPlanChoiceOrders(remaining),...locked};
  attempt.choiceOrderVersion=G_CHOICE_ORDER_VERSION;
  return true;
}
function gOrderedChoices(group, qi, slot=null, attempt=null) {
  const q=group.questions[qi], source=slot===null?q.options:q.guidedGaps.choices[slot];
  const key=slot===null?String(qi):`${qi}:${slot}`, order=attempt?.optionOrders?.[key];
  return gChoicePermutation(order,source)?order:source;
}
function gNewAttempt(group, responses={}) {
  const errors=Object.values(responses).filter(r=>r.checked && !r.good).length;
  const attempt={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),revision:group.revision || 1,errors,limit:gErrorLimit(group),status:gOutOfLives(group,errors)?'failed':'active',responses};
  if(Object.keys(responses).length)gEnsureChoiceOrders(group,attempt);
  else {attempt.optionOrders=gPlanChoiceOrders(group);attempt.choiceOrderVersion=G_CHOICE_ORDER_VERSION;}
  return attempt;
}
function gRefreshAttemptVersions(unit) {
  const records=gAttempts(), current=G.steps[G.at]; let changed=false, restartGroup=null;
  G.groupRevisions ||= {};
  for(const group of gGroups(unit)) {
    const key=grammarKey(unit,group), old=records[key], revision=group.revision || 1;
    const savedRevision=old?.revision ?? G.groupRevisions[group.id] ?? 1;
    if(savedRevision!==revision && (old || Object.keys(G.responses[group.id] || {}).length)) {
      records[key]=gNewAttempt(group); changed=true;
      G.responses[group.id]={}; G.attemptIds[group.id]=records[key].id;
      // Old answers and old correction steps belong to different questions.
      G.steps=G.steps.filter(s=>s.group!==group.id || !s.correction);
      if(!G.steps.length) { G.steps=gSteps(unit,G.route); delete G.retry; }
      if(current?.group===group.id || G.recovery===group.id) {
        restartGroup=group;
        G.ended=false; if(G.recovery===group.id) delete G.recovery;
      }
    }
    G.groupRevisions[group.id]=revision;
  }
  if(restartGroup) {
    const start=G.steps.findIndex(s=>s.group===restartGroup.id && s.type==='intro');
    G.at=start>=0 && gRouteOpen(unit,gStepRoute(unit,G.steps[start])) ? start
      : Math.max(0,G.steps.findIndex(s=>gRouteOpen(unit,gStepRoute(unit,s)) && !gRouteDone(unit,gStepRoute(unit,s))));
  }
  else if(current) G.at=Math.max(0,G.steps.indexOf(current));
  if(changed) store.set(G_ATTEMPTS_KEY,JSON.stringify(records));
}
function gEnsureAttempt(unit, group) {
  G.attemptIds ||= {};
  let attempt=gAttempt(unit,group);
  if(attempt && (attempt.revision || 1)!==(group.revision || 1)) {
    gRefreshAttemptVersions(unit); attempt=gAttempt(unit,group);
  }
  if(attempt && (attempt.limit!==gErrorLimit(group) || attempt.status==='failed' || attempt.status==='review')) {
    attempt.limit=gErrorLimit(group);
    if(attempt.status==='failed' || attempt.status==='review') {
      attempt.status=group.questions.every((_,i)=>attempt.responses[i]?.checked)?'passed':'active';
      delete attempt.reviewAt;
    }
    gStoreAttempt(unit,group,attempt);
  }
  if(G.attemptIds[group.id] !== attempt?.id || !attempt) {
    const old=G.responses[group.id] || {};
    if(!attempt || (attempt.status==='passed' && !G.resumed && !G.attemptIds[group.id])) {
      attempt=gNewAttempt(group, G.resumed ? old : {});
      // Completed attempts from before the limit keep their earned progress.
      if(G.resumed && group.questions.every((_,i)=>old[i]?.checked) && P.grammar?.[grammarKey(unit,group)]) attempt.status='passed';
      gStoreAttempt(unit,group,attempt);
    }
    G.responses[group.id]=attempt.responses;
    G.attemptIds[group.id]=attempt.id;
  }
  if(gEnsureChoiceOrders(group,attempt))gStoreAttempt(unit,group,attempt);
  if(attempt.status==='review') G.recovery=group.id;
  return attempt;
}
function gFlushAttempt() {
  const groupId=G.recovery || G.steps[G.at]?.group;
  const group=gGroups(gUnit()).find(g=>g.id===groupId);
  if(!group || !G.responses[groupId]) return;
  const attempt=gEnsureAttempt(gUnit(),group);
  // A second tab or an older screen cannot overwrite a submitted answer.
  for(const [i,response] of Object.entries(G.responses[groupId])) {
    if(!attempt.responses[i]?.checked) attempt.responses[i]=response;
    else if(response.correction && !attempt.responses[i].correction?.checked) attempt.responses[i].correction=response.correction;
  }
  G.responses[groupId]=attempt.responses;
  gStoreAttempt(gUnit(),group,attempt);
}
function gTheorySections(unit, group) {
  return group.theorySections || [0];
}
function gReviewTheory() {
  const unit=gUnit(), group=gGroups(unit).find(g=>g.id===(G.recovery || G.steps[G.at]?.group));
  if(!group) return;
  const attempt=gAttempt(unit,group);
  if(attempt?.status!=='failed') return;
  attempt.status='review'; attempt.reviewAt=0;
  G.recovery=group.id; // Only an explicit click opens the related rule.
  gStoreAttempt(unit,group,attempt); gSave(); render();
}
function gReviewMove(delta) {
  const unit=gUnit(), group=gGroups(unit).find(g=>g.id===G.recovery), attempt=group && gAttempt(unit,group);
  if(attempt?.status!=='review') return;
  if(delta<0 && !attempt.reviewAt) return gReturnToMistake();
  attempt.reviewAt=Math.max(0,Math.min(gTheorySections(unit,group).length-1,(attempt.reviewAt||0)+delta));
  gStoreAttempt(unit,group,attempt); gSave(); render();
}
function gReturnToMistake() {
  if(!G?.recovery) return;
  const unit=gUnit(), group=gGroups(unit).find(g=>g.id===G.recovery);
  const attempt=group && gAttempt(unit,group);
  if(attempt?.status!=='review') return;
  attempt.status='failed';
  gStoreAttempt(unit,group,attempt);
  G.recovery=null;
  gSave(); render();
}
// «Назад» браузера в плеере: есть ли предыдущий шаг (иначе выход к разделам урока).
function gCanBack() {
  if(!G) return false;
  if(G.recovery) {
    const unit=gUnit(), group=gGroups(unit).find(g=>g.id===G.recovery), attempt=group && gAttempt(unit,group);
    return attempt?.status==='review';
  }
  return !G.ended && G.at>0;
}
function gRepeatExercise() {
  const unit=gUnit(), group=gGroups(unit).find(g=>g.id===(G.recovery || G.steps[G.at]?.group)), attempt=group && gAttempt(unit,group);
  if(!attempt) return;
  const freshAttempt=gNewAttempt(group); gStoreAttempt(unit,group,freshAttempt);
  G.responses[group.id]={}; G.attemptIds[group.id]=freshAttempt.id;
  G.recovery=null; G.retry=false; G.ended=false;
  G.steps=gSteps(unit,G.route);
  G.at=G.steps.findIndex(s=>s.group===group.id);
  gSave(); render();
}
function gHearts(attempt, group) {
  if(!gHasLives(group)) return '';
  const limit=gErrorLimit(group), left=Math.max(0,limit-(attempt?.errors||0));
  return `<span class="ghearts" role="img" aria-label="Осталось попыток: ${left} из ${limit}">${Array.from({length:limit},(_,i)=>`<span aria-hidden="true"${i>=left?' class="is-empty"':''}>♥</span>`).join('')}</span>`;
}
function gBlockInfo(unit, step) {
  const group=step.group && gGroups(unit).find(g=>g.id===step.group);
  if(step.type==='theory') {
    const section=unit.sections[step.section];
    return {meta:`Юнит ${unit.number} · Теория ${unit.number}.${step.section+1}`,title:section.title,progress:'1 из 1'};
  }
  if(group) {
    const title=group.title.startsWith(group.id+' · ')?group.title.slice(group.id.length+3):group.title;
    let progress=`${step.type==='intro'?0:step.qi+1} из ${group.questions.length}`;
    if(step.correction) {
      const queue=G.steps.filter(s=>s.correction&&s.group===group.id);
      progress=`Повторение · ${queue.findIndex(s=>s.qi===step.qi)+1} из ${queue.length}`;
    }
    return {meta:`Юнит ${unit.number} · Упражнение ${group.id}`,title,progress};
  }
  return {meta:`Юнит ${unit.number} · Памятка`,title:'Что запомнить',progress:'1 из 1'};
}
// Grammar design B+C: presentation only. The one special 48.1 reference
// layout remains opt-in; the shared shell applies to every grammar unit.
const gIsUnit48Pilot = unit => unit?.number === 48 && unit.id === '048_trabajo_como_vivo';
const gDesignAttrs = unit => ' data-gdesign="bc"' + (gIsUnit48Pilot(unit) ? ' data-gpilot="unit48"' : '');
const gDesignBodyAttrs = () => ' tabindex="0" role="region" aria-label="Учебный материал"';
function gDesignHeader(unit) {
  return `<button type="button" class="gdesign-brand" data-gmain aria-label="Español cada día — на главную"><span class="gdesign-tile" aria-hidden="true"></span><span><b lang="es">Español cada día</b><small lang="es">Unidad ${unit.number} · ${esc(unit.level)}</small></span></button>`;
}
function gDesignFrame(unit, step, content) {
  const current = step && gStepRoute(unit, step);
  const routes = gRoutes(unit);
  const entries = routes.map((route, i) => {
    const label = route === 'summary' ? 'Что запомнить' : route.startsWith('section:') ? `Теория ${unit.number}.${Number(route.split(':')[1])+1}` : `Упражнение ${route.split(':')[1]}`;
    const done = gRouteDone(unit, route), active = route === current, open = gRouteOpen(unit, route);
    return `<li class="${active?'is-current':done?'is-done':!open?'is-locked':''}"${active?' aria-current="step"':''}><span class="gdesign-route-number" aria-hidden="true">${done&&!active?'✓':i+1}</span><span>${esc(label)}<small>${active?'Текущий раздел':done?'Пройдено':open?'Доступен':'По порядку'}</small></span></li>`;
  }).join('');
  return `<div class="gdesign-layout"><aside class="gdesign-rail" aria-label="Маршрут юнита"><div class="gdesign-folio"><span lang="es">UNIDAD</span><b>${unit.number}</b><span class="gdesign-tile" aria-hidden="true"></span><span lang="es">${esc(unit.title)}</span></div><ol>${entries}</ol></aside><div class="gdesign-content">${content}</div></div>`;
}
function g48ActiveReference(table, activeGroup) {
  const head = table.rows.find(r => r.header)?.cells.find(c => c.group === activeGroup);
  if (!head) return '';
  const facts = table.rows.filter(r => !r.header).map(row => {
    const cells = row.cells.filter(cell => cell.group === activeGroup);
    return `<div><span class="g48-fact-label">${esc(row.label.ru || row.label.es)}</span>${cells.map(c=>`<span class="g48-fact-value">${c.who?`<span lang="es">${esc(c.who)}: </span>`:''}${gRefCell(c)}</span>`).join('')}</div>`;
  }).join('');
  return `<section class="g48-active-ref" aria-label="Сведения для текущего вопроса"><h3>Справка · <span lang="es">${esc(head.es)}</span></h3><div class="g48-facts">${facts}</div></section>`;
}
function gContext(unit, step, heading=false, reviewProgress='') {
  const info=gBlockInfo(unit,step);
  if(step.correction) { const queue=G.steps.filter(s=>s.correction&&s.group===step.group);info.progress=`Повторение · ${queue.findIndex(s=>s.qi===step.qi)+1} из ${queue.length}`; }
  return `<div class="wrap gcontext" aria-label="Текущий раздел"><div class="gcontext-copy"><span class="gcontext-meta">${esc(info.meta)}</span><${heading?'h2 id="g-title" tabindex="-1"':'span'} class="gcontext-title" title="${esc(info.title)}">${gKeepEndings(esc(info.title))}</${heading?'h2':'span'}></div><span class="gcontext-progress">${esc(reviewProgress || info.progress)}</span></div>`;
}
function gRecoveryView(unit) {
  const group=gGroups(unit).find(g=>g.id===G.recovery), attempt=gAttempt(unit,group);
  if(attempt.status==='review') {
    const sections=gTheorySections(unit,group), at=attempt.reviewAt||0, section=unit.sections[sections[at]], last=at===sections.length-1;
    return `<div class="player gplayer"><div class="ptop"><div class="wrap"><button class="x" data-gexit aria-label="Выйти из урока">×</button><span class="greview-label">Повторение правила</span><span class="pcount">${at+1}/${sections.length}</span></div>${gContext(unit,{type:"theory",section:sections[at]},true,`Повторение · ${at+1} из ${sections.length}`)}</div><div class="pbody"><div class="wrap">${gTheory(section)}</div></div><div class="pfoot"><div class="wrap gplayer-actions greview-actions"><button class="btn ghost" data-greview-mistake>← К разбору ошибки</button>${at?'<button class="btn ghost" data-greview-back>← Назад по теории</button>':''}<button class="btn" ${last?'data-grepeat-exercise':'data-greview-next'}>${last?'Попробовать ещё раз':'Далее →'}</button></div></div></div>`;
  }
  // Persisted error identity wins over the current screen (back/reopen/multiple tabs).
  const last=attempt.lastError;
  const qi=Number.isInteger(last?.qi) && group.questions[last.qi] ? last.qi
    : Object.keys(attempt.responses || {}).map(Number).filter(i=>group.questions[i] && attempt.responses[i]?.checked && !attempt.responses[i].good).at(-1);
  if(qi===undefined) return `<div class="player gplayer"><div class="pbody"><div class="wrap"><h2>Попытка завершена</h2><p>Сохранённый ответ недоступен. Повтори правило и начни заново.</p></div></div><div class="pfoot"><button class="btn" data-greview-theory>Вернуться к теории</button></div></div>`;
  const original=attempt.responses[qi], correction=original?.correction;
  const saved=correction?.checked && last?.qi===qi && correction.value===last.value ? correction : original;
  const response={...saved,value:last?.qi===qi ? last.value : saved.value,checked:true,good:false};
  return gPlayerView({group,attempt,qi,response});
}
const gUnit = () => (COURSE.grammar || []).find(u => u.id === G?.unit);
const gCurrentQuestion = () => { const s=G?.steps[G.at]; return s?.type==='question' ? gGroups(gUnit()).find(g=>g.id===s.group)?.questions[s.qi] : null; };
function gSyncViewport() {
  const player=document.querySelector('.gplayer');
  if(!player?.style) return;
  const viewport=window.visualViewport, active=document.activeElement;
  if(viewport) {
    player.style.height=`${viewport.height}px`;
    player.style.top=`${viewport.offsetTop || 0}px`;
  }
  const typing=!!active?.matches?.('.gplayer input:not(:disabled), .gplayer textarea:not(:disabled)');
  player.classList.toggle('is-typing',typing);
  player.classList.toggle('is-short',typing && (viewport?.height || window.innerHeight)<600);
  const body=player.querySelector?.('.pbody');
  if(typing && body && body.scrollHeight<=body.clientHeight+2) body.scrollTop=0;
  // A clock or a long prompt can push the focused field below the fixed footer.
  // Scroll only the exercise body, keeping the field and its character keys visible.
  const field=typing && active.getBoundingClientRect?.(), bounds=body?.getBoundingClientRect?.();
  if(field && bounds && bounds.bottom>bounds.top) {
    const keys=(active.parentElement?.querySelector?.('.gaccents') || active.closest?.('.gfill-sentence')?.querySelector?.('.gaccents'))?.getBoundingClientRect?.();
    let bottom=keys?.bottom || field.bottom;
    if(bottom-field.top>bounds.bottom-bounds.top-24) bottom=field.bottom;
    if(field.top<bounds.top+12) body.scrollTop-=bounds.top+12-field.top;
    else if(bottom>bounds.bottom-12) body.scrollTop+=bottom-bounds.bottom+12;
  }
}
function gHideKeyboard() {
  document.activeElement?.blur?.();
  gSyncViewport();
}
function gToggleFeedback() {
  if(!G || G.ended || G.recovery) return;
  const response=gResponse(G.steps[G.at]);
  if(!response?.checked) return;
  response.feedbackHidden=!response.feedbackHidden;
  const group=gGroups(gUnit()).find(g=>g.id===G.steps[G.at].group), attempt=gAttempt(gUnit(),group);
  if(G.steps[G.at].correction) attempt.responses[G.steps[G.at].qi].correction=response;
  else attempt.responses[G.steps[G.at].qi]=response;
  gStoreAttempt(gUnit(),group,attempt); G.responses[group.id]=attempt.responses;
  gSave(); render();
  document.querySelector('[data-gfeedback-toggle]')?.focus({preventScroll:true});
}
window.visualViewport?.addEventListener('resize',gSyncViewport);
window.visualViewport?.addEventListener('scroll',gSyncViewport);
const gGroups = u => [...u.exercises];
const gRoutes = u => u.learningOrder || [...u.sections.map((_, i) => `section:${i}`), "summary", ...u.exercises.map(g => `exercise:${g.id}`)];
function gSectionDone(unit, index) {
  return !!(P.grammarRead?.[`${unit.id}/section:${index}`]
    || P.grammar?.[`${unit.id}/check-${index + 1}`]
    || P.grammar?.[`${unit.id}/check-${String.fromCharCode(97 + index)}`]);
}
function gRouteDone(unit, route) {
  if (route.startsWith("section:")) return gSectionDone(unit, +route.split(":")[1]);
  const group = unit.exercises.find(g => route === `exercise:${g.id}`);
  return group ? !!P.grammar?.[grammarKey(unit, group)] : !!P.grammarRead?.[`${unit.id}/${route}`];
}
function gRouteOpen(unit, route) {
  if (route === "all") return true;
  const routes = gRoutes(unit), index = routes.indexOf(route);
  return index >= 0 && (ownerAccess || routes.slice(0,index).every(r => gRouteDone(unit,r)));
}
function gStepRoute(unit, step) {
  if (step.type === "theory") return `section:${step.section}`;
  if (step.type === "summary") return "summary";
  return `exercise:${step.group}`;
}
function gSaved() { try { return JSON.parse(store.get(G_SESSION_KEY) || "null"); } catch (_) { return null; } }
function gSave() { if (G) { gFlushAttempt(); store.set(G_SESSION_KEY, JSON.stringify(G)); } }
function gSteps(unit, route = "all") {
  const steps = [];
  gRoutes(unit).forEach(r => {
    if (route !== "all" && route !== r) return;
    if(r === "summary") { steps.push({type:"summary"}); return; }
    if(r.startsWith("section:")) {
      const i=+r.split(":")[1];
      steps.push({type:"theory",section:i});
    } else {
      const g=unit.exercises.find(g=>r===`exercise:${g.id}`);
      steps.push({type:"intro",group:g.id});
      g.questions.forEach((_,qi)=>steps.push({type:"question",group:g.id,qi}));
    }
  });
  return steps;
}
function gStart(unitId, route = "all", resume = false) {
  const unit = COURSE.grammar.find(u => u.id === unitId), saved = resume && gSaved();
  if (!unit || !(route==='all' ? gCanStartUnit(unit) : gRouteOpen(unit, route))) return;
  const steps = gSteps(unit, route);
  if (saved?.unit === unit.id && Array.isArray(saved.steps) && saved.steps.length && saved.at >= 0 && saved.at < saved.steps.length) {
    const restoredRoute=gRouteOpen(unit,saved.route)?saved.route:'all';
    const validSavedSteps=saved.retry && restoredRoute===saved.route && (saved.unitRevision || 1)===(unit.revision || 1)
      && saved.steps.every(s=>s.type!=='question' || gGroups(unit).some(g=>g.id===s.group && g.questions[s.qi]));
    const reordered=validSavedSteps ? saved.steps : gSteps(unit,restoredRoute);
    const old=saved.steps[saved.at];
    let at=reordered.findIndex(s=>s.type===old.type && s.section===old.section && s.group===old.group && s.qi===old.qi && !!s.correction===!!old.correction);
    if(at<0 || !gRouteOpen(unit,gStepRoute(unit,reordered[at]))) at=reordered.findIndex(s=>gRouteOpen(unit,gStepRoute(unit,s)) && !gRouteDone(unit,gStepRoute(unit,s)));
    G={...saved,route:restoredRoute,steps:reordered,at:Math.max(0,at),responses:saved.responses || {},attemptIds:{},resumed:true};
  }
  else if (steps.length) G = {unit:unit.id, route, steps, at:0, responses:{}, ended:false};
  else return;
  G.unitRevision=unit.revision || 1; G.attemptIds ||= {};
  gRefreshAttemptVersions(unit);
  // Migrate sessions which used to force failed attempts to a separate screen or pointed to removed mini-checks.
  if(G.recovery) {
    const failed=gGroups(unit).find(g=>g.id===G.recovery), attempt=failed && gAttempt(unit,failed);
    if(!failed || attempt?.status==='failed') {
      if(failed && attempt?.status==='failed') {
        const wrong=G.steps.filter(s=>s.group===failed.id && s.type==='question' && attempt.responses[s.qi]?.checked && !attempt.responses[s.qi]?.good);
        if(wrong.length) G.at=G.steps.indexOf(wrong.at(-1));
      }
      G.recovery=null;
    }
  }
  view.grammar = unit.id; view.tab = "grammar"; S = null;
  gSave(); render();
}
function gResponse(step) {
  if (step.type !== "question") return null;
  const group=gGroups(gUnit()).find(g=>g.id===step.group);
  gEnsureAttempt(gUnit(),group);
  if(G.steps[G.at]!==step) return null;
  G.responses[step.group] ||= {};
  const response=G.responses[step.group][step.qi] ||= {value:"", checked:false};
  const q=gGroups(gUnit()).find(g=>g.id===step.group)?.questions[step.qi];
  if(Array.isArray(response.chosen) && q?.tiles && response.chosen.map(i=>q.tiles[i]).join(' ')!==response.value) delete response.chosen;
  const current=step.correction ? (response.correction ||= {value:'',checked:false}) : response;
  // Reopen earlier accepted answers with today's recommendation, without changing scores or lives.
  if(current.checked && grammarCorrect(q,current.value)) {
    delete current.warning; Object.assign(current,grammarResult(q,current.value,group,false));
  }
  return current;
}
function gAttemptErrors(attempt) {
  if(Array.isArray(attempt.errorHistory)) return attempt.errorHistory;
  const errors=[];
  for(const [qi,response] of Object.entries(attempt.responses || {})) {
    if(response.checked && !response.good) errors.push({qi:Number(qi),value:response.value});
    if(response.correction?.checked && !response.correction.good) errors.push({qi:Number(qi),value:response.correction.value});
  }
  const last=attempt.lastError;
  if(last && !errors.some(e=>e.qi===last.qi && e.value===last.value)) errors.push(last);
  return errors;
}
function gRecordError(attempt,qi,value) {
  attempt.errors++;
  attempt.lastError={qi,value};
  attempt.errorHistory.push({qi,value});
}
function gCheck() {
  if(!G || G.ended || G.recovery) return;
  const step = G.steps[G.at], response = gResponse(step);
  if (!response || response.checked || !response.value.trim()) return;
  const unit = gUnit(), group = gGroups(unit).find(g => g.id === step.group), q = group.questions[step.qi];
  if (!gReady(q,response)) return;
  const attempt=gAttempt(unit,group);
  attempt.errorHistory ||= gAttemptErrors(attempt);
  const assessment=grammarResult(q,response.value,group,gQuestionMode(q,response)==='input');
  if(step.correction) {
    if(!['correcting','passed'].includes(attempt.status)) return;
    if(attempt.responses[step.qi]?.correction?.checked) { G.responses[group.id]=attempt.responses; return; }
    response.checked=true; Object.assign(response,assessment);
    attempt.responses[step.qi].correction=response;
    if(!response.good) {
      gRecordError(attempt,step.qi,response.value);
      if(gOutOfLives(group,attempt.errors)) attempt.status='failed';
    } else if(group.questions.every((_,i)=>attempt.responses[i]?.good || attempt.responses[i]?.correction?.good)) {
      attempt.status='passed'; gStoreAttempt(unit,group,attempt);
      gradeGrammar(unit,group,group.questions.map((_,i)=>attempt.responses[i].value));
    }
    G.responses[group.id]=attempt.responses; gStoreAttempt(unit,group,attempt);
    gSave(); render(); sfx(response.status==='almost'?'almost':response.good); return;
  }
  if(attempt.status!=='active') { gSave(); render(); return; }
  if(attempt.responses[step.qi]?.checked) {
    G.responses[group.id]=attempt.responses; gSave(); render(); return;
  }
  if(!assessment.good && !response.first && gSecondTry(group,q)) {
    gKeepFirst(q,response,assessment);
    gSave(); render(); sfx(false); return;
  }
  response.checked = true;
  if(response.first) gKeepSecond(response,assessment);
  else Object.assign(response,assessment);
  attempt.responses[step.qi]=response;
  if(!response.good) gRecordError(attempt,step.qi,response.value);
  if(group.questions.every((_,i)=>attempt.responses[i]?.checked)) attempt.status='passed';
  G.responses[group.id]=attempt.responses;
  gStoreAttempt(unit,group,attempt);
  if (attempt.status==='passed') {
    gradeGrammar(unit, group, group.questions.map((_, i) => G.responses[group.id][i].value));
  }
  gSave(); render(); sfx(response.status==='almost' || response.second?.good?'almost':response.good);
}
function gPick(index) {
  const step=G?.steps[G.at], q=step?.group && gGroups(gUnit()).find(g=>g.id===step.group)?.questions[step.qi];
  if(Number.isInteger(index) && q?.options?.[index]!==undefined)gPickValue(q.options[index]);
}
function gPickValue(value) {
  if (!G || G.ended || G.recovery) return;
  const step = G.steps[G.at], response = gResponse(step);
  if (!response || response.checked) return;
  const options = gGroups(gUnit()).find(g => g.id === step.group).questions[step.qi].options;
  if (!options?.includes(value) || response.first?.value===value) return;
  response.value = value;
  gCheck();
}
function gQuestionMode(q, response) {
  if (q.sort || q.own) return q.sort ? 'sort' : 'own';
  if (q.guidedGaps && (response.slotValues || !response.value)) return 'gaps';
  // An unfinished answer from the old typing interface remains editable after the update.
  if (q.tiles && !(response.value && !response.checked && !Array.isArray(response.chosen))) return 'build';
  return q.options ? 'choice' : 'input';
}
function gNoArticleControl(group,response) {
  return group.allowNoArticle ? `<button type="button" class="btn ghost gno-article" data-gno-article aria-pressed="${grammarNormalize(response.value)==='без артикля'}" ${response.checked?'disabled':''}>Без артикля</button>` : '';
}
function gNoArticle() {
  if(!G || G.ended || G.recovery) return;
  const step=G.steps[G.at], response=gResponse(step), group=gGroups(gUnit()).find(g=>g.id===step.group);
  if(!response || response.checked || !group?.allowNoArticle || gQuestionMode(group.questions[step.qi],response)!=='input') return;
  response.value='∅'; gSave();
  const input=document.getElementById('g-answer');
  if(input) {input.value=response.value;input.focus({preventScroll:true});input.select();}
  const check=document.querySelector('[data-gcheck]'); if(check)check.disabled=false;
  document.querySelector('[data-gno-article]')?.setAttribute('aria-pressed','true');
}
function gBuild(action, index) {
  if (!G || G.ended || G.recovery) return;
  const step=G.steps[G.at], response=gResponse(step), q=gGroups(gUnit()).find(g=>g.id===step.group)?.questions[step.qi];
  if (!q?.tiles || !response || response.checked || !Number.isInteger(index)) return;
  response.chosen ||= [];
  if (action==='add' && index>=0 && index<q.tiles.length && !response.chosen.includes(index)) response.chosen.push(index);
  else if (action==='remove' && index>=0 && index<response.chosen.length) response.chosen.splice(index,1);
  else return;
  response.value=response.chosen.map(i=>q.tiles[i]).join(' '); gSave();
  const area=document.querySelector('.gbuild');
  if(area) {
    area.innerHTML=gBuilderContents(q,response);
    area.querySelector(action==='add' ? `[data-gremove="${response.chosen.length-1}"]` : `[data-gremove="${Math.min(index,response.chosen.length-1)}"],[data-gadd]:not(:disabled)`)?.focus({preventScroll:true});
  }
  gTyped(q,response);
}
function gTileSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) || 1;
}
function gTileIsSubseq(order, normTiles, ansWords) {
  let k = 0;
  for (let i = 0; i < order.length && k < ansWords.length; i++) {
    if (normTiles[order[i]] === ansWords[k]) k++;
  }
  return k === ansWords.length;
}
function gOrderedTileIndices(q) {
  const tiles = q?.tiles || [], n = tiles.length;
  if (n < 2) return tiles.map((_, i) => i);
  const normTiles = tiles.map(t => grammarNormalize(t));
  const answers = (q.answers || []).map(a => grammarNormalize(a).split(/\s+/).filter(Boolean))
    .filter(w => w.length >= 2 && new Set(w).size > 1);
  const hasDistinct = new Set(normTiles).size > 1;
  const isBad = order => answers.length
    ? answers.some(a => gTileIsSubseq(order, normTiles, a))
    : (hasDistinct && order.every((idx, pos) => normTiles[idx] === normTiles[pos]));
  let seed = gTileSeed(`${q.prompt || ''}|${q.context || ''}|${tiles.join('|')}`);
  const nextRand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  let fallback = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const order = tiles.map((_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (!isBad(order)) {
      if (!answers.length || normTiles[order[0]] !== answers[0][0] || attempt >= 20) return order;
      fallback ||= order;
    }
  }
  if (fallback) return fallback;
  const rev = tiles.map((_, i) => n - 1 - i);
  return isBad(rev) ? [...rev.slice(1), rev[0]] : rev;
}
function gBuilderContents(q,response) {
  const chosen=response.chosen || [], tileOrder=gOrderedTileIndices(q);
  return `${gAnswerHint(q)}<div class="gbuild-answer" role="group" aria-label="Собранный ответ">${response.checked ? `<b lang="es">${esc(response.value)}</b>` : chosen.length ? chosen.map((index,i)=>`<button class="gtile is-chosen" data-gremove="${i}" aria-label="Убрать ${esc(q.tiles[index])}">${esc(q.tiles[index])}<span aria-hidden="true"> ×</span></button>`).join('') : `<span class="muted">${q.answerHint ? 'Собери ответ из слов ниже' : 'Нажимай на слова в нужном порядке'}</span>`}</div>${response.checked?'':`<div class="gbuild-bank" role="group" aria-label="Слова для сборки">${tileOrder.map(i=>`<button class="gtile" data-gadd="${i}" lang="es" ${chosen.includes(i)?'disabled':''}>${esc(q.tiles[i])}</button>`).join('')}</div>`}`;
}
function gAnswerHint(q) { return q.answerHint && !q.answers?.some(a=>grammarNormalize(a)===grammarNormalize(q.answerHint)) ? `<p class="ganswer-hint">Нужно сказать: <strong>«${esc(q.answerHint)}»</strong></p>` : ''; }
function gBuilder(q,response) { return `<div class="gbuild">${gBuilderContents(q,response)}</div>`; }
function gComposeGaps(parts, values) {
  return parts.map((part,i)=>part+(values[i] || '')).join('').trim();
}
function gSelectGap(slot, option) {
  if (!G || G.ended || G.recovery) return;
  const response=gResponse(G.steps[G.at]);
  const group=gGroups(gUnit()).find(g=>g.id===G.steps[G.at].group), q=group?.questions[G.steps[G.at].qi];
  if (!response || response.checked || !q?.guidedGaps || !Number.isInteger(slot) || !q.guidedGaps.choices[slot]) return;
  if (option !== undefined && (!Number.isInteger(option) || !q.guidedGaps.choices[slot][option])) return;
  response.slotValues ||= Array(q.guidedGaps.choices.length).fill('');
  response.activeGap=slot;
  if (option !== undefined) {
    response.slotValues[slot]=q.guidedGaps.choices[slot][option];
    const next=response.slotValues.findIndex((v,i)=>!v && i>slot);
    const remaining=response.slotValues.findIndex(v=>!v);
    response.activeGap=next>=0 ? next : remaining>=0 ? remaining : slot;
  }
  response.value=response.slotValues.every(Boolean) ? gComposeGaps(q.guidedGaps.parts,response.slotValues) : '';
  gSave();
  const area=document.querySelector('.gguided');
  if(area) {
    area.innerHTML=gGuidedContents(q,response,group,G.steps[G.at].qi);
    area.querySelector(`[data-gslot="${response.activeGap}"]`)?.focus({preventScroll:true});
  }
  const check=document.querySelector('[data-gcheck]'); if(check)check.disabled=!response.value;
}
function gSelectGapValue(slot,value) {
  const step=G?.steps[G.at], q=step?.group && gGroups(gUnit()).find(g=>g.id===step.group)?.questions[step.qi];
  const choices=q?.guidedGaps?.choices[slot];
  if(choices?.includes(value))gSelectGap(slot,choices.indexOf(value));
}
function gGuidedContents(q,response,group=null,qi=null) {
  const {parts,choices}=q.guidedGaps, values=response.slotValues || [], active=response.activeGap || 0;
  const [before,after]=q.prompt.split('___');
  const wrong=response.checked&&!response.good?gGapMistakes(q,response,group)?.wrong:null;
  return `${gAnswerHint(q)}<p class="gguided-sentence" lang="es">${esc(before)}${parts.map((part,i)=>`${esc(part)}${i<choices.length ? `<button class="gguided-slot ${wrong?.[i]?'is-incorrect':''} ${i===active && !response.checked?'is-active':''}" data-gslot="${i}" aria-label="Пропуск ${i+1}${wrong?.[i]?', неверно':''}${values[i]?': '+esc(values[i]):''}" ${response.checked?'disabled':''}>${esc(values[i] || '…')}<small aria-hidden="true">${i+1}</small></button>`:''}`).join('')}${esc(after || '')}</p>${response.checked?'':`<div class="gguided-options" role="group" aria-label="Варианты для пропуска ${active+1}"><p class="muted">Выбери слово для пропуска ${active+1} из ${choices.length}</p><div class="gbuild-bank">${(group?gOrderedChoices(group,qi,active,gAttempt(gUnit(),group)):choices[active]).map(word=>`<button class="gtile" data-gslot-choice="${choices[active].indexOf(word)}" data-gslot-value="${esc(word)}" data-slot="${active}" lang="es" aria-pressed="${values[active]===word}">${esc(word)}</button>`).join('')}</div></div>`}`;
}
function gGuided(q,response,group,qi) { return `<div class="gguided">${gGuidedContents(q,response,group,qi)}</div>`; }
function gMove(delta) {
  if(!G) return;
  if(G.recovery) return gReviewMove(delta);
  const selected=G.steps[G.at];
  if(selected?.type==='question') {
    const group=gGroups(gUnit()).find(g=>g.id===selected.group);
    if(group && gAttempt(gUnit(),group)?.status==='failed') return;
  }
  if (delta < 0 && G.at === 0) return gExit();
  const step = G.steps[G.at];
  if (delta > 0 && step.type === "question" && !gResponse(step)?.checked) return;
  if (delta > 0 && (step.type === "summary" || step.type === "theory")) {
    P.grammarRead ||= {}; P.grammarRead[`${G.unit}/${gStepRoute(gUnit(),step)}`] = true; save();
  }
  if(delta>0 && step.type==='question') {
    const group=gGroups(gUnit()).find(g=>g.id===step.group), attempt=gAttempt(gUnit(),group);
    if(step.correction && !gResponse(step).good) {
      const {value}=gResponse(step);   // свой текст правят, а не пишут заново
      if(group.questions[step.qi].own) attempt.responses[step.qi].correction={value,checked:false};
      else delete attempt.responses[step.qi].correction;
      G.responses[group.id]=attempt.responses; gStoreAttempt(gUnit(),group,attempt);
      gSave(); render(); return;
    }
  }
  // A separately opened final exercise must lead into the recap as well.
  if(delta>0 && G.at===G.steps.length-1 && step.type==='question' && !step.correction
      && gNextRoute(gUnit(),G.route)==='summary' && gRouteOpen(gUnit(),'summary')) {
    G.steps.push({type:'summary'}); G.retry=true;
  }
  const target = G.steps[G.at + delta];
  if (target && !gRouteOpen(gUnit(), gStepRoute(gUnit(),target))) return;
  if (delta > 0 && G.at === G.steps.length - 1) G.ended = true;
  else G.at = Math.max(0, Math.min(G.steps.length - 1, G.at + delta));
  gSave(); render();
  // A new comic frame must start with its speech bubble visible, not an inherited scroll position.
  const nextStep=G.steps[G.at], nextGroup=nextStep?.group && gGroups(gUnit()).find(g=>g.id===nextStep.group);
  if(nextGroup?.questions[nextStep.qi]?.comicScene) {
    document.querySelector('.gplayer .pbody')?.scrollTo?.(0,0);
    window.scrollTo?.(0,0); // The mobile browser may scroll the document rather than the player body.
  }
}
function gExit() { gSave(); G = null; view.tab = "grammar"; render(); }
function gRetry() {
  if(!G || !G.ended || G.recovery) return;
  const wrong=G.steps.filter(s=>s.type==='question' && !s.correction && !G.responses[s.group]?.[s.qi]?.good);
  if(!wrong.length) return;
  for(const id of new Set(wrong.map(s=>s.group))) {
    const group=gGroups(gUnit()).find(g=>g.id===id), attempt=gEnsureAttempt(gUnit(),group);
    if(gOutOfLives(group,attempt.errors)) return;
    for(const s of wrong.filter(s=>s.group===id)) delete attempt.responses[s.qi].correction;
    attempt.status='correcting'; G.responses[id]=attempt.responses; gStoreAttempt(gUnit(),group,attempt);
  }
  G.steps=wrong.map(s=>({...s,correction:true})); G.at=0; G.ended=false; G.retry=true;
  gSave(); render();
}
function gNextRoute(unit, route) {
  const routes = gRoutes(unit);
  return route === "all" ? null : routes[routes.indexOf(route) + 1];
}
function gSubmitGrammarForm(unit, group, values) {
  const route=`exercise:${group.id}`;
  gStart(unit.id,route);
  if(!G || G.unit!==unit.id || G.route!==route || G.recovery) return;
  for(let qi=0;qi<group.questions.length;qi++) {
    G.at=G.steps.findIndex(s=>s.group===group.id && s.qi===qi);
    const response=gResponse(G.steps[G.at]);
    if(!response.checked) { response.value=values[qi] || ''; gCheck(); }
    if(G.recovery || gAttempt(unit,group)?.status==='failed' || !response.checked) break;
  }
  if(!G.recovery && ['passed','correcting'].includes(gAttempt(unit,group)?.status)) gMove(1);
  gSave(); render();
}
const G_UNIT_ICONS = {
  '115_pienso_en_ti': '🪢',
  '116_y_o_pero': '⛓️',
  '117_para_para_que': '🏹',
  '118_cuando_antes_de_que': '🕐',
  '119_porque_como_puesto_que': '💡',
  '120_aunque_a_pesar_de_que': '☔',
  '121_por_eso_asi_que': '➡️',
  '122_aqui_se_trabaja': '🌤️',
  '123_medico_arbol_ingles': '🖋️',
  '124_adios_leon_continua': '🔤',
  '125_arturo_sanchez': '🔠',
  '126_vos': '🧉',
  '114_para_ti_por': '🎀',
  '113_pedro_elvira_autobus': '🚌',
  '112_encima_dentro_caja': '📦',
  '111_tijuana_desde_playa': '🗾',
  '110_a_las_cinco': '🕓',
  '099_trabajado_comido': '🧱',
  '100_aqui_ahi_alli': '🗺️',
  '101_hoy_ayer_entonces': '🕒',
  '102_ya_todavia_aun': '⌛',
  '103_siempre_a_veces': '📆',
  '104_muy_mucho_bastante': '🎚️',
  '105_muy_mucho_isimo': '🎛️',
  '106_bien_facilmente': '🎵',
  '107_mas_rapido_mejor_peor': '📏',
  '108_no_nunca_jamas': '🚫',
  '109_yo_si_tambien_tampoco': '💬',
  '098_trabajando_comiendo': '🏃',
  '097_quiero_ir': '🛤️',
  '096_suelo_comer': '🔁',
  '095_tengo_que_puedo': '🛂',
  '094_puse_a_trabajar': '🏁',
  '093_viajar_es_estupendo': '🛣️',
  '092_si_encontrara': '🏝️',
  '091_si_ganan': '⚽',
  '090_pidio_que_ayudara': '🙋',
  '089_pregunto_donde_vivia': '🎙️',
  '088_dice_que_vive': '📞',
  '001_el_hijo_la_hija': '👥',
  '002_el_libro_la_mesa': '🐾',
  '003_libro_libros': '📚',
  '004_articulo_indefinido': '🎲',
  '005_sin_articulo': '🚗',
  '006_articulo_definido': '🔎',
  '007_un_perro_el_perro': '🐕',
  '008_nombres_propios': '📍',
  '009_tiempo_fecha': '📅',
  '010_usos_articulo': '🎸',
  '011_el_rojo_uno_rojo': '🎨',
  '012_demostrativos': '👈',
  '013_adjetivos': '✨',
  '014_gentilicios': '🌎',
  '015_mas_caro': '⚖️',
  '016_tan_alto': '🟰',
  '017_la_mas_alta': '🏆',
  '018_mi_tu_su': '🏠',
  '019_mio_tuyo_suyo': '🔑',
  '020_todos_algunos_ninguno': '🧺',
  '021_uno_otro_cualquiera': '🧩',
  '022_mucho_poco': '🥣',
  '023_alguien_algo': '🚪',
  '024_mas_menos_tanto': '📊',
  '025_uno_dos_tres': '🔢',
  '026_cien_mil_millon': '💶',
  '027_primero_segundo': '🏢',
  '028_relativos_que': '🔗',
  '029_cuyo_donde_cuando': '🧭',
  '030_quien_que': '❔',
  '031_cual_que': '🎯',
  '032_cuando_donde': '⏱️',
  '033_exclamativos': '❗',
  '034_yo_tu_el': '🗣️',
  '035_te_amo': '💞',
  '036_me_han_regalado': '🎁',
  '037_se_lo_he_dado': '📨',
  '038_lo_la_le': '🪞',
  '039_amame_damelo': '✍️',
  '040_me_ducho_nos_queremos': '🚿',
  '041_para_mi_contigo': '🤝',
  '047_hay_estar': '🏙️',
  '048_trabajo_como_vivo': '💼',
  '049_quiero_mido_sueno': '🔄',
  '050_voy_hago_conozco': '🚶',
  '053_me_levanto': '⏰',
  '054_me_lavo_lavo': '🧼',
  '051_manana_voy_al_medico': '🗓️',
  '052_vivo_desde': '⏳',
  '055_me_gusta': '❤️',
  '056_estoy_viendo': '🎬',
  '057_hago_estoy_haciendo': '🔀',
  '058_trabaje_comi_vivi': '🕰️',
  '060_he_trabajado': '✅',
  '061_he_viajado_mucho': '🧳',
  '062_he_trabajado_trabaje': '↔️',
  '063_trabajaba_comia_vivia': '📼',
  '064_trabaje_trabajaba': '🎞️',
  '065_estaba_trabajando': '🚧',
  '066_habia_trabajado': '⏮️',
  '067_trabajare_comere_vivire': '🌦️',
  '068_habre_podre': '🔮',
  '069_voy_a_salir': '🎒',
  '070_hare_hago': '🚦',
  '071_trabajaria_comeria_viviria': '💭',
  '072_habria_podria': '🙏',
  '073_abre_la_ventana': '🪟',
  '074_no_abras_la_ventana': '🛑',
  '075_cierra_la_ventana': '🪁',
  '076_pon_la_mesa': '🍽️',
  '077_lavate': '🛁',
  '078_damelo_no_me_lo_des': '🤲',
  '079_trabaje_coma_viva': '🌱',
  '080_quiera_juegue': '🌿',
  '081_conozca_diga_vaya': '🧠',
  '082_trabajara_comiera_viviera': '🖌️',
  '083_fuera_tuviera': '🌠',
  '084_quiero_que_ayudes': '🕯️',
  '085_quizas_lo_haga': '🌥️',
  '086_me_gusta_que_venga': '💗',
  '087_creo_que_es': '🧐',
  '059_durmio_leyo_hizo': '🌀',
  '046_hay': '🥛',
  '045_tengo_tienes_tiene': '👜',
  '044_ser_estar': '🎭',
  '043_estoy_estas_esta': '🌡️',
  '042_soy_eres_es': '🪪',
};
function gUnitComplete(unit) {
  const routes=gRoutes(unit);
  return routes.length>0 && routes.every(route=>gRouteDone(unit,route));
}
/* Незаконченная сессия урока, к которой можно вернуться кнопкой «Продолжить». */
function gResumable(unit) {
  const saved = gSaved();
  return !!unit && saved?.unit === unit.id && !saved.ended && !!saved.steps?.[saved.at];
}
function gUnitProgress(unit) {
  const routes = gRoutes(unit);
  return {done: routes.filter(r => gRouteDone(unit, r)).length, total: routes.length};
}
/* Урок, который предлагаем продолжить: сохранённая сессия → последний начатый → первый непройденный после последнего пройденного. */
function gCurrentUnit(units) {
  const open = units.filter(u => !gUnitComplete(u));
  const started = open.filter(u => gUnitProgress(u).done).at(-1);
  const afterDone = units.slice(units.findLastIndex(gUnitComplete) + 1)[0];
  return open.find(gResumable) || started || afterDone || open[0] || null;
}
/* Разделы как у Мёрфи (content/grammar/sections.json): готовые юниты и «скоро» по темам. */
function gSections(units) {
  const byId = new Map(units.map(u => [u.id, u])), listed = new Set();
  const groups = (COURSE.grammarSections || []).map(s => ({...s, items: s.units.map(e => {
    if (!e.id) return {soon: e};
    const u = byId.get(e.id); if (u) listed.add(u.id); return u ? {unit: u} : null;
  }).filter(Boolean)}));
  const rest = units.filter(u => !listed.has(u.id));
  if (rest.length) groups.push({title: groups.length ? "Другое" : "Все уроки", es: "", items: rest.map(u => ({unit: u}))});
  return groups;
}
const gSectionIndex = (groups, unit) => groups.findIndex(g => g.items.some(i => i.unit && i.unit.id === unit?.id));
function gHero(unit, kicker, actions, tag) {
  return heroCard({...gUnitProgress(unit), kicker, actions, tag, title: unit.title, text: unit.subtitle, art: G_UNIT_ICONS[unit.id] || '📖', label: "Пройдено шагов урока"});
}
function gUnitRow(u, current) {
  const done = gUnitComplete(u);
  return `<li><button class="glesson${done ? ' gcomplete' : ''}${current ? ' gcurrent' : ''}" data-grammar="${esc(u.id)}"><span class="gdot">${u.number}</span><span><b>${esc(u.title)}</b><small>${esc(u.subtitle)}</small>${done ? '<span class="gsr gcompleted-badge">Пройдено</span>' : ''}</span>${uiIcon(done ? 'check' : 'next')}</button></li>`;
}
function gSoonRow(p) {
  return `<li class="glesson gsoon"><span class="gdot">${p.number}</span><span><b lang="es">${esc(p.title)}</b><small>${esc(p.subtitle)} · скоро</small></span></li>`;
}
function gListView(units) {
  const groups = gSections(units), current = gCurrentUnit(units);
  const doneCount = units.filter(gUnitComplete).length;
  const soon = groups.reduce((n, g) => n + g.items.filter(i => i.soon).length, 0);
  // Открыт раздел, который выбрал ученик; иначе — раздел урока, откуда он вернулся, или текущего урока.
  const open = view.gsec ?? Math.max(0, gSectionIndex(groups, units.find(u => u.id === view.gLast) || current));
  const reference = typeof refAvailable === "function" && refAvailable() ? '<button class="btn ghost sm" data-ref-open="">Справочник</button>' : "";
  const {done = 0} = current ? gUnitProgress(current) : {};
  const label = gResumable(current) ? "Продолжить" : done ? "Открыть урок" : "Начать урок";
  const hero = current ? gHero(current, `Раздел ${gSectionIndex(groups, current) + 1}, урок ${current.number}`, `<button class="btn" data-gcurrent="${esc(current.id)}">${label}</button>`, "h3")
    : units.length ? '<section class="ghero"><div class="ghero-text"><h3>Вся грамматика пройдена</h3><p>Любой урок можно открыть и повторить.</p></div></section>' : "";
  const body = groups.map((g, i) => {
    const ready = g.items.filter(x => x.unit), done = ready.filter(x => gUnitComplete(x.unit)).length, isOpen = i === open;
    const count = ready.length ? `${done} из ${ready.length}` : 'скоро';
    return `<section class="gsec" id="gsec-${i}"><h3 class="gsec-h"><button data-gsec="${i}" aria-expanded="${isOpen}" aria-controls="gsec-panel-${i}"><span>${i + 1}. ${esc(g.title)}</span><span class="gsec-count${ready.length && done === ready.length ? ' gsec-done' : ''}">${count}</span></button></h3>
      <div class="gsec-panel" id="gsec-panel-${i}"${isOpen ? '' : ' hidden'}><p class="gsec-name" aria-hidden="true">${i + 1}. ${esc(g.title)}</p>${g.es ? `<p class="gsec-es" lang="es">${esc(g.es)}</p>` : ''}<ol class="gtrack">${g.items.map(x => x.unit ? gUnitRow(x.unit, x.unit === current) : gSoonRow(x.soon)).join("")}</ol></div></section>`;
  }).join("");
  return `<div class="groute"><button class="btn ghost sm back" data-tab="home">← Главная</button>${sectionCover("grammar", `<header class="groute-head"><div><h2>Грамматика</h2><p class="muted">Пройдено тем: ${doneCount} из ${units.length}${soon ? ` · ещё ${soon} ${plural(soon, "тема", "темы", "тем")} скоро` : ''}</p></div>${reference}</header>`)}<div class="groute-body">${hero}<div class="gsecs" style="--gsecs:${groups.length}">${body}</div></div></div>`;
}
/* Раздел раскрываем на месте, без перерисовки: фокус остаётся на кнопке, а сама она — там же на экране.
   На широком экране разделы стоят списком рядом с уроками, поэтому один из них открыт всегда. */
function gToggleSection(index) {
  const button = document.querySelector(`[data-gsec="${index}"]`);
  if (!button) return;
  const wasOpen = button.getAttribute("aria-expanded") === "true", wide = matchMedia("(min-width: 720px)").matches;
  if (wasOpen && wide) return;
  const top = button.getBoundingClientRect().top;
  view.gsec = wasOpen ? -1 : index;
  document.querySelectorAll("[data-gsec]").forEach(b => {
    const open = +b.dataset.gsec === view.gsec;
    b.setAttribute("aria-expanded", String(open));
    document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
  });
  if (!wide) window.scrollBy({top: button.getBoundingClientRect().top - top, behavior: "instant"});
}
/* Кнопка на карточке текущего урока: сразу в урок, а если он начат без сохранённой сессии — на страницу его шагов. */
function gOpenCurrent(id) {
  const unit = COURSE.grammar?.find(u => u.id === id);
  if (!unit) return;
  const resume = gResumable(unit);
  if (!resume && gUnitProgress(unit).done) { view.grammar = id; render(); window.scrollTo(0, 0); return; }
  const start = () => gStart(id, "all", resume);
  if (unit._data && !gUnitHydrated(unit) && dataWait([unit._data], start)) return;
  start();
}
function gStageRow(unit, route, current) {
  const kind = route.startsWith('section:') ? 'theory' : route.startsWith('exercise:') ? 'practice' : 'recap';
  const item = kind === 'theory' ? unit.sections[+route.split(":")[1]] : kind === 'practice' ? unit.exercises.find(g => route === `exercise:${g.id}`) : null;
  const group = kind === 'practice' ? item : null, best = group && P.grammar?.[grammarKey(unit, group)];
  const open = gRouteOpen(unit, route), done = gRouteDone(unit, route), n = item?.questions?.length;
  const label = {theory: 'Теория', practice: 'Практика', recap: 'Памятка'}[kind] + (gPractice(group) ? `: ${gStageLabel(group)}` : '');
  const detail = best ? ` · ${best.correct} из ${best.total}` : kind === 'practice' ? ` · ${n} ${plural(n, "задание", "задания", "заданий")}` : '';
  return `<li><button class="gstage${done ? ' gcomplete' : ''}${current ? ' gcurrent' : ''}${open ? '' : ' glocked'}" data-gkind="${kind}" data-gstart="${esc(route)}"${current ? ' aria-current="step"' : ''}${open ? '' : ' disabled aria-disabled="true"'}><span class="gdot">${uiIcon(done ? 'check' : kind)}</span><span><small>${current ? 'Сейчас · ' : ''}${label}${detail}</small><b>${esc(item ? item.title : "Что запомнить")}</b>${done ? '<span class="gsr">Пройдено</span>' : open ? '' : '<span class="gsr">Сначала пройди предыдущий раздел</span>'}</span>${uiIcon(open ? 'next' : 'lock')}</button></li>`;
}
function grammarView() {
  const units = COURSE.grammar || [], unit = units.find(u => u.id === view.grammar);
  if (!unit) return gListView(units);
  view.gLast = unit.id; view.gsec = null;
  const resume = gResumable(unit), routes = gRoutes(unit), section = gSectionIndex(gSections(units), unit) + 1;
  const current = routes.find(r => gRouteOpen(unit, r) && !gRouteDone(unit, r));
  const actions = `${resume ? '<button class="btn" data-gresume>Продолжить урок</button>' : ""}<button class="btn${resume ? " ghost" : ""}" data-gstart="all">${resume ? "Начать сначала" : "Пройти весь урок"}</button>`;
  return `<div class="groute groute-unit"><button class="btn ghost sm back" data-grammar-list>← Все уроки грамматики</button><div class="groute-body">${gHero(unit, `Раздел ${section}, урок ${unit.number} · ${esc(unit.level)}`, actions, "h2")}
    <section class="gstages"><h3 class="gsr">Шаги урока</h3><ol class="gtrack">${routes.map(r => gStageRow(unit, r, r === current)).join("")}</ol></section></div></div>`;
}
// Окончание вроде «-ar» не должно рваться после дефиса. Принимает готовый HTML; теги и <code> не трогает.
function gKeepEndings(html) {
  return html.split(/(<code[\s\S]*?<\/code>|<[^>]+>)/).map((part,i)=>i%2 ? part
    : part.replace(/(^|[\s(«„“\/,;→+])(-\p{L}+)/gu, '$1<span class="gending">$2</span>')).join('');
}
function gTheoryText(text) {
  return gKeepEndings(esc(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, (_, token) => {
    const recordings = gUnit()?.recordedAudio || gUnit()?.voiceAudio;
    const phrase = recordings?.[token] ? token : recordings?.[token + "."] ? token + "." : null;
    return `<code lang="es"${token.includes(" ") ? ' class="is-phrase"' : ""}>${token}</code>${phrase ? playBtn(phrase) : ""}`;
  }));
}
function gArtExamples(art) {
  if(art.captionDialogue) return gTheoryDialogues([{lines:art.examples}]);
  return `<div class="gscene-examples">${art.examples.map(([es,ru])=>`<div class="gscene-line"><b lang="es">${gTheoryText(es)}</b><span>${esc(ru)}</span></div>`).join('')}</div>`;
}
function gTheoryDialogues(dialogues) {
  return `<div class="gtheory-dialogues">${dialogues.map(d=>`<section class="gtheory-dialogue" aria-label="${esc(d.title || 'Разговор')}">${d.title?`<h3>${esc(d.title)}</h3>`:''}${d.lines.map(([es,ru],i)=>`<div class="gdialogue-turn"><span class="gdialogue-speaker" aria-label="Говорящий ${i%2+1}">${i%2?'Б':'А'}</span><div class="gdialogue-text"><p class="gdialogue-es" lang="es">${playBtn(es.replace(/\*\*/g,''))}${gTheoryText(es)}</p><p class="gdialogue-ru">${esc(ru)}</p></div></div>`).join('')}</section>`).join('')}</div>`;
}
function gArtFigure(art) {
  if (!art) return '';
  return `<figure class="gscene${art.captionExamples===false?' gscene-image-only':''}"><button class="gscene-image" data-gart aria-label="Увеличить иллюстрацию"><img src="${esc(art.image)}" alt="${esc(art.alt)}" width="1200" height="800" decoding="async"><span aria-hidden="true">⤢</span></button>${art.captionExamples===false?'':`<figcaption>${gArtExamples(art)}</figcaption>`}</figure>`;
}
function gOpenArt() {
  const step=G?.steps[G.at], unit=gUnit(), group=G?.recovery && gGroups(unit).find(g=>g.id===G.recovery);
  const recovery=group && gAttempt(unit,group);
  const art=recovery?.status==='review' ? unit.sections[gTheorySections(unit,group)[recovery.reviewAt||0]].illustration : step?.type==='theory' && unit?.sections[step.section].illustration;
  if (!art || document.querySelector('#g-art-modal')) return;
  const opener=document.activeElement, dialog=document.createElement('dialog');
  dialog.id='g-art-modal'; dialog.className='gart-modal'; dialog.setAttribute('aria-label','Иллюстрация к правилу');
  dialog.innerHTML=`<div class="gart-toolbar"><button class="btn ghost sm" data-gart-close>Закрыть ×</button></div><img src="${esc(art.image)}" alt="${esc(art.alt)}" width="1200" height="800" decoding="async">${gArtExamples(art)}`;
  dialog.addEventListener('close',()=>{dialog.remove(); if(opener?.isConnected)opener.focus();});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  document.body.appendChild(dialog); dialog.showModal();
}
function gDemonstrativesDistance(section) {
  const groups = section.wordGroups || [];
  const table = section.table;
  if (groups.length !== 3 || !table || table.rows?.length !== 3) {
    return gArtFigure(section.illustration) + (groups.length ? grammarWordGroups(groups) : '');
  }
  const meta = [
    {form:'este', position:'Рядом со мной', marker:'1'},
    {form:'ese', position:'Рядом с собеседником', marker:'2'},
    {form:'aquel', position:'Далеко от нас', marker:'3'}
  ];
  const stops=meta.map((m,i)=>`<div class="gdist-stop gdist-stop-${i+1}"><span class="gdist-dot">${m.marker}</span><strong lang="es">${m.form}</strong><span>${esc(m.position)}</span></div>`).join('');
  const examples=groups.map((g,i)=>`<div class="gdist-example-row"><div class="gdist-example-name"><span class="gdist-example-number">${i+1}</span><div><strong lang="es">${meta[i].form}</strong><small>${esc(g.title)}</small></div></div><ul>${g.words.map(([es,ru])=>`<li><b lang="es">${esc(es)}</b><span>${esc(ru)}</span></li>`).join('')}</ul></div>`).join('');
  const art=section.illustration;
  const scene=art ? `<button class="gdist-scene" data-gart aria-label="Увеличить иллюстрацию с тремя расстояниями"><img src="${esc(art.image)}" alt="${esc(art.alt)}" width="1200" height="800" decoding="async"><span aria-hidden="true">⤢</span></button>` : '';
  return `<section class="gdist" aria-label="Схема расстояний для este, ese, aquel">
    <header class="gdist-header"><span class="gdist-eyebrow">Наглядная схема</span><h3>${esc(section.distanceMap.title)}</h3></header>
    <div class="gdist-top">${scene}<div class="gdist-visual"><p class="gdist-guide">Смотри, где находится предмет относительно тебя и собеседника:</p><div class="gdist-axis" aria-label="Рядом со мной — este, рядом с собеседником — ese, далеко — aquel">${stops}</div><div class="gdist-direction" aria-hidden="true"><span>близко</span><span>дальше →</span></div></div></div>
    <div class="gdist-detail"><div class="gdist-examples"><h4>Покажи на предмет</h4>${examples}</div><div class="gdist-forms"><h4>Формы по роду и числу</h4><p>Расстояние выбрали — теперь подбери форму к существительному.</p>${gTheoryTable(table)}</div></div>
    <p class="gdist-tip"><span aria-hidden="true">✦</span>${esc(section.distanceMap.note)}</p>
  </section>`;
}
function gTheory(section) {
  const art=section.distanceMap ? gDemonstrativesDistance(section) : gArtFigure(section.illustration);
  const place=section.distanceMap ? 'default' : (section.illustration?.placement || 'default');
  const formsFirst=place==='default' && section.presentation==='paradigm' && section.table;
  const copy=section.paragraphs.map((p,i)=>`<p class="gtheory-paragraph${i?'':' is-lead'}">${gTheoryText(p)}</p>`);
  return `<article class="gtheory gtheory-${esc(section.presentation || 'examples')}"><div class="gtheory-copy">${copy[0] || ''}${section.formulas ? `<div class="gformulas" aria-label="Модель правила">${section.formulas.map(f=>`<div>${gTheoryText(f)}</div>`).join('')}</div>`:''}</div>${place==='default' && !formsFirst?art:''}
    ${place==='dialogues' && section.dialogues ? art : ''}
    ${section.dialogues ? gTheoryDialogues(section.dialogues) : ''}
    ${section.wordGroups && !section.distanceMap ? grammarWordGroups(section.wordGroups) : ""}${section.schemes ? `<div${section.schemeGrid ? ' class="gsummary-cards"' : ""}>${grammarSchemes(section.schemes)}</div>` : ""}${section.table && !section.distanceMap ? gTheoryTable(section.table) : ""}${formsFirst?art:''}
    ${section.agreement ? `<div class="gagreement">${section.agreement.map(w => `<div><small>${esc(w.label)}</small><b>${esc(w.from)}</b><span>↓</span><b>${esc(w.to)}</b></div>`).join("")}</div>` : ""}
    <div class="gtheory-copy">${copy.slice(1).join('')}</div>${place==='examples' ? art : ''}<div class="gtheory-examples">${(section.examples || []).map(([es,ru]) => `<div class="gexample">${playBtn(es)} <b lang="es">${esc(es)}</b><small>${esc(ru)}</small></div>`).join("")}</div>
    ${section.notes?.length ? `<aside class="gnotes"><b>Обрати внимание</b>${section.notes.map(n => `<p>${gKeepEndings(esc(n))}</p>`).join("")}</aside>` : ""}</article>`;
}
function gTheoryTable(table) {
  if(!table.compactForms)return grammarTable(table);
  // Слово от 10 букв (или «(vosotros/as)») не помещается в половину экрана телефона: такие карточки идут в один столбец.
  // Широкие буквы вроде «ж» и «ы» считаем за полторы: «Ожидаемый» из девяти букв тоже не помещается.
  const wide = table.rows.some(row=>/\S{13,}/.test(row[0]) || (row[0].match(/\p{L}+/gu) || []).some(w=>w.length+(w.match(/[жмфшщыю]/gi) || []).length/2>=10));
  return `<div class="gforms-wide">${grammarTable(table)}</div><div class="gforms-mobile${wide?' is-wide':''}">${table.rows.map(row=>`<section><h3>${esc(row[0])}</h3><dl>${row.slice(1).map((value,i)=>`<div><dt>${esc(table.heads[i+1])}</dt><dd lang="es">${esc(value)}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
}
function gUnitFinished(unit) {
  const lastExercise = gRoutes(unit).filter(r=>r.startsWith('exercise:')).at(-1);
  return !!lastExercise && ["all", "summary", lastExercise].includes(G.route) && gUnitComplete(unit);
}
function gNextUnit(unit) {
  const units=COURSE.grammar || [], index=units.findIndex(u=>u.id===unit?.id);
  return index>=0 ? units[index+1] : undefined;
}
function gUnitHydrated(unit) {
  return Array.isArray(unit.sections) && Array.isArray(unit.exercises)
    && unit.exercises.every(g=>Array.isArray(g.questions));
}
function gCanStartUnit(unit) {
  if(unit?._data && !gUnitHydrated(unit)) return !!unit.learningOrder?.length;
  return !!unit && (gUnitComplete(unit) || gRouteOpen(unit,'all')) && gSteps(unit,'all').length>0;
}
function gStartNextUnit(id) {
  const next=gNextUnit(gUnit());
  if(next?.id!==id || !gCanStartUnit(next)) return;
  if(next._data && !gUnitHydrated(next) && dataWait([next._data],()=>gStart(next.id,'all'))) return;
  gStart(next.id,'all');
}
function gFireworks() {
  const colors = ["#7357dd","#f0aa36","#46a890","#ed7183"];
  return `<div class="gfireworks" aria-hidden="true">${[20,50,80].map((x,k) => `<div class="gburst" style="left:${x}%;top:${20+k%2*15}%">${Array.from({length:16},(_,i) => {
    const angle = i * Math.PI / 8;
    return `<i style="--dx:${Math.round(Math.cos(angle)*110)}px;--dy:${Math.round(Math.sin(angle)*110)}px;--delay:${k*.3}s;--spark:${colors[i%colors.length]}"></i>`;
  }).join("")}</div>`).join("")}</div>`;
}
function gFinalView(unit, tested, good) {
  const nextUnit=gNextUnit(unit), nextOpen=gCanStartUnit(nextUnit);
  const total = unit.exercises.reduce((n,g) => n+g.questions.length,0);
  const correct = unit.exercises.reduce((n,g) => n+Math.min(P.grammar[grammarKey(unit,g)]?.correct||0,g.questions.length),0);
  return `<div class="player gplayer gfinal"${gDesignAttrs(unit)}><div class="ptop"><div class="wrap"><button class="x" data-gmain aria-label="На главную">×</button>${gDesignHeader(unit)}<div class="bar"><i style="width:100%"></i></div><span class="pcount">✓</span></div></div>
    <div class="pbody"${gDesignBodyAttrs(unit)}>${gFireworks()}<div class="wrap gresult"><span class="gresult-icon" aria-hidden="true">🏆</span><span class="kicker" lang="es">¡Enhorabuena!</span><h2 id="g-title" tabindex="-1">Поздравляю! Урок пройден!</h2><p>${esc(unit.title)} · ${esc(unit.subtitle)}</p>
    <div class="gfinal-score"><b>${unit.exercises.length} ${plural(unit.exercises.length,'упражнение завершено','упражнения завершены','упражнений завершено')}</b><span>Лучший результат: ${correct} из ${total}</span></div>
    ${nextUnit ? `<section class="gnext-lesson" aria-label="Следующий урок"><span class="kicker">Далее · Урок ${esc(nextUnit.number)}</span><h3>${esc(nextUnit.title)}</h3>${nextUnit.subtitle?`<p>${esc(nextUnit.subtitle)}</p>`:''}${!nextOpen?'<p class="gnext-status">🔒 Следующий урок пока недоступен</p>':gUnitComplete(nextUnit)?'<p class="gnext-status">✓ Уже пройден · можно повторить</p>':''}</section>` : '<p class="gcourse-complete" role="status">Все уроки раздела пройдены!</p>'}
    ${nextUnit && nextOpen ? `<button class="btn wide" data-gnext-unit="${esc(nextUnit.id)}">Начать следующий урок</button>` : '<button class="btn wide" data-grammar-list>К списку уроков</button>'}
    <button class="btn ghost wide" data-gmain>На главную</button><button class="btn ghost wide" data-gexit>К разделам урока</button>${nextUnit && nextOpen?'<button class="btn ghost wide" data-grammar-list>К списку уроков</button>':''}</div></div><div></div></div>`;
}
function gBlank(text) {
  // Знаки вокруг пропуска («¿___ ya?», «Lo vi todo. ___».) переносятся вместе с ним, а не остаются одни на строке.
  const blank = '<span class="gblank" role="img" aria-label="Место для ответа">…</span>';
  return esc(text).replace(/([¿¡«]*)_{3,}(»[.,?!]?)?/g, (_, mark, quote = '') => mark || quote ? `<span class="gblank-quoted">${mark}${blank}${quote}</span>` : blank);
}
const gStickMark = html => html.replace(/([¿¡«]+)(<span class="ggap-control">)/g, '$2$1');   // то же для поля ввода
function gWorkedPreview(preview) {
  if (preview.gapParts) return preview.gapParts.map((part,i)=>`${esc(part)}${i < preview.gapAnswers.length ? `<mark class="gpreview-insert">${esc(preview.gapAnswers[i])}</mark>` : ""}`).join("");
  if (!preview.sentenceParts) return gBlank(preview.source);
  return `${esc(preview.sentenceParts[0])}<mark class="gpreview-insert">${esc(preview.displayAnswer ?? preview.answer)}</mark>${esc(preview.sentenceParts[1])}`;
}
function gGapMistakes(q,response,group={}) {
  if(!q.answers?.length)return null;
  const count=q.guidedGaps?.choices?.length||(q.gapParts?.length-1);
  if(!count)return null;
  let values=response.slotValues||response.gapValues;
  if(!values&&response.value&&q.gapParts) {
    const words=response.value.trim().split(/\s+/);let start=0;
    values=(q.gapWordCounts||Array(count).fill(1)).map(n=>{const part=words.slice(start,start+n).join(' ');start+=n;return part;});
  }
  if(!values||values.length!==count)return null;
  const candidates=[];
  if(q.guidedGaps) {
    const selected=[],{parts,choices}=q.guidedGaps;
    function visit(i) {
      if(i===choices.length) {
        if(grammarResult(q,gComposeGaps(parts,selected),group,false).good)candidates.push([...selected]);
        return;
      }
      for(const v of choices[i]){selected[i]=v;visit(i+1);}
    }
    visit(0);
  } else {
    for(const answer of q.answers) {
      const words=answer.trim().split(/\s+/),candidate=[];let start=0;
      for(const n of q.gapWordCounts||Array(count).fill(1)){candidate.push(words.slice(start,start+n).join(' '));start+=n;}
      if(start===words.length)candidates.push(candidate);
    }
  }
  if(!candidates.length)return null;
  // Compare every gap with the same accent policy as the whole answer. An omitted
  // acute accent in one gap must not make a different, grammatical error look red.
  const assess=c=>c.map((expected,i)=>gSlotVariant(q,values[i],expected) ? {status:'correct',good:true} : grammarResult({...q,answers:[expected],answerWarnings:null},values[i],group,true));
  const penalty=results=>results.reduce((n,r)=>n+(r.good?(r.status==='almost'?0.1:0):1),0);
  const expected=candidates.reduce((best,c)=>penalty(assess(c))<penalty(assess(best))?c:best);
  const statuses=assess(expected);
  return {values,expected,wrong:statuses.map(r=>!r.good),almost:statuses.map(r=>r.status==='almost')};
}
function gMistakeAnalysis(q,response,group={}) {
  // Reveal accepted solutions on the FIRST wrong submission without grading it as correct.
  // The original response and gCheck's life counter remain unchanged.
  const gaps=gGapMistakes(q,response,group), wrong=gaps?.wrong.flatMap((bad,i)=>bad?[i]:[])||[];
  const details=wrong.map(i=>'<li>Пропуск '+(i+1)+': «'+esc(gaps.values[i])+'» → «'+esc(gaps.expected[i])+'»</li>').join('');
  const accentNotes=(gaps?.almost||[]).flatMap((ok,i)=>ok?['<li>Пропуск '+(i+1)+': ответ засчитан по форме, но напиши «'+esc(gaps.expected[i])+'» с ударением.</li>']:[]).join('');
  const practice=gPractice(group), accepted=[...new Set((practice?gBestAnswers(q):q.answers).map(a=>gAnswerText(q,a,group)))];
  if(practice)return gPracticeMistake(q,response,group,accepted);
  return '<span class="ans">Верный ответ: '+accepted.map(esc).join(' / ')+'</span>'
    +'<p>Твой ответ: <b lang="es">'+esc(gAnswerText(q,response.value,group,response.gapValues))+'</b>.</p>'
    +(details?'<ul class="gwrong-fields">'+details+'</ul>':'')
    +(accentNotes?'<ul class="gaccent-notes">'+accentNotes+'</ul>':'')
    +'<p>Почему: '+esc(grammarFeedbackExplanation(q,response)||'Сравни свою форму с правилом.')+'</p>';
}
function gGapSentence(q,response,group={}) {
  const words=response.value ? response.value.split(" ") : [];
  let offset=0;
  const values=response.gapValues || (q.gapWordCounts ? q.gapWordCounts.map(n=>{const value=words.slice(offset,offset+n).join(' ');offset+=n;return value;}) : words);
  const wrong=response.checked&&!response.good?gGapMistakes(q,response,group)?.wrong:null;
  return `<div class="gfill-sentence"><p class="ggap-line" lang="es">${gStickMark(q.gapParts.map((part,i)=>`${esc(part)}${i<q.gapParts.length-1?`<span class="ggap-control"><input class="ginput ggap-input ${wrong?.[i]?'ggap-incorrect':''}" id="${i?'g-answer-'+i:'g-answer'}" data-ggap="${i}" data-gwords="${gGapWidth(q,group,i)}" aria-describedby="g-answer-format" aria-label="Пропуск ${i+1}${wrong?.[i]?', неверно':''}" ${wrong?.[i]?'aria-invalid="true"':''} lang="es" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="…" value="${esc(values[i] || '')}" ${response.checked?'disabled':''}></span>`:''}`).join(''))}</p>${response.checked?'':gCharsPanel(q,'g-answer')}</div>`;
}
function gRefCell(cell) {
  if (!cell || (!cell.es && !cell.ru)) return "";
  return `<span class="gref-cell-main" lang="es">${esc(cell.es)}</span>${cell.ru ? `<small class="gref-cell-ru">${esc(cell.ru)}</small>` : ""}`;
}
function gReferenceTable(table, activeGroup = null) {
  if (!table?.rows?.length) return "";
  const headRows = table.rows.filter(r => r.header);
  const bodyRows = table.rows.filter(r => !r.header);
  const caption = table.caption ? `<figcaption class="gref-caption">${esc(table.caption)}</figcaption>` : "";
  const wide = `<div class="gref-wide" tabindex="0" role="region" aria-label="Справочная таблица"><table class="gref-table">${headRows.length ? `<thead>${headRows.map(r => `<tr><th scope="col">${gRefCell(r.label)}</th>${r.cells.map(c => `<th scope="col"${c.colspan > 1 ? ` colspan="${c.colspan}"` : ""}${c.group && c.group === activeGroup ? ' class="is-active"' : ""}>${gRefCell(c)}</th>`).join("")}</tr>`).join("")}</thead>` : ""}<tbody>${bodyRows.map(r => `<tr><th scope="row">${gRefCell(r.label)}</th>${r.cells.map(c => `<td${c.colspan > 1 ? ` colspan="${c.colspan}"` : ""}${c.group && c.group === activeGroup ? ' class="is-active"' : ""}>${gRefCell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  let mobile = "";
  const headRow = headRows[0];
  if (headRow) {
    let cursor = 0;
    const groups = headRow.cells.map((hCell, index) => {
      const span = hCell.colspan || 1;
      const entry = { head: hCell, start: cursor, end: cursor + span };
      cursor += span;
      return entry;
    });
    const corner = gRefCell(headRow.label) || '<span class="gref-cell-ru">Кто</span>';
    const mobileHead = `<thead><tr><th scope="col">${corner}</th>${bodyRows.map(r => `<th scope="col">${gRefCell(r.label)}</th>`).join("")}</tr></thead>`;
    const mobileBody = `<tbody>${groups.map(g => {
      const active = g.head.group && g.head.group === activeGroup;
      const tds = bodyRows.map(r => {
        let col = 0;
        const matched = [];
        for (const c of r.cells) {
          const span = c.colspan || 1;
          const cStart = col, cEnd = col + span;
          col = cEnd;
          if ((c.group && g.head.group && c.group === g.head.group) || (cStart < g.end && cEnd > g.start)) matched.push(c);
        }
        if (!matched.length) return "<td></td>";
        if (matched.length === 1) return `<td>${gRefCell(matched[0])}</td>`;
        return `<td><div class="gref-split">${matched.map(c => `<div class="gref-split-item">${c.who ? `<span class="gref-who" lang="es">${esc(c.who)}:</span> ` : ""}${gRefCell(c)}</div>`).join("")}</div></td>`;
      }).join("");
      return `<tr${active ? ' class="is-active"' : ""}><th scope="row">${gRefCell(g.head)}</th>${tds}</tr>`;
    }).join("")}</tbody>`;
    mobile = `<div class="gref-mobile"><table class="gref-table">${mobileHead}${mobileBody}</table></div>`;
  }
  return `<figure class="gref" aria-label="${esc(table.caption || 'Справочная таблица')}">${caption}${wide}${mobile}</figure>`;
}
const G_COMIC_SCENES = new Set(["see", "eat", "emergency", "hat", "drink", "headwear", "pool", "cafe", "concert", "flowers", "shoes", "glasses", "dog", "alarm"]);
function gComic(scene, speech, alt, example = false) {
  if (!G_COMIC_SCENES.has(scene)) return "";
  const side = ["eat", "emergency", "drink", "concert"].includes(scene) ? "right" : "left";
  const image = `g/comic-${scene}.webp`;
  return `<figure class="gcomic gcomic-${esc(scene)} gcomic-bubble-${side}${example ? " gcomic-example" : ""}">
    <img src="${esc(image)}" alt="${esc(alt)}" width="1200" height="800" loading="lazy" decoding="async">
    <blockquote class="gcomic-bubble" lang="es">${example ? esc(speech) : gBlank(speech)}</blockquote>
  </figure>`;
}
function gComicVerbs(group) {
  if (!group.comicVerbs?.length) return '';
  // Derive the bank from checked correct replies; a wrong or merely typed form never consumes a ticket.
  const responses = G?.responses?.[group.id] || {};
  const counts = new Map();
  group.questions.forEach((q,qi) => {
    if (!q.comicVerb) return;
    const result = responses[qi];
    if (result?.good || result?.correction?.good) {
      String(q.comicVerb).trim().split(/\s+/).forEach(v => counts.set(v, (counts.get(v) || 0) + 1));
    }
  });
  const seen = new Map();
  const words = group.comicVerbs.map((verb,i) => {
    const nth = (seen.get(verb) || 0) + 1;
    seen.set(verb,nth);
    const used = nth <= (counts.get(verb) || 0);
    return `<strong class="gcomic-word${used ? ' is-used' : ''}" data-comic-verb="${esc(verb)}" data-comic-copy="${i}" lang="es" aria-label="${esc(verb)}${used ? ', использовано' : ', доступно'}">${used ? `<s>${esc(verb)}</s>` : esc(verb)}</strong>`;
  });
  const label = group.comicBankLabel || 'Verbos';
  const description = group.comicBankLabel ? 'Слова упражнения, использованные зачёркнуты' : 'Глаголы для комикса, использованные зачёркнуты';
  return `<div class="gcomic-bank" aria-label="${description}"><span lang="es">${esc(label)}</span>${words.join('')}</div>`;
}
function gShortInstruction(text) {
  const parts = String(text || "").trim().match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g);
  if (!parts || parts.length <= 1) return String(text || "").trim();
  const first = parts[0].trim(), second = parts[1].trim();
  if (first.length < 24 && !/^(?:В (?:первом|одном|двух|последнем) вопросе|Первый вопрос|Есть вопросы|Где |Если |После |Словарь|В конце)/i.test(second)) {
    return `${first} ${second}`;
  }
  return first;
}
function gIntro(group) {
  const preview = group.preview;
  const pictures = gPractice(group) && preview ? [] : group.questions.filter(q => q.image).slice(0,3);
  const visual = group.comicPreview ? `<div class="gcomic-preview"><span class="kicker">Образец из книги</span>${gComic(group.comicPreview.scene, group.comicPreview.speech, group.comicPreview.alt, true)}</div>` : pictures.length ? `<div class="gintro-art" aria-hidden="true">${pictures.map(q => `<img src="${esc(q.image)}" alt="" width="384" height="384">`).join("")}</div>` : preview ? `<div class="gintro-demo"><span class="kicker">Образец</span><div class="gintro-source" lang="es">${gUnit()?.recordedPreviews?.[group.id] ? playBtn(gUnit().recordedPreviews[group.id]) : ''}${gWorkedPreview(preview)}${preview.targetPrefix === "" ? "" : ` <span aria-hidden="true">→</span> ${esc(preview.targetPrefix ?? "la")}`}</div><div class="gintro-answer" lang="es">${esc(preview.answer)}<span aria-hidden="true">✓</span></div><span class="muted">${esc(preview.translation)}</span></div>` : group.introGroups ? grammarWordGroups(group.introGroups) : "";
  const tip = preview?.tip || '';
  return `<div class="gintro ${visual ? "has-visual" : ""}">${visual}<div class="gintro-copy"><div class="gintro-tags"><span>${group.questions.length} ${plural(group.questions.length,"задание","задания","заданий")}</span>${gPractice(group) && group.stages.length>1 ? gStageSizes(group).map(([name,n])=>`<span>${esc(name)} · ${n}</span>`).join('') : ''}</div><p>${esc(gShortInstruction(group.instruction))}</p>${gComicVerbs(group)}${tip ? `<p class="muted gintro-tip">${esc(tip)}</p>` : ""}</div>${group.referenceTable ? `<div class="gintro-table">${gReferenceTable(group.referenceTable)}</div>` : ""}${group.family ? `<div class="gintro-family">${grammarFamily(group.family)}</div>` : ""}${group.example ? `<div class="gworked-example gintro-family"><small>${esc(group.example.label)}</small><b>${esc(group.example.es)}</b><small>${esc(group.example.ru)}</small></div>` : ""}</div>`;
}
function gRatings(ratings) {
  if (!ratings) return "";
  return `<section class="gratings" aria-label="Сравнение друзей"><h3>${esc(ratings.label)}</h3><div class="gratings-grid">${ratings.people.map(p => `<div class="gratings-person"><span class="gratings-avatar" aria-hidden="true">${esc(p.name.slice(0,1))}</span><b lang="es">${esc(p.name)}</b><span class="gratings-scale" role="img" aria-label="Уровень: ${p.level} из 3">${[1,2,3].map(n => `<i${n <= p.level ? ' class="is-filled"' : ""}></i>`).join("")}</span></div>`).join("")}</div><small>Больше полосок — сильнее выражено качество.</small></section>`;
}
function gFacts(facts) {
  if (!facts) return "";
  return `<section class="gratings gfacts" aria-label="Подсказка к заданию"><h3>${esc(facts.label)}</h3><div class="gfacts-grid">${facts.items.map(([name,value]) => `<div class="gfacts-item"><span lang="es">${esc(name)}</span><b>${esc(value)}</b></div>`).join("")}</div></section>`;
}
function gClock(clock) {
  if (!clock) return "";
  const time = `${String(clock.hour).padStart(2,'0')}:${String(clock.minute).padStart(2,'0')}`;
  return `<div class="gclock" role="img" aria-label="Часы: ${time}"><svg viewBox="0 0 160 160" aria-hidden="true"><circle class="gclock-face" cx="80" cy="80" r="74"/>${Array.from({length:12},(_,i)=>{const angle=(i+1)*Math.PI/6; return `<text x="${80+59*Math.sin(angle)}" y="${80-59*Math.cos(angle)}">${i+1}</text>`;}).join('')}<path class="gclock-hour" d="M80 80V43" transform="rotate(${clock.hour%12*30+clock.minute/2} 80 80)"/><path class="gclock-minute" d="M80 80V28" transform="rotate(${clock.minute*6} 80 80)"/><circle cx="80" cy="80" r="4" fill="currentColor"/></svg><span>${time}</span></div>`;
}
function gDistanceArt(key) {
  // Unit 12: approved illustrated scenes from one lightweight triptych.
  // Text labels remain visible for accessibility and the same clues work on mobile.
  const scene = ['near','listener','far'].includes(key) ? key : 'near';
  return `<span class="gdistance-art gdistance-art-${scene}" aria-hidden="true"></span>`;
}
function gDistance(distance, illustrated = false) {
  if (!distance) return "";
  return `<div class="gdistance${illustrated?' gdistance-illustrated':''}" aria-label="Расположение предмета">${[['near','Я','У меня'],['listener','Ты','У собеседника'],['far','Там','Далеко от обоих']].map(([key,person,label])=>`<div class="gdistance-zone ${key===distance?'is-active':''}"><span class="gdistance-person">${person}</span>${illustrated ? gDistanceArt(key) : `<span class="gdistance-dot" aria-hidden="true">${key===distance?'●':'·'}</span>`}<small>${label}</small>${key===distance?'<span class="sr-only">Здесь находится предмет</span>':''}</div>`).join('')}</div>`;
}
function gPicture(q) {
  if (!q.image) return "";
  if (q.pictureCount) return `<div class="gcount-picture" role="img" aria-label="${esc(q.imageAlt)}" data-picture-count="${q.pictureCount}">${Array.from({length:q.pictureCount},() => `<img src="${esc(q.image)}" alt="" width="384" height="384">`).join("")}</div>`;
  return `<img class="gquestion-picture" src="${esc(q.image)}" alt="${esc(q.imageAlt)}" width="384" height="384">`;
}
function gFailureAnalysis(attempt,unit,group) {
  const errors=gAttemptErrors(attempt).filter(e=>group.questions[e.qi]);
  return `<section class="gerror-analysis" aria-labelledby="g-error-title"><h3 id="g-error-title" role="status">Разбор ошибок</h3>${errors.map((error,i)=>{
    if(gPractice(group)) return gErrorCard(group,error.qi,error,i+1);
    const q=group.questions[error.qi], answers=[...new Set(q.answers.map(a=>gOptionLabel(q,a)))];
    const assessment=grammarResult(q,error.value,group,gQuestionMode(q,{value:error.value})==='input');
    return `<article class="gerror-item"><h4>Ошибка ${i+1} · Вопрос ${error.qi+1}</h4>${q.context?`<p>${esc(q.context)}</p>`:''}<p lang="es">${esc(q.prompt)}</p><h4>Твой ответ</h4><p class="gerror-entered" lang="es">${esc(gOptionLabel(q,error.value))}</p><h4>${answers.length>1?'Правильные варианты':'Правильный ответ'}</h4><ul class="gerror-answers">${answers.map(a=>`<li lang="es">${esc(a)}</li>`).join('')}</ul><h4>Почему ответ не подходит</h4><p>${esc(grammarFeedbackExplanation(q,assessment))}</p></article>`;
  }).join('')}</section>`;
}
function gEndedErrors(unit, tested) {
  const groups=gGroups(unit);
  const wrong=tested.filter(s=>!G.responses[s.group]?.[s.qi]?.good);
  if(!wrong.length) return '';
  return `<section class="gerror-analysis" aria-labelledby="g-error-title"><h3 id="g-error-title" role="status">Разбор ошибок</h3>${wrong.map((s,i)=>{
    const group=groups.find(g=>g.id===s.group), q=group?.questions[s.qi], resp=G.responses[s.group]?.[s.qi];
    if(!q) return '';
    if(gPractice(group)) return gErrorCard(group,s.qi,resp,i+1);
    const answers=[...new Set(q.answers.map(a=>gOptionLabel(q,a)))];
    const assessment=grammarResult(q,resp?.value || '',group,gQuestionMode(q,{value:resp?.value || ''})==='input');
    return `<article class="gerror-item"><h4>Ошибка ${i+1} · Вопрос ${s.qi+1}</h4>${q.context?`<p>${esc(q.context)}</p>`:''}<p lang="es">${esc(q.prompt)}</p><h4>Твой ответ</h4><p class="gerror-entered" lang="es">${esc(gOptionLabel(q,resp?.value || ''))}</p><h4>${answers.length>1?'Правильные варианты':'Правильный ответ'}</h4><ul class="gerror-answers">${answers.map(a=>`<li lang="es">${esc(a)}</li>`).join('')}</ul><h4>Почему ответ не подходит</h4><p>${esc(grammarFeedbackExplanation(q,assessment))}</p></article>`;
  }).join('')}</section>`;
}

// Opt-in summary map; all other units keep their existing summary renderer.
function gTopicMap(unit) {
  const map=unit.summary.topicMap, tones=['violet','peach','mint','blue','rose'];
  const examples=pairs=>(pairs || []).map(([es,ru])=>`<div class="gmap-example"><strong lang="es">${esc(es)}</strong><span>${esc(ru)}</span></div>`).join('');
  const cards=map.cards.map((card,index)=>{
    const tone=tones.includes(card.tone)?card.tone:'violet';
    const art=Number.isInteger(card.illustrationSection)?unit.sections[card.illustrationSection]?.illustration:null;
    const exampleHTML=examples(card.examples);
    return `<article class="gmap-card gmap-${tone}" aria-labelledby="gmap-${unit.number}-${index}"><h4 id="gmap-${unit.number}-${index}"><span class="gmap-number" aria-hidden="true">${index+1}</span>${esc(card.title)}</h4>${card.text?`<p>${esc(card.text)}</p>`:''}${card.chips?`<ul class="gmap-chips" aria-label="Ключевые выражения">${card.chips.map(text=>`<li lang="es">${esc(text)}</li>`).join('')}</ul>`:''}${card.pairs?`<dl class="gmap-pairs${card.pairStyle==='stacked'?' gmap-pairs-stacked':''}">${card.pairs.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`:''}${art?`<div class="gmap-illustrated"><img src="${esc(art.image)}" alt="${esc(art.alt)}" width="384" height="384" loading="lazy" decoding="async"><div>${exampleHTML}</div></div>`:exampleHTML?`<div class="gmap-examples">${exampleHTML}</div>`:''}${card.note?`<p class="gmap-note">${esc(card.note)}</p>`:''}</article>`;
  }).join('');
  return `<section class="gmap" aria-label="Карта темы: ${esc(unit.title)}"><header class="gmap-hero"><div><p class="gmap-eyebrow">Юнит ${unit.number} · Карта темы</p><h3>${esc(unit.title)}</h3><p>${esc(map.lead)}</p></div><div class="gmap-formula" aria-label="Модель: ${esc(map.formula.map(pair=>pair[0]).join(' + '))}">${map.formula.map(([es,ru],i)=>`${i?'<span class="gmap-plus" aria-hidden="true">+</span>':''}<div><b lang="es">${esc(es)}</b><span>${esc(ru)}</span></div>`).join('')}</div></header><div class="gmap-grid">${cards}</div><aside class="gmap-takeaway"><span aria-hidden="true">✓</span><p>${esc(map.takeaway)}</p></aside></section>`;
}

const gCheatState = {};
function gUnitCheatState(unit) {
  return gCheatState[unit.id] ||= {recall: false, revealed: {}, blocks: {}};
}
function gCheatMask(unit, key, text, tag = 'strong', cls = '') {
  const st = gUnitCheatState(unit), rev = !!st.revealed[key];
  const classes = ['gcheat-mask', cls, rev ? 'is-revealed' : ''].filter(Boolean).join(' ');
  return `<${tag} class="${classes}" data-gcheat-mask="${esc(key)}" lang="es"${st.recall ? ` role="button" tabindex="0" aria-label="${rev ? esc(text) : 'Скрытая форма: нажми, чтобы проверить себя'}"` : ''}>${esc(text)}</${tag}>`;
}
function gCheatBlock(unit, block, bIdx) {
  const st = gUnitCheatState(unit), bst = st.blocks[bIdx] ||= {};
  const span = block.span || (['scale','morph','tree','transform','duel'].includes(block.kind) ? 3 : 1);
  let body = '';
  if (block.kind === 'scale') {
    const lIdx = Math.min((block.levels?.length || 1) - 1, bst.level || 0);
    const nIdx = Math.min((block.nouns?.length || 1) - 1, bst.noun || 0);
    const lvl = block.levels[lIdx], pair = lvl.forms[Math.min(lvl.forms.length - 1, nIdx)];
    const nouns = (block.nouns || []).map((n, i) => `<button type="button" class="gcheat-pill${i === nIdx ? ' is-active' : ''}" data-gcheat-block="${bIdx}" data-gcheat-key="noun" data-gcheat-val="${i}" aria-pressed="${i === nIdx}">${esc(n)}</button>`).join('');
    const steps = block.levels.map((item, i) => `<button type="button" class="gcheat-scale-step gmap-${esc(item.tone || 'violet')}${i === lIdx ? ' is-active' : ''}" data-gcheat-block="${bIdx}" data-gcheat-key="level" data-gcheat-val="${i}" aria-pressed="${i === lIdx}"><span class="gcheat-scale-top"><span>${i + 1}/${block.levels.length}</span><span>${item.pct}%</span></span><span class="gcheat-scale-bar"><i style="width:${item.pct}%"></i></span><strong lang="es">${esc(item.word)}</strong><small>${esc(item.label)}</small></button>`).join('');
    body = `${nouns ? `<div class="gcheat-toolbar"><span class="gcheat-sub">${esc(block.subtitle || 'Выбери уровень на шкале и существительное:')}</span><div class="gcheat-pills" role="group" aria-label="Выбор существительного">${nouns}</div></div>` : ''}<div class="gcheat-scale-track" role="group" aria-label="Шкала">${steps}</div><div class="gcheat-stage"><div class="gcheat-stage-main">${playBtn(pair[0])}<div class="gcheat-stage-copy"><p class="gcheat-stage-es">${gCheatMask(unit, `${bIdx}-scale-${lIdx}-${nIdx}`, pair[0])}</p><p class="gcheat-stage-ru">${esc(pair[1])}</p></div></div><div class="gcheat-stage-meta"><span class="gcheat-badge">${esc(lvl.rule)}</span>${lvl.note ? `<p class="gcheat-note">${esc(lvl.note)}</p>` : ''}</div></div>`;
  } else if (block.kind === 'morph') {
    const gIdx = Math.min((block.groups?.length || 1) - 1, bst.group || 0);
    const pIdx = Math.min((block.persons?.length || 1) - 1, bst.person || 0);
    const grp = block.groups[gIdx], person = block.persons[pIdx];
    const ending = grp.endings[Math.min(grp.endings.length - 1, pIdx)];
    const fullForm = grp.forms[Math.min(grp.forms.length - 1, pIdx)];
    const ex = grp.examples[Math.min(grp.examples.length - 1, pIdx)];
    const groupTabs = block.groups.map((g, i) => `<button type="button" class="gcheat-pill${i === gIdx ? ' is-active' : ''}" data-gcheat-block="${bIdx}" data-gcheat-key="group" data-gcheat-val="${i}" aria-pressed="${i === gIdx}">${esc(g.label)}</button>`).join('');
    const personGrid = block.persons.map((p, i) => `<button type="button" class="gcheat-person${i === pIdx ? ' is-active' : ''}" data-gcheat-block="${bIdx}" data-gcheat-key="person" data-gcheat-val="${i}" aria-pressed="${i === pIdx}"><small>${esc(p)}</small>${gCheatMask(unit, `${bIdx}-mform-${gIdx}-${i}`, grp.forms[Math.min(grp.forms.length - 1, i)])}</button>`).join('');
    body = `<div class="gcheat-toolbar"><span class="gcheat-sub">${esc(block.subtitle || 'Выбери группу и лицо:')}</span><div class="gcheat-pills" role="group" aria-label="Группы форм">${groupTabs}</div></div><div class="gcheat-persons" role="group" aria-label="Лица">${personGrid}</div><div class="gcheat-morph-workbench"><div class="gcheat-anatomy"><div class="gcheat-part"><small>Основа</small><strong lang="es">${esc(grp.stem)}</strong></div><span class="gcheat-op" aria-hidden="true">+</span><div class="gcheat-part is-accent"><small>${esc(person)}</small>${gCheatMask(unit, `${bIdx}-mend-${gIdx}-${pIdx}`, ending)}</div><span class="gcheat-op" aria-hidden="true">=</span><div class="gcheat-part"><small>Форма</small>${gCheatMask(unit, `${bIdx}-mres-${gIdx}-${pIdx}`, fullForm)}</div></div><div class="gcheat-live-example"><div class="gcheat-example-line">${playBtn(ex[0])}<div><p class="gcheat-stage-es" lang="es">${esc(ex[0])}</p><p class="gcheat-stage-ru">${esc(ex[1])}</p></div></div><p class="gcheat-rule-tip">💡 ${esc(grp.rule)}</p></div></div>`;
  } else if (block.kind === 'tree') {
    const nIdx = Math.min((block.nodes?.length || 1) - 1, bst.node || 0);
    const node = block.nodes[nIdx];
    const tabs = block.nodes.map((n, i) => `<button type="button" class="gcheat-pill${i === nIdx ? ' is-active' : ''}" data-gcheat-block="${bIdx}" data-gcheat-key="node" data-gcheat-val="${i}" aria-pressed="${i === nIdx}">${esc(n.tab)}</button>`).join('');
    const branches = node.branches.map((br, bi) => `<div class="gcheat-branch${br.highlight ? ' is-highlight' : ''}"><div class="gcheat-branch-head"><span>${esc(br.cond)}</span><strong class="gcheat-verdict">${esc(br.verdict)}</strong></div><div class="gcheat-branch-examples">${br.examples.map(([es, ru], ei) => `<div class="gcheat-chip-card">${playBtn(es)}<div>${gCheatMask(unit, `${bIdx}-tree-${nIdx}-${bi}-${ei}`, es)}<small>${esc(ru)}</small></div></div>`).join('')}</div></div>`).join('');
    body = `<div class="gcheat-toolbar"><span class="gcheat-sub">${esc(block.subtitle || 'Шаг 1: выбери условие')}</span><div class="gcheat-pills" role="group" aria-label="Узлы алгоритма">${tabs}</div></div><div class="gcheat-tree-node"><span>${esc(node.step)} →</span> <strong>${esc(node.question)}</strong></div><div class="gcheat-branches">${branches}</div>`;
  } else if (block.kind === 'transform') {
    const mIdx = Math.min((block.models?.length || 1) - 1, bst.model || 0);
    const model = block.models[mIdx];
    const tabs = block.models.map((m, i) => `<button type="button" class="gcheat-model-tab${i === mIdx ? ' is-active' : ''}" data-gcheat-block="${bIdx}" data-gcheat-key="model" data-gcheat-val="${i}" aria-pressed="${i === mIdx}"><strong>${i + 1}. ${esc(m.badge)}</strong><small lang="es">${esc(m.pairs[0][0])}</small></button>`).join('');
    const cards = model.pairs.map(([from, to, ru], pi) => `<div class="gcheat-transform-pair"><div class="gcheat-transform-row"><span lang="es">${esc(from)}</span><span class="gcheat-arrow" aria-hidden="true">→</span>${gCheatMask(unit, `${bIdx}-tr-${mIdx}-${pi}`, to)}${playBtn(`${from}, ${to}`)}</div><small>${esc(ru)}</small></div>`).join('');
    body = `<div class="gcheat-models-grid" role="group" aria-label="Модели перехода">${tabs}</div><div class="gcheat-transform-stage"><div class="gcheat-transform-head"><strong>${mIdx + 1}. ${esc(model.heading)}</strong><span>${esc(model.rule)}</span></div><div class="gcheat-transform-cards">${cards}</div></div>`;
  } else if (block.kind === 'shift') {
    const posIdx = Math.min((block.positions?.length || 2) - 1, bst.pos || 0);
    const nextPos = (posIdx + 1) % block.positions.length;
    const rows = block.shiftPairs.map((sp, si) => {
      const text = sp.variants[Math.min(sp.variants.length - 1, posIdx)];
      return `<div class="gcheat-shift-row"><div class="gcheat-shift-main">${playBtn(text)}<div>${gCheatMask(unit, `${bIdx}-sh-${si}-${posIdx}`, text)}<small>${esc(sp.ru)} · <b>${esc(block.positions[posIdx])}</b></small></div></div></div>`;
    }).join('');
    body = `<div class="gcheat-toolbar"><span class="gcheat-sub">${esc(block.subtitle || 'Сравни позиции в предложении:')}</span><button type="button" class="gcheat-pill is-active" data-gcheat-block="${bIdx}" data-gcheat-key="pos" data-gcheat-val="${nextPos}">⇄ Перебросить (${esc(block.positions[nextPos])})</button></div><div class="gcheat-shift-list">${rows}</div>${block.note ? `<p class="gcheat-note">🚫 ${esc(block.note)}</p>` : ''}`;
  } else if (block.kind === 'duel') {
    const cols = block.sides.map((side, si) => `<div class="gcheat-duel-side gmap-${esc(side.tone || (si ? 'mint' : 'violet'))}"><div class="gcheat-duel-head"><strong>${esc(side.heading)}</strong>${side.badge ? `<span>${esc(side.badge)}</span>` : ''}</div>${side.chips?.length ? `<ul class="gmap-chips">${side.chips.map(c => `<li lang="es">${esc(c)}</li>`).join('')}</ul>` : ''}<div class="gcheat-duel-examples">${side.examples.map(([es, ru], ei) => `<div class="gcheat-example-line">${playBtn(es)}<div>${gCheatMask(unit, `${bIdx}-duel-${si}-${ei}`, es)}<small>${esc(ru)}</small></div></div>`).join('')}</div></div>`).join('');
    body = `<div class="gcheat-duel-grid">${cols}</div>${block.note ? `<p class="gcheat-note">${esc(block.note)}</p>` : ''}`;
  } else if (block.kind === 'traps') {
    const items = block.items.map((item, ii) => `<div class="gcheat-trap-item"><div class="gcheat-trap-compare">${item.wrong ? `<span class="gcheat-wrong" lang="es">❌ ${esc(item.wrong)}</span>` : ''}<span class="gcheat-right">✅ ${gCheatMask(unit, `${bIdx}-trap-${ii}`, item.right)}</span></div><p>${esc(item.why)}</p></div>`).join('');
    body = `<div class="gcheat-traps-list">${items}</div>`;
  } else if (block.kind === 'twins') {
    const grid = block.pairs.map((p, pi) => `<div class="gcheat-twin-card"><div class="gcheat-twin-row">${gCheatMask(unit, `${bIdx}-tw-${pi}`, p[0])}<span>${esc(p[1])}</span></div>${p[2] ? `<div class="gcheat-twin-row is-secondary"><strong lang="es">${esc(p[2])}</strong><span>${esc(p[3] || '')}</span></div>` : ''}</div>`).join('');
    body = `${block.subtitle ? `<p class="gcheat-sub">${esc(block.subtitle)}</p>` : ''}<div class="gcheat-twins-grid">${grid}</div>${block.note ? `<p class="gcheat-note">${esc(block.note)}</p>` : ''}`;
  } else if (block.kind === 'ellipsis') {
    const items = block.pairs.map(([es, focus, ru], ei) => `<div class="gcheat-example-line">${playBtn(es)}<div><p class="gcheat-stage-es" lang="es">${esc(es)} → ${gCheatMask(unit, `${bIdx}-el-${ei}`, focus)}</p><p class="gcheat-stage-ru">${esc(ru)}</p></div></div>`).join('');
    body = `${block.subtitle ? `<p class="gcheat-sub">${esc(block.subtitle)}</p>` : ''}<div class="gcheat-ellipsis-list">${items}</div>${block.note ? `<p class="gcheat-note">${esc(block.note)}</p>` : ''}`;
  }
  return `<article class="gcheat-block gcheat-kind-${esc(block.kind)} gcheat-span-${span}" aria-label="${esc(block.title)}"><header class="gcheat-block-head"><h4><span class="gmap-number" aria-hidden="true">${bIdx + 1}</span>${esc(block.title)}</h4></header>${body}</article>`;
}
function gCheatSheet(unit) {
  const cs = unit.summary.cheatSheet, st = gUnitCheatState(unit);
  const pills = cs.pills.map(([es, ru]) => `<span class="gcheat-hero-pill"><strong lang="es">${esc(es)}</strong><span>· ${esc(ru)}</span></span>`).join('');
  const blocks = cs.blocks.map((b, i) => gCheatBlock(unit, b, i)).join('');
  return `<section class="gcheat${st.recall ? ' is-recall' : ''}" aria-label="Интерактивная шпаргалка: ${esc(unit.title)}">
    <header class="gcheat-hero">
      <div class="gcheat-hero-main">
        <span class="gcheat-archetype">Юнит ${unit.number} · ${esc(cs.archetype)}</span>
        <h3>${esc(unit.title)}</h3>
        <p>${esc(cs.lead)}</p>
      </div>
      <div class="gcheat-hero-controls">
        <div class="gcheat-hero-pills" aria-label="Ключевые формулы">${pills}</div>
        <button type="button" class="btn ghost sm gcheat-recall-btn" data-gcheat-recall aria-pressed="${st.recall}">
          <span aria-hidden="true">${st.recall ? '🙈' : '👁'}</span>
          <span>${st.recall ? 'Формы скрыты (нажми на слот)' : 'Проверь себя'}</span>
        </button>
      </div>
    </header>
    <div class="gcheat-grid">${blocks}</div>
    ${cs.takeaway ? `<aside class="gmap-takeaway"><span aria-hidden="true">✓</span><p>${esc(cs.takeaway)}</p></aside>` : ''}
  </section>`;
}
function gCheatAction(el) {
  const unit = gUnit();
  if (!unit?.summary?.cheatSheet) return;
  const st = gUnitCheatState(unit), d = el.dataset;
  if ('gcheatRecall' in d) {
    st.recall = !st.recall;
    if (!st.recall) st.revealed = {};
  } else if (d.gcheatMask) {
    if (!st.recall) return;
    st.revealed[d.gcheatMask] = !st.revealed[d.gcheatMask];
  } else if (d.gcheatBlock != null && d.gcheatKey) {
    const b = st.blocks[+d.gcheatBlock] ||= {};
    b[d.gcheatKey] = +d.gcheatVal;
  } else return;
  const box = document.querySelector('.gcheat');
  if (box) box.outerHTML = gCheatSheet(unit);
}

function gPlayerView(failure=null) {
  const unit = gUnit();
  const current=G.steps[G.at], currentGroup=current?.group && gGroups(unit).find(g=>g.id===current.group);
  const attempt=failure?.attempt || (currentGroup && !G.ended ? gEnsureAttempt(unit,currentGroup) : null);
  if(G.recovery && !failure) return gRecoveryView(unit);
  if (G.ended && !failure) {
    const tested = G.steps.filter(s => s.type === "question" && !s.correction), good = tested.filter(s => G.responses[s.group]?.[s.qi]?.good).length;
    if (gUnitFinished(unit)) return gFinalView(unit, tested, good);
    const next = gNextRoute(unit, G.route), errorsCount = tested.length - good;
    return `<div class="player gplayer"${gDesignAttrs(unit)}><div class="ptop"><div class="wrap"><button class="x" data-gexit aria-label="К разделам урока">×</button>${gDesignHeader(unit)}<div class="bar"><i style="width:100%"></i></div></div></div><div class="pbody"${gDesignBodyAttrs(unit)}><div class="wrap gresult"><span class="gresult-icon">${tested.length && errorsCount ? "🌱" : "✓"}</span><h2 id="g-title" tabindex="-1">${tested.length ? "Практика завершена" : G.retry ? "Работа над ошибками завершена" : "Раздел прочитан"}</h2>${tested.length ? `<p>Верно: <b>${good} из ${tested.length}</b>${errorsCount ? ` · Ошибок: <b>${errorsCount}</b>` : ""}</p>` : ""}<p class="muted">Лучшие результаты сохранены.</p>${next ? `<button class="btn" data-gstart="${esc(next)}">Следующий раздел →</button>` : ""}${tested.length && errorsCount ? `<button class="btn ghost" data-gretry-mistakes>Отработать ошибки</button>` : ""}<button class="btn ghost" data-gexit>К разделам урока</button>${gEndedErrors(unit, tested)}</div></div><div></div></div>`;
  }
  const step = failure ? {type:'question',group:failure.group.id,qi:failure.qi} : G.steps[G.at], group = failure?.group || (step.group && gGroups(unit).find(g => g.id === step.group)), response = failure?.response || gResponse(step);
  // Answers remain hidden until submission; after each checked mistake they are shown immediately.
  let title, content, kicker = "Грамматика";
  if (step.type === "theory") { const section = unit.sections[step.section]; title = section.title; content = gTheory(section); kicker = "Правило"; }
  if (step.type === "summary") { title = "Что запомнить"; content = unit.summary.cheatSheet ? gCheatSheet(unit) : unit.summary.topicMap ? gTopicMap(unit) : unit.summary.wordGroups ? grammarWordGroups(unit.summary.wordGroups) : unit.summary.schemes ? `<div class="gsummary-cards">${grammarSchemes(unit.summary.schemes)}</div>` : grammarTable(unit.summary); if (unit.reviewAudio) content += `<section class="gnotes"><h3>🎧 Все фразы урока</h3><p>Примеры, диалоги и правильные ответы для повторения.</p><audio controls preload="none" style="width:100%" src="${esc(unit.reviewAudio)}" aria-label="Озвучка всех фраз урока"></audio></section>`; kicker = "Кратко"; }
  if (step.type === "intro") {
    title = group.title; kicker = "Упражнение";
    content = gIntro(group);
  }
  if (step.type === "question") {
    const q = group.questions[step.qi], block = (group.questionBlocks || []).filter(b => b.at <= step.qi).at(-1);
    kicker = `${gPractice(group) ? gStageAt(group,step.qi)+' · вопрос' : 'Вопрос ·'} ${step.qi + 1} из ${group.questions.length}`;
    if(step.correction) kicker="Работа над ошибками";
    title = q.comicScene ? "Дополни реплику в облачке" : q.context || (group.inlineAnswer || q.interaction === 'gap-choice' ? "Дополни фразу" : q.image ? (group.pictureTitle || "Выбери название профессии") : q.prompt);
    const who = block ? `<div class="gwho"><img src="${esc(group.family.portraits[block.person])}" alt="" width="44" height="44"><b>Родственники ${esc(block.person)}</b></div>` : "";
    const mode=gQuestionMode(q,response);
    const showChoices=response.checked;
    const options = mode==='gaps' ? gGuided(q,response,group,step.qi) : mode==='build' ? gBuilder(q,response) : q.options ? `<div class="${q.interaction==='gap-choice'?'gchoices':'opts'}${q.answerWarnings?' has-warnings':''}" role="group" aria-label="Варианты ответа">${gOrderedChoices(group,step.qi,null,attempt).map((o,position) => `<button class="opt ${grammarChoiceClass(q,o,response.value,showChoices,group) || (gTried(response,o)?'wrong':'')}" data-gpick="${q.options.indexOf(o)}" data-gvalue="${esc(o)}" data-gposition="${position}" aria-pressed="${response.value === o}" ${response.checked || gTried(response,o) ? "disabled" : ""}><span class="k">${position + 1}</span><span class="goption-label"><span${gPractice(group)?gLang(gOptionLabel(q,o)):' lang="es"'}>${esc(gOptionLabel(q,o))}</span>${o === 'Без артикля'?'<span class="sr-only">Ничего не вставлять</span>':''}${grammarChoiceNote(q,o,showChoices)}</span></button>`).join("")}</div>`
      : `<div><label class="sr-only" for="g-answer">Ответ на испанском</label>${group.phraseInput && q.answers[0].split(' ').length>2 ? `<textarea class="ginput gphrase-input" id="g-answer" aria-label="Ответ на испанском" lang="es" autocomplete="off" autocapitalize="none" spellcheck="false" rows="2" placeholder="${esc(grammarInputPlaceholder(q,group))}" ${response.checked ? "disabled" : ""}>${esc(response.value)}</textarea>` : `<input class="ginput" id="g-answer" enterkeyhint="done" autocorrect="off" aria-label="Ответ на испанском" lang="es" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${esc(grammarInputPlaceholder(q,group))}" value="${esc(response.value)}" ${response.checked ? "disabled" : ""}>`}${response.checked ? "" : gCharsPanel(q)}${gNoArticleControl(group,response)}</div>`;
    const source = q.sourceParts ? `<div class="gsource" lang="es"><span class="kicker">${esc(q.sourceLabel || 'Исходная фраза')}</span><p>${esc(q.sourceParts[0])}<strong>${esc(q.sourceParts[1])}</strong>${esc(q.sourceParts[2])}</p></div>` : "";
    const clues = q.clues ? `<div class="gclues" aria-label="Слова для ответа">${q.clues.map(([es,ru])=>`<span><b lang="es">${esc(es)}</b><small>${esc(ru)}</small></span>`).join("")}</div>` : "";
    const inline = group.inlineAnswer && !q.comicScene && mode==='input' && !q.options && q.prompt.includes("___") && !(group.phraseInput && q.answers[0].split(' ').length>2);
    const inlinePlaceholder = grammarInputPlaceholder(q, group);
    const inlineInput = inline ? `<span class="ggap-control"><label class="sr-only" for="g-answer">Ответ на испанском</label><input class="ginput ggap-input ginline-input" id="g-answer" enterkeyhint="done" autocorrect="off" aria-label="Ответ на испанском" lang="es" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${esc(inlinePlaceholder.length <= 16 ? inlinePlaceholder : '…')}" value="${esc(response.value)}" ${response.checked ? "disabled" : ""}></span>` : "";
    const [inlineBefore, ...inlineRest] = inline ? q.prompt.split("___") : ["", ""];
    const practice = gPractice(group) ? gPracticeSentence(q,response,group,mode,options) : null;
    const sentence = practice!==null ? practice : mode==='gaps' ? options : q.gapParts ? gGapSentence(q,response,group) : inline ? `<div class="gfill-sentence"><p class="ggap-line" lang="es">${gStickMark(esc(inlineBefore)+inlineInput)}${esc(inlineRest.join("___"))}</p>${response.checked ? "" : gCharsPanel(q)}${gNoArticleControl(group,response)}</div>` : `${(q.context || group.inlineAnswer || q.interaction === 'gap-choice') && !q.comicScene ? `<p class="gquestion-sentence" lang="es">${gBlank(q.prompt)}</p>` : ""}${options}`;
    const refTable = group.referenceTable ? gReferenceTable(group.referenceTable, q.tableGroup || null) : "";
    const pilotRef = gIsUnit48Pilot(unit) && group.id === '48.1' && q.tableGroup && group.referenceTable;
    const question = `${who}${pilotRef?g48ActiveReference(group.referenceTable,q.tableGroup):refTable}${gQuotes(q,response)}${source}${pilotRef?'':clues}${gRatings(q.ratings)}${gFacts(q.facts)}${gClock(q.clock)}${gDistance(q.distance, gUnit()?.number === 12)}${q.translation ? `<p class="gquestion-translation">${esc(q.translation)}</p>` : ""}${['build','gaps'].includes(mode) || q.comicScene ? '' : gAnswerHint(q)}${sentence}`;
    content = group.family ? `<div class="gfamily-work"><details class="gplay-family" ${G.treeOpen === false ? "" : "open"}><summary>Семейное дерево</summary>${grammarFamily({...group.family, activeName:block?.person})}</details><div class="ganswer-area">${question}${group.vocabulary ? `<details class="gvocab"><summary>Слова родства</summary>${grammarTable(group.vocabulary)}</details>` : ""}</div></div>`
      : `<div class="gquestion-work ${q.image || q.comicScene ? "has-image" : ""}${q.comicScene ? " has-comic" : ""}${pilotRef?' g48-question-work':''}">${q.comicScene ? gComic(q.comicScene,q.prompt,q.comicAlt || q.context) : gPicture(q)}<div class="ganswer-area">${q.comicScene || q.comicVerb ? gComicVerbs(group) : ""}${question}${group.vocabulary ? `<details class="gvocab"><summary>Слова для упражнения</summary>${grammarTable(group.vocabulary)}</details>` : ""}</div>${pilotRef?`<aside class="g48-reference"><details class="g48-ref"${window.innerWidth>=740?' open':''}><summary>Полная таблица</summary>${refTable}</details>${clues}</aside>`:''}</div>`;
  }
  const progressAt = failure ? Math.max(0,G.steps.findIndex(s=>s.type==='question' && s.group===group.id && s.qi===step.qi)) : G.at;
  const checked = response?.checked;
  const failed=step.type==='question'&&attempt?.status==='failed';
  const question=step.type==='question'?group.questions[step.qi]:null;
  const practice=question && gPractice(group);
  const recordedPhrase = checked && unit.recordedQuestions?.[group?.id]?.[step.qi];
  const feedback=checked ? `<div class="fb" tabindex="0" role="region" aria-label="Разбор ответа"><div class="gfeedback-head"><h3 role="status">${esc(practice?gPracticeTitle(response):grammarFeedbackTitle(response))}</h3><button class="btn ghost sm" data-gfeedback-toggle aria-expanded="${!response.feedbackHidden}" aria-controls="g-feedback-details" aria-label="${response.feedbackHidden?'Показать разбор ответа':'Свернуть разбор ответа'}">${response.feedbackHidden?'Показать':'Свернуть ×'}</button></div><div id="g-feedback-details" ${response.feedbackHidden?'hidden':''}>${recordedPhrase ? `<button class="btn ghost sm" data-say="${esc(recordedPhrase)}">▶ Послушать правильную фразу</button>` : ""}${practice?gPracticeFeedback(question,response,group):response.good?`${grammarAccentHint(response)}<span class="ex">${esc(grammarFeedbackExplanation(question,response))}</span>`:gMistakeAnalysis(question,response,group)}</div></div>` : response?.first ? gTryNote(group,question,response) : "";
    const isContextTitle = step.type==="question" && !group.questions[step.qi].comicScene && !!group.questions[step.qi].context;
    const bodyContent = `${step.type==="question"?`<span class="kicker">${esc(kicker)}</span>${practice?gThread(group,step.qi,response,attempt):''}<h2 id="g-title"${isContextTitle?' class="gquestion-context"':''} tabindex="-1">${esc(title)}</h2>${practice?gTaskLine(question,response):''}`:""}${content}${failed ? gFailureAnalysis(attempt,unit,group) : ""}`;
    return `<div class="player gplayer${step.type==='summary' && (unit.summary.topicMap || unit.summary.cheatSheet)?' gplayer-topic-map':''}" data-gunit="${unit.number}"${gDesignAttrs(unit)}><div class="ptop"><div class="wrap"><button class="x" data-gexit aria-label="Выйти из урока">×</button>${gDesignHeader(unit)}<div class="bar" role="progressbar" aria-label="Прогресс урока" aria-valuemin="0" aria-valuemax="${G.steps.length}" aria-valuenow="${G.at}"><i style="width:${Math.round(G.at / G.steps.length * 100)}%"></i></div>${attempt ? gHearts(attempt, group) : ''}</div>${gContext(unit,step,step.type!=="question")}</div>
    <div class="pbody"${gDesignBodyAttrs(unit)}><div class="wrap">${gDesignFrame(unit,step,bodyContent)}</div></div>
    <div class="pfoot ${practice ? checked || response.first ? gPracticeTone(response) : "" : checked ? response.status==='almost'?'almost':response.good ? "good" : "bad" : ""}"><div class="wrap">${feedback}<div class="gplayer-actions">${failed ? '<button class="btn ghost" data-gexit>К разделам</button><button class="btn ghost" data-greview-theory>Повторить правило</button><button class="btn" data-grepeat-exercise>Попробовать заново</button>' : `${step.type==='question' && !checked ? '<button class="btn ghost ghide-keyboard" data-ghide-keyboard>Скрыть клавиатуру ↓</button>' : ''}<button class="btn ghost" data-gback${G.at ? "" : ' aria-label="Назад к разделам урока"'}>← Назад</button>${step.type === "question" && !checked ? gQuestionMode(group.questions[step.qi],response)==='choice' ? '<span class="muted gpick-hint">Нажми на вариант ответа</span>' : `<button class="btn" data-gcheck ${gReady(question,response) ? "" : "disabled"}>Проверить</button>` : `<button class="btn" data-gnext>${step.correction && checked && !response.good ? "Попробовать ещё раз" : G.at===G.steps.length-1 && step.type==='question' && gNextRoute(unit,G.route)==='summary' ? "Что запомнить →" : G.at === G.steps.length - 1 ? "Завершить" : step.type === "intro" ? "Начать" : "Далее →"}</button>`}`}</div></div></div></div>`;
}
