// Run with: node --test tests/site_grammar.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {loadSiteTemplate} = require('../tools/site_template.cjs');
const template = loadSiteTemplate();
const script = template.match(/<script>([\s\S]*?)<\/script>/)[1].replace('/*__GRAMMAR_PLAYER__*/', fs.readFileSync('espanol/grammar_player.js','utf8'));
const unit = JSON.parse(fs.readFileSync('content/grammar/001_genero.json','utf8'));
const unit2 = JSON.parse(fs.readFileSync('content/grammar/002_objetos_animales.json','utf8'));
const unit3 = JSON.parse(fs.readFileSync('content/grammar/003_singular_plural.json','utf8'));
const unit17 = JSON.parse(fs.readFileSync('content/grammar/017_superlativo.json','utf8'));
const unit15 = JSON.parse(fs.readFileSync('content/grammar/015_comparativos.json','utf8'));
const unit16 = JSON.parse(fs.readFileSync('content/grammar/016_igualdad.json','utf8'));
function context(grammar = [unit], storage = new Map(), handlers = {}) {
  const noop = () => {};
  const ctx = vm.createContext({console, setTimeout:noop, clearTimeout:noop, addEventListener:noop,
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    window:{addEventListener:noop}, document:{documentElement:{classList:{toggle:noop}},addEventListener:(type,callback)=>{handlers[type]=callback;},getElementById:()=>null,querySelector:()=>({focus:noop})},
    matchMedia:()=>({matches:false,addEventListener:noop}),
    navigator:{}, speechSynthesis:{getVoices:()=>[],addEventListener:noop},
  });
  const data = {lessons:[],units:[],intervals:[1],grammar};
  // Execute the production script, excluding only the initial DOM render.
  vm.runInContext(script.replace('/*__DATA__*/{}',JSON.stringify(data)).replace(/render\(\);\s*$/, ''),ctx);
  return (code) => vm.runInContext(code,ctx);
}
function unlockUntil(run, route) {
 run(`(() => { const u=COURSE.grammar[0]; for(const r of gRoutes(u).slice(0,gRoutes(u).indexOf(${JSON.stringify(route)}))) { const g=r.startsWith('section:')?u.sections[+r.split(':')[1]].check:u.exercises.find(g=>r==='exercise:'+g.id); if(g)P.grammar[grammarKey(u,g)]={correct:0,total:g.questions.length}; else P.grammarRead[u.id+'/'+r]=true; } })()`);
}


