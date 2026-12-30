// Живые форматы грамматики: переписка, история, сортировка, ситуации, свой текст, пояснения к ошибкам.
// Запуск: node --test tests/grammar_practice.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {loadSiteTemplate} = require('../tools/site_template.cjs');

const page = loadSiteTemplate().match(/<script>([\s\S]*?)<\/script>/)[1].replace('/*__GRAMMAR_PLAYER__*/', fs.readFileSync('espanol/grammar_player.js', 'utf8'));
const script = new vm.Script(page.replace('/*__DATA__*/{}', 'globalThis.__INIT_DATA__').replace(/render\(\);\s*$/, ''), {filename: 'site_template.html'});
const practiceUnits = fs.readdirSync('content/grammar').filter(n => /^\d{3}_.+\.json$/.test(n)).sort()
  .map(n => JSON.parse(fs.readFileSync('content/grammar/' + n, 'utf8'))).filter(u => u.exercises.some(g => g.stages));

function context(grammar) {
  const noop = () => {}, storage = new Map();
  const ctx = vm.createContext({console, setTimeout: noop, clearTimeout: noop, addEventListener: noop,
    __INIT_DATA__: {lessons: [], units: [], intervals: [1], grammar},
    localStorage: {getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k)},
    window: {addEventListener: noop}, document: {documentElement: {classList: {toggle: noop}}, addEventListener: noop, getElementById: () => null, querySelector: () => ({focus: noop})},
    matchMedia: () => ({matches: false, addEventListener: noop}), navigator: {}, speechSynthesis: {getVoices: () => [], addEventListener: noop}});
  script.runInContext(ctx);
  return code => vm.runInContext(code, ctx);
}

const chat = {kind: 'chat', name: 'Marta', note: 'Сегодня вечером'}, story = {kind: 'story', name: 'La cartera'};
const ask = (prompt, answers, extra) => ({prompt, answers, explain: 'Общее правило.', context: 'Ситуация.', ...extra});
// Юнит из одного упражнения сразу после вступительного экрана.
function start(questions, extra = {}, unit = {}) {
  const group = {id: '900.1', title: '900.1 · Проверка формата', instruction: 'Ответь.', theorySections: [], inlineAnswer: true, accentPolicy: 'strict', inputLabel: 'Форма',
    inputFormat: {instruction: 'Впиши форму.', placeholder: 'Форма'}, stages: [{at: 0, name: 'Вспомни'}], ...extra, questions};
  const run = context([{id: '900_prueba', number: 900, title: 'Prueba', level: 'A2', sections: [], summary: {}, learningOrder: ['exercise:900.1'], exercises: [group], ...unit}]);
  run('gStart("900_prueba", "exercise:900.1"); gMove(1);');
  const response = () => JSON.parse(run('JSON.stringify(gResponse(G.steps[G.at]))'));
  return {run, response, html: () => run('gPlayerView()'), next: () => run('gMove(1)'),
    answer(value, gapValues) { run(`Object.assign(gResponse(G.steps[G.at]), ${JSON.stringify({value, ...(gapValues && {gapValues})})}); gCheck();`); return this.html(); }};
}
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,?!])/g, '$1').trim();
const bubbles = html => [...html.matchAll(/<div class="gmsg([^"]*)">(.*?)<\/div>/gs)].map(m => `${m[1].includes('is-me') ? 'я: ' : ''}${m[1].includes('is-wrong') ? '✗ ' : ''}${plain(m[2]).replace(/^Ты: /, '')}`);
const footer = html => plain(html.slice(html.lastIndexOf('<div class="fb')));

const cinema = ask('Sí, ___ al cine.', ['he ido'], {lines: [{es: '¿Has salido?'}], after: [{es: '¡Qué bien!'}], retryHint: 'Вспомни форму «я».',
  mistakes: {'has ido': {note: 'Это форма «ты».', reply: '¿Yo? Yo no.'}, 'ido': {note: 'Не хватает haber.'}}});

