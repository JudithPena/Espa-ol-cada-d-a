const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root='content/grammar-reference/';
const read=id=>JSON.parse(fs.readFileSync(root+id+'.json','utf8'));
const data=read('catalog'); data.cards=data.cards.map(read);data.verbs=read('verbs');
const ctx={COURSE:{grammarReference:data,grammar:[]},view:{tab:'grammar-reference',reference:'comparacion'},
  esc:s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),
  audioId:()=>null,canSay:()=>false,document:{addEventListener(){},querySelector(){return null;}},localStorage:{getItem:()=>null,setItem(){}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('espanol/site_src/js/grammar_reference.js','utf8'),ctx);
test('six-person four-tense paradigms use correct forms and never invent personal haber',()=>{
  const examples={hablar:['hablo','he hablado','hablé','hablaba'],comer:['como','he comido','comí','comía'],vivir:['vivo','he vivido','viví','vivía'],ser:['soy','he sido','fui','era'],estar:['estoy','he estado','estuve','estaba'],ir:['voy','he ido','fui','iba'],tener:['tengo','he tenido','tuve','tenía'],hacer:['hago','he hecho','hice','hacía'],poder:['puedo','he podido','pude','podía'],querer:['quiero','he querido','quise','quería'],decir:['digo','he dicho','dije','decía'],venir:['vengo','he venido','vine','venía'],saber:['sé','he sabido','supe','sabía'],conocer:['conozco','he conocido','conocí','conocía'],poner:['pongo','he puesto','puse','ponía'],ver:['veo','he visto','vi','veía'],dar:['doy','he dado','di','daba'],haber:['hay','ha habido','hubo','había']};
  const t=['presente','perfecto','indefinido','imperfecto'];
  for(const [verb,forms] of Object.entries(examples)) for(let i=0;i<t.length;i++){
    assert.equal(ctx.refForm(verb,t[i],0,true).es,forms[i],verb+' '+t[i]);
    for(let p=0;p<6;p++){const f=ctx.refForm(verb,t[i],p,true);assert.ok(f.es);assert.equal(f.parts.map(x=>x[0]).join(''),f.es);}
  }
  assert.equal(ctx.refForm('haber','indefinido',0),null);
  assert.equal(ctx.refForm('haber','indefinido',2).es,'hubo');
  assert.equal(ctx.refForm('levantarse','perfecto',3).es,'nos hemos levantado');
  assert.equal(ctx.refForm('levantarse','imperfecto',5).es,'se levantaban');
  assert.equal(ctx.refForm('ser','imperfecto',3).es,'éramos');
  assert.equal(ctx.refForm('ir','indefinido',5).es,'fueron');
  assert.equal(ctx.refForm('querer','presente',4).es,'queréis');
});
test('search ignores diacritics, comparison supports changing person, and all maps render tables',()=>{
  assert.ok(vm.runInContext(`refMatches('oír слышать','oir')`,ctx));assert.ok(vm.runInContext(`refMatches('tener иметь','иметь')`,ctx));
  for(const card of data.cards){ctx.view.reference=card.id;const html=ctx.refView();assert.match(html,/class="ref-table"/);assert.match(html,/data-ref-print/);assert.match(html,/data-ref-full/);}
  ctx.view.reference='comparacion';ctx.refChangePerson(5);assert.match(ctx.refView(),/fueron/);
  assert.match(ctx.refView(),/data-ref-map="comparacion"/);assert.equal(ctx.refHash(),'#grammar-reference/comparacion');
  ctx.location={hash:'#grammar-reference/perfecto'};assert.equal(ctx.refSync(),true);assert.equal(ctx.view.reference,'perfecto');
});