test('each grammar exercise and mini-check runs in soft mode without lives or hearts',()=>{
  for(const size of [1,2,3,15,16,40]){
    const g={id:'t',title:size===2?'Мини-проверка':'Упражнение',questions:Array.from({length:size},()=>({prompt:'',answers:['correct']}))};
    const run=context([unit]);
    assert.equal(run('gHasLives('+JSON.stringify(g)+')'),false);
    assert.equal(run('gOutOfLives('+JSON.stringify(g)+',10)'),false);
    assert.equal(run('gHearts(null,'+JSON.stringify(g)+')'),'');
  }
});
test('incorrect answers immediately explain solutions; student finishes exercise and gets breakdown with voluntary retry',()=>{
  const run=context([unit3]);unlockUntil(run,'exercise:3.2');
  run('gStart(COURSE.grammar[0].id,"exercise:3.2");gMove(1);');
  const count=run('gUnit().exercises[1].questions.length');
  for(let i=0;i<count;i++){
    run('gResponse(G.steps[G.at]).value="wrong";gCheck();');
    const html=run('gPlayerView()');
    assert.ok(html.includes('Верный ответ:'),'every mistake must reveal the answer');
    assert.ok(!html.includes('Осталось попыток:'),'hearts/lives counter must not be shown');
    assert.ok(!html.includes('Жизни закончились'),'no life-loss message');
    assert.ok(html.includes('data-gnext'),'student can always move forward');
    run('gMove(1)');
  }
  assert.equal(run('G.ended'),true);
  assert.equal(run('gAttempt(gUnit(),gUnit().exercises[1]).status'),'passed');
  const endHtml=run('gPlayerView()');
  assert.ok(endHtml.includes('Верно: <b>0 из '+count+'</b>'));
  assert.ok(endHtml.includes('Ошибок: <b>'+count+'</b>'));
  assert.ok(endHtml.includes('Разбор ошибок'));
  assert.ok(endHtml.includes('data-gretry-mistakes'));
  assert.ok(endHtml.includes('data-gstart='));
});
test('every incorrect field is identified using the nearest of all accepted solutions',()=>{
  const run=context([unit]);
  const guided={
    prompt:'Le ___ ___',answers:['Le la doy','Le lo doy'],
    guidedGaps:{parts:['Le ',' ',''],choices:[['la','lo','me'],['doy','das']]}
  };
  const bad=run('gGapMistakes('+JSON.stringify(guided)+',{value:"Le la das",slotValues:["la","das"],checked:true,good:false})');
  assert.deepEqual(JSON.parse(JSON.stringify(bad.wrong)),[false,true]);
  const html=run('gGuidedContents('+JSON.stringify(guided)+',{value:"Le la das",slotValues:["la","das"],checked:true,good:false})');
  assert.ok(html.includes('is-incorrect'));
  assert.ok(html.includes('Пропуск 2, неверно'));
  assert.ok(!html.includes('Верный ответ:'));
  const typed={prompt:'___ ___',answers:['la niña','una niña'],gapParts:['','',''],gapWordCounts:[1,1]};
  const t=run('gGapMistakes('+JSON.stringify(typed)+',{value:"una niño",gapValues:["una","niño"],checked:true,good:false})');
  assert.deepEqual(JSON.parse(JSON.stringify(t.wrong)),[false,true]);
  const typedHtml=run('gGapSentence('+JSON.stringify(typed)+',{value:"una niño",gapValues:["una","niño"],checked:true,good:false})');
  assert.equal((typedHtml.match(/aria-invalid="true"/g)||[]).length,1);
});
test('voluntary mistake practice runs only on missed questions without blocking',()=>{
 const run=context([unit]);unlockUntil(run,'exercise:1.1');
 run('gStart(COURSE.grammar[0].id,"exercise:1.1");gMove(1);');
 for(let i=0;i<10;i++){
   run('gResponse(G.steps[G.at]).value='+ (i===0?'"wrong"':'gUnit().exercises[0].questions[G.steps[G.at].qi].answers[0]') +';gCheck();gMove(1);');
 }
 assert.equal(run('G.ended'),true);
 assert.equal(run('gAttempt(gUnit(),gUnit().exercises[0]).status'),'passed');
 assert.ok(run('gPlayerView()').includes('data-gretry-mistakes'));
 run('gRetry();');
 assert.equal(run('G.ended'),false);
 assert.equal(run('G.steps.length'),1);
 assert.equal(run('G.steps[G.at].correction'),true);
 run('gResponse(G.steps[G.at]).value=gUnit().exercises[0].questions[0].answers[0];gCheck();gMove(1);');
 assert.equal(run('G.ended'),true);
 assert.ok(run('gPlayerView()').includes('Работа над ошибками завершена'));
});

test('PR #34: units 1, 7, 15, 38 and 45 retain question-specific explanations across mistakes and summary',()=>{
  const cases=[
    ['001_genero.json','exercise:1.2'],
    ['007_un_perro_el_perro.json','exercise:7.3'],
    ['015_comparativos.json','exercise:15.2'],
    ['038_lo_la_le.json','exercise:38.1b'],
    ['045_tengo_tienes_tiene.json','exercise:45.2']
  ];
  for(const [file,route] of cases){
    const u=JSON.parse(fs.readFileSync('content/grammar/'+file,'utf8'));
    const run=context([u]);
    unlockUntil(run,route);
    run('gStart(COURSE.grammar[0].id,'+JSON.stringify(route)+');gMove(1);');
    for(let i=1;i<=3;i++){
      run('gResponse(G.steps[G.at]).value="incorrecto";gCheck();');
      const html=run('gPlayerView()');
      assert.ok(html.includes('Верный ответ:'),file+' mistake '+i);
      const question=run('gGroups(gUnit()).find(g=>g.id===G.steps[G.at].group).questions[G.steps[G.at].qi]');
      assert.ok(html.includes('Почему:'),file+' explanation on mistake '+i);
      assert.ok(question.answers.every(a=>html.includes(a.replaceAll('&','&amp;').replaceAll('<','&lt;'))),file+' accepted alternatives');
      if(i===3) assert.ok(html.includes(question.explain.replaceAll('&','&amp;').replaceAll('<','&lt;')),file+' explanation');
      run('gMove(1)');
    }
  }
});