test('в переписке собеседник отвечает на ошибку, есть вторая попытка, а в счёт идёт первый ответ', () => {
  const r = start([cinema, ask('Con ___.', ['Ana'], {retryHint: 'Назови имя.'})], {thread: chat});
  assert.deepEqual(bubbles(r.html()), ['¿Has salido?']);
  let html = r.answer('has ido');
  assert.deepEqual(bubbles(html), ['¿Has salido?', 'я: ✗ Sí, has ido al cine.', '¿Yo? Yo no.']);
  assert.match(footer(html), /Пока неверно\. Попробуй ещё раз Это форма «ты»\./);
  for (const secret of ['Верный ответ', 'he ido', 'Общее правило.', '¡Qué bien!']) assert.ok(!html.includes(secret), secret);
  r.answer('has ido');   // тот же ответ ещё раз не засчитывается за попытку
  assert.equal(r.response().checked, false);
  html = r.answer('he ido');
  assert.deepEqual(bubbles(html), ['¿Has salido?', 'я: ✗ Sí, has ido al cine.', '¿Yo? Yo no.', 'я: Sí, he ido al cine.', '¡Qué bien!']);
  assert.match(footer(html), /Теперь верно/);
  assert.ok(html.includes('В результат идёт первый ответ.') && html.includes('Общее правило.'));
  const {checked, good, value, second} = r.response();
  assert.deepEqual([checked, good, value, second.good, second.value], [true, false, 'has ido', true, 'he ido']);
  r.next(); r.answer('Ana');
  assert.equal(r.run('P.grammar[grammarKey(gUnit(), gGroups(gUnit())[0])].correct'), 1);
});

test('без своей реплики собеседник не понял ответ, а вторая ошибка раскрывает верный', () => {
  const r = start([cinema], {thread: chat});
  let html = r.answer('ido');
  assert.equal(bubbles(html).at(-1), '¿Cómo? No entiendo.');
  assert.match(footer(html), /Не хватает haber\./);
  html = r.answer('fui');
  assert.match(footer(html), /Верный ответ: he ido Твой ответ: fui\. Почему: Общее правило\./);
  assert.deepEqual(bubbles(html).slice(-2), ['я: Sí, he ido al cine.', '¡Qué bien!']);
  assert.match(footer(start([cinema], {thread: chat}).answer('voy')), /Вспомни форму «я»\./);
});

const door = ask('No. Cuando ___, la puerta ya ___.', ['llegué se había cerrado'], {gapParts: ['No. Cuando ', ', la puerta ya ', '.'], gapWordCounts: [1, 3], retryHint: 'Дверь закрылась первой.',
  mistakes: {'llegó': {note: 'Это форма «он».', reply: '¿Quién?'}, 'se cerró': {note: 'Так вышло, что она закрылась при тебе.', reply: '¿Tú la viste?'}}});

test('реплика и пояснение находятся по одному пропуску, даже если слов меньше, чем нужно', () => {
  let r = start([door], {thread: chat}), html = r.answer('llegó se había cerrado', ['llegó', 'se había cerrado']);
  assert.deepEqual(bubbles(html), ['я: ✗ No. Cuando llegó, la puerta ya se había cerrado.', '¿Quién?']);
  assert.match(footer(html), /Это форма «он»\./);
  r = start([door], {thread: chat}); html = r.answer('llegué se cerró', ['llegué', 'se cerró']);
  assert.deepEqual(bubbles(html), ['я: ✗ No. Cuando llegué, la puerta ya se cerró.', '¿Tú la viste?']);
  html = r.answer('llegué se había cerrado', ['llegué', 'se había cerrado']);
  assert.equal(bubbles(html).at(-1), 'я: No. Cuando llegué, la puerta ya se había cerrado.');
});

