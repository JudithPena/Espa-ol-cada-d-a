const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root='content/grammar-reference/';
const read=id=>JSON.parse(fs.readFileSync(root+id+'.json','utf8'));
const data=read('catalog'); data.cards=data.cards.map(read);data.verbs=read('verbs');
const ctx={COURSE:{grammarReference:data,grammar:[{id:'u48',number:48,title:'Trabajo, como, vivo'}]},view:{tab:'grammar-reference',reference:null},
  esc:s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),
  canSay:t=>!!t,uiIcon:()=>'<svg></svg>',plural:(n,one,few,many)=>many,sectionCover:(art,card)=>card,
  document:{querySelector:()=>null,querySelectorAll:()=>[]}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('espanol/site_src/js/grammar_reference.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx), page=id=>{ctx.view.reference=id;return ctx.refView();};
const marked=(verb,tense,person)=>[...ctx.refForm(verb,tense,person).parts].filter(p=>p[1]==='special').map(p=>p[0]).join('');

test('every verb has correct parts in every tense',()=>{
  const examples={hablar:['hablo','he hablado','hablé','hablaba','hablaré'],vivir:['vivo','he vivido','viví','vivía','viviré'],ser:['soy','he sido','fui','era','seré'],estar:['estoy','he estado','estuve','estaba','estaré'],ir:['voy','he ido','fui','iba','iré'],tener:['tengo','he tenido','tuve','tenía','tendré'],hacer:['hago','he hecho','hice','hacía','haré'],querer:['quiero','he querido','quise','quería','querré'],decir:['digo','he dicho','dije','decía','diré'],ver:['veo','he visto','vi','veía','veré'],levantarse:['me levanto','me he levantado','me levanté','me levantaba','me levantaré']};
  const tenses=['presente','perfecto','indefinido','imperfecto','futuro'];
  for(const [verb,forms] of Object.entries(examples)) tenses.forEach((t,i)=>assert.equal(ctx.refForm(verb,t,0).es,forms[i]));
  for(const verb of run('refVerbs()')) for(const t of tenses) for(let p=0;p<6;p++){
    const f=ctx.refForm(verb,t,p); if(!f){assert.ok(data.verbs[verb].impersonal&&p!==2);continue;}
    assert.equal(f.parts.map(x=>x[0]).join(''),f.es,verb+' '+t);
  }
});
test('only the letters that changed are highlighted',()=>{
  for(const [verb,tense,person,letters] of [['querer','presente',0,'ie'],['pensar','presente',0,'ie'],['querer','presente',3,''],['poder','presente',1,'ue'],['pedir','presente',0,'i'],['conocer','presente',0,'zc'],['hacer','presente',0,'g'],['tener','indefinido',0,'tuv'],['hacer','indefinido',2,'hiz'],['decir','indefinido',5,'dij'],['leer','indefinido',2,'y'],['ser','presente',0,'soy'],['hacer','perfecto',0,'hecho'],['tener','futuro',0,'tendr'],['hablar','futuro',0,'']])
    assert.equal(marked(verb,tense,person),letters,`${verb} ${tense} ${person}`);
});
test('all pages render, tense names are Spanish only, and links lead to existing pages',()=>{
  const ids=[null,'verbos',...data.cards.map(c=>c.id),...run('refVerbs()').map(v=>'verbo-'+v)], known=new Set(['',...ids]);
  for(const id of ids){
    const html=page(id);
    assert.equal(ctx.view.reference,id);assert.doesNotMatch(html,/undefined|\[object|>null</,id);
    for(const m of html.matchAll(/data-ref-open="([^"]*)"/g)) assert.ok(known.has(m[1]),`${id} → ${m[1]}`);
  }
  const verb=page('verbo-querer');
  for(const name of Object.values(data.tenseNames)) assert.ok(verb.includes(`<h2 lang="es">${name}</h2>`));
  assert.doesNotMatch(verb+page(null),/Настоящее|Что случилось|Как было раньше/);
  assert.match(page('presente'),/data-grammar="u48"/);
  // Старые и неизвестные адреса открывают главную справочника.
  for(const id of ['comparacion','verbo-zzz','verbo-toString','verbo-haber-aux']){page(id);assert.equal(ctx.view.reference,null);}
});
test('search finds a verb by any form or translation and ignores accents',()=>{
  const first=q=>{const r=ctx.refFind(q)[0];return r&&(r.verb||r.card.id);};
  for(const [q,id] of [['quiero','querer'],['oir','oír'],['хотеть','querer'],['busqué','buscar'],['hecho','hacer'],['me levanto','levantarse'],['Pretérito perfecto','perfecto'],['вчера','indefinido'],['артикль','articulos'],['el','articulos'],['una','articulos'],['del','articulos'],['местоимения','pronombres'],['lo','pronombres'],['se','pronombres'],['ему','pronombres'],['предлоги','preposiciones'],['en','preposiciones'],['contigo','preposiciones'],['por','por-o-para'],['будущее','futuro'],['tendré','tener'],['haré','voy-a-o-hare'],['podré','poder']]) assert.equal(first(q),id,q);
  assert.ok(ctx.refFind('haré').slice(0,2).some(x=>x.verb==='hacer'));
  assert.deepEqual([...ctx.refFind('fui')].map(x=>x.verb).sort(),['ir','ser']);
  assert.equal(ctx.refFind('zzz').length,0);assert.equal(ctx.refFind('  ').length,0);
});
test('the article page shows three cases, forms and special cases, and search puts it above verbs',()=>{
  const html=page('articulos');
  for(const text of ['Как выбрать','без артикля','data-say="unas mesas"','Частая ошибка','Особые случаи']) assert.ok(html.includes(text),text);
  assert.equal((html.match(/class="ref-group"/g)||[]).length,6);
  assert.match(page(null),/data-ref-open="articulos"/);
  const nodes={'#ref-results':{},'#ref-sections':{},'#ref-status':{}}, old=ctx.document.querySelector;
  ctx.document.querySelector=s=>nodes[s];run('refQuery="el"');ctx.refFilter();
  const out=nodes['#ref-results'].innerHTML;assert.ok(out.indexOf('ref-rows')>=0&&(out.indexOf('ref-tiles')<0||out.indexOf('ref-rows')<out.indexOf('ref-tiles')));
  run('refQuery="quiero"');ctx.refFilter();assert.ok(nodes['#ref-results'].innerHTML.startsWith('<div class="ref-tiles">'));
  run('refQuery=""');ctx.document.querySelector=old;
});
test('the pronoun page marks only the forms that differ',()=>{
  const html=page('pronombres');
  const special=[...html.matchAll(/<span class="ref-special">([^<]*)<\/span>/g)].map(m=>m[1]);
  assert.deepEqual(special,['lo, la','le','se','los, las','les','se']);
  assert.match(html,/--ref-n:3/);assert.match(html,/<th scope="col">кому\?<\/th>/);
});
test('prepositions mark mí, ti, conmigo, contigo and link to por and para',()=>{
  const html=page('preposiciones');
  assert.deepEqual([...html.matchAll(/<span class="ref-special">([^<]*)<\/span>/g)].map(m=>m[1]),['para mí','conmigo','para ti','contigo']);
  assert.match(html,/data-ref-open="por-o-para"/);
  const pair=page('por-o-para');assert.match(pair,/Gracias por la ayuda/);assert.doesNotMatch(pair,/verbo-/);
});
test('addresses survive reload',()=>{
  ctx.view.reference='verbo-oír';assert.equal(ctx.refHash(),'#grammar-reference/'+encodeURIComponent('verbo-oír'));
  ctx.location={hash:ctx.refHash()};ctx.view.reference=null;assert.equal(ctx.refSync(),true);assert.equal(ctx.view.reference,'verbo-oír');
});
