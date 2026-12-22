const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { loadSiteTemplate } = require('../tools/site_template.cjs');
const source = loadSiteTemplate();
// Общие помощники сайта, которых нет в вырезанном куске: иконка и склонение.
const stubs = 'var uiIcon = name => `<svg data-icon="${name}"></svg>`; if (typeof plural === "undefined") var plural = (n, one, few, many) => n === 1 ? one : n < 5 ? few : many;';
const readerSource = stubs + source.slice(source.indexOf('const studyWordPattern'), source.indexOf('function courseView()'));
const ctx = { esc: s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]) };
vm.createContext(ctx); vm.runInContext(readerSource, ctx);
test('video captions keep a phrase in one button and distinguish later occurrences', () => {
  const html = ctx.studyCaption({
    es: '¿Está claro? «Está claro».',
    spans: [['Está claro'], ['Está claro']],
  });
  const glue = /<\/?span[^>]*>/g;
  assert.match(html, /<span class="study-video-glue">¿<button[^>]+>Está claro<\/button>\?<\/span> <span/);
  assert.match(html.replace(glue, ""), /^¿<button[^>]+data-study-word="0">Está claro<\/button>\? «<button[^>]+data-study-word="1">Está claro<\/button>»\.$/);
  const legacy = ctx.studyCaption({es: '¿Está claro?'});
  assert.match(legacy.replace(glue, ""), /data-study-word="está">Está<\/button> <button[^>]+data-study-word="claro">claro<\/button>\?$/);
});
test('all whole-word occurrences and multiple marks are highlighted', () => {
  assert.equal(ctx.bookText('gato, gato y gatos; corazón.', ['gato','corazón']), '<strong>gato</strong>, <strong>gato</strong> y gatos; <strong>corazón</strong>.');
  assert.equal(ctx.bookText('vacaciones¹ y casas2', ['vacaciones', 'casas']), '<strong>vacaciones</strong>¹ y casas2');
});
test('overlaps choose the longest at a given position and remain unnested', () => {
  assert.equal(ctx.bookText('se dio cuenta de algo', ['se dio', 'se dio cuenta de', 'cuenta']), '<strong>se dio cuenta de</strong> algo');
});
test('markup in original, marks and structured notes is escaped', () => {
  assert.equal(ctx.bookText('<b>gato</b>', ['gato']), '&lt;b&gt;<strong>gato</strong>&lt;/b&gt;');
  assert.equal(ctx.bookNote({term:'<img>', explanation:'& unsafe'}), '<span><strong lang="es">&lt;img&gt;</strong> <span>&amp; unsafe</span></span>');
  assert.equal(ctx.bookNote('<b>legacy</b>'), '&lt;b&gt;legacy&lt;/b&gt;');
});
test('structured notes and legacy marks coexist', () => {
  assert.deepEqual(Array.from(ctx.bookMarks({marks:{es:['gato']}, notes:['legacy', {es:['perro'], ru:['собака']}]}, 'es')), ['gato','perro']);
});
test('chapter vocabulary marks all appear in the rendered source and translation', () => {
  const book = JSON.parse(fs.readFileSync('content/books/harry-potter-piedra/chapters/001.json', 'utf8'));
  assert.equal(book.blocks.length, 32);
  for (const block of book.blocks) for (const lang of ['es', 'ru']) {
    const html = ctx.bookText(block[lang], ctx.bookMarks(block, lang));
    for (const note of block.notes) if (typeof note !== 'string') {
      for (const mark of note[lang]) assert.ok(html.includes(`<strong>${ctx.esc(mark)}</strong>`), `${block.es.slice(0,60)} ${lang}: ${mark}`);
    }
  }
});
test('pronoun entries render separately and escape all untrusted fields', () => {
  const html = ctx.bookPronouns([{es: '<se>', translation: '<перевод>', base: '<base>', explanation: '<script>'},
                                {es: 'lo', translation: 'его', explanation: 'прямое дополнение'}]);
  assert.equal((html.match(/class="book-pronoun-item"/g) || []).length, 2);
  for (const unsafe of ['<se>', '<перевод>', '<base>', '<script>']) assert.ok(!html.includes(unsafe));
  assert.match(html, /<strong lang="es">&lt;se&gt;<\/strong>/);
});
test('legacy string pronoun explanations remain safely readable', () => {
  assert.equal(ctx.bookPronouns('lo — <слово>'), '<p>lo — &lt;слово&gt;</p>');
  assert.equal(ctx.bookPronouns(null), '');
});


test('each book block has its own closed pronoun disclosure without an exclusive group', () => {
  const book = JSON.parse(fs.readFileSync('content/books/harry-potter-piedra/chapters/001.json', 'utf8'));
  ctx.COURSE = {books: [{id: 'hp', title: 'Harry', chapters: [book]}]}; ctx.view = {book: 'hp', bookChapter: book.id};
  const html = ctx.bookView();
  const tags = html.match(/<details class="book-pronouns"[^>]*>/g) || [];
  assert.equal(tags.length, book.blocks.length);
  for (const tag of tags) { assert.doesNotMatch(tag, /\b(?:name|open)\s*(?:=|>|\s)/); }
});

test('catalog groups books by level and chapters by book, including empty levels', () => {
  const catalogSource = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText('));
  const chapters = [{id:'1', number:1, title:'Первый'}, {id:'2', number:2, title:'Второй'}];
  const cat = {esc:ctx.esc, plural: (n,one,few,many) => n === 1 ? one : n < 5 ? few : many,
    view:{bookLevel:'B2', book:'first'}, COURSE:{books:[
      {id:'first',title:'Книга',author:'Автор',level:'B2',vocabulary_min_level:'B1',chapters},
      {id:'second',title:'Другая',author:'Автор',level:'B2',vocabulary_min_level:'B2',chapters:[]},
      {id:'third',title:'Лёгкая',author:'Автор',level:'A1',vocabulary_min_level:'A1',chapters:[]} ]}};
  vm.createContext(cat); vm.runInContext(catalogSource, cat);
  // Пустые уровни не показываются, старая ссылка на пустой уровень открывает ближайший непустой.
  assert.deepEqual([...cat.booksView().matchAll(/data-book-level="(\w+)"/g)].map(m => m[1]), ['A1', 'B2']);
  assert.equal((cat.booksView().match(/data-book-id=/g) || []).length, 2);
  assert.equal((cat.bookChaptersView().match(/data-book-chapter=/g) || []).length, 2);
  cat.view.bookLevel='A1'; assert.equal((cat.booksView().match(/data-book-id=/g) || []).length, 1);
  cat.view.bookLevel='C2'; assert.match(cat.booksView(), /data-book-level="\w+" aria-pressed="true"/);
  cat.location = {hash:'#books/B2/first/2'}; assert.equal(cat.bookSync(), true);
  assert.equal(cat.view.tab, 'book'); assert.equal(cat.view.bookChapter, '2');
  cat.location.hash = '#books/B2/first/draft'; cat.bookSync();
  assert.equal(cat.view.tab, 'book-chapters');
});

test('published book vocabulary renders every selected form', () => {
  for (const folder of fs.readdirSync('content/books', {withFileTypes:true}).filter(x => x.isDirectory())) {
    const dir = `content/books/${folder.name}/chapters`;
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
      const chapter = JSON.parse(fs.readFileSync(`${dir}/${file}`, 'utf8'));
      if (chapter.status !== 'published') continue;
      for (const block of chapter.blocks) for (const lang of ['es','ru']) {
        const html = ctx.bookText(block[lang], ctx.bookMarks(block, lang));
        for (const note of block.notes) if (typeof note !== 'string') for (const mark of note[lang])
          assert.ok(html.includes(`<strong>${ctx.esc(mark)}</strong>`), `${folder.name}/${file}: ${block.es.slice(0,60)} ${lang}: ${mark}`);
      }
    }
  }
});