test('вопрос о переписке в ленту не попадает, а перечитать её можно', () => {
  const r = start([ask('___ la verdad.', ['Es'], {aside: true}), cinema, ask('Она вышла из дома?', ['да'], {options: ['да', 'нет'], interaction: 'choice', aside: true})], {thread: chat});
  assert.ok(!r.html().includes('gthread'), 'разговор ещё не начался');
  assert.match(footer(r.answer('Era')), /Верный ответ: Es/, 'вторая попытка есть только в самой переписке');
  r.next();
  assert.deepEqual(bubbles(r.html()), ['¿Has salido?']);
  r.answer('he ido'); r.next();
  const html = r.html();
  assert.match(html, /<details class="gthread-fold"><summary>Перечитать переписку<\/summary>/);
  assert.deepEqual(bubbles(html), ['¿Has salido?', 'я: Sí, he ido al cine.', '¡Qué bien!']);
});

test('история складывается из верных фраз, а форма ученика выделена', () => {
  const r = start([
    ask('Ayer ___ la cartera.', ['perdí'], {lines: [{es: 'Fue un día horrible.'}], after: [{es: '¡Qué susto!'}]}),
    ask('___ a la policía.', ['fui', 'llamé'], {}),
    ask('___.', ['después, por suerte, la encontré'], {interaction: 'build', normalize: 'phrase', tiles: ['la', 'después', 'suerte', 'por', 'encontré', 'encontró']}),
    ask('___ todo bien.', ['Terminó'], {})], {thread: story});
  assert.match(footer(r.answer('perdió')), /Верный ответ: perdí/, 'в истории второй попытки нет');
  r.next(); r.answer('llamé'); r.next(); r.answer('después por suerte la encontré');
  assert.equal(r.response().good, true, 'запятых среди плиток нет, и в сборке они не сравниваются');
  r.next();
  const text = r.html().match(/<div class="gthread"[^>]*><p lang="es">(.*?)<\/p>/s)[1];
  assert.equal(text, 'Fue un día horrible. Ayer <b>perdí</b> la cartera. ¡Qué susto! <b>Llamé</b> a la policía. Después, por suerte, la encontré.');
});

test('голосовое сообщение скрывает текст, пока вопрос не решён, а без звука показывает его сразу', () => {
  const quote = {quotes: [{who: 'Nina', es: 'Me dormí.', voice: true}]};
  assert.ok(start([ask('Nina ___.', ['se durmió'], quote)]).html().includes('<p lang="es">Me dormí.</p>'));
  const r = start([ask('Nina ___.', ['se durmió'], quote)], {}, {voiceAudio: {'Me dormí.': 'clip'}});
  assert.match(r.html(), /data-say="Me dormí\."[^]*<details class="gvoice-text"><summary>Показать текст<\/summary>/);
  assert.match(r.answer('se durmió'), /<details class="gvoice-text" open>/);
});

const drawer = ask('Когда это было?', ['сейчас · раньше · сейчас'], {interaction: 'sort', sort: {columns: ['сейчас', 'раньше'], cards: [
  {es: 'Estoy en casa.', column: 0, note: 'Настоящее.'}, {es: 'Estaba en casa.', column: 1, note: 'Прошлое.'}, {es: 'Tengo sueño.', column: 0, note: 'Тоже настоящее.'}]}});

test('сортировка собирается по карточкам и разбирает каждую', () => {
  const r = start([drawer]);
  r.run('gSortPick(0, 0); gSortPick(1, 0);');
  assert.equal(r.response().value, '', 'проверить можно, когда разложены все карточки');
  r.run('gSortPick(1, 1); gSortPick(2, 1); gCheck();');
  const html = r.html();
  assert.equal(r.response().good, false);
  assert.match(footer(html), /Верно: 2 из 3 Общее правило\./);
  assert.deepEqual([...html.matchAll(/<p class="gsort-note">(.*?)<\/p>/g)].map(m => plain(m[1])), ['Верно. Настоящее.', 'Верно. Прошлое.', 'Неверно. Тоже настоящее.']);
  r.next();
  const card = r.run('gErrorCard(gGroups(gUnit())[0], 0, gAttempt(gUnit(), gGroups(gUnit())[0]).responses[0], 1)');
  assert.match(plain(card), /Эти карточки стоят иначе Tengo sueño\. — сейчас Почему/, 'в разборе ошибок видны только неверные карточки');
});