test('PR #34: accepted alternatives in actual multi-blank tasks do not produce false error highlights',()=>{
  const u38=JSON.parse(fs.readFileSync('content/grammar/038_lo_la_le.json','utf8'));
  const u45=JSON.parse(fs.readFileSync('content/grammar/045_tengo_tienes_tiene.json','utf8'));
  const run=context([u38,u45]);
  const q38=u38.exercises.flatMap(g=>g.questions).find(q=>q.sourceRef==='38.1.5');
  const a38=q38.answers[0].split(' ');
  const r38=run('gGapMistakes('+JSON.stringify(q38)+','+JSON.stringify({value:'le se lo se la',gapValues:['le','se','lo','se','la'],checked:true,good:false})+')');
  assert.deepEqual(JSON.parse(JSON.stringify(r38.wrong)),[false,false,true,false,false]);
  const q45=u45.exercises.flatMap(g=>g.questions).find(q=>q.sourceRef==='45.1.1');
  const r45=run('gGapMistakes('+JSON.stringify(q45)+','+JSON.stringify({value:'tiene tiene tengo',gapValues:['tiene','tiene','tengo'],checked:true,good:false})+')');
  assert.deepEqual(JSON.parse(JSON.stringify(r45.wrong)),[false,true,false]);
  assert.ok(a38.length===5);
});

test('PR #34: outdated hardcoded unit counts are absent from both agent instructions',()=>{
  for(const name of ['AGENTS.md','content/grammar/AGENTS.md']){
    const text=fs.readFileSync(name,'utf8');
    assert.doesNotMatch(text,/\\b(?:17|45)\\s+юнит/i,name);
  }
});

test('inline sentence inputs render as one continuous sentence without verbose format instruction',()=>{
  const u=JSON.parse(fs.readFileSync('content/grammar/049_quiero_mido_sueno.json','utf8'));
  const g=u.exercises.find(e=>e.inlineAnswer && e.questions.some(q=>!q.options && !q.gapParts && q.prompt.includes('___')));
  assert.ok(g,'unit 49 should have an inlineAnswer input exercise');
  const qi=g.questions.findIndex(q=>!q.options && !q.gapParts && q.prompt.includes('___'));
  const run=context([u]);
  unlockUntil(run,'exercise:'+g.id);
  run(`gStart(COURSE.grammar[0].id,${JSON.stringify('exercise:'+g.id)});gMove(${qi+1});`);
  const html=run('gPlayerView()');
  assert.ok(!html.includes('ginput-format'),'verbose input format block must not clutter question view');
  assert.ok(!html.includes('Знак ударения обязателен'),'accent boilerplate must not appear in question view');
  assert.match(html,/<p class="ggap-line" lang="es">[^]*<span class="ggap-control">[^]*<input class="ginput ggap-input ginline-input" id="g-answer"[^]*<\/span>[^]*<\/p>/);
});

test('intro slides keep exercise instructions concise without UI boilerplate',()=>{
  const u=JSON.parse(fs.readFileSync('content/grammar/049_quiero_mido_sueno.json','utf8'));
  const run=context([u]);
  const html=run('gIntro(COURSE.grammar[0].exercises[0])');
  assert.ok(html.includes('Поставь глагол с карточки в нужную форму.'));
  assert.ok(!html.includes('Первый вопрос — с вариантами'));
  assert.ok(!html.includes('Где пропусков два'));
  assert.ok(!html.includes('напиши no перед глаголом'));
});