test('book exercises render escaped questions and selectable options', () => {
  const html = ctx.bookExercises({exercises:[{
    id:'test', instruction:'<instruction>', passage:'<pasaje>\nOtro párrafo.',
    images:[{src:'data:image/webp;base64,AA==',alt:'<plano>'}],
    questions:[{prompt:'¿<qué>?', options:['<uno>','dos'],answer:0}],
  }]});
  assert.match(html, /&lt;instruction&gt;/); assert.match(html, /&lt;uno&gt;/);
  assert.match(html, /&lt;pasaje&gt;\nOtro párrafo\./);
  assert.match(html, /<img src="data:image\/webp;base64,AA==" alt="&lt;plano&gt;"/);
  assert.doesNotMatch(html, /<instruction>|<uno>|<pasaje>|<plano>/);
  assert.equal((html.match(/data-book-choice=/g) || []).length, 2);
  assert.equal(ctx.bookExercises({}), '');
});

test('precise book highlights keep independent neighbours and variable arguments separate', () => {
  const render = (es, notes) => ctx.bookText(es, ctx.bookMarks({notes}, 'es'));
  assert.equal(render('fabricaba taladros con un bigote inmenso', [
    {term:'fabricar',es:['fabricaba']},{term:'el taladro',es:['taladros']},
    {term:'el bigote',es:['bigote']},{term:'inmenso',es:['inmenso']}
  ]), '<strong>fabricaba</strong> <strong>taladros</strong> con un <strong>bigote</strong> <strong>inmenso</strong>');
  assert.equal(render('se dio cuenta de su error', [{term:'darse cuenta de (algo)',es:['se dio cuenta de']}]),
    '<strong>se dio cuenta de</strong> su error');
  assert.equal(render('no estaban para tales tonterías', [{term:'no estar para (algo)',es:['no estaban para']}]),
    '<strong>no estaban para</strong> tales tonterías');
  assert.equal(render('volvió a gritar. Al llegar a casa', [{term:'volver a (infinitivo)',es:['volvió a']},{term:'al + infinitivo',es:['Al llegar']}]),
    '<strong>volvió a</strong> gritar. <strong>Al llegar</strong> a casa');
  assert.equal(render('taladros y taladros; taladrosos', [{term:'el taladro',es:['taladros']}]),
    '<strong>taladros</strong> y <strong>taladros</strong>; taladrosos');
  assert.equal(render('apartó los taladros de su mente', [{term:'apartar (algo) de la mente',es:['apartó','de su mente']}]),
    '<strong>apartó</strong> los taladros <strong>de su mente</strong>');
});

test('all published book annotations exist without duplicates or overlapping spans', () => {
  const chapters = fs.readdirSync('content/books', {withFileTypes:true}).filter(x=>x.isDirectory()).flatMap(folder=>{
    const dir = `content/books/${folder.name}/chapters`;
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter(x=>x.endsWith('.json')).map(file=>JSON.parse(fs.readFileSync(`${dir}/${file}`,'utf8'))).filter(c=>c.status==='published') : [];
  });
  const word = c => c != null && /[\p{L}\p{M}\p{Nd}_]/u.test(c);
  for (const chapter of chapters) for (const block of chapter.blocks) for (const lang of ['es','ru']) {
    assert.deepEqual(block.marks?.[lang] || [], [], 'Vocabulary must belong to a lexical note');
    const spans = [];
    for (const [unit, note] of block.notes.entries()) {
      if (typeof note === 'string') continue;
      assert.equal(new Set(note[lang]).size, note[lang].length, `${block.es.slice(0,60)}: duplicate annotation`);
      for (const mark of note[lang]) {
        let found = false, occurrence = 0;
        const selected = note.occurrences?.[lang]?.[mark];
        const seen = [];
        for (let at = block[lang].indexOf(mark); at !== -1; at = block[lang].indexOf(mark,at+1)) {
          const end = at+mark.length;
          if (word(mark[0]) && at && word(block[lang][at-1]) || word(mark.at(-1)) && word(block[lang][end])) continue;
          const index = occurrence++;
          if (selected && !selected.includes(index)) continue;
          seen.push(index);
          found = true; spans.push({at,end,unit,mark});
        }
        if (selected) assert.deepEqual([...new Set(selected)].sort((a,b)=>a-b),seen, `${block.es.slice(0,60)}: invalid occurrence selection`);
        assert.ok(found, `${block.es.slice(0,60)}: ${lang} missing ${note.term}: ${mark}`);
      }
    }
    spans.sort((a,b)=>a.at-b.at || b.end-a.end);
    for (let i=1;i<spans.length;i++) assert.ok(spans[i].at >= spans[i-1].end,
      `${block.es.slice(0,60)}: ${lang} conflicting notes ${JSON.stringify(spans.slice(i-1,i+1))}`);
  }
});

test('Harry vocabulary retains reviewed minimal boundaries for the actual reading', () => {
  const {blocks} = JSON.parse(fs.readFileSync('content/books/harry-potter-piedra/chapters/001.json','utf8'));
  const first = blocks[0], note = term => first.notes.find(n=>n.term===term);
  assert.deepEqual(note('no estar para (algo)').es,['no estaban para']);
  assert.deepEqual(note('estar orgulloso de (algo / alguien)').es,['estaban orgullosos de']);
  assert.deepEqual(note('el doble de').es,['el doble de']);
  const html = ctx.bookText(first.es,ctx.bookMarks(first,'es'));
  assert.match(html, /<strong>fabricaba<\/strong> <strong>taladros<\/strong>/);
  assert.match(html, /<strong>bigote<\/strong> <strong>inmenso<\/strong>/);
  assert.match(html, /<strong>no estaban para<\/strong> tales tonterías/);
  assert.doesNotMatch(html, /<strong>[^<]*tales tonterías/);
});

test('Lola doler and dormir highlight only the studied verb forms', () => {
  for (const file of ['001','004','013']) {
    const {blocks} = JSON.parse(fs.readFileSync(`content/books/lola-lago-nota-falsa/chapters/${file}.json`,'utf8'));
    for (const block of blocks) for (const note of block.notes.filter(n=>n.term==='doler')) {
      assert.deepEqual(note.es,['duele']);
      assert.deepEqual(note.ru,['болит']);
      const html = ctx.bookText(block.es,ctx.bookMarks(block,'es'));
      assert.match(html, /<strong>duele<\/strong>/);
      assert.doesNotMatch(html, /<strong>[^<]*duele[^<]*muela<\/strong>/);
    }
  }
  const {blocks} = JSON.parse(fs.readFileSync('content/books/lola-lago-nota-falsa/chapters/001.json','utf8'));
  assert.deepEqual(blocks[0].notes.find(n=>n.term==='dormir').es,['ha dormido']);
  const html = ctx.bookText(blocks[0].es,ctx.bookMarks(blocks[0],'es'));
  assert.match(html, /Le <strong>duele<\/strong> una muela/);
  assert.match(html, /<strong>ha dormido<\/strong> muy mal/);
});

test('a separated preposition belongs only to the selected occurrence', () => {
  const block = {es:'Hablan en casa. Confían el uno en el otro.', notes:[
    {term:'confiar en (alguien)',es:['Confían','en'],occurrences:{es:{en:[1]}}}
  ]};
  assert.equal(ctx.bookText(block.es,ctx.bookMarks(block,'es')),
    'Hablan en casa. <strong>Confían</strong> el uno <strong>en</strong> el otro.');
  assert.equal(ctx.bookText('<en> en', [{text:'en',occurrences:[1]}]),'&lt;en&gt; <strong>en</strong>');
});

test('chapters with exercises open on analysis and keep both panels mounted', () => {
  const chapter = JSON.parse(fs.readFileSync('content/books/lola-lago-nota-falsa/chapters/001.json','utf8'));
  ctx.COURSE = {books:[{id:'lola',title:'Book',chapters:[chapter]}]};
  ctx.view = {book:'lola',bookChapter:chapter.id};
  const html = ctx.bookView();
  assert.match(html,/role="tablist"/);
  assert.match(html,/aria-selected="true" data-book-panel-tab="analysis"/);
  assert.match(html,/aria-selected="false" tabindex="-1" data-book-panel-tab="exercises"/);
  assert.match(html,/id="book-panel-exercises"[^>]* hidden>/);
  assert.match(html,/data-book-progress[^>]*>Выполнено: 0 из 4/);
  assert.match(html,/data-book-check disabled/);
  assert.match(html,/data-book-choice-status/);
  chapter.exercises = [];
  const empty = ctx.bookView();
  assert.doesNotMatch(empty,/role="tablist"|id="book-panel-exercises"|data-book-check/);
  assert.match(empty,/class="book-block"/);
});