test('одна фраза в разных ситуациях: у каждой своя строка, а ширина полей не подсказывает форму', () => {
  const q = ask('Cuando llegué, Ana ___. Cuando llegué, Ana ___.', ['salió había salido'], {gapParts: ['Cuando llegué, Ana ', '.\nCuando llegué, Ana ', '.'], gapWordCounts: [1, 2], situations: ['Она вышла при тебе.', 'Её уже не было.']});
  const r = start([q]), html = r.html();
  assert.deepEqual([...html.matchAll(/<p class="gsituation-when">(.*?)<\/p>/g)].map(m => m[1]), ['Она вышла при тебе.', 'Её уже не было.']);
  assert.deepEqual([...html.matchAll(/data-gwords="(\d)"/g)].map(m => m[1]), ['2', '2']);
  const wrong = r.answer('había salido había salido', ['había salido', 'había salido']);
  assert.match(footer(wrong), /Верный ответ: salió … había salido Твой ответ: había salido … había salido\./);
  assert.deepEqual([...wrong.matchAll(/aria-label="Ситуация (\d)(, неверно)?"/g)].map(m => !!m[2]), [true, false]);
});

const recommend = {preferred: 'he hecho', message: 'Так тоже говорят', explanation: 'В Испании чаще he hecho.', source: 'https://www.rae.es/'};

test('допустимый вариант одного пропуска засчитан с пояснением и не показан как лучший ответ', () => {
  const q = ask('Hoy ___ la cama y ayer ___ la cena.', ['he hecho hice'], {gapParts: ['Hoy ', ' la cama y ayer ', ' la cena.'], gapWordCounts: [2, 1], answerWarnings: {'hice': recommend}});
  assert.equal(start([q]).answer('he hecho hice', ['he hecho', 'hice']).includes('Так тоже говорят'), false, 'на своём месте hice — просто верный ответ');
  const r = start([q]), html = r.answer('hice hice', ['hice', 'hice']);
  assert.deepEqual([r.response().status, r.response().good], ['almost', true]);
  assert.match(footer(html), /Так тоже говорят .*В Испании чаще he hecho\./);
  assert.match(footer(start([q]).answer('hice he hecho', ['hice', 'he hecho'])), /Верный ответ: he hecho … hice/);
  // Лишнее слово не теряется, даже если его начало похоже на известную ошибку.
  const long = ask('___ mucha gente y él ___ música.', ['Había escuchaba'], {gapParts: ['', ' mucha gente y él ', ' música.'], gapWordCounts: [1, 1],
    mistakes: {'Estaba': {note: 'Здесь нужен глагол hay.'}}, answerWarnings: {'estaba escuchando': {...recommend, preferred: 'escuchaba'}}});
  assert.match(footer(start([long]).answer('Había estaba escuchando', ['Había', 'estaba escuchando'])), /Так тоже говорят/);
  assert.match(footer(start([long]).answer('Estaba estaba escuchando', ['Estaba', 'estaba escuchando'])), /Почему: Здесь нужен глагол hay\./);
  const single = ask('Hoy ___ la cama.', ['he hecho', 'hice'], {answerWarnings: {'hice': recommend}});
  assert.match(footer(start([single]).answer('hacía')), /Верный ответ: he hecho Твой ответ/, 'вариант с пометкой в разборе не назван верным');
});

test('пояснение называет, что именно не так', () => {
  const gaps = ask('Ana ___ y yo ___.', ['llegó salí'], {gapParts: ['Ana ', ' y yo ', '.'], gapWordCounts: [1, 1], mistakes: {'llegué': {note: 'Это форма «я».'}}});
  assert.match(footer(start([gaps]).answer('llegó sali', ['llegó', 'sali'])), /Почему: Не хватает знака ударения: salí\./);
  assert.match(footer(start([gaps]).answer('llegué sali', ['llegué', 'sali'])), /Почему: Это форма «я»\. Не хватает знака ударения: salí\./);
  const build = ask('___.', ['hoy he ido al cine'], {interaction: 'build', normalize: 'phrase', tiles: ['hoy', 'he', 'ido', 'al', 'cine', 'has'], mistakes: {'has': {note: 'Это форма «ты».'}}});
  assert.match(footer(start([build]).answer('hoy he al ido cine')), /Почему: Слова выбраны верно, но порядок другой\./);
  assert.match(footer(start([build]).answer('hoy he ido')), /Почему: Во фразе не хватает слов\./);
  assert.match(footer(start([build]).answer('hoy has ido al cine')), /Почему: Это форма «ты»\./);
  assert.match(footer(start([ask('Hoy ___ una carta.', ['he escrito'])]).answer('he escribido')), /Почему: У глагола escribir особое причастие/, 'форма с ошибкой узнаётся и без записи в mistakes');
});