test('navigation state persists in sessionStorage and restores on reload without overriding books',()=>{
  const sStore=new Map();
  const noop=()=>{};
  const ctx=vm.createContext({console,setTimeout:noop,clearTimeout:noop,addEventListener:noop,
    localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},
    sessionStorage:{getItem:k=>sStore.get(k)??null,setItem:(k,v)=>sStore.set(k,v),removeItem:k=>sStore.delete(k)},
    window:{addEventListener:noop},document:{documentElement:{classList:{toggle:noop}},addEventListener:noop,getElementById:()=>null,querySelector:()=>({focus:noop})},
    matchMedia:()=>({matches:false,addEventListener:noop}),
    navigator:{},speechSynthesis:{getVoices:()=>[],addEventListener:noop},
    location:{pathname:'/',search:'',hash:''},
    history:{state:null,replaceState:noop,pushState:noop}
  });
  const u=JSON.parse(fs.readFileSync('content/grammar/001_genero.json','utf8'));
  vm.runInContext(script.replace('/*__DATA__*/{}',JSON.stringify({lessons:[],units:[],intervals:[1],grammar:[u]})).replace(/render\(\);\s*$/, ''),ctx);
  vm.runInContext(`view.tab="grammar"; view.grammar="${u.id}"; G={unit:"${u.id}"}; navSave(navKey()); G=null; view.tab="home"; view.grammar=null; navRestore();`,ctx);
  assert.equal(vm.runInContext('view.tab',ctx),'grammar');
  assert.equal(vm.runInContext('view.grammar',ctx),u.id);
  assert.equal(vm.runInContext('pendingGrammarResume',ctx),u.id);
  // Book tabs stored in sessionStorage must not override hash-based book routing
  sStore.set('espanol_nav_state',JSON.stringify({tab:'book',book:'b1'}));
  vm.runInContext('view.tab="home"; pendingGrammarResume=null; navRestore();',ctx);
  assert.equal(vm.runInContext('view.tab',ctx),'home');
});

test('question context lead renders with subtle gquestion-context class',()=>{
  const u=JSON.parse(fs.readFileSync('content/grammar/049_quiero_mido_sueno.json','utf8'));
  const g=u.exercises.find(e=>e.questions.some(q=>q.context && !q.comicScene));
  assert.ok(g,'unit 49 should have a question with context');
  const qi=g.questions.findIndex(q=>q.context && !q.comicScene);
  const run=context([u]);
  unlockUntil(run,'exercise:'+g.id);
  run(`gStart(COURSE.grammar[0].id,${JSON.stringify('exercise:'+g.id)});gMove(${qi+1});`);
  const html=run('gPlayerView()');
  assert.match(html,/<h2 id="g-title" class="gquestion-context" tabindex="-1">/);
});

test('grammar reload waits for syncNow before resuming so owner exercise slide is not reset to section 0',async()=>{
  const lStore=new Map(), sStore=new Map();
  const noop=()=>{};
  const appEl={innerHTML:''};
  const ctx=vm.createContext({console,setTimeout:noop,clearTimeout:noop,addEventListener:noop,Promise,
    localStorage:{getItem:k=>lStore.get(k)??null,setItem:(k,v)=>lStore.set(k,v),removeItem:k=>lStore.delete(k)},
    sessionStorage:{getItem:k=>sStore.get(k)??null,setItem:(k,v)=>sStore.set(k,v),removeItem:k=>sStore.delete(k)},
    window:{addEventListener:noop},document:{documentElement:{classList:{toggle:noop}},addEventListener:noop,getElementById:()=>null,querySelector:sel=>sel==='#app'?appEl:({focus:noop,scrollTo:noop,isConnected:false}),querySelectorAll:()=>[],body:{appendChild:noop}},
    matchMedia:()=>({matches:false,addEventListener:noop}),
    navigator:{},speechSynthesis:{getVoices:()=>[],addEventListener:noop},
    location:{hostname:'localhost',pathname:'/',search:'',hash:''},
    history:{state:null,replaceState:noop,pushState:noop}
  });
  const u=JSON.parse(fs.readFileSync('content/grammar/001_genero.json','utf8'));
  vm.runInContext(script.replace('/*__DATA__*/{}',JSON.stringify({lessons:[],units:[],intervals:[1],grammar:[u]})).replace(/render\(\);\s*$/, ''),ctx);
  vm.runInContext(`
    ownerAccess=true;
    gStart("${u.id}","exercise:1.1");
    gMove(2);
    navSave(navKey());
    G=null; ownerAccess=false; token="tok"; sync.done=false;
    let resolveSync;
    syncNow=()=>{ ownerAccess=true; sync.done=true; return Promise.resolve(); };
    navRestore();
    render();
  `,ctx);
  await new Promise(r=>setImmediate(r));
  assert.equal(vm.runInContext('G?.route',ctx),'exercise:1.1');
  assert.equal(vm.runInContext('G?.at',ctx),2);
});