test('chapter labels omit missing titles and technical placeholders without inventing names', () => {
  for (const title of [undefined, null, '', '  ', 'Sin título', 'sin titulo', ' UNTITLED ', 'Без названия', 'No title', '—'])
    assert.equal(ctx.bookChapterLabel({number:3,title}), 'Глава 3');
  assert.equal(ctx.bookChapterLabel({number:1,title:'El niño que vivió'}),'Глава 1. El niño que vivió');
});

test('reading parts show sequential numbers without editorial titles', () => {
  const chapter = JSON.parse(fs.readFileSync('content/books/lola-lago-vacaciones-al-sol/chapters/001.json', 'utf8'));
  chapter.blocks[0].title = 'Старый подзаголовок';
  const context = {esc:ctx.esc, view:{book:'vacaciones',bookChapter:'1'},
    COURSE:{books:[{id:'vacaciones',title:'Lola Lago - Vacaciones al sol',chapters:[chapter]}]}};
  vm.createContext(context); vm.runInContext(readerSource, context);
  const html = context.bookView();
  assert.deepEqual([...html.matchAll(/<h2 class="book-part">([^<]+)<\/h2>/g)].map(m=>m[1]),
    ['Часть 1 из 3', 'Часть 2 из 3', 'Часть 3 из 3']);
  assert.match(html, /Lola Lago - Vacaciones al sol<\/p><h1>Глава 1<\/h1>/);
  assert.doesNotMatch(html, /role="tablist"|Sin título|Untitled|Старый подзаголовок/);
  assert.equal((html.match(/<summary>Перевод<\/summary>/g) || []).length, 3);
  assert.equal((html.match(/<details class="book-pronouns">/g) || []).length, 1);
  chapter.number = 2;
  assert.match(context.bookView(), /<h1>Глава 2<\/h1>/);
  assert.match(context.bookView(), /Часть 1 из 3/);
});