const own = ask('Расскажи о вчерашнем дне.', ['Ayer fui al parque y hacía sol.'], {interaction: 'own', own: {needs: [{label: 'Два события: indefinido', tense: 'indefinido', count: 2}, {label: 'Фон: imperfecto', tense: 'imperfecto'}]}});

test('ответ своими словами проверяется по формам, и его можно исправить', () => {
  const r = start([own]);
  assert.match(plain(r.html()), /Два события: indefinido 0 из 2 Фон: imperfecto/);
  let html = r.answer('Ayer yo fuí al parque.');
  assert.equal(r.response().checked, false);
  assert.match(footer(html), /Попробуй ещё раз fuí → fui\./);
  html = r.answer('Ayer fui al parque, comí un helado y hacía sol.');
  assert.match(footer(html), /Теперь верно .*Формы в твоём ответе: fui, comí, hacía\./);
  assert.ok(html.includes('Как мог бы звучать ответ') && html.includes('Ayer fui al parque y hacía sol.'));
  assert.equal(r.response().good, false, 'в счёт идёт первый ответ');
  const part = start([own]);
  assert.match(footer(part.answer('Ayer fui al parque.')), /Формы верные, но выполнено не всё .*Не хватает: два события: indefinido; фон: imperfecto\./);
  assert.equal(part.response().status, 'almost');
  assert.match(footer(start([own]).answer('Un parque muy bonito.')), /В ответе пока нет ни одной нужной формы\./);
});

test('требования к своему тексту: лицо, отрицание, вопрос, слово', () => {
  const run = context([]), done = (need, text) => run(`gOwnNeeds({own: {needs: [${JSON.stringify({label: 'x', ...need})}]}}, ${JSON.stringify(text)})[0].done`);
  assert.deepEqual([done({tense: 'perfecto', self: true}, 'Ana ha comido.'), done({tense: 'perfecto', self: true}, 'He comido.'), done({tense: 'perfecto', self: true}, 'Hemos comido.')], [false, true, true]);
  assert.deepEqual([done({no: true}, 'He comido.'), done({no: true}, 'No he comido.')], [false, true]);
  assert.deepEqual([done({question: true}, 'Has comido.'), done({question: true}, '¿Has comido?')], [false, true]);
  assert.deepEqual([done({words: ['ya', 'todavía no']}, 'Yo he comido.'), done({words: ['ya', 'todavía no']}, 'Todavía no he comido.')], [false, true]);
  assert.deepEqual([done({tense: 'indefinido', count: 2}, 'Ayer comí y comí.'), done({tense: 'indefinido', count: 2}, 'Ayer comí y dormí.')], [false, true], 'одна форма дважды — всё ещё одна');
});

test('шаги видны во вступлении и над вопросом', () => {
  const r = start([cinema, drawer, own], {stages: [{at: 0, name: 'Вспомни'}, {at: 1, name: 'Заметь'}]});
  assert.match(plain(r.html()), /Вспомни · вопрос 1 из 3/);
  r.answer('he ido'); r.next();
  assert.match(plain(r.html()), /Заметь · вопрос 2 из 3/);
  r.run('gMove(-1); gMove(-1);');
  assert.match(plain(r.html()), /3 задания Вспомни · 1 Заметь · 2/);
});

test('знак перед пропуском переносится вместе с ним', () => {
  assert.match(start([ask('¿___ ya?', ['Has comido'])]).html(), /<span class="ggap-control">¿<label/);
  assert.match(start([ask('Hola. ¿___ y ___?', ['comes bebes'], {gapParts: ['Hola. ¿', ' y ', '?'], gapWordCounts: [1, 1]})]).html(), /Hola\. <span class="ggap-control">¿<input/);
  assert.match(start([ask('Dice: «¿___?».', ['Has comido'], {options: ['Has comido', 'He comido'], interaction: 'gap-choice'})]).html(), /<span class="gblank-quoted">«¿<span class="gblank"/);
});

test('во всех юнитах верные ответы приняты, ошибки узнаны, а образцы своих ответов без ошибок', () => {
  const run = context(practiceUnits), problems = JSON.parse(run(`JSON.stringify((() => {
    const out = [];
    COURSE.grammar.forEach((u, ui) => u.exercises.filter(gPractice).forEach((g, gi) => g.questions.forEach((q, qi) => {
      const say = (text, value) => out.push([g.id, qi + 1, text, value].join(' | ')), check = value => grammarResult(q, value, g);
      for (const a of q.answers) {
        const got = check(a), soft = !!q.answerWarnings?.[a];
        if (!got.good || (got.status === 'almost') !== soft) say(soft ? 'вариант без пометки' : 'верный ответ не принят', a);
      }
      const right = q.gapParts && q.answers.map(a => gGapValues(q, a)), put = (row, i, v) => row.map((x, k) => k === i ? v : x).join(' ');
      for (const [key, w] of Object.entries(q.answerWarnings || {})) if (right && !q.answers.includes(key)) {
        const row = right.find(r => r.some(v => gSame(v, w.preferred))), at = row?.findIndex(v => gSame(v, w.preferred));
        if (!row || check(put(row, at, key)).status !== 'almost') say('вариант пропуска не пожелтел', key);
      }
      for (const [key, m] of Object.entries(q.mistakes || {})) {
        const tries = right ? right[0].map((v, i) => gSame(v, key) ? '' : put(right[0], i, key)).filter(Boolean) : q.tiles ? [q.answers[0] + ' ' + key] : [key];
        if (!tries.some(value => { const got = check(value); return !got.good && got.explanation?.includes(m.note); })) say('ошибка не узнана', key);
      }
      if (q.own && check(q.answers[0]).status !== 'correct') say('образец не проходит проверку', q.answers[0]);
    })));
    return out;
  })())`));
  assert.deepEqual(problems, []);
  assert.deepEqual(practiceUnits.map(u => u.number), [58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70]);
});

test('под описанием ситуации стоит прямое задание, а после проверки и у своих вопросов его нет', () => {
  const task = (question, extra) => start([question], extra).html().match(/<p class="gtask">(.*?)<\/p>/)?.[1] || '';
  assert.equal(task(ask('Hoy ___ mucho.', ['he comido'])), 'Заполни пропуск');
  assert.equal(task(door), 'Заполни пропуски');
  assert.equal(task(ask('___.', ['he ido'], {interaction: 'build', normalize: 'phrase', tiles: ['he', 'ido', 'ha']})), 'Собери фразу');
  assert.equal(task(ask('___', ['Sí.'], {interaction: 'choice', options: ['Sí.', 'No.']})), 'Выбери ответ');
  assert.equal(task(ask('Кто пришёл?', ['Ана'], {interaction: 'choice', options: ['Ана', 'Хуан']})), '');
  const fix = {sourceLabel: 'Фраза с ошибкой', sourceParts: ['Ayer ', 'iba', ' al cine.']};
  assert.equal(task(ask('Ayer ___ al cine.', ['fui'], fix)), 'Исправь выделенное слово');
  assert.equal(task(ask('Ayer ___ al cine.', ['fui'], {...fix, context: 'Исправь глагол.'})), '');
  assert.ok(!start([ask('Hoy ___ mucho.', ['he comido'])]).answer('he comido').includes('class="gtask"'));
});