test('chapter cards show their numbers and escape labels', () => {
  const catalog = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText('));
  const context = {esc:ctx.esc, view:{book:'test'}, COURSE:{books:[{id:'test',title:'Test',author:'Author',level:'A1',chapters:[
    {id:'one',number:1,title:'Sin título',icon:'☀️'},
    {id:'two',number:2,title:'<img>',icon:'<svg>'},
    {id:'three',number:3,title:''}
  ]}]}};
  vm.createContext(context); vm.runInContext(catalog,context);
  const html = context.bookChaptersView();
  assert.match(html, /data-book-toggle-read="one"[^>]*>1<\/button>/);
  assert.match(html, />Глава 1<\/b>/);
  assert.match(html, />Глава 2\. &lt;img&gt;<\/b>/);
  assert.doesNotMatch(html, /Sin título|<img>|<svg>|☀️|Глава 3\./);
});

test('series place appears next to the title and old level links keep working', () => {
  const catalog = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText('));
  const context = {esc:ctx.esc, view:{bookLevel:'A2',book:'nota'},
    COURSE:{books:[{id:'nota',title:'Una nota falsa',author:'Author',level:'A2',chapters:[{id:'7',number:7,title:''}],
      series:{id:'lola',title:'Lola Lago, detective',number:2}}]},
    plural:(n,one)=>one};
  vm.createContext(context); vm.runInContext(catalog,context);
  // На полке уровня книги серии нет, она находится поиском.
  assert.match(context.bookCardsView(context.COURSE.books), />Una nota falsa<\/b><small><span lang="es">Lola Lago, detective<\/span>, книга&nbsp;2/);
  assert.match(context.booksView(), /Lola Lago, detective/);
  assert.match(context.bookChaptersView(), /<h1 lang="es">Una nota falsa<\/h1>/);
  context.bookRoute(['books','A1','nota','7']);
  assert.equal(context.view.tab,'book');
  assert.equal(context.view.bookLevel,'A2');
  assert.equal(context.view.bookChapter,'7');
  assert.equal(context.bookHash(),'#books/A2/nota/7');
});

test('book text preserves single dialogue line breaks and real paragraph breaks', () => {
  const text = 'Un párrafo.\n\n— ¿Dónde estás?\n— Estoy aquí.\nDice, sonriendo.\n— Entonces ven conmigo.\n\nOtra escena.';
  assert.equal(ctx.bookText(text,['aquí']), text.replace('aquí','<strong>aquí</strong>'));
  assert.match(source,/\.book-page > p\[lang="es"\]\s*\{[^}]*white-space:\s*pre-line/);
  const chapter = JSON.parse(fs.readFileSync('content/books/lola-lago-nota-falsa/chapters/001.json','utf8'));
  const html = ctx.bookText(chapter.blocks[3].es,ctx.bookMarks(chapter.blocks[3],'es'));
  assert.match(html,/–¿Y…\? –pregunta Lola\.\n–Que/);
  assert.doesNotMatch(html,/–¿Y…\? –pregunta Lola\.\n\n–Que/);
  assert.match(html,/\n\nLola cierra la puerta/);
});

test('story without chapters opens straight from its card and shows no chapter label', () => {
  const story = JSON.parse(fs.readFileSync('content/books/los-tres-cerditos/story.json', 'utf8'));
  const meta = JSON.parse(fs.readFileSync('content/books/los-tres-cerditos/book.json', 'utf8'));
  const cat = {esc:ctx.esc, plural:(n,one,few,many) => n === 1 ? one : n < 5 ? few : many,
    view:{bookLevel:'A2'}, COURSE:{books:[{...meta, chapters:[], story}]}};
  vm.createContext(cat); vm.runInContext(readerSource, cat);
  const card = cat.booksView();
  assert.match(card, /data-book-id="los-tres-cerditos"/); assert.match(card, /рассказ/);
  assert.match(card, /class="book-cover"/); assert.ok(card.includes(`src="${meta.cover}"`));
  cat.COURSE.books[0].cover = null;
  assert.match(cat.booksView(), /🐷/);
  assert.doesNotMatch(card, /глав/);
  cat.location = {hash:'#books/A2/los-tres-cerditos'}; assert.equal(cat.bookSync(), true);
  assert.equal(cat.view.tab, 'book'); assert.equal(cat.view.bookChapter, null);
  const html = cat.bookView();
  assert.doesNotMatch(html, /Глава/); assert.match(html, /data-book-nav="level"/); assert.match(html, /<h1 lang="es">Los tres cerditos y el Lobo<\/h1><p>Cuento popular/);
  assert.equal((html.match(/class="book-block"/g) || []).length, story.blocks.length);
  assert.equal((html.match(/<details class="book-pronouns">/g) || []).length, story.blocks.length);
  assert.equal((html.match(/class="book-figure"/g) || []).length, 5);
  assert.equal(cat.bookHash(), '#books/A2/los-tres-cerditos');
});

test('story vocabulary renders every selected form', () => {
  const story = JSON.parse(fs.readFileSync('content/books/los-tres-cerditos/story.json', 'utf8'));
  for (const block of story.blocks) for (const lang of ['es','ru']) {
    const html = ctx.bookText(block[lang], ctx.bookMarks(block, lang));
    for (const note of block.notes) if (typeof note !== 'string') for (const mark of note[lang])
      assert.ok(html.includes(`<strong>${ctx.esc(mark)}</strong>`), `${block.es.slice(0,60)} ${lang}: ${mark}`);
  }
});

test('block illustrations are placed before their line and keep highlights intact', () => {
  const block = {es: 'Había **una** vez.\n\nYa vez.\nY sopló.', notes: [{term:'vez', es:['vez'], ru:[]}],
    images: [{src:'data:image/webp;base64,AA', alt:'<top>'}, {src:'data:image/webp;base64,BB', alt:'sopla', before:'Y sopló.'}]};
  const html = ctx.bookOriginal(block);
  assert.ok(html.startsWith('<figure class="book-figure"><img src="data:image/webp;base64,AA" alt="&lt;top&gt;"'));
  assert.match(html, /Ya <strong>vez<\/strong>\.<\/p><figure class="book-figure"><img src="data:image\/webp;base64,BB" alt="sopla" loading="lazy" decoding="async"><\/figure><p lang="es">Y sopló\.<\/p>$/);
  assert.equal((html.match(/<strong>vez<\/strong>/g) || []).length, 2);
  assert.equal(ctx.bookOriginal({es:'Texto', notes:[]}), '<p lang="es">Texto</p>');
});

test('complete contents show unavailable chapters but route only to published analysis', () => {
  const catalogSource = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText('));
  const dir = 'content/books/harry-potter-piedra/chapters';
  const raw = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')));
  assert.equal(raw.length, 17);
  assert.equal(raw.filter(c => c.status === 'published').length, 17);
  const simulated = raw.map(c => c.number <= 2 ? c : {...c, status: 'draft'});
  const meta = JSON.parse(fs.readFileSync('content/books/harry-potter-piedra/book.json', 'utf8'));
  const book = {...meta, chapters:simulated.filter(c => c.status === 'published'), chapter_catalog:simulated};
  const cat = {esc:ctx.esc, plural:(n,one,few,many) => n === 1 ? one : n < 5 ? few : many,
    view:{bookLevel:'B2',book:book.id}, COURSE:{books:[book]}};
  vm.createContext(cat); vm.runInContext(catalogSource, cat);
  assert.match(cat.booksView(), /17 глав/);
  const html = cat.bookChaptersView();
  assert.equal((html.match(/class="bk-node"/g) || []).length, 17);
  assert.equal((html.match(/data-book-chapter=/g) || []).length, 2);
  assert.equal((html.match(/data-book-toggle-read=/g) || []).length, 2);
  assert.equal((html.match(/>Скоро</g) || []).length, 15);
  assert.doesNotMatch(html, /Доступно /);
  assert.match(html, /Глава 6\. El viaje desde el andén nueve y tres cuartos/);
  assert.match(html, /class="book-cover-large"/);
  assert.ok(html.includes(`src="${meta.cover}"`));
  cat.location = {hash:`#books/B2/${book.id}/3`}; cat.bookSync();
  assert.equal(cat.view.tab, 'book-chapters'); assert.equal(cat.view.bookChapter, null);
  assert.equal(cat.bookHash(), `#books/B2/${book.id}`);
  cat.location.hash = `#books/B2/${book.id}/1`; cat.bookSync();
  assert.equal(cat.view.tab, 'book'); assert.equal(cat.view.bookChapter, '1');
  // Finishing a chapter unlocks the same entry and stable route.
  book.chapters.push(raw.find(c => c.id === '3'));
  cat.location.hash = `#books/B2/${book.id}/3`; cat.bookSync();
  assert.equal(cat.view.tab, 'book'); assert.equal(cat.view.bookChapter, '3');
  assert.equal((cat.bookChaptersView().match(/>Скоро</g) || []).length, 14);
});

test('unavailable titles and large cover attributes remain escaped', () => {
  const catalogSource = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText('));
  const cat = {esc:ctx.esc, view:{book:'test'}, COURSE:{books:[{id:'test',title:'<Title>',author:'<Author>',
    level:'B2', cover:'cover" onerror="bad', chapters:[], chapter_catalog:[{id:'1',number:1,title:'<script>',icon:'<img>',status:'draft'}]}]}};
  vm.createContext(cat); vm.runInContext(catalogSource, cat);
  const html = cat.bookChaptersView();
  for (const text of ['<Title>', '<Author>', '<script>', '<img>']) assert.ok(!html.includes(text));
  assert.match(html, /cover&amp;|cover&quot;/);
  assert.doesNotMatch(html, /data-book-chapter=/);
});

test('anthology is one B1 card with eight ordered readers and working old links', () => {
  const catalogSource = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText('));
  const books = fs.readdirSync('content/books').map(id => JSON.parse(fs.readFileSync(`content/books/${id}/book.json`, 'utf8'))).map(b => ({...b,chapters:[],chapter_catalog:[]}));
  const parent = books.find(b => b.id === 'olly-richards-short-stories-beginners');
  const members = parent.books.map(id => books.find(b => b.id === id));
  const cat = {esc:ctx.esc, plural:(_,a)=>a,view:{bookLevel:'B1',book:parent.id},COURSE:{books}};
  vm.createContext(cat);vm.runInContext(catalogSource,cat);
  const level = cat.booksView();
  assert.match(level, new RegExp(`data-book-id="${parent.id}"`));
  for (const b of members) assert.ok(!level.includes(`data-book-id="${b.id}"`));
  cat.view.bookLevel = 'A2';
  assert.ok(!cat.booksView().includes('olly-richards'));
  cat.bookRoute(['books','B1',parent.id]);
  const html = cat.bookChaptersView();
  assert.match(html,/Рассказы сборника/);
  assert.equal((html.match(/data-book-id=/g)||[]).length,8);
  assert.match(html,/class="book-cover-large"/);
  for(let i=1;i<members.length;i++) assert.ok(html.indexOf(ctx.esc(members[i-1].title))<html.indexOf(ctx.esc(members[i].title)));
  members[0].chapters=[{id:'1',number:1,title:'El avión'}];
  cat.bookRoute(['books','A2',members[0].id,'1']);
  assert.equal(cat.view.bookLevel,'B1');assert.equal(cat.view.tab,'book');
  assert.equal(cat.bookHash(),`#books/B1/${members[0].id}/1`);
  cat.bookRoute(['books','A2',members[0].id,'2']);
  assert.equal(cat.view.tab,'book-chapters');
  assert.match(cat.bookChaptersView(), new RegExp(`data-book-id="${parent.id}"`));
});

test('numbers follow first use, not note order; reset in each block', () => {
  const block = {es:'El hombre corpulento y rollizo parece corpulento.',ru:'Крупный и круглый мужчина.',notes:[
    {term:'rollizo',explanation:'круглый',es:['rollizo'],ru:['круглый']},
    {term:'corpulento',explanation:'крупный',es:['corpulento'],ru:['Крупный']}
  ]};
  const links = ctx.bookLexicon(block, 2);
  assert.deepEqual(Array.from(links, x => [x.note.term, x.number]), [['corpulento',1],['rollizo',2]]);
  const html = ctx.bookOriginal(block, links);
  assert.equal((html.match(/data-book-jump="book-note-2-1"/g)||[]).length,2);
  assert.equal((html.match(/id="book-word-2-1"/g)||[]).length,1);
  assert.match(html, /<strong>corpulento<\/strong><sup class="book-number" aria-hidden="true">1<\/sup>/);
  assert.match(html, /<strong>rollizo<\/strong><sup class="book-number" aria-hidden="true">2<\/sup>/);
  const notes = ctx.bookNoteOrder(block, links);
  assert.deepEqual(Array.from(notes,x=>x.note.term),['corpulento','rollizo']);
  assert.match(ctx.bookNote(notes[0].note,notes[0].link), /data-book-jump="book-word-2-1"/);
  assert.equal(ctx.bookLexicon(block,3)[0].number,1);
  const ru = ctx.bookText(block.ru,ctx.bookMarks(block,'ru'));
  assert.ok(ru.includes('<strong>Крупный</strong>'));
  assert.doesNotMatch(ru, /book-number|data-book-jump|<sup/);
});

test('separate adjacent words and discontinuous phrases keep their own note identities', () => {
  const block = {es:'fabricaba taladros. apartó los taladros de su mente.',notes:[
    {term:'apartar (algo) de la mente',es:['apartó','de su mente']},
    {term:'el taladro',es:['taladros']},
    {term:'fabricar',es:['fabricaba']}
  ]};
  const links = ctx.bookLexicon(block, 0);
  assert.deepEqual(Array.from(links,x=>[x.note.term,x.number]), [
    ['fabricar',1],['el taladro',2],['apartar (algo) de la mente',3]
  ]);
  const html = ctx.bookOriginal(block,links);
  assert.match(html, /<strong>fabricaba<\/strong><sup[^>]*>1<\/sup><\/button> <button[^>]*><strong>taladros<\/strong><sup[^>]*>2<\/sup>/);
  assert.equal((html.match(/data-book-jump="book-note-0-0"/g)||[]).length,2);
  assert.equal((html.match(/data-book-jump="book-note-0-1"/g)||[]).length,2);
  assert.ok(!html.includes('<strong>apartó los taladros'));
});

test('identical forms can link to different explanations with selected occurrences', () => {
  const block = {es:'banco, banco, banco.',notes:[
    {term:'el banco (asiento)',es:['banco'],occurrences:{es:{banco:[0,2]}}},
    {term:'el banco (entidad financiera)',es:['banco'],occurrences:{es:{banco:[1]}}}
  ]};
  const links = ctx.bookLexicon(block,0), html = ctx.bookOriginal(block, links);
  assert.deepEqual(Array.from(links,x=>x.number),[1,2]);
  assert.equal((html.match(/data-book-jump="book-note-0-0"/g)||[]).length,2);
  assert.equal((html.match(/data-book-jump="book-note-0-1"/g)||[]).length,1);
  assert.equal((html.match(/id="book-word-0-0"/g)||[]).length,1);
  assert.equal((html.match(/id="book-word-0-1"/g)||[]).length,1);
});

test('unmatched notes remain readable without dangling links or phantom numbers', () => {
  const block = {es:'El árbol.',notes:[{term:'inexistente',es:['cielo']},{term:'el árbol',es:['árbol']}]};
  const links = ctx.bookLexicon(block,7);
  assert.equal(links.length,1);
  assert.equal(links[0].number,1);
  assert.equal(ctx.bookNoteOrder(block,links).at(-1).note.term,'inexistente');
  assert.doesNotMatch(ctx.bookOriginal(block,links), /book-note-7-0/);
});

test('the jump respects sticky header and highlights the target without changing routes', () => {
  const cls={added:[],removed:[],add(x){this.added.push(x);},remove(x){this.removed.push(x);}};
  const target={getBoundingClientRect:()=>({top:400}),closest:()=>null,classList:cls,offsetWidth:100};
  const root={contains:x=>x===target};
  let moved=null;
  ctx.document={querySelector:s=>s==='.top'?{getBoundingClientRect:()=>({bottom:66})}:root,
    getElementById:id=>id==='book-note-0-1'?target:null};
  ctx.window={scrollY:200,matchMedia:()=>({matches:true}),scrollTo:opts=>{moved=opts;}};
  ctx.setTimeout=()=>{};
  ctx.bookJump('book-note-0-1');
  assert.equal(moved.top,518);
  assert.equal(moved.behavior,'auto');
  assert.deepEqual(cls.added,['book-jump-highlight']);
  moved=null;
  ctx.bookJump('missing');
  assert.equal(moved,null);
});

test('the full reading automatically creates paired links for numbered lexical notes', () => {
  const chapter={id:'1',number:1,title:'',blocks:[
    {title:'Первый',es:'corpulento rollizo',ru:'крупный круглый',notes:[
      {term:'rollizo',explanation:'круглый',es:['rollizo'],ru:['круглый']},
      {term:'corpulento',explanation:'крупный',es:['corpulento'],ru:['крупный']}],pronouns:[]},
    {title:'Второй',es:'rollizo',ru:'круглый',notes:[
      {term:'rollizo',explanation:'круглый',es:['rollizo'],ru:['круглый']}],pronouns:[]}
  ]};
  ctx.COURSE={books:[{id:'test',title:'Libro',author:'Autor',chapters:[chapter]}]};
  ctx.view={book:'test',bookChapter:'1'};
  const html=ctx.bookView();
  for(const id of ['0-0','0-1','1-0']){
    assert.match(html,new RegExp(`id="book-word-${id}"`));
    assert.match(html,new RegExp(`id="book-note-${id}"`));
  }
  assert.equal((html.match(/<sup class="book-number"/g)||[]).length,3);
  assert.equal((html.match(/class="book-note-index"/g)||[]).length,3);
  assert.equal((html.match(/<sup class="book-number" aria-hidden="true">1<\/sup>/g)||[]).length,2);
  assert.match(html, /<summary>Перевод<\/summary><p><strong>крупный<\/strong>/);
  assert.doesNotMatch(html, /<summary>Перевод<\/summary><p>[^<]*<sup/);
});


test('all catalogued works have concise original spoiler-free introductions', () => {
  const books = fs.readdirSync('content/books', {withFileTypes:true}).filter(entry => entry.isDirectory())
    .map(entry => JSON.parse(fs.readFileSync(`content/books/${entry.name}/book.json`, 'utf8')));
  assert.ok(books.length >= 14, 'Existing entries must remain covered, including new books');
  for (const book of books) {
    assert.equal(typeof book.annotation, 'string', book.id);
    assert.ok(book.annotation.length >= 85 && book.annotation.length <= 350, book.id);
    assert.ok(!/[<>\r\n]/.test(book.annotation), book.id);
    assert.ok(!/^\s|\s$/.test(book.annotation), book.id);
  }
  assert.ok(books.some(b => b.kind === 'collection'));
  assert.ok(books.some(b => b.kind === 'story'));
  assert.ok(books.filter(b => b.collection).length >= 8);
});

test('cover and annotation render together in regular book, anthology and standalone story', () => {
  const catalogSource = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function courseView()'));
  const sandbox = {
    esc: ctx.esc, plural: (n, a, b, c) => n === 1 ? a : n < 5 ? b : c,
    view: {bookLevel:'B1', book:'normal', bookChapter:null},
    COURSE: {books: []}
  };
  vm.createContext(sandbox); vm.runInContext(catalogSource,sandbox);
  const normal = {id:'normal',title:'Libro',author:'Autora',cover:'cover.webp',
    annotation:'История о путешествии <без спойлеров> & загадке.',
    level:'B1',chapters:[],chapter_catalog:[{id:'1',number:1,order:1,title:'Начало',status:'draft'}]};
  const collection = {id:'collection',kind:'collection',title:'Сборник',author:'Автор',cover:'all.webp',
    level:'B1',annotation:'Несколько разных историй для чтения.',books:['normal'],chapters:[],chapter_catalog:[]};
  const story = {id:'story',kind:'story',title:'Сказка',author:'Автор',cover:'story.webp',level:'B1',
    annotation:'Три персонажа отправляются в путь.',chapters:[],story:{blocks:[{title:'Начало',es:'Había una vez.',ru:'Жили-были.',notes:[],pronouns:[]}]}};
  sandbox.COURSE.books=[normal,collection,story];
  const chapters = sandbox.bookChaptersView();
  assert.match(chapters, /class="bk-intro"/);
  assert.match(chapters, /class="book-cover-large" src="cover.webp"/);
  assert.match(chapters, /class="book-annotation"/);
  assert.match(chapters, /История о путешествии &lt;без спойлеров&gt; &amp; загадке/);
  assert.doesNotMatch(chapters, /<без спойлеров>/);
  assert.ok(chapters.indexOf('cover.webp') < chapters.indexOf('book-annotation'));
  assert.ok(chapters.indexOf('book-annotation') < chapters.indexOf('<h2>Главы</h2>'));
  sandbox.view.book='collection';
  const anthology=sandbox.bookChaptersView();
  assert.match(anthology, /class="book-cover-large" src="all.webp"/);
  assert.match(anthology, /Несколько разных историй для чтения/);
  assert.match(anthology, /Рассказы сборника/);
  sandbox.view.book='story'; sandbox.view.bookChapter=null;
  const standalone=sandbox.bookView();
  assert.match(standalone, /class="book-cover-large" src="story.webp"/);
  assert.match(standalone, /Три персонажа отправляются в путь/);
  assert.ok(standalone.indexOf('book-annotation') < standalone.indexOf('Había una vez'));
});

test('a forthcoming anthology story opens its cover and annotation with a link back', () => {
  const preview = {id:'next', kind:'story', collection:'tales', level:'B2', title:'Siguiente', author:'Autor',
    cover:'next.webp', annotation:'Аннотация сказки.', chapters:[]};
  const collection = {id:'tales', kind:'collection', books:['next'], level:'B2', title:'Cuentos', author:'Autor', chapters:[]};
  ctx.COURSE = {books:[collection, preview]};
  ctx.view = {};
  ctx.bookRoute(['books', 'B2', 'tales']);
  assert.match(ctx.bookChaptersView(), /Скоро/);
  ctx.bookRoute(['books', 'B2', 'next', 'fake-chapter']);
  assert.equal(ctx.view.tab, 'book-chapters');
  const html = ctx.bookChaptersView();
  assert.match(html, /class="book-cover-large" src="next.webp"/);
  assert.match(html, /Аннотация сказки\./);
  assert.match(html, /data-book-id="tales"/);
  assert.doesNotMatch(html, /<h2>Главы|data-book-mark-read|book-block/);
});

test('source metadata supports unillustrated chapters without an annotation layout regression', () => {
  const catalogSource = stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText('));
  const sandbox={esc:ctx.esc,plural:(_,a)=>a,COURSE:{books:[{id:'legacy',title:'Тест',author:'Автор',level:'A1',
    chapters:[],chapter_catalog:[],annotation:'Короткое описание тестовой книги.'}]},view:{book:'legacy'}};
  vm.createContext(sandbox); vm.runInContext(catalogSource,sandbox);
  const html=sandbox.bookChaptersView();
  assert.match(html,/Короткое описание тестовой книги/);
  assert.doesNotMatch(html,/class="book-cover-large"/);
});

test('reading position, explicit completion, and unpublished chapters are tracked separately', () => {
  const chapters = ['1', '2', '3'].map(id => ({id, number: Number(id), blocks: [{}, {}]}));
  const book = {id:'novel', title:'Libro', level:'A2', chapters:chapters.slice(0, 2), chapter_catalog:chapters};
  const storage = new Map();
  const localStorage = {getItem:key => storage.get(key) ?? null, setItem:(key,value) => storage.set(key,value)};
  const sandbox = {esc:ctx.esc, plural:(_, one, few) => few, COURSE:{books:[book]},
    view:{tab:'book', book:'novel', bookChapter:'1', bookLevel:'A2'}, localStorage,
    document:{querySelector:selector => selector === '.top' ? null : {hidden:false,
      querySelectorAll:() => [-400, -15].map(top => ({getBoundingClientRect:() => ({top})}))}}};
  vm.createContext(sandbox); vm.runInContext(readerSource, sandbox);
  sandbox.bookSavePosition();
  assert.deepEqual(JSON.parse(storage.get('book-reading:novel')), {read:[], position:{chapter:'1', block:1}});
  assert.match(sandbox.bookChaptersView(), /Прочитано 0 из 3 глав/);
  assert.match(sandbox.bookChaptersView(), /<progress class="book-reading-meter" value="0" max="3"/);
  assert.doesNotMatch(sandbox.bookChaptersView(), />Прочитана</);
  assert.match(sandbox.bookChaptersView(), /data-book-resume>Читать главу 1</);
  assert.match(sandbox.bookFinishView(book, chapters[0], sandbox.bookReading(book)), /Прочитано, читать дальше/);
  assert.match(sandbox.booksView(), /0 из 3 глав/);
  sandbox.bookSetRead(book, '1', true, sandbox.bookNextChapter(book, chapters[0]));
  assert.match(sandbox.bookChaptersView(), /data-book-toggle-read="1"[^>]*aria-pressed="true"/);
  assert.match(sandbox.bookChaptersView(), /class="is-done">.*data-book-chapter="1".*>Прочитана</s);
  assert.match(sandbox.bookChaptersView(), /Прочитано 1 из 3 глав/);
  assert.match(sandbox.booksView(), /<progress class="book-reading-meter" value="1" max="3"/);
  const reloaded = vm.createContext({...sandbox});
  vm.runInContext(readerSource, reloaded);
  // Opening the contents after a reload only fetches chapter metadata.
  book.chapters = book.chapters.map(({id, number}) => ({id, number, _data:{kind:'text'}}));
  assert.equal(reloaded.bookResumePosition(book).chapter, '2');
  assert.equal(reloaded.bookResumePosition(book).block, 0);
  reloaded.bookSetRead(book, '2', true);
  assert.equal(reloaded.bookNextChapter(book, chapters[1]), undefined);
  assert.equal(reloaded.bookResumePosition(book), null);
  assert.doesNotMatch(reloaded.booksView(), />Прочитано</);
  assert.doesNotMatch(reloaded.bookChaptersView(), /data-book-toggle-read="3"/);
  book.chapters.push(chapters[2]);
  reloaded.bookSetRead(book, '3', true);
  assert.match(reloaded.booksView(), /class="book-card".*class="bk-done">Прочитано</);
  assert.doesNotMatch(reloaded.booksView(), /book-reading-meter/);
  reloaded.bookSetRead(book, '1', false);
  assert.match(reloaded.booksView(), /2 из 3 глав/);
});

test('whole-book toggle marks all published chapters read and clears them on second toggle', () => {
  const chapters = [
    {id:'1', number:1, blocks:[{es:'Uno', ru:'Один'}]},
    {id:'2', number:2, blocks:[{es:'Dos', ru:'Два'}]},
  ];
  const book = {id:'novel', title:'Novela', author:'Autora', level:'A2', chapters, chapter_catalog:[{id:'1', number:1}, {id:'2', number:2}]};
  const storage = new Map();
  const localStorage = {getItem:k => storage.get(k) ?? null, setItem:(k, v) => storage.set(k, v)};
  const sandbox = {
    COURSE:{books:[book]},
    esc:s => String(s),
    plural:(n, one, few, many) => n === 1 ? one : n >= 2 && n <= 4 ? few : many,
    view:{tab:'book-chapters', book:'novel', bookChapter:null, bookLevel:'A2'},
    localStorage,
    document:{querySelector:() => null, querySelectorAll:() => []},
  };
  vm.createContext(sandbox); vm.runInContext(readerSource, sandbox);
  assert.match(sandbox.bookChaptersView(), /data-book-toggle-all aria-pressed="false">Отметить всю книгу прочитанной</);
  sandbox.bookToggleBookRead();
  assert.deepEqual(JSON.parse(storage.get('book-reading:novel')), {read:['1', '2'], position:null});
  assert.match(sandbox.bookChaptersView(), /data-book-toggle-all aria-pressed="true">Снять отметку со всей книги</);
  assert.match(sandbox.booksView(), /class="book-card".*class="bk-done">Прочитано</);
  sandbox.bookToggleBookRead();
  assert.deepEqual(JSON.parse(storage.get('book-reading:novel')), {read:[], position:null});
  assert.match(sandbox.bookChaptersView(), /data-book-toggle-all aria-pressed="false">Отметить всю книгу прочитанной</);
});

test('tapping a highlighted book word opens a floating popover bubble without scrolling and toggles closed', () => {
  const popovers = [];
  const triggerCls = {open:false, contains(c){return c==='is-open'&&this.open;}, add(c){if(c==='is-open')this.open=true;}, remove(c){if(c==='is-open')this.open=false;}};
  const trigger = {
    classList: triggerCls,
    attrs: {},
    setAttribute(k,v){this.attrs[k]=v;},
    removeAttribute(k){delete this.attrs[k];},
    querySelector: s => s === '.book-number' ? {textContent:'1'} : null,
    getClientRects: () => [{top:240, bottom:262, left:80, width:90}]
  };
  const target = {
    querySelector: s => s === 'strong' ? {textContent:'corpulento'} : s === '.book-note-index' ? {textContent:'1'} : null,
    textContent: '1corpulento — крупный, плотный (о телосложении)'
  };
  const root = {contains: x => x === target};
  let scrolled = false;
  ctx.bookCurrentText = () => ({blocks:[{notes:[null, {term:'corpulento', explanation:'крупный, плотный (о телосложении)'}]}]});
  ctx.window = {innerWidth: 390, scrollY: 100, scrollTo: () => { scrolled = true; }};
  ctx.document = {
    documentElement: {clientWidth: 390},
    querySelector: s => s === '.top' ? {getBoundingClientRect: () => ({bottom: 56})} : s === '[data-book-chapter-view]' ? root : null,
    querySelectorAll: s => s === '.book-popover' ? [...popovers] : s === '.book-term-link.is-open' ? (triggerCls.open ? [trigger] : []) : [],
    getElementById: id => id === 'book-note-0-1' ? target : null,
    createElement: () => {
      const el = {className:'', dataset:{}, style:{setProperty(k,v){this[k]=v;}}, attrs:{}, setAttribute(k,v){this.attrs[k]=v;}, getBoundingClientRect:()=>({width:240,height:84}), remove(){const i=popovers.indexOf(el);if(i>=0)popovers.splice(i,1);}};
      return el;
    },
    body: {appendChild: el => popovers.push(el)}
  };
  ctx.bookPopover(trigger, 'book-note-0-1');
  assert.equal(scrolled, false);
  assert.equal(popovers.length, 1);
  assert.equal(triggerCls.open, true);
  assert.equal(trigger.attrs['aria-expanded'], 'true');
  assert.equal(popovers[0].dataset.placement, 'top');
  assert.match(popovers[0].innerHTML, /<span class="book-popover-num">1<\/span>/);
  assert.match(popovers[0].innerHTML, /<strong class="book-popover-term" lang="es">corpulento<\/strong>/);
  assert.match(popovers[0].innerHTML, /крупный, плотный \(о телосложении\)/);
  // Second tap on the same word closes the bubble.
  ctx.bookPopover(trigger, 'book-note-0-1');
  assert.equal(popovers.length, 0);
  assert.equal(triggerCls.open, false);
});

test('owner-only copy button appears on every book section and copies clean text without analysis numbers', async () => {
  const copied = [];
  const toasts = [];
  const timers = [];
  const book = {
    id: 'demo',
    title: 'Libro de prueba',
    author: 'Autor',
    level: 'A2',
    chapters: [{
      id: '1',
      number: 1,
      title: 'Uno',
      blocks: [
        {
          es: 'El señor fabricaba taladros con un bigote inmenso.',
          ru: 'Господин делал дрели с огромными усами.',
          notes: [
            { term: 'fabricar', explanation: 'производить', es: ['fabricaba'], ru: ['делал'] },
            { term: 'el bigote', explanation: 'усы', es: ['bigote'], ru: ['усами'] }
          ]
        },
        {
          es: 'Segunda parte.\n\nOtro párrafo con misterioso silencio.',
          ru: 'Вторая часть.',
          notes: [
            { term: 'misterioso', explanation: 'загадочный', es: ['misterioso'], ru: [] }
          ]
        }
      ]
    }]
  };
  const storyBook = {
    id: 'story-demo',
    title: 'Cuento',
    author: 'Autor',
    level: 'A1',
    chapters: [],
    story: {
      id: 'story',
      blocks: [{ es: 'Había una vez un gato misterioso.', ru: 'Жил-был загадочный кот.', notes: [{ term: 'misterioso', explanation: 'загадочный', es: ['misterioso'], ru: ['загадочный'] }] }]
    }
  };
  const sandbox = {
    esc: ctx.esc,
    ownerAccess: false,
    COURSE: { books: [book, storyBook] },
    view: { tab: 'book', book: 'demo', bookChapter: '1' },
    navigator: { clipboard: { writeText: text => { copied.push(text); return Promise.resolve(); } } },
    toast: msg => toasts.push(msg),
    setTimeout: fn => { timers.push(fn); return timers.length; },
    clearTimeout: () => {}
  };
  vm.createContext(sandbox);
  vm.runInContext(readerSource, sandbox);

  // Regular user does not see copy buttons and cannot trigger copying.
  const regularHtml = sandbox.bookView();
  assert.doesNotMatch(regularHtml, /data-book-copy=/);
  assert.equal(sandbox.bookCopyBlock({ dataset: { bookCopy: '0' } }), undefined);
  assert.deepEqual(copied, []);

  // Owner sees one copy button per section in chapters and stories.
  sandbox.ownerAccess = true;
  const ownerHtml = sandbox.bookView();
  assert.match(ownerHtml, /<sup class="book-number" aria-hidden="true">1<\/sup>/);
  assert.deepEqual([...ownerHtml.matchAll(/data-book-copy="(\d+)"/g)].map(m => m[1]), ['0', '1']);

  // Clicking copies raw block.es without superscript numbers.
  const classes = new Set();
  const btn = {
    dataset: { bookCopy: '0' },
    textContent: '📋 Скопировать',
    classList: { add: c => classes.add(c), remove: c => classes.delete(c) }
  };
  const ok = await sandbox.bookCopyBlock(btn);
  assert.equal(ok, true);
  assert.deepEqual(copied, ['El señor fabricaba taladros con un bigote inmenso.']);
  assert.equal(btn.textContent, '✓ Скопировано');
  assert.ok(classes.has('is-copied'));
  assert.deepEqual(toasts, ['Текст скопирован без номеров']);
  timers[0]();
  assert.equal(btn.textContent, '📋 Скопировать');
  assert.ok(!classes.has('is-copied'));

  // Multi-paragraph section preserves newlines without numbers.
  await sandbox.bookCopyBlock({ dataset: { bookCopy: '1' }, textContent: '📋 Скопировать', classList: { add() {}, remove() {} } });
  assert.equal(copied[1], 'Segunda parte.\n\nOtro párrafo con misterioso silencio.');

  // Story books also render the copy button for owner.
  sandbox.view = { tab: 'book', book: 'story-demo', bookChapter: null };
  assert.deepEqual([...sandbox.bookView().matchAll(/data-book-copy="(\d+)"/g)].map(m => m[1]), ['0']);
});

test('per-section book audio player renders only for blocks with audio and updates playback rate', () => {
  const book = {
    id: 'audio-demo',
    title: 'Audio Libro',
    author: 'Autor',
    level: 'A1',
    chapters: [{
      id: '1',
      number: 1,
      title: '',
      blocks: [
        { audio: 'a/books/part1.mp3', es: 'Primera parte.', ru: 'Первая часть.', notes: [] },
        { es: 'Segunda parte sin audio.', ru: 'Вторая часть.', notes: [] }
      ]
    }]
  };
  const sandbox = {
    esc: ctx.esc,
    COURSE: { books: [book] },
    view: { tab: 'book', book: 'audio-demo', bookChapter: '1' }
  };
  vm.createContext(sandbox);
  vm.runInContext(readerSource, sandbox);

  const html = sandbox.bookView();
  assert.equal((html.match(/class="book-audio"/g) || []).length, 1);
  assert.match(html, /<audio class="book-audio-el" controls preload="none" src="a\/books\/part1\.mp3" aria-label="Озвучка части 1"><\/audio>/);

  const audio = { playbackRate: 1, defaultPlaybackRate: 1, preservesPitch: false, webkitPreservesPitch: false };
  const buttons = [0.75, 1, 1.25].map(r => ({
    dataset: { bookRate: String(r) },
    attrs: { 'aria-pressed': String(r === 1) },
    setAttribute(k, v) { this.attrs[k] = v; },
    closest: s => s === '[data-book-audio-wrap]' ? wrap : null
  }));
  const wrap = {
    querySelector: s => s === '.book-audio-el' ? audio : null,
    querySelectorAll: s => s === '[data-book-rate]' ? buttons : []
  };
  sandbox.bookSetAudioRate(buttons[0]);
  assert.equal(audio.playbackRate, 0.75);
  assert.equal(audio.defaultPlaybackRate, 0.75);
  assert.equal(audio.preservesPitch, true);
  assert.deepEqual(buttons.map(b => b.attrs['aria-pressed']), ['true', 'false', 'false']);
});

test('reading position binary search returns the same part with logarithmic layout reads', () => {
  let reads=0;
  const blocks=Array.from({length:128}, (_,i)=>({getBoundingClientRect(){reads++;return {top:i*100-6000};}}));
  for (const [line,expected] of [[-6001,-1],[-6000,0],[66,60],[100,61],[9000,127]]) {
    reads=0;assert.equal(ctx.bookVisiblePartIndex(blocks,line),expected);assert.ok(reads<=8);
  }
  assert.equal(ctx.bookVisiblePartIndex([],100),-1);
});

test('only initial shelf covers are eager and all keep their original URLs', () => {
  const s={esc:ctx.esc,view:{tab:'book-level'},plural:()=> 'глав',COURSE:{books:[]}};
  vm.createContext(s);vm.runInContext(readerSource,s);
  const books=Array.from({length:7},(_,i)=>({id:`b${i}`,title:`Book ${i}`,author:'Author',chapters:[],cover:`i/${i}.webp`}));
  const html=s.bookCardsView(books);
  for(let i=0;i<7;i++)assert.match(html,new RegExp(`src="i/${i}\\.webp"`));
  assert.equal((html.match(/loading="lazy"/g)||[]).length,2);
  assert.equal((html.match(/decoding="async"/g)||[]).length,7);
});

test('books on the shelf open directly even when view.bookLevel is null', () => {
  const story = {id:'hombre', title:'El hombre', author:'Autor', level:'A1', cover:'a.webp', story:{blocks:[]}, chapters:[]};
  const novel = {id:'crimen', title:'El crimen', author:'Autor', level:'A2', cover:'b.webp', chapters:[{id:'1', number:1, blocks:[]}]};
  const s = {esc:ctx.esc, plural:(_, one, few) => few, COURSE:{books:[story, novel]}, view:{tab:'books', bookLevel:null},
    dataLoaded:new Set(), pendingBookRoute:null, render(){}, window:{scrollTo(){}}};
  vm.createContext(s); vm.runInContext(readerSource, s);
  const html = s.booksView();
  assert.match(html, /data-book-id="hombre"/);
  s.view.bookLevel = 'A2';
  assert.match(s.booksView(), /data-book-id="crimen"/);
  s.view.bookLevel = null;
  s.bookGo(null, 'hombre');
  assert.equal(s.view.tab, 'book');
  assert.equal(s.view.bookLevel, 'A1');
  assert.equal(s.view.book, 'hombre');
  s.bookGo(null, 'crimen');
  assert.equal(s.view.tab, 'book-chapters');
  assert.equal(s.view.bookLevel, 'A2');
  assert.equal(s.view.book, 'crimen');
});

test('lexicon column never outgrows the reading page and scrolls inside', () => {
  assert.match(source, /\.book-lexicon \{ contain: size; \}/);
  assert.match(source, /\.book-lexicon-card \{ position: sticky;[^}]*max-height: min\(100%[^}]*overflow-y: auto/);
});

test('the top card resumes, then suggests the next volume, and starts a newcomer at the course level', () => {
  const novel = (id, level, series) => ({id, level, title:'T '+id, author:'Autor', series, chapters:[{id:'1', number:1}, {id:'2', number:2}]});
  const books = [novel('b','B1'), novel('v2','A2',{id:'s', title:'Serie', number:2}), novel('v1','A1',{id:'s', title:'Serie', number:1}), novel('a2','A2')];
  let level = 'A0';
  const s = {view:{tab:'books'}, COURSE:{books}, esc:ctx.esc, lastLevel:() => level};
  vm.createContext(s); vm.runInContext(readerSource, s);
  assert.match(s.bookNowCard(), /С чего начать, A1.*data-start-volume="v1"/s);
  level = 'A2';
  assert.match(s.bookNowCard(), /data-start-volume="a2"/);
  s.bookSaveReading(books[2], {read:['1'], position:null});
  assert.match(s.bookNowCard(), /Вы читаете, A1.*data-series-resume="v1">Читать главу 2</s);
  s.bookSaveReading(books[2], {read:['1','2'], position:null});
  assert.match(s.bookNowCard(), /Что читать дальше, A2.*data-start-volume="v2"/s);
});

test('search covers every level and keeps the field, clearing it returns the chosen level', () => {
  const books = [{id:'uno', level:'A1', title:'El tren', author:'Ana', chapters:[]}, {id:'dos', level:'B1', title:'La playa', author:'Luis', chapters:[]}];
  const grid = {}, found = {}, chips = ['A1','B1'].map(l => ({dataset:{bookLevel:l}, setAttribute(k, v) { this[k] = v; }}));
  const s = {view:{tab:'books'}, COURSE:{books}, esc:ctx.esc,
    document:{querySelector:q => q === '[data-book-grid]' ? grid : found, querySelectorAll:() => chips}};
  vm.createContext(s); vm.runInContext(readerSource, s);
  s.bookFilterShelf({value:' LUIS '});
  assert.match(grid.innerHTML, /data-book-id="dos".*B1, Luis/s); assert.doesNotMatch(grid.innerHTML, /"uno"/);
  assert.match(found.textContent, /: 1$/);
  assert.deepEqual(chips.map(c => c['aria-pressed']), ['false', 'false']);
  s.bookFilterShelf({value:'zzz'}); assert.match(found.textContent, /Ничего не нашлось/);
  s.bookFilterShelf({value:''}); assert.match(grid.innerHTML, /"uno"/); assert.equal(found.textContent, '');
  assert.deepEqual(chips.map(c => c['aria-pressed']), ['true', 'false']);
});




test('series route spans levels, skips collection members and counts only available volumes', () => {
  const volume = (number, level) => ({id:'v'+number, level, title:'Title '+number,
    series:{id:'demo', title:'A & B', number}, chapters:[{id:'one'}, {id:'two'}]});
  const books = [volume(4,'B1'), volume(2,'A2'), volume(1,'A1'), {...volume(3,'A2'), collection:'stories'}];
  const s = {view:{}, COURSE:{books}, esc:ctx.esc, plural:()=> 'книги'};
  vm.createContext(s);
  vm.runInContext(stubs + source.slice(source.indexOf('/* ---------- «Разбор книг»: раздел с полкой'), source.indexOf('function bookText(')), s);
  s.bookSaveReading(books[2], {read:['one','two']});
  s.bookSaveReading(books[1], {read:['one']});
  s.bookRoute(['books','series','demo']);
  assert.equal(s.bookHash(), '#books/series/demo');
  assert.equal(s.view.tab, 'book-series');
  assert.match(s.bookSeriesShelf(), /A &amp; B.*>A1<.*>A2<.*>B1</s);
  // Книги серии видны только в серии, на полках уровней их нет; поиск их находит.
  assert.deepEqual(Array.from(vm.runInContext("['A1','A2','B1'].map(l => bookShelfBooks(l).length)", s)), [0, 0, 0]);
  const html = s.bookSeriesRouteView();
  assert.match(html, /Прочитано 1 из 3/);
  assert.match(html, /Уровень A1<.*Title 1.*Уровень A2<.*Title 2.*Книга 3 пока недоступна.*Уровень B1<.*Title 4/s);
  assert.doesNotMatch(html, /data-book-id="v3"/);
  assert.match(html, /data-series-resume="v2"/);
  s.bookRoute(['books','series','demo','v2','two']);
  assert.equal(s.bookHash(), '#books/series/demo/v2/two');
  assert.equal(s.view.bookLevel,'A2');
  s.bookRoute(['books','series','demo','v3']);
  assert.equal(s.view.tab, 'book-series');
  s.bookRoute(['books','series','unknown']);
  assert.equal(s.bookHash(),'#books');
  s.bookRoute(['books','A1','v2']);
  assert.equal(s.bookHash(),'#books/A2/v2');
});

test('combined preview shows a resume card, adjacent books and completion suggestion across levels', () => {
  const books = ['A1','A2','B1'].map((level,i) => ({id:'vol'+i, level, title:'Title '+i,
    series:{id:'demo', title:'Demo', number:i+1}, chapters:[{id:'1',number:1},{id:'2',number:2}]}));
  const s = {view:{tab:'books'}, COURSE:{books}, esc:ctx.esc, plural:()=> 'книги'};
  vm.createContext(s); vm.runInContext(readerSource,s);
  assert.match(s.bookNowCard(),/С чего начать.*data-start-volume="vol0"/s);
  s.bookSaveReading(books[1],{read:['1']});
  assert.match(s.bookNowCard(),/data-series-resume="vol1"/);
  const nav = s.bookSeriesView(books[1]);
  assert.match(nav,/aria-current="true"><div>.*2\. Title 1/);
  assert.match(nav,/data-book-id="vol0".*Вы здесь.*data-book-id="vol2"/s);
  assert.match(s.bookNextVolumeView(books[1],{read:['1']}),/data-next-volume hidden/);
  const done = s.bookNextVolumeView(books[1],{read:['1','2']});
  assert.doesNotMatch(done,/data-next-volume hidden/);
  assert.match(done,/data-start-volume="vol2"/);
  assert.equal(s.bookNextVolumeView(books[2],{read:['1','2']}),'');
});