test('в юнитах 58–70 нет шага, где непонятно, что делать, и серый текст не перечисляет ответы', () => {
  for (const u of practiceUnits) for (const g of u.exercises) {
    const run = context([u]);
    g.questions.forEach((q, i) => {
      const task = run(`gTask(COURSE.grammar[0].exercises.find(g => g.id === ${JSON.stringify(g.id)}).questions[${i}], {})`);
      assert.ok(task || q.own || q.sort || /[а-яё]/i.test(q.prompt) || /исправь/i.test(q.context), `${g.id} №${i + 1}`);
      assert.ok(!(q.inputFormat || g.inputFormat)?.placeholder?.includes('/'), `${g.id} №${i + 1}: варианты в поле ответа`);
    });
  }
});

test('верные ответы, которые раньше считались ошибкой, приняты', () => {
  const cases = [['58.1', 2, 'me lavé desayuné le escribí'], ['58.1', 8, 'se acabó me acosté'], ['58.1', 9, 'Arturo y Yolanda vivieron en Argentina hasta 1998'],
    ['59.1b', 4, 'se cayó destruyó'], ['59.1c', 5, 'había'], ['59.1c', 7, 'le dijo'], ['59.3', 3, 'Me fui'], ['59.3', 8, 'te fuiste'],
    ['60.3', 3, 'he abierto tu paquete'], ['60.4', 2, 'No me ha dado tiempo a estudiar.'], ['61.2', 3, 'no he estado en Roma'], ['61.4', 1, 'he reservado el hotel'], ['61.4', 3, 'no las he sacado'],
    ['60.3', 3, 'lo he ya abierto'], ['61.4', 1, 'lo he ya reservado'], ['62.5', 1, 'habéis ya probado el cocido'], ['62.5', 3, 'habéis ya ido a Sevilla'],
    ['66.3', 2, 'había ya abierto todavía no había abierto'], ['66.3', 4, 'había ya hecho'], ['66.3', 6, 'se había ya duchado'],
    ['62.2', 2, 'estuve trabajando'], ['62.2', 6, 'no he tenido problemas'], ['62.5', 1, 'habéis probado el cocido'], ['62.5', 3, 'habéis ido a Sevilla'],
    ['63.1', 8, 'vivíamos nos íbamos'], ['63.2', 3, 'tomaban'], ['64.1', 1, 'se fue se iba'], ['64.2', 5, 'Se fue encontró llevó'], ['64.3', 3, 'estaban los llamé'], ['64.3', 3, 'estaban les llamé'],
    ['66.3', 1, 'ya habían desayunado estaban desayunando desayunaron']];
  for (const [id, n, value] of cases) {
    const u = practiceUnits.find(u => u.exercises.some(g => g.id === id)), run = context([u]);
    const result = JSON.parse(run(`(() => { const g = COURSE.grammar[0].exercises.find(g => g.id === ${JSON.stringify(id)}), q = g.questions[${n - 1}]; return JSON.stringify(grammarResult(q, ${JSON.stringify(value)}, g, !q.options && !q.tiles)); })()`));
    assert.equal(result.good, true, `${id} №${n}: ${value}`);
  }
});

test('в своём ответе о будущем соседняя форма засчитывается с пояснением', () => {
  const cases = [['67.4', 8, 'Vas a ganar mucho dinero.', 'futuro simple'], ['68.2', 9, 'Voy a vivir en España y voy a tener un perro.', 'futuro simple'], ['69.2', 11, 'Mañana iré al gimnasio y luego veré una serie.', 'ir a + инфинитив']];
  for (const [id, n, value, trained] of cases) {
    const run = context([practiceUnits.find(u => u.exercises.some(g => g.id === id))]);
    const own = text => JSON.parse(run(`JSON.stringify(grammarOwnResult(COURSE.grammar[0].exercises.find(g => g.id === ${JSON.stringify(id)}).questions[${n - 1}], ${JSON.stringify(text)}))`));
    assert.equal(own(value).status, 'almost', value);
    assert.ok(own(value).warning.explanation.endsWith(`тренирует ${trained}.`));
    assert.equal(own('Hola, buenos días.').status, 'wrong');
  }
});
