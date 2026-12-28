// Движок уроков основного курса на сайте (espanol/site_template.html): сценарии и прежний путь.
// Run with: node --test tests/site_course.test.cjs
// Чек-лист приёмки доводки A0–A1 (docs/a0_a1_fixes_plan.md) — тесты с пометкой «приёмка N».
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {ROOT, SIG_CODE, siteData, siteDataFrom, context} = require('../tools/site_vm.cjs');

// Уроки сайта так, как их получает страница (без картинок: они тесту не нужны).
const site = siteData();
const J = (run, code) => JSON.parse(run(`JSON.stringify(${code})`));
const word = (es, ru) => ({es, ru, pron: '', emoji: '', pos: 'noun', say: es, srs: true});
const idx = (run, id) => run(`LESSONS.findIndex(L => L.id === ${JSON.stringify(id)})`);
const sigs = run => J(run, 'S.steps.map(s => s.type + (s.mode ? ":" + s.mode : ""))');
// Сессия задания из теста: newSession движка с одним шагом и его начальным состоянием.
const session = (run, step, state) => run(`S = newSession({kind: "review", pool: [], steps: [${JSON.stringify(step)}]}); S.state = ${JSON.stringify(state)}`);
const sounds = run => { run('SFX = []; sfx = ok => SFX.push(ok)'); return () => J(run, 'SFX'); };

// Маленький курс: тема 0 со словами и тема 1 с уроками теста — через тот же конвейер YAML → site_data.
const BASE = {id: 'base', lessons: [{id: 'w', kind: 'vocab', vocab: ['el café — кофе', 'sí — да', 'no — нет', 'gracias — спасибо',
  'bien — хорошо', 'mal — плохо', 'regular — так себе', 'hola — привет', 'adiós — пока', 'por favor — пожалуйста', 'un — один (артикль)']}]};
const mini = (lessons, skills = {}) => siteDataFrom([BASE, {id: 'u', lessons}], skills);
const MORNING = {dialogue: {id: 'morning', title: 'Утром', lines: ['Lucía: Bien, gracias. | Хорошо, спасибо.']}};
const EVENING = {dialogue: {id: 'evening', title: 'Вечером', lines: ['Lucía: Regular. | Так себе.']}};

test('the former review and dictionary tabs return to the home page', () => {
  const run = context(site);
  assert.deepEqual(J(run, 'Array.from(tabsBar().matchAll(/data-tab="([^"]+)"/g), m => m[1])'), ['home', 'course', 'stats']);
  for (const tab of ['review', 'words']) {
    assert.deepEqual(J(run, `navMigrate({tab:"${tab}", mode:"lesson", level:"A1"})`), {tab: 'home'});
  }
  run('P.words.hola = {s: 1, due: 0}');
  assert.doesNotMatch(run('courseView()'), /data-review/);
});

test('video section: one page with the series, episodes from data and the word card inside the player', () => {
  const cues = [{start: 1, end: 2, es: "Hola.", ru: "Привет.", spans: [["Hola", "hola", "привет", "Приветствие."]]}];
  const run = context({...site, videos: [
    {id: "lesson-a", title: "Serie · 01. Uno", level: "A2", interactive: true, segments: [], minutes: 24, player: {cues, src: "x.mp4"}},
    {id: "lesson-b", title: "Aparte", level: "A1", interactive: true, segments: [], player: {cues, youtube: "abc"}}],
    videoSeries: [{id: "s", title: "Serie", level: "A2", description: "Про друзей", episodes: [{title: "Uno", video: "lesson-a"}, {title: "Dos", video: null}]}]});
  const page = run('videosView()');
  assert.match(page, /<h1>Разбор видео<\/h1>[\s\S]*Сериал, уровень A2[\s\S]*Про друзей[\s\S]*24 минуты[\s\S]*Открыта 1 из 2[\s\S]*Пока недоступны[\s\S]*Dos[\s\S]*Другие видео[\s\S]*Aparte/);
  run('view.video = "lesson-a"');
  const episode = run('videoView()');
  assert.match(episode, /серия 1 из 2[\s\S]*<h1 lang="es">Uno<\/h1>[\s\S]*data-study-video[\s\S]*Повторить реплику[\s\S]*data-study-surface[\s\S]*Следующая серия[\s\S]*Dos[\s\S]*Пока недоступна[\s\S]*<\/section><\/div>$/);
  run('view.video = "lesson-b"');
  assert.match(run('videoView()'), /<h1 lang="es">Aparte<\/h1>[\s\S]*data-study-youtube/);
  assert.doesNotMatch(run('videoView()'), /Следующая серия/);
  for (const tab of ["videos", "video-level", "video-series"]) assert.equal(run(`restoreVideoRoute({tab: "${tab}", videoLevel: "A2", videoSeries: "s"}); view.tab`), "videos");
  assert.equal(run('restoreVideoRoute({tab: "video", video: "lesson-a"}); view.tab + view.video'), "videolesson-a");
});

test('home card offers the same lesson as the course page and lists every open level', () => {
  const run = context({...site, videos: []});
  assert.match(run('homeView()'), /<button class="btn" data-lesson="0">Начать урок</);
  assert.match(run('homeView()'), /class="home-photo" src="academy\/home-(morning|day|evening|night)\.webp"/);
  assert.deepEqual(J(run, "[0, 4, 5, 10, 11, 16, 17, 21, 22, 23].map(homePhoto)").map(x => x.slice(5)),
    ["night", "night", "morning", "morning", "day", "day", "evening", "evening", "night", "night"]);
  run('for (let i = 0; i < 3; i++) P.done[LESSONS[i].id] = {stars: 3, acc: 95};');
  const html = run('homeView()');
  assert.match(html, /Озвучка: <a href="https:\/\/elevenlabs\.io"/);     // условие бесплатного тарифа: подпись у записей
  assert.match(html, /data-lesson="3">Продолжить</);
  assert.match(run('courseView()'), /data-lesson="3">Продолжить</);
  assert.ok(html.indexOf('home-levels') < html.indexOf('home-resume'), 'уровни стоят выше текущего урока');
  assert.deepEqual(Array.from(html.matchAll(/data-level="([^"]+)"/g), m => m[1]), JSON.parse(run('JSON.stringify(LEVELS.filter(l => levelStats(l).n && !levelStats(l).closed))')));
  for (const tab of ['grammar', 'books']) assert.ok(html.includes(`data-tab="${tab}"`));
  // Уровень, которого ещё нет, — карточка-заглушка без кнопки.
  assert.match(html, /<li><div class="home-next">(?:(?!<\/li>)[^])*<b>C1<\/b><small>Скоро<\/small>/);
  // У каждого уровня своя картина: ни одна не повторяет другую и картины главной.
  const art = path.join(__dirname, "../espanol/site_src/academy");
  const pics = [...["A0", "A1", "A2", "B1", "B2", "C1"].flatMap(l => [l, l + "-card"]), "home-morning", "home-day", "home-evening", "home-night"].map(n => fs.readFileSync(path.join(art, n + ".webp")).toString("base64"));
  assert.equal(new Set(pics).size, pics.length);
});

test('legacy lesson keeps the old order: all words, explanation with its exercise, then practice', () => {
  const legacy = {n: 1, id: 't/legacy', unit: 1, level: 'A0', kind: 'vocab', kindLabel: 'Лексика', emoji: '📚', title: 'Legacy',
    goal: '', scripted: false, words: [word('la casa', 'дом'), word('el perro', 'собака'), word('el gato', 'кот')],
    blocks: [{t: 'text', html: 'Короткий текст.'}, {t: 'exercise', title: 'Переведите', items: [
      {q: 'дом', a: 'la casa', qp: 'дом', ap: 'la casa'}, {q: 'собака', a: 'el perro', qp: 'собака', ap: 'el perro'},
      {q: 'кот', a: 'el gato', qp: 'кот', ap: 'el gato'}]}],
    quiz: [{q: '?', options: ['a', 'b', 'c'], correct: 0, shuffle: true, explain: ''}], sentences: []};
  const run = context({lessons: [legacy], units: [{number: 1, title: 'T', level: 'A0', goals: []}], intervals: [1, 3]});
  run('startLesson(0)');
  assert.deepEqual(sigs(run), ['intro', 'word', 'word', 'word', 'mc:ex', 'mc:ex', 'mc:ex', 'mc:quiz']);
});

test('scripted lesson interleaves word portions with tasks', () => {
  const run = context(site);
  const i = idx(run, 'saludos/vocab1');
  run(`startLesson(${i})`);
  const types = J(run, 'S.steps.map(s => s.type)');
  const graded = ['mc', 'write', 'match', 'sort', 'build', 'mf'];
  const firstTask = types.findIndex(t => graded.includes(t)), lastWord = types.lastIndexOf('word');
  assert.ok(types.indexOf('word') < firstTask && firstTask < lastWord, types.join(' '));
  assert.ok(!types.includes('task'), 'в сценарии нет заданий-самопроверок');
  assert.ok(types.includes('write') && types.includes('match'));
  // Каждое слово появляется карточкой до задания, где оно — верный ответ.
  const order = J(run, 'S.steps.map(s => s.type === "word" ? "W:" + s.word.es : s.type === "mc" && s.plain ? "A:" + s.plain[s.correct] : s.type === "write" ? "A:" + s.a[0] : "")');
  for (const w of site.lessons[i].words) {
    const card = order.indexOf('W:' + w.es), core = w.es.toLowerCase();
    const used = order.findIndex(x => x.startsWith('A:') && x.toLowerCase().includes(core));
    if (used >= 0) assert.ok(card < used, `${w.es}: карточка ${card}, задание ${used}`);
  }
});

test('ECD stage 7.3 folio includes all displayed A0/A1 lessons and results, not A2 or review', () => {
  const run = context(site, {speech: true});
  const i = idx(run, 'saludos/vocab1');
  run(`startLesson(${i})`);
  assert.ok(run('S.steps.length') >= 22);
  assert.match(run('playerView()'), /class="player course-folio"/);
  run('S.at = S.steps.findIndex(s => s.type === "word"); S.state = null; S.steps[S.at].word.img = "i/test.webp"; S.steps[S.at].word.imgBig = true');
  assert.match(run('playerView()'), /data-folio-art aria-haspopup="dialog"/);
  assert.match(run('playerView()'), /<dialog class="folio-art-dialog"/);
  assert.equal(run('courseFolio({kind:"review", li:S.li})'), false);
  assert.equal(run('courseFolio({kind:"result", from:"review", li:S.li})'), false);
  assert.equal(run('courseFolio({kind:"result", from:"lesson", li:S.li})'), true);
  assert.equal(run('LESSONS.every((L, li) => courseFolio({kind:"lesson", li}) === ["A0", "A1"].includes(levelOf(li)))'), true);
  const all = J(run, 'LESSONS.map((L, li) => ({li, id:L.id, level:levelOf(li)}))');
  assert.ok(all.filter(L => ['A0','A1'].includes(L.level)).length >= 155);
  for (const {li, id, level} of all) {
    run(`P=fresh(); LESSONS.slice(0,${li}).forEach(L => { P.done[L.id] = {stars:3}; }); startLesson(${li})`);
    if (['A0','A1'].includes(level)) assert.match(run('playerView()'), /class="player course-folio"/, id);
    else assert.doesNotMatch(run('playerView()'), /course-folio|folio-art/, id);
  }
});

test('lesson screen is split into task and answer, and explanations keep all their text', () => {
  const run = context(site, {speech: true});
  const lost = J(run, `(() => {
    const words = h => h.replace(/<span class="(lbl|ttl[^"]*)">.*?<\\/span>/g, " ").replace(/<[^>]*>/g, " ").match(/[\\p{L}\\d]+/gu) || [];
    const out = [];
    LESSONS.forEach(L => { P.done[L.id] = {stars: 3}; });
    LESSONS.forEach((L, li) => { startLesson(li); for (const st of S.steps.filter(s => s.type === "theory")) {
      const html = theoryStage(st.blocks), have = {};
      if (!html.startsWith('<div class="prompt"><span class="kicker">')) out.push([L.id, "нет верхней части"]);
      for (const w of words(html)) have[w] = (have[w] || 0) + 1;
      const miss = words(theoryHTML(st.blocks)).filter(w => !have[w] || have[w]-- <= 0);
      if (miss.length) out.push([L.id, miss.slice(0, 5)]);
    } });
    return out;
  })()`);
  assert.deepEqual(lost, []);
  run(`startLesson(${idx(run, 'saludos/vocab1')})`);
  for (const type of ['word', 'theory', 'mc', 'match', 'build', 'write', 'sort']) {
    const at = run(`S.steps.findIndex(s => s.type === ${JSON.stringify(type)})`);
    assert.ok(at >= 0, type);
    run(`S.at = ${at}; S.state = null`);
    const html = run('playerView()');
    assert.match(html, new RegExp(`data-lesson-view="${type}"`));
    assert.match(html, /class="prompt">[\s\S]*class="answers">/, type);
    assert.match(html, /class="ptitle" data-ctx aria-expanded="(true|false)" aria-controls="pctx"><small>A0 · Тема \d+ · Урок \d+<\/small><b>[^<]+<\/b>/);
  }
});

test('ECD course map keeps lesson order, indices, and access, with scoped topic navigation', () => {
  const run = context(site);
  for (const level of ['A0','A1','A2']) {
    run(`view.level = ${JSON.stringify(level)}`);
    const html = run('courseView()');
    const pages = [...html.matchAll(/data-ac-topic="(\d+)"/g)].map(m => run("view.academyTopic = '" + m[1] + "'; courseView()"));
    const rows = [...pages.join("").matchAll(/class="step [^"]+" data-lesson="(\d+)"/g)].map(m => +m[1]);
    assert.deepEqual(rows, J(run, `LESSONS.map((L,i)=>levelOf(i)===${JSON.stringify(level)}?i:-1).filter(i=>i>=0)`));
    assert.equal((html.match(/data-ac-topic=/g)||[]).length, {A0:9,A1:15,A2:19}[level]);
    assert.match(html, new RegExp("academy/" + level + ".webp"));
    const unit = run("COURSE.units.find(u=>u.level===view.level).number");
    const page = run("view.academyTopic = String(" + unit + "); courseView()");
    assert.match(page,/data-ac-back/);
    assert.match(page,new RegExp('id="unit-' + unit + '">'));
    run('view.academyTopic = null');
  }
});

test('приёмка 1, 2, 12: a scripted lesson opens with useful content — no title slide, no random recall', () => {
  const run = context(site);
  for (const L of site.lessons.filter(L => L.scripted)) {
    const i = idx(run, L.id);
    run(`P = fresh(); LESSONS.slice(0, ${i}).forEach(L => { P.done[L.id] = {stars: 3}; }); startLesson(${i})`);
    const steps = J(run, 'S.steps.map(s => ({type: s.type, recall: !!s.recall, review: !!s.review}))');
    assert.notEqual(steps[0].type, 'intro', `${L.id}: титульный слайд`);
    assert.ok(!steps.some(s => s.recall), `${L.id}: случайное «Вспомним»`);
    const firstBlock = L.blocks[0]?.t;
    if (['choose', 'write', 'match', 'sort', 'build'].includes(firstBlock)) assert.ok(['mc', 'write', 'match', 'sort', 'build'].includes(steps[0].type), `${L.id}: практика начинается с задания`);
  }
  // Шапка плеера: уровень, тема, номер, название и цель урока.
  const i = idx(run, 'presentarse/vocab');
  run(`startLesson(${i})`);
  const html = run('playerView()');
  assert.match(html, /<small>A0 · Тема 3 · Урок \d+<\/small><b>Как тебя зовут\?<\/b>/);
  assert.match(html, /id="pctx"><b>Цель:<\/b> представиться/);
});

test('typed answers: accents soft, meaning accents and ñ strict, article and punctuation hints', () => {
  const run = context(site);
  const r = (a, typed, accents = 'soft', extra = {}) => J(run, `writeResult(${JSON.stringify({a, accents, ...extra})}, ${JSON.stringify(typed)})`);
  assert.equal(r(['Buenos días'], '¡buenos días!').ok, true);
  assert.deepEqual(r(['Buenos días'], 'buenos dias'), {ok: true, almost: true, match: 'Buenos días'});
  assert.equal(r(['Buenos días'], 'buenos dias', 'strict').ok, false);
  assert.equal(r(['¿Y tú?'], 'y tu').ok, false);
  assert.match(r(['¿Y tú?'], 'y tu').why, /ударения меняет смысл/);
  assert.equal(r(['el año'], 'el ano').ok, false);
  assert.match(r(['el año'], 'el ano').why, /ñ/);
  assert.match(r(['la mesa'], 'el mesa').why, /артикль другой/);
  assert.match(r(['la mesa'], 'mesa').why, /Нужен артикль/);
  assert.match(r(['mesa'], 'la mesa').why, /артикль не нужен/);
  assert.equal(r(['Muchas gracias', 'Gracias'], 'GRACIAS').ok, true);
  assert.equal(r(['Perdón'], 'perdon').almost, true);
});

test('приёмка 5: typed mistakes get a precise reason — author map first, then the nearest accepted answer', () => {
  const run = context(site);
  const why = (a, typed, extra = {}) => J(run, `writeResult(${JSON.stringify({a, accents: 'soft', ...extra})}, ${JSON.stringify(typed)}).why`);
  const coffee = ['Un café, por favor', 'Hola, un café, por favor', 'Buenos días, un café, por favor'];
  // Без авторской карты: неопределённый артикль и ударение вместе.
  assert.match(why(coffee, 'el cafe por favor'), /неопределённый артикль \(un, una\), а не el.*ударения/);
  // Авторская карта ожидаемых ошибок важнее (пояснение без ещё не пройденного правила).
  assert.deepEqual(why(coffee, 'El café, por favor', {mistakes: {'el cafe por favor': 'В готовой фразе — <b>un café</b>.'}}), {html: 'В готовой фразе — <b>un café</b>.'});
  // «Не хватает слова» не говорим, если другой допустимый ответ той же длины.
  assert.doesNotMatch(why(['Hola, buenos días', 'Buenos días'], 'buenos tardes'), /Не хватает/);
  assert.match(why(['Me llamo Lucía'], 'me llamo'), /Не хватает слов.*все ли части ответа/);
  assert.match(why(['Me llamo Lucía'], 'llamo me lucía'), /Измените порядок слов/);
  assert.match(why(['Muchas gracias'], 'muchas grasias'), /как пишется слово «grasias»/);
  run('FORMS["soy"] = "ser"; FORMS["eres"] = "ser"; WORDS.set("ser", {es: "ser", pos: "verb"})');
  assert.match(why(['Yo soy Ana'], 'yo eres ana'), /другая форма глагола/);
});

test('A0 morning greeting states what to write and gives a specific hint after the first mistake', () => {
  const run = context(site);
  run(`startLesson(${idx(run, 'saludos/drill_usted')}); S.at = S.steps.findIndex(st => st.type === "write" && st.a[0].startsWith("Buenos días")); S.state = null; playerView()`);
  assert.match(run('playerView()'), /Доброе утро, сеньор Гарсия.*приветствие с обращением/);
  run('S.state.value = "buenas dias"; writeCheck()');
  assert.match(run('playerView()'), /Утреннее приветствие — <b>buenos días<\/b>.*добавьте обращение «сеньор»/);
  assert.doesNotMatch(run('playerView()'), /сравните с образцом/i);
  run('S.state.value = "Buenos días, señor"; writeCheck()');
  assert.equal(run('S.state.result'), 'good');
});

// ENG-10: с третьей ступени слово повторяется вводом (существительное — с артиклем), ошибка снимает две ступени.
test('ENG-04: ответы цифрами сравниваются по смыслу — время, телефон, число, дата', () => {
  const run = context(site);
  const r = (a, typed, as) => J(run, `writeResult(${JSON.stringify({a, accents: 'soft', as})}, ${JSON.stringify(typed)})`);
  for (const t of ['3:30', '03:30', '3.30', '3 30', '330', '15:30']) assert.equal(r(['3:30'], t, 'time').ok, true, t);
  assert.equal(r(['3:30'], '3:40', 'time').ok, false);
  assert.equal(r(['3:30'], '03:30').ok, false, 'без answer: time — как раньше, по тексту');
  for (const t of ['648 20 71 93', '648-207-193', '648207193']) assert.equal(r(['648 207 193'], t, 'phone').ok, true, t);
  assert.equal(r(['648 207 193'], '648 207 194', 'phone').ok, false);
  assert.equal(r(['3.5'], '03/05', 'date').ok, true);
  assert.equal(r(['27'], '2 7', 'number').ok, true);
  assert.equal(r(['27'], 'veintisiete', 'number').ok, false);
});

test('ENG-07, A8: спорный ответ можно отметить — оценка не меняется, ответ попадает в «Спорные ответы»', () => {
  const run = context(site);
  const step = {type: 'write', a: ['Un café, por favor'], q: 'Попросите кофе', show: 'Un café, por favor', key: 'u/l#1.1'};
  session(run, step, {value: '', tries: 0, n: 0, err: 0, miss: 0, helps: 0, here: 0});
  run('S.state.value = "Quiero café"; writeCheck(); S.state.value = "Quiero café"; writeCheck()');
  assert.equal(run('S.state.result'), 'bad');
  assert.match(run('stepFoot(S.steps[S.at])'), /Мой ответ тоже верный\?/);
  run('addReport(S.steps[S.at], S.state.value); S.state.reported = true');
  assert.equal(run('S.outcomes[0].outcome'), 'bad', 'оценка не меняется');
  assert.deepEqual(J(run, 'P.reports.map(r => [r.k, r.a, r.m])'), [['u/l#1.1', 'Quiero café', 'Un café, por favor']]);
  run('addReport(S.steps[S.at], "Quiero café")');
  assert.equal(run('P.reports.length'), 1, 'повтор не дублируется');
  assert.match(run('reportsPanel()'), /Спорные ответы[\s\S]*Quiero café/);
  assert.match(run('stepFoot(S.steps[S.at])'), /Ответ сохранён/);
});

test('ENG-01, ENG-02, ENG-05, ENG-12: сброс не отменяется старой копией, ошибка в слове не теряется, старый опыт по дням не теряется', () => {
  const run = context(site);
  const old = {done: {'saludos/vocab1': {stars: 3, acc: 90, at: '2026-11-01'}}, words: {hola: {s: 3, due: 20500}}, xp: 120,
    days: {'2026-11-01': 120}, skills: {greeting_time: {s: 2, due: 20500, ok: 3, err: 0, n: 2, seen: []}}};
  // 1. Сброс + старая копия сервера: сброшенное не возвращается.
  run('resetProgress()');
  const reset = J(run, 'P');
  assert.ok(reset.resetAt > 0 && !Object.keys(reset.done).length);
  const m1 = J(run, `mergeProgress(P, ${JSON.stringify(old)})`);
  assert.deepEqual([Object.keys(m1.done).length, Object.keys(m1.words).length, m1.xp], [0, 0, 0]);
  // 2. Сброс + старое устройство: его копия (без resetAt) сливается с записью сервера после сброса — побеждает сброс.
  const m2 = J(run, `mergeProgress(${JSON.stringify(old)}, ${JSON.stringify(reset)})`);
  assert.equal(Object.keys(m2.done).length, 0);
  assert.equal(m2.resetAt, reset.resetAt);
  // 3. Ошибка в слове (ступень снизилась) + на сервере старая высокая ступень: побеждает последний ответ.
  run(`P = Object.assign(fresh(), ${JSON.stringify(old)}); P.words.hola = {s: 1, due: 1, t: nowMin()}`);
  assert.equal(J(run, `mergeProgress(P, ${JSON.stringify(old)})`).words.hola.s, 1);
  assert.equal(J(run, `mergeProgress(${JSON.stringify(old)}, P)`).words.hola.s, 1);
  // 4. Опыт с двух устройств в разные дни складывается.
  const a = {...old, xp: 150, days: {'2026-11-01': 120, '2026-11-02': 30}}, b = {...old, xp: 170, days: {'2026-11-01': 120, '2026-11-03': 50}};
  assert.equal(J(run, `mergeProgress(${JSON.stringify(a)}, ${JSON.stringify(b)})`).xp, 200);
  // 5. Запись без schema (прежний формат) читается; сжатая запись разворачивается без потерь.
  const rich = J(run, `Object.assign(fresh(), ${JSON.stringify({...old, ver: {'saludos/vocab1': {v: 3, stars: 2, acc: 80, at: '2026-11-02', noaudio: 1}},
    done: {...old.done, 'saludos/vocab2': {stars: 1, acc: 0, at: '2026-11-02', joined: true}}, words: {hola: {s: 3, due: 20500, t: 29380000}},
    skills: {greeting_time: {s: 2, due: 20500, ok: 3, err: 1, n: 2, last: '2026-11-02', seen: ['a#1.1', 'b#2.2']}}})})`);
  const packed = J(run, `pack(${JSON.stringify(rich)})`);
  assert.equal(packed.schema, 3);
  assert.ok(Array.isArray(packed.days) && typeof packed.z.done === 'string' && !Object.keys(packed.done).length);
  assert.deepEqual(J(run, `unpack(${JSON.stringify(packed)})`), {...rich, schema: 3});
  assert.deepEqual(J(run, `unpack(${JSON.stringify(old)})`), old, 'прежний формат — как есть');
  const storage = new Map([['espanol-cada-dia.v1', JSON.stringify(packed)]]);
  const run2 = context(site, storage);
  assert.equal(run2('P.done["saludos/vocab1"].stars'), 3);
  assert.equal(run2('P.words.hola.t'), 29380000);
  assert.equal(run2('P.days["2026-11-01"]'), 120);
});

test('Запись прогресса, схема 3: весь курс и вся грамматика — без потерь и с запасом до предела сервера', () => {
  const run = context(site);
  const full = J(run, `(() => { const p = fresh(); const at = k => numDay(20700 + Math.floor(k / 4));
    LESSONS.forEach((L, i) => { const d = {stars: 1 + i % 3, acc: 60 + i % 41, at: at(i)};
      p.done[L.id] = i % 50 === 7 ? {...d, placement: true} : i % 50 === 8 ? {...d, joined: true} : d;
      if (i % 50 !== 7) p.ver[L.id] = i % 9 ? {v: L.version || 1, ...d} : {v: 2, stars: 1, acc: 50, at: at(i + 40), noaudio: 1};
      L.words.forEach((w, k) => { p.words[w.es] = i % 5 ? {s: 0, due: 0, t: 29800000 + i * 380} : {s: k % 6, due: 20700 + (i * 7 + k) % 400, t: 29800000 + i * 390 + k}; }); });
    Object.keys(COURSE.skills || {}).forEach((s, k) => { p.skills[s] = {s: 3, due: 20800, ok: 12, err: 3, n: 6, last: at(k), seen: [1, 2, 3, 4, 5, 6].map(n => keyHash(s + n))}; });
    for (let u = 1; u <= 130; u++) for (let g = 1; g <= 8; g++) { p.grammar[String(u).padStart(3, "0") + "_unidad_de_ejemplo/" + u + "." + g] = {correct: g, total: 8};
      p.grammarRead[String(u).padStart(3, "0") + "_unidad_de_ejemplo/section:" + g] = true; }
    return p; })()`);
  const packed = J(run, `pack(${JSON.stringify(full)})`);
  assert.deepEqual(J(run, `unpack(${JSON.stringify(packed)})`), full);
  assert.deepEqual(J(run, `pack(unpack(${JSON.stringify(packed)}))`), packed, 'повторная запись не меняется');
  assert.ok(!Object.keys(packed.done).length && !Object.keys(packed.words).length, 'у ключей курса нет совпавших хешей');
  const size = Buffer.byteLength(JSON.stringify(packed));
  assert.ok(size < 128 * 1024, `запись ${size} байт — больше половины предела сервера (MAX_BODY)`);
  if (process.env.PROGRESS_SIZE) console.log('запись прогресса, байт:', size, 'без сжатия:', Buffer.byteLength(JSON.stringify(full)));
});

test('Запись прогресса: хеши заданий у навыков — одной строкой, прежние записи и записи прежней вкладки читаются', () => {
  const run = context(site);
  const seen = ['1z141z3', 'v6s8j9', '1', 'zz', '1kdj3b7', 'abc12'], tag = Object.keys(site.skills)[0];
  const skill = {s: 3, due: 20800, ok: 12, err: 3, n: 6, last: '2026-11-02', seen};
  const packed = J(run, `pack(Object.assign(fresh(), {skills: {${tag}: ${JSON.stringify(skill)}}}))`);
  const row = packed.skills[tag];
  assert.equal(row.length, 7);
  assert.equal(row[6].length, 36);
  const read = list => J(run, `unpack(${JSON.stringify({...packed, skills: {[tag]: [...row.slice(0, 6), ...list]}})})`).skills[tag].seen;
  assert.deepEqual(read([row[6]]), seen);
  assert.deepEqual(read(seen), seen, 'прежний формат — хеши по одному');
  assert.deepEqual(read(['1kdj3b8', row[6]]), ['1kdj3b8', ...seen], 'прежняя вкладка дописала свой хеш перед строкой');
  for (const list of [[], ['v6s8j9'], ['a#1.1', 'b#2.2'], ['v6s8j9', 'saludos/vocab1#1.1'], ['0', 'zzzzzzz']]) {
    const one = J(run, `unpack(pack(Object.assign(fresh(), {skills: {${tag}: ${JSON.stringify({...skill, seen: list})}}})))`).skills[tag].seen;
    assert.deepEqual(one, list);
  }
  // Настоящие хеши движка: у ключей заданий курса они обратимы.
  assert.ok(run(`LESSONS.slice(0, 400).every(L => { const h = [1, 2].map(n => keyHash(L.id + "#1." + n)); return unpackSeen(packSeen(h)).join() === h.join(); })`));
});

test('Запись прогресса, схема 3: чужие ключи, странные значения и открытая вкладка прежней версии ничего не теряют', () => {
  const run = context(site);
  const id = run('LESSONS[0].id'), es = run('LESSONS.find(L => L.words.length).words[0].es');
  const odd = {...J(run, 'fresh()'), done: {[id]: {stars: 7, acc: 90, at: '2026-11-01'}, 'gone/lesson': {stars: 2, acc: 80, at: '2026-11-01'}},
    ver: {[id]: {v: 2, stars: 7, acc: 90, at: '2026-11-01'}, 'gone/lesson': {v: 1, stars: 2, acc: 80, at: '2026-11-01'}},
    words: {[es]: {s: 1, due: 2.5}, 'слово вне курса': {s: 2, due: 20800, t: 29800000}, 'с полем': {s: 1, due: 1, x: 1}, '#abc-_9': {s: 4, due: 20900, t: 29800001}},
    grammar: {'001_a/1.1': {correct: 3, total: 4}, 'без косой': {correct: 1, total: 2}, '001_a/1.2': {correct: 1, total: 2, x: 1}}, grammarRead: {'001_a/section:0': true}};
  assert.deepEqual(J(run, `unpack(pack(${JSON.stringify(odd)}))`), odd);
  // Запись новее страницы: незнакомый хеш остаётся и уходит обратно тем же.
  const small = context({...site, lessons: site.lessons.slice(0, 5)});
  const newer = J(run, `(() => { const p = fresh(); LESSONS.slice(0, 40).forEach(L => { p.done[L.id] = {stars: 3, acc: 95, at: "2026-12-01"}; L.words.forEach(w => { p.words[w.es] = {s: 0, due: 0, t: 29800000}; }); }); return pack(p); })()`);
  assert.deepEqual(J(small, `pack(unpack(${JSON.stringify(newer)}))`), newer);
  // Прежняя страница: свои поля в схеме 2 и непрочитанное z. Новая собирает и то и другое, свежий ответ в слове побеждает.
  const second = run('LESSONS[1].id');
  const old = {...newer, schema: 2, done: {'gone/lesson': [2, 80, 20800]}, words: {[es]: [3, 20900, 29900000]}};
  const joined = J(run, `unpack(${JSON.stringify(old)})`);
  assert.equal(Object.keys(joined.done).length, 41);
  assert.ok(joined.done[second] && joined.done['gone/lesson'].stars === 2);
  assert.equal(joined.words[es].s, 3);
  assert.equal(joined.schema, 3);
  // Битая строка не ломает загрузку страницы.
  const broken = context(site, new Map([['espanol-cada-dia.v1', JSON.stringify({...newer, z: {done: 'AAAAAA!'}})]]));
  assert.equal(broken('typeof P.done'), 'object');
});

test('ENG-01: сброс уходит на сервер сразу, ответ 409 — принять запись сервера', async () => {
  const calls = [];
  let reply = () => ({status: 200, ok: true, json: async () => ({ok: true})});
  const fetch = async (url, init = {}) => { calls.push([url, init.method || 'GET', init.body]); return reply(); };
  const storage = new Map([['espanol-cada-dia.token', 'tok']]);
  const run = context({...site, api: 'https://bot.example'}, storage, {fetch});
  run('resetProgress()');
  await new Promise(r => setImmediate(r));
  const put = calls.find(c => c[1] === 'PUT');
  assert.ok(put, 'сброс отправлен сразу');
  assert.ok(JSON.parse(put[2]).resetAt > 0);
  // Другое устройство сбросило позже: сервер отвечает 409 с той записью — страница её принимает.
  const server = {schema: 2, resetAt: Date.now() + 1000, xp: 7, done: {}, words: {}, days: {}};
  reply = () => ({status: 409, ok: false, json: async () => ({progress: server})});
  run('P.xp = 99; sync.sent = ""; push(true)');
  await new Promise(r => setTimeout(r, 0));
  await new Promise(r => setImmediate(r));
  assert.equal(run('P.xp'), 7);
  assert.equal(run('P.resetAt'), server.resetAt);
});

// TST-02: правильные ответы, которые аудит нашёл отвергнутыми, — регрессионный набор: каждый обязан приниматься.
test('TST-02: правильные ответы из реестра аудита принимаются (tests/data/accepted_answers.json)', () => {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/data/accepted_answers.json'), 'utf8'));
  const run = context(site), strip = x => String(x || '').replace(/<[^>]*>/g, '');
  const bad = [];
  for (const {id, lesson, q, say, answers} of list) {
    const L = site.lessons.find(x => x.id === lesson);
    assert.ok(L, `${id}: нет урока ${lesson}`);
    const items = L.blocks.filter(b => b.t === 'write').flatMap(b => b.items.map(it => ({...it, accents: b.accents})));
    const it = items.find(x => (q && strip(x.q).includes(q)) || (say && strip(x.say).includes(say)));
    assert.ok(it, `${id}: в ${lesson} нет задания «${q || say}»`);
    for (const a of answers) if (!J(run, `writeResult(${JSON.stringify(it)}, ${JSON.stringify(a)}).ok`)) bad.push(`${id} ${lesson}: ${a}`);
  }
  assert.deepEqual(bad, []);
});

// Равноценные ответы: автор пишет их в also, а общие правила — в answer_forms.js. Проверяем обе стороны: верное
// в другой записи принимается, ошибка — нет.
test('ввод: ответы из also и верные варианты настоящих уроков приняты, похожие ошибки — нет', () => {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/data/answer_variants.json'), 'utf8'));
  const run = context(site), strip = x => String(x || '').replace(/<[^>]*>/g, ''), bad = [];
  for (const {lesson, q, accept, reject} of list) {
    const L = site.lessons.find(x => x.id === lesson);
    assert.ok(L, `нет урока ${lesson}`);
    const it = L.blocks.filter(b => b.t === 'write').flatMap(b => b.items.flatMap(x => [x, {...x.noaudio, mistakes: {}}].map(y => ({type: 'write', ...y, accents: b.accents}))))
      .find(x => x.a && strip(x.q).includes(q));
    assert.ok(it, `в ${lesson} нет задания «${q}»`);
    const ok = a => J(run, `writeResult(${JSON.stringify(it)}, ${JSON.stringify(a)}).ok`);
    for (const a of accept) if (!ok(a)) bad.push(`не принят ${lesson}: ${a}`);
    for (const a of reject) if (ok(a)) bad.push(`принят с ошибкой ${lesson}: ${a}`);
  }
  assert.deepEqual(bad, []);
});

test('ввод: та же фраза в другой записи верна, а ошибка и невыполненное условие — нет', () => {
  const run = context(site), bad = [];
  const cases = [
    [{q:'Ana: ¿Dónde vives? — Ответьте: в Киеве.',a:['Vivo en Kiev']}, ['Yo vivo en Kiev','Hola, vivo en Kyiv','Ana, vivo en Kiev','Vivo en Kiev, gracias','Bueno, yo vivo en Kiev'], ['Tú vivo en Kiev','Vives en Kiev','Vivo a Kiev','No vivo en Kiev','Sí, vivo en Kiev','Él vivo en Kiev']],
    [{q:'Я живу в Мадриде.',a:['Yo vivo en Madrid']}, ['Vivo en Madrid'], ['Vive en Madrid','Yo vive en Madrid']],
    [{q:'Завтра я работаю.',a:['Mañana trabajo']}, ['Trabajo mañana','Yo trabajo mañana','Mañana yo trabajo'], ['Ayer trabajo','La mañana trabajo']],
    [{q:'Он работает в банке.',a:['Trabaja en un banco']}, ['Él trabaja en un banco'], ['Ella trabaja en un banco','Yo trabaja en un banco','El trabaja en un banco','Trabaja en una banco']],
    [{q:'Он жил в Мадриде.',a:['Vivía en Madrid']}, ['Él vivía en Madrid'], ['Yo vivía en Madrid','Tú vivía en Madrid']],
    [{q:'Мне 32 года',a:['Tengo treinta y dos años']}, [], ['Tengo 32 años']],
    [{q:'Lucía: ¿Cuántos años tienes? — Вам двадцать лет.',a:['Tengo veinte años']}, ['Tengo 20 años'], ['Tengo 21 años','Soy 20 años']],
    [{q:'Напишите словами: у меня двадцать лет',a:['Tengo veinte años']}, [], ['Tengo 20 años']],
    [{q:'Мне нравится кино.',a:['Me gusta el cine']}, ['A mí me gusta el cine'], ['Yo me gusta el cine','Me gusto el cine','Me gusta cine','A mi me gusta el cine']],
    [{q:'Camarero: ¿Qué quiere tomar? — Попросите кофе.',a:['Un café, por favor']}, ['Por favor, un café'], ['Un café','Un cafe']],
    [{q:'¿Tienes hermanos? — Ответьте, что у вас сестра.',a:['Tengo una hermana']}, ['Sí, tengo una hermana','Sí, yo tengo una hermana'], ['No, tengo una hermana','Tengo un hermana']],
    [{q:'Ayer (llover) ___ toda la tarde.',a:['llovió']}, ['Ayer llovió toda la tarde','llovió toda la tarde','Ayer llovió'], ['Ayer llueve toda la tarde','Hoy llovió']],
    [{q:'Если бы у меня было время, я бы пришёл.',a:['Si tuviera tiempo, iría']}, ['Si tuviese tiempo, iría','Si yo tuviera tiempo, iría'], ['Si tendría tiempo, iría']],
    [{q:'Спросите сеньору, где вокзал.',a:['¿Dónde está la estación?']}, ['Perdone, ¿dónde está la estación?','Disculpe, señora, ¿dónde está la estación?','Hola, ¿dónde está la estación, por favor?','Buenos días, ¿dónde está la estación?'], ['¿Dónde es la estación?','¿Donde esta la estación?']],
    [{q:'Послушайте и напишите.',say:'Vivo en Madrid.',a:['Vivo en Madrid']}, ['Vivo en Madrid'], ['Yo vivo en Madrid','Hola, vivo en Madrid']],
    [{q:'Представьтесь.',a:['Me llamo Ana'],also:['Me llamo {nombre}','Soy de {lugar}']}, ['Me llamo Anton','Me llamo Oleg Koval','Soy de Nueva Zelanda','Yo me llamo Ana'], ['Me llamo bien','Me llama Oleg','Me llamo','Soy en Kiev']],
    [{q:'Во сколько?',a:['A las siete'],also:['Me levanto {hora}','El {fecha}']}, ['Me levanto a las siete y media','Me levanto a las 7:30 de la mañana','Me levanto a la una','El 5 de mayo','El treinta y uno de diciembre'], ['Me levanto las siete','Me levanto a la siete y','Me levanto a la dos','El cinco mayo']],
  ];
  for (const [st, accept, reject] of cases) {
    const ok = a => J(run, `writeResult(${JSON.stringify({type: 'write', mistakes: {}, accents: 'soft', ...st})}, ${JSON.stringify(a)}).ok`);
    for (const a of accept) if (!ok(a)) bad.push(`не принят «${a}» (${st.q})`);
    for (const a of reject) if (ok(a)) bad.push(`принят «${a}» (${st.q})`);
  }
  assert.deepEqual(bad, []);
});

test('ввод: ошибка, которую описал автор (mistakes), не становится верной из-за общих правил', () => {
  const run = context(site);
  const bad = J(run, `LESSONS.flatMap(L => L.blocks.filter(b => b.t === "write").flatMap(b => b.items.flatMap(it => {
    const st = { type: "write", accents: b.accents, ...it }, flat = x => wFlat(wNorm(x));
    return Object.keys(it.mistakes || {}).filter(k => !it.a.some(a => flat(a) === flat(k)) && writeResult(st, k).ok).map(k => L.id + ": " + k);
  })))`);
  assert.deepEqual(bad, []);
});

test('also: своя ветка данных — образец, подсказка и запись берутся только из a', () => {
  const data = mini([{id: 'a', kind: 'vocab', blocks: [{write: {items: [{q: 'Стол', a: 'la mesa', also: '[una/esa] mesa | la mesa'}]}}]}]);
  const it = data.lessons.at(-1).blocks.find(b => b.t === 'write').items[0];
  assert.deepEqual(it.a, ['la mesa']);
  assert.deepEqual(it.also, ['una mesa', 'esa mesa']);
  assert.equal(it.show, 'la mesa');
  const run = context(data);
  assert.equal(run(`writeResult(${JSON.stringify({type: 'write', ...it})}, "Esa mesa").ok`), true);
  assert.throws(() => mini([{id: 'a', kind: 'vocab', blocks: [{write: {items: [{q: 'Стол', a: 'la mesa', also: 'el mesa', mistakes: {'el mesa': 'Род.'}}]}}]}]));
});

test('write: second attempt after a reason, answer shown after two misses, progressive hints', () => {
  const run = context(site);
  const step = {type: 'write', a: ['la mesa'], q: 'Стол', show: 'la mesa', key: 'k'};
  session(run, step, {value: '', tries: 0, n: 0, err: 0, miss: 0, helps: 0, here: 0});
  run('S.state.value = "el mesa"; writeCheck()');
  assert.equal(run('S.state.result'), undefined);
  assert.match(run('S.state.why'), /артикль/);
  run('S.state.value = "la mesa"; writeCheck()');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(run('S.outcomes[0].outcome'), 'fixed');
  assert.match(run('stepFoot(S.steps[0])'), /pfoot good/);
  assert.doesNotMatch(run('stepFoot(S.steps[0])'), /попытк|справлен|одсказ/, 'счёта ошибок и попыток нет');
  assert.equal(run('S.steps.length'), 1, 'решённое со второй попытки задание не возвращается');
  session(run, step, {value: '', tries: 0, n: 0, err: 0, miss: 0, helps: 0, here: 0});
  run('S.state.value = "x"; writeCheck(); S.state.value = "y"; writeCheck()');
  assert.equal(run('S.state.result'), 'bad');
  assert.equal(run('S.steps.length'), 2, 'ошибка возвращается в конце урока один раз');
  // Подсказка: сначала число слов, потом первые буквы, потом «Показать ответ». Верный ответ после подсказки — зелёный.
  session(run, {...step, a: ['Un café, por favor']}, {value: '', tries: 0, n: 0, err: 0, miss: 0, helps: 0, here: 0});
  run('writeHint()');
  assert.match(run('writeHintHTML(S.steps[0], S.state)'), /4 слова: <span class="mask">__ ____, ___ _____/);
  run('writeHint()');
  assert.match(run('writeHintHTML(S.steps[0], S.state)'), /U_ c___, p__ f____/);
  run('S.state.value = "un café por favor"; writeCheck()');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(run('S.outcomes[0].outcome'), 'helped', 'подсказка учтена только для повторения навыков и контроля');
  assert.match(run('stepBody(S.steps[0])'), /wfield right/);
  session(run, step, {value: '', tries: 0, n: 0, err: 0, miss: 0, helps: 0, here: 0});
  run('writeGive()');
  assert.equal(run('S.state.result'), 'revealed');
});

test('приёмка 7: match pairs by taps; a self-corrected match is green, rows never line up', () => {
  const run = context(site), sfx = sounds(run);
  for (let n = 2; n <= 6; n++) {
    const order = J(run, `matchOrder(${n})`);
    assert.deepEqual([...order].sort(), [...Array(n).keys()]);
    assert.ok(order.every((x, k) => x !== k), `строки совпали: ${order}`);
  }
  session(run, {type: 'match', pairs: [['sí', 'да', 'sí', ''], ['no', 'нет', 'no', ''], ['vale', 'ладно', 'vale', '']]},
    {left: [0, 1, 2], right: [1, 2, 0], done: [], sel: null, bad: null, err: 0, miss: 0, helps: 0});
  run('matchPick("l", 0); matchPick("r", 1)');
  assert.equal(run('S.state.err'), 1);
  run('matchPick("r", 0); matchPick("l", 0); matchPick("l", 1); matchPick("r", 1); matchPick("l", 2); matchPick("r", 2)');
  assert.equal(run('S.state.result'), 'good', 'ученик сам исправил пару — итог зелёный');
  assert.equal(run('S.outcomes[0].outcome'), 'fixed', 'исправление видно только повторению навыков и контролю');
  assert.deepEqual(sfx().slice(-1), [true], 'звук успеха');
  assert.equal(run('S.steps.length'), 1);
  assert.match(run('stepFoot(S.steps[0])'), /class="pfoot good"/);
  assert.doesNotMatch(run('stepFoot(S.steps[0])'), /ошиб|справлен/i);
});

test('приёмка 7: sort — solved after misses and a highlighted group is still green', () => {
  const run = context(site);
  const step = {type: 'sort', groups: [['el', [['libro', 'libro']]], ['la', [['mesa', 'mesa']]]]};
  const state = {order: [[['libro', 'libro'], 0], [['mesa', 'mesa'], 1]], k: 0, placed: [[], []], err: 0, miss: 0, helps: 0, here: 0};
  session(run, step, state);
  run('sortPick(1); sortPick(1)');
  assert.equal(run('S.state.hint'), 0);
  run('sortPick(0); sortPick(1)');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(run('S.outcomes[0].outcome'), 'helped');
  assert.deepEqual(J(run, 'S.state.placed'), [['libro'], ['mesa']]);
  session(run, step, state);
  run('sortPick(1); sortPick(0); sortPick(1)');
  assert.equal(run('S.state.result'), 'good', 'одна ошибка, исправлена сама — зелёный');
});

test('build accepts every listed word order', () => {
  const run = context(site);
  for (const order of [['En', 'la', 'mesa', 'hay', 'un', 'libro.'], ['Hay', 'un', 'libro', 'en', 'la', 'mesa.']]) {
    const step = {type: 'build', es: 'En la mesa hay un libro.', alt: ['Hay un libro en la mesa.'], extra: ['el'], ru: 'x'};
    session(run, step, null);
    run('S.state = {n: 0, err: 0, miss: 0, helps: 0, here: 0, tiles: ["el", ...S.steps[0].es.split(" "), "Hay", "libro", "en", "mesa."], used: [], cands: [S.steps[0].es, ...S.steps[0].alt].map(x => x.split(" "))}');
    for (const tok of order) run(`buildPick(S.state.tiles.findIndex((t, j) => t === ${JSON.stringify(tok)} && !S.state.used[j]))`);
    assert.equal(run('S.state.result'), 'good', order.join(' '));
  }
});

test('приёмка 6: «¡Hasta mañana, Pablo!» — one wrong tile, then a correct solo build → green with success sound', () => {
  const run = context(site), sfx = sounds(run);
  const step = {type: 'build', es: '¡Hasta mañana, Pablo!', alt: [], extra: ['luego'], ru: 'Попрощайтесь до завтра.'};
  session(run, step, null);
  run('S.state = {n: 0, err: 0, miss: 0, helps: 0, here: 0, tiles: ["hasta", "luego", "mañana,", "Pablo!"], used: [], cands: [S.steps[0].es.split(" ")]}');
  const pick = t => run(`buildPick(S.state.tiles.indexOf(${JSON.stringify(t)}))`);
  pick('hasta'); pick('luego'); pick('mañana,'); pick('Pablo!');
  assert.equal(run('S.state.result'), 'good');
  assert.deepEqual(sfx(), [true], 'один положительный звук, без звука ошибки в итоге');
  assert.equal(run('S.outcomes[0].outcome'), 'fixed', 'исправление учтено в повторении навыков');
  const foot = run('stepFoot(S.steps[0])');
  assert.match(foot, /pfoot good/);
  assert.doesNotMatch(foot, /Почти|Ошибка/);
  // Подсказка — тоже зелёный и без счётчика, а «Мастер фраз», открытый целиком, — «ответ показан».
  session(run, step, null);
  run('S.state = {n: 0, err: 0, miss: 0, helps: 0, here: 0, tiles: ["hasta", "luego", "mañana,", "Pablo!"], used: [], cands: [S.steps[0].es.split(" ")]}');
  run('hint()'); pick('hasta'); pick('mañana,'); pick('Pablo!');
  assert.equal(run('S.state.result'), 'good');
  assert.match(run('stepFoot(S.steps[0])'), /pfoot good/);
  assert.doesNotMatch(run('stepFoot(S.steps[0])'), /одсказ|шиб/);
  assert.deepEqual(sfx().slice(-1), [true]);
  session(run, {type: 'mf', es: 'Hola Ana', ru: 'Привет, Ана'}, {n: 0, err: 0, miss: 0, helps: 0, here: 0});
  run('hint(); hint()');
  assert.equal(run('S.state.result'), 'revealed');
});

test('correct option never sits in the same position three questions in a row', () => {
  const run = context(site);
  const steps = J(run, 'balance([0,1,2,3,4,5].map(() => ({type: "mc", options: ["a","b","c"], plain: ["a","b","c"], correct: 0})))');
  const pos = steps.map(s => s.correct);
  for (let k = 2; k < pos.length; k++) assert.ok(!(pos[k] === pos[k - 1] && pos[k] === pos[k - 2]), pos.join());
  assert.ok(steps.every(s => s.options[s.correct] === 'a'), 'верный вариант остался верным');
});

test('приёмка 3, 4: a question about a dialogue shows its own source and is repeated next to it, not at the end', () => {
  const data = mini([{id: 'd', kind: 'dialogue', version: 2, goal: 'g', blocks: [
    MORNING,
    {choose: {title: 'Поняли?', source: 'morning', items: [{q: 'Как дела у Лусии утром?', options: 'Bien. | Mal. | Regular.'},
                                                         {q: 'Что она говорит?', options: 'gracias | adiós'}]}},
    EVENING,
    {choose: {title: 'Поняли?', source: 'evening', items: [{q: 'Как дела у Лусии вечером?', options: 'Regular. | Bien.'}]}},
    {choose: {title: 'Как сказать?', free: true, items: [{q: '«Хорошо»', options: 'bien | mal'}]}},
  ]}]);
  const run = context(data, new Map(), {audio: {'@es-ES-ElviraNeural|Bien, gracias.': 'a1'}});
  run('startLesson(1)');
  const steps = J(run, 'S.steps.map(s => ({type: s.type, q: s.q, src: s.src}))');
  const first = steps.findIndex(s => s.q === 'Как дела у Лусии утром?');
  run(`S.at = ${first}; S.state = null; playerView()`);
  const html = run('stepBody(S.steps[S.at])');
  assert.match(html, /Показать диалог «Утром»/);
  assert.doesNotMatch(html, /Вечером/, 'открывается свой диалог, а не соседний');
  assert.match(html, /Слушать ещё раз/);
  assert.doesNotMatch(html, /data-src-tr/, 'перевод — только после ответа');
  // Ошибка: вопрос повторяется сразу после вопросов к тому же диалогу, а не в конце урока.
  run('S.state.pick = (S.steps[S.at].correct + 1) % S.steps[S.at].options.length; answer(false, S.steps[S.at])');
  const after = J(run, 'S.steps.map(s => s.q + (s.retry ? " (повтор)" : ""))');
  assert.equal(after[first + 2], 'Как дела у Лусии утром? (повтор)', after.join(' | '));
  assert.notEqual(after[after.length - 1], 'Как дела у Лусии утром? (повтор)');
  assert.ok(J(run, `S.steps[${first + 2}].srcOpen`), 'повтор — с открытым источником');
  // Вторая ошибка в той же группе — повтор встаёт после первого повтора, порядок вопросов сохраняется.
  const second = J(run, 'S.steps.findIndex(s => s.q === "Что она говорит?")');
  run(`S.at = ${second}; S.state = null; playerView(); S.state.pick = (S.steps[S.at].correct + 1) % 2; answer(false, S.steps[S.at])`);
  const order = J(run, `S.steps.slice(${first}, ${first} + 4).map(s => s.q + (s.retry ? " (повтор)" : ""))`);
  assert.deepEqual(order, ['Как дела у Лусии утром?', 'Что она говорит?', 'Как дела у Лусии утром? (повтор)', 'Что она говорит? (повтор)']);
  run(`S.at = ${first}; S.state = null; playerView(); S.state.result = "bad"`);
  // Открытие источника не сбрасывает ответ.
  run('S.state.srcOpen = true');
  assert.match(run('stepBody(S.steps[S.at])'), /details class="src" data-src open/);
  assert.equal(run('S.state.result'), 'bad');
  // Самостоятельная ошибка — в конец урока.
  const free = J(run, 'S.steps.findIndex(s => s.q === "«Хорошо»")');
  run(`S.at = ${free}; S.state = null; playerView(); answer(false, S.steps[S.at])`);
  assert.equal(J(run, 'S.steps[S.steps.length - 1].q'), '«Хорошо»');
});

test('приёмка 3: hidden listening dialogue — replay is free, the transcript before answering is an explicit hint', () => {
  const data = mini([{id: 'l', kind: 'listening', version: 2, goal: 'g', blocks: [
    {dialogue: {id: 'call', hidden: true, lines: ['Lucía: Regular. | Так себе.']}},
    {choose: {source: 'call', items: [{q: 'Как дела у Лусии?', options: 'Regular. | Bien.'}]}},
  ]}]);
  const run = context(data, new Map(), {audio: {'@es-ES-ElviraNeural|Regular.': 'a1'}});
  run('startLesson(1); S.at = 1; S.state = null; playerView()');
  let html = run('stepBody(S.steps[1])');
  assert.match(html, /Показать текст \(подсказка\)/);
  assert.match(html, /hidden data-hidden-text/);
  run('S.state.peek = true; S.state.pick = S.steps[1].correct; answer(true, S.steps[1])');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(run('S.outcomes.at(-1).outcome'), 'helped');
});

test('listening step without its own question says what to do', () => {
  // Просьба автора (27 декабря 2026): под заголовком «Диктант и перевод» не было сказано, что запись нужно записать.
  const data = mini([{id: 'dict', kind: 'listening', version: 2, goal: 'g', blocks: [
    {write: {title: 'Диктант и перевод', items: [{say: 'sí', a: 'sí'}, {q: 'Как по-испански «нет»?', a: 'no'}]}},
    {write: {title: 'Послушайте и напишите', items: [{say: 'no', a: 'no'}]}},
    {choose: {title: 'Повторение', items: [{say: 'Hola.', options: 'Hola. | Adiós.'}, {say: 'Adiós.', options: 'пока | привет'}]}},
    {choose: {title: 'Послушайте и выберите перевод', items: [{say: 'Gracias.', options: 'спасибо | пока'}]}},
  ]}]);
  const run = context(data, new Map(), {audio: {'sí': 'a1', 'no': 'a2', 'Hola.': 'a3', 'Adiós.': 'a4', 'Gracias.': 'a5'}});
  run('startLesson(1); playerView()');
  const body = k => run(`stepBody(S.steps[${k}])`);
  assert.match(body(0), /Напишите, что вы слышите\./);
  assert.doesNotMatch(body(1), /что вы слышите/, 'у задания со своим вопросом инструкция своя');
  assert.doesNotMatch(body(2), /что вы слышите/, 'заголовок уже говорит, что делать');
  assert.match(body(3), /Выберите, что вы слышите\./);
  assert.match(body(4), /Выберите перевод\./);
  assert.doesNotMatch(body(5), /Выберите перевод\./);
});

test('Spanish commands come in step by step and still say what to do', () => {
  // Просьба автора (28 декабря 2026): слова темы «Язык занятий» становятся заголовками заданий постепенно, content/site/commands.yaml.
  const run = context(site, {speech: true});
  const at = unit => run(`LESSONS.findIndex(L => L.unit === ${unit})`);
  const texts = unit => J(run, `practiceTexts(${at(unit)})`);
  assert.equal(texts(8).recall, 'Напишите по-испански');
  assert.match(texts(16).recall, /^Escribe en español <small class="cmd">напишите по-испански<\/small>$/);
  assert.equal(texts(17).recall, 'Escribe en español');
  assert.equal(texts(23).fill, 'Заполните пропуск');
  assert.equal(texts(25).fill, 'Completa la frase');
  assert.equal(texts(41).pairs, 'Relaciona las parejas');
  assert.equal(texts(59).ask, '¿Cómo se dice «{}»?');
  assert.deepEqual(texts(68), J(run, 'PRACTICE_ES'));
  const body = (unit, step) => run(`S = newSession({kind: "review", pool: [], steps: [{li: ${at(unit)}, ...${JSON.stringify(step)}}]}); S.state = null; playerView()`);
  const gap = {type: 'write', q: 'El taxi es ___.', a: ['amarillo'], title: 'Escribe <small class="cmd">напишите</small>', chars: true};
  assert.match(body(12, gap), /Escribe <small class="cmd">напишите<\/small> · Заполните пропуск/, 'одно слово «Escribe» не говорит, что вставить');
  assert.doesNotMatch(body(12, {...gap, title: 'Escribe la palabra que falta'}), /Заполните пропуск/);
  const hear = {type: 'mc', mode: 'choose', say: 'Hola.', plain: ['Привет.', 'Пока.'], options: ['Привет.', 'Пока.'], correct: 0, title: 'Escucha'};
  assert.match(body(12, hear), /Выберите перевод\./);
  assert.doesNotMatch(body(35, {...hear, title: 'Escucha y elige la traducción'}), /Выберите перевод\./);
});

test('the Spanish phrase and its Russian text stand on separate lines', () => {
  const run = context(site);
  const view = (q, explain = '') => run(`taskHTML(${JSON.stringify({q, explain})})`);
  // Перевод — под фразой, в каком бы порядке их ни записали.
  assert.equal(view('Как дела? Так себе. ¿Qué tal? ___.', '¿Qué tal? Regular. — Как дела? Так себе.'), '¿Qué tal? ___.<br><small>Как дела? Так себе.</small>');
  assert.equal(view('Hola, ___ Lucía. — Привет, я Лусия.'), 'Hola, ___ Lucía.<br><small>Привет, я Лусия.</small>');
  assert.equal(view('Чай или кофе? — Всё равно. ¿Té o café? — ___ lo mismo.'), '¿Té o café? — ___ lo mismo.<br><small>Чай или кофе? — Всё равно.</small>');
  assert.equal(view('апельсиновый сок un zumo de ___'), 'un zumo de ___<br><small>апельсиновый сок</small>');
  assert.equal(view('Гитара? Да! ¿La ___? ¡Sí!'), '¿La ___? ¡Sí!<br><small>Гитара? Да!</small>');
  assert.equal(view('<b>Мой</b> дом. <b>Mi</b> ___.'), '<b>Mi</b> ___.<br><small><b>Мой</b> дом.</small>');
  // Просьба или ситуация — над фразой; просьба к реплике без пропуска — с новой строки.
  assert.equal(view('Я не понимаю. Добавьте отрицательное слово. No entiendo ___.'), '<small>Я не понимаю. Добавьте отрицательное слово.</small><br>No entiendo ___.');
  assert.equal(view('Ana: ¿Adónde vas? — Ответьте: вы идёте в банк.'), 'Ana: ¿Adónde vas?<span class="qask">Ответьте: вы идёте в банк.</span>');
  // Остаётся одной строкой: подсказка в скобках, слово внутри русского вопроса, переделка через стрелку, готовая разметка.
  for (const q of ['Salgo ___ Madrid. (из Мадрида)', 'De ___ quiero fruta. (десерт (de postre — на десерт))', '___ (мои) padres viven en Madrid.',
    'Что значит «el vino tinto»?', 'Nacionalidad: — вы украинка.', 'aparecer, но наоборот → ___', '¿___? Es Pablo.<br><small>Он? Это Пабло.</small>', 'Mi hermano ___ alto.'])
    assert.equal(view(q), q);
  // Во всём курсе после разделения в испанской строке нет русского (кроме скобок), а ключ задания прежний.
  const split = run('splitTask'), plain = s => s.replace(/<[^>]*>/g, '').replace(/«[^«»]*»/g, '');
  const noHints = s => s.replace(/\([^()]*\)/g, '').replace(/\([^()]*\)/g, '');
  let n = 0;
  for (const L of site.lessons) for (const b of L.blocks) if (['write', 'choose'].includes(b.t)) for (const it of b.items) {
    const t = split(it.q, it.explain);
    if (t) { n++; assert.doesNotMatch(noHints(plain(t.es)), /[а-яё]/i, `${L.id}: ${it.q}`); }
    else if (it.q.includes('___') && !/→|<br/.test(it.q)) assert.doesNotMatch(noHints(plain(it.q)), /[а-яё]{3}.*[.?!…] .*[a-záéíóúñ]{3}/i, `${L.id}: не разделено «${it.q}»`);
  }
  assert.ok(n > 4000, `разделено ${n}`);
  const i = idx(run, 'presentarse/repaso_saludos_1');
  assert.ok(run(`(startLesson(${i}), S.steps.every(st => /^presentarse\\/repaso_saludos_1\\|/.test(st.key || 'presentarse/repaso_saludos_1|') && !/<small/.test(st.q || '')))`));
});

test('grey text of the answer field fits a phone, a long format stands under the field in full', () => {
  const run = context(site);
  const hint = f => J(run, `fieldHint(${JSON.stringify(f)})`);
  for (const [format, text] of [['только пропущенное слово или выражение', 'слово или выражение'], ['одно слово, начинается на «c…»', 'одно слово на «c…»'],
    ['выражение: 2 слова, начинается на «s…»', '2 слова на «s…»'], ['una palabra, empieza por «p…»', 'una palabra con «p…»'],
    ['слово или фраза по-испански', 'слово или фраза'], ['фраза по-испански', 'фраза по-испански'], ['', 'Ответ']])
    assert.deepEqual(hint(format), {text, long: false}, format);
  const step = format => ({type: 'write', q: 'Mi casa ___.', a: ['es'], show: 'es', chars: false, mistakes: {}, li: 0, title: 'Впишите', format});
  session(run, step('me gustaría que + decir (usted)'), {tries: 0});
  assert.match(run('stepBody(S.steps[0])'), /placeholder="Ответ" aria-label="me gustaría que \+ decir \(usted\)"[^]*class="wformat"[^>]*>me gustaría que \+ decir \(usted\)</);
  session(run, step('только пропущенное слово или выражение'), {tries: 0});
  assert.match(run('stepBody(S.steps[0])'), /placeholder="слово или выражение"/);
  assert.doesNotMatch(run('stepBody(S.steps[0])'), /wformat/);
});

test('gap input without an instruction in its heading says to fill the gap', () => {
  // Просьба автора (27 декабря 2026): у карточки «¿___? Es Pablo.» не было ни заголовка, ни задания.
  const run = context(site);
  const step = {type: 'write', q: '¿___? Es Pablo.<br><small>Он? Это Пабло.</small>', a: ['Él'], show: 'Él', chars: true, mistakes: {}, li: 0};
  session(run, {...step, bare: true, title: 'Вставьте выражение из карточки · он'}, {});
  let html = run('stepBody(S.steps[0])');
  assert.match(html, /class="kicker">Заполните пропуск</);
  assert.doesNotMatch(html, /· он/, 'перевод слова в заголовок не попадает');
  session(run, {...step, title: 'La vida de don Anselmo'}, {});
  assert.match(run('stepBody(S.steps[0])'), /La vida de don Anselmo · Заполните пропуск/);
  session(run, {...step, title: 'Вставьте форму ser'}, {});
  assert.doesNotMatch(run('stepBody(S.steps[0])'), /Заполните пропуск/, 'заголовок уже говорит, что делать');
});

test('приёмка 8: listening without any audio is never 100 % — status, alternative, deferred, retry', () => {
  const data = mini([{id: 'dict', kind: 'listening', version: 2, goal: 'g', blocks: [
    {write: {title: 'Диктант', items: [
      {say: 'sí', a: 'sí', noaudio: {q: 'Как пишется «да»?', a: 'sí'}},
      {say: 'no', a: 'no'}]}},
    {choose: {items: [{say: 'Hola.', options: 'Hola. | Adiós.'}]}},
  ]}]);
  const storage = new Map();
  let run = context(data, storage);   // нет записей и нет испанского голоса
  run('startLesson(1)');
  assert.equal(run('S.steps.length'), 3, 'задания на слух не выкидываются');
  assert.equal(run('audioOK(S.steps[0])'), false);
  run('playerView()');
  const body = run('stepBody(S.steps[0])');
  assert.match(body, /Попробовать снова/);
  assert.match(body, /Нет возможности слушать/);
  assert.doesNotMatch(run('stepBody(S.steps[2])'), /data-opt/, 'варианты без звука не показываются — угадывать нечего');
  // Всё отложено: урок не засчитан, это не 100 %.
  run('useNoAudio(); S.steps = S.steps.map(s => isListen(s) && !s.noaudioUsed ? {type: "deferred", orig: s} : s); S.steps[0] = {type: "deferred", orig: S.steps[0]}; finish()');
  assert.equal(run('S.graded'), 0);
  assert.equal(run('S.passed'), false);
  assert.equal(run('!!P.done["u/dict"]'), false);
  assert.match(run('resultView()'), /Урок не засчитан/);
  // Альтернатива автора: письменно, урок засчитан «без звука».
  run('startLesson(1); useNoAudio()');
  assert.equal(run('S.steps[0].noaudioUsed'), true);
  assert.equal(run('S.steps[0].q'), 'Как пишется «да»?');
  run('playerView(); S.state.value = "sí"; writeCheck(); next()');
  assert.equal(run('S.steps[1].type'), 'deferred', 'без альтернативы — отложено до звука');
  run('next(); finish()');
  assert.equal(run('!!P.done["u/dict"]'), true);
  assert.equal(run('P.ver["u/dict"].noaudio'), 3, 'одно задание — письменная альтернатива, два — отложены до звука');
  // «Попробовать снова»: появилась запись — задание снова на слух.
  run = context(data, new Map());
  run('startLesson(1); playerView(); AUDIO["sí"] = "x"; playClip = () => {}; retryAudio()');
  assert.equal(run('audioOK(S.steps[0])'), true);
  // Запись не загрузилась — статус «Запись не загрузилась».
  run('S.state.audio = "fail"');
  assert.match(run('stepBody(S.steps[0])'), /Запись не загрузилась/);
});

test('приёмка 8: a recording that fails to load or is blocked shows its status instead of silence', async () => {
  const data = mini([{id: 'dict', kind: 'listening', version: 2, goal: 'g', blocks: [{write: {items: [{say: 'sí', a: 'sí'}]}}]}]);
  let run = context(data, new Map(), {audio: {'sí': 'a1'}, audioFail: 'error'});
  run('startLesson(1)');
  assert.equal(run('S.state.audio'), 'fail', 'запись не загрузилась, испанского голоса нет');
  assert.match(run('stepBody(S.steps[0])'), /Запись не загрузилась[\s\S]*Попробовать снова/);
  // Нажатие ▶ (say) тоже показывает статус, а не молчит.
  run('S.state.audio = null; say("sí")');
  assert.equal(run('S.state.audio'), 'fail');
  run = context(data, new Map(), {audio: {'sí': 'a1'}, audioFail: 'block'});
  run('startLesson(1)');
  await new Promise(r => setImmediate(r));
  assert.equal(run('S.state.audio'), 'blocked');
  assert.match(run('stepBody(S.steps[0])'), /Браузер не дал включить звук/);
});

test('приёмка 9: old completions stay, but goals of an updated lesson are not confirmed until the new version', () => {
  const data = mini([
    {id: 'a', kind: 'vocab', version: 2, goal: 'здороваться', vocab: ['buenos días — доброе утро'], blocks: [{learn: ['buenos días']}, {recap: {}}]},
    {id: 'b', kind: 'vocab', goal: 'прощаться', vocab: ['hasta luego — до встречи'], blocks: [{learn: ['hasta luego']}, {recap: {}}]}]);
  const storage = new Map([['espanol-cada-dia.v1', JSON.stringify({done: {'u/a': {stars: 3, acc: 100, at: '2026-11-01'}, 'u/b': {stars: 2, acc: 80, at: '2026-11-01'}}, xp: 50})]]);
  const run = context(data, storage);
  assert.equal(run('isDone(1) && isDone(2)'), true, 'старые прохождения не стёрты');
  assert.equal(run('isOutdated(1)'), true, 'урок версии 2 пройден в версии 1');
  assert.equal(run('isCurrent(2)'), true, 'урок без изменений подтверждён');
  const panel = run('skillsPanel()');
  assert.doesNotMatch(panel, /здороваться/);
  assert.match(panel, /прощаться/);
  assert.match(panel, /1 урок обновлён/);
  assert.match(run('view.level = "A0"; courseView()'), /Урок обновлён — пройти новую версию/);
  assert.equal(run('P.xp'), 50);
  // Прохождение новой версии: P.ver, старые звёзды не теряются.
  run('startLesson(1); S.outcomes = [{outcome: "first", skill: []}]; finish()');
  assert.equal(run('P.ver["u/a"].v'), 2);
  assert.equal(run('P.done["u/a"].stars'), 3);
  assert.equal(run('isCurrent(1)'), true);
  // Синхронизация: объединение берёт бо́льшую версию и идемпотентно.
  const a = J(run, 'P'), b = {done: {'u/a': {stars: 3}}, ver: {'u/a': {v: 1, stars: 3}}, skills: {}, ctl: {}};
  const once = J(run, `mergeProgress(${JSON.stringify(a)}, ${JSON.stringify(b)})`);
  assert.equal(once.ver['u/a'].v, 2);
  assert.deepEqual(J(run, `mergeProgress(${JSON.stringify(once)}, ${JSON.stringify(once)})`), once);
  assert.deepEqual(J(run, `mergeProgress(${JSON.stringify(b)}, ${JSON.stringify(a)})`).ver['u/a'].v, 2);
});

test('приёмка 10: control checks — under 80 % is not a pass and shows weak topics; soft tests let you continue', () => {
  const data = mini([
    {id: 'c', kind: 'review', version: 2, check: 'control', goal: 'итог', blocks: [
      {choose: {skill: 'greet', items: [{q: '1', options: 'Hola. | Adiós.'}, {q: '2', options: 'Hola. | Adiós.'}]}},
      {choose: {skill: 'thanks', items: [{q: '3', options: 'gracias | adiós'}, {q: '4', options: 'gracias | adiós'}, {q: '5', options: 'gracias | adiós'}]}}]},
    {id: 'n', kind: 'vocab', version: 2, goal: 'g', blocks: [{choose: {free: true, items: [{q: '?', options: 'sí | no'}]}}]},
    {id: 't', kind: 'quiz', check: 'soft', quiz: [{q: '?', options: 'sí | no'}, {q: '??', options: 'sí | no'}]}],
    {greet: {title: 'приветствие', lesson: 'u/c'}, thanks: {title: 'спасибо', lesson: 'u/c'}});
  const run = context(data);
  const play = outs => { run('startLesson(1)'); run(`S.outcomes = ${JSON.stringify(outs)}; finish()`); };
  // 1 + 0.5 + 0 + 1 + 1 = 3.5 из 5 = 70 % — не сдан.
  play([{outcome: 'first', skill: ['greet']}, {outcome: 'fixed', skill: ['greet']}, {outcome: 'bad', skill: ['thanks']},
        {outcome: 'first', skill: ['thanks']}, {outcome: 'first', skill: ['thanks']}]);
  assert.equal(run('Math.round(S.score * 100)'), 70);
  assert.equal(run('!!P.done["u/c"]'), false);
  assert.equal(run('isOpen(2)'), false, 'следующий урок закрыт до сдачи итога');
  assert.equal(run('P.ctl["u/c"].best'), 70);
  const res = run('resultView()');
  assert.match(res, /Нужно повторить/);
  assert.match(res, /Результат 70&nbsp;% — нужно 80&nbsp;%/);   // неразрывный пробел: «%» не отрывается от числа
  // Одна ошибка из трёх — «повторить» (↻), не «слабо»; ошибка, исправленная самим, — не ошибка.
  assert.match(res, /class="mid"><span>↻ спасибо — верно 2 из 3/);
  assert.match(res, /class="ok"><span>✓ приветствие — верно 2 из 2/);
  assert.match(res, /Пройти ещё раз/);
  assert.match(run('view.level = "A0"; view.academyTopic=String(LESSONS[2].unit); courseView()'), /Откроется после итога/);
  // Подсказки и показанные ответы не дают сдать: 0,25 и 0.
  play([{outcome: 'helped', skill: ['greet']}, {outcome: 'revealed', skill: ['greet']}, {outcome: 'first', skill: ['thanks']},
        {outcome: 'first', skill: ['thanks']}, {outcome: 'first', skill: ['thanks']}]);
  assert.equal(run('!!P.done["u/c"]'), false);
  // Ошибочны оба задания темы — слабая тема (SYS-06), она первой в списке.
  assert.match(run('resultView()'), /По темам<\/b><ul><li class="weak"><span>✗ приветствие — верно 0 из 2/);
  // 80 % и выше — сдан, следующий урок открыт.
  play([{outcome: 'first', skill: ['greet']}, {outcome: 'fixed', skill: ['greet']}, {outcome: 'first', skill: ['thanks']},
        {outcome: 'first', skill: ['thanks']}, {outcome: 'first', skill: ['thanks']}]);
  assert.equal(run('!!P.done["u/c"]'), true);
  assert.equal(run('isOpen(2)'), true);
  // Тест темы (soft) ниже порога: честно «нужно повторить», но урок засчитан.
  run('startLesson(3); S.outcomes = [{outcome: "first", skill: []}, {outcome: "bad", skill: []}]; finish()');
  assert.equal(run('!!P.done["u/t"]'), true);
  assert.match(run('resultView()'), /Нужно повторить/);
});

// Просьба автора 27 декабря 2026: если ответ в итоге верный, ошибки по дороге не считаются — ни в панели, ни в итоге
// урока и теста темы. Ответ, который остался неверным или показан системой, верным не становится.
test('corrected answers count as right in lessons and topic tests; exams keep their own score', () => {
  const quiz = {items: [{q: '1', options: 'sí | no'}, {q: '2', options: 'sí | no'}]};
  const data = mini([
    {id: 'v', kind: 'vocab', version: 2, goal: 'цель', blocks: [{choose: {free: true, ...quiz}}]},
    {id: 't', kind: 'quiz', version: 2, check: 'soft', goal: 'g', blocks: [{choose: {skill: 'greet', ...quiz}}]},
    {id: 'c', kind: 'review', version: 2, check: 'control', goal: 'итог', blocks: [{choose: {skill: 'greet', ...quiz}}]}],
    {greet: {title: 'приветствие', lesson: 'u/v'}});
  const run = context(data);
  run('P.openAll = true');
  const pick = right => run(`S.state = null; playerView(); S.state.pick = ${right ? '' : '1 - '}S.steps[S.at].correct; answer(${right}, S.steps[S.at])`);
  // Урок: промах в выборе красный, на повторе в конце урока ответ верный — урок без ошибок.
  run('startLesson(1)');
  pick(false);
  assert.equal(run('S.state.result'), 'bad');
  assert.match(run('stepFoot(S.steps[S.at])'), /pfoot bad.*Ошибка/s);
  run('next()'); pick(true);
  run('next()');
  assert.equal(run('S.steps[S.at].retry'), true);
  pick(true);
  run('next()');
  assert.equal(run('S.acc'), 1);
  assert.equal(run('S.stars'), 3);
  let html = run('resultView()');
  assert.match(html, /100%<\/b><span>верных ответов/);
  assert.doesNotMatch(html, /попытк/);
  assert.equal(run('mastered(1)'), true);
  // Повтор тоже неверный — ошибка остаётся ошибкой.
  run('startLesson(1)');
  pick(false); run('next()'); pick(true); run('next()'); pick(false); run('next()');
  assert.equal(run('S.acc'), 0.5);
  const outs = [{outcome: 'fixed', solved: true, skill: ['greet']}, {outcome: 'helped', solved: true, skill: ['greet']}];
  // Тест темы: исправленные ответы и ответы с подсказкой — верные; неверный остаётся неверным и после повтора.
  run(`startLesson(2); S.outcomes = ${JSON.stringify(outs)}; finish()`);
  html = run('resultView()');
  assert.match(html, /Результат 100&nbsp;%/);
  assert.match(html, /✓ приветствие — верно 2 из 2/);
  run('startLesson(2)');
  pick(false); run('next()'); pick(true); run('next()'); pick(true); run('next()');
  assert.equal(run('S.score'), 0.5);
  // Итог уровня: прежний балл (0,5 и 0,25), и экран объясняет, почему он ниже.
  run(`startLesson(3); S.outcomes = ${JSON.stringify(outs)}; finish()`);
  assert.equal(run('S.score'), 0.375);
  html = run('resultView()');
  assert.match(html, /Нужно повторить/);
  assert.match(html, /ответ с исправлением даёт половину балла, с подсказкой — четверть/);
  run(`startLesson(3); S.outcomes = [{outcome: "first", solved: true, skill: []}]; finish()`);
  assert.doesNotMatch(run('resultView()'), /половину балла/);
  // Письмо, которое не выполнило условия, верным не считается; черновик старой записи (без solved) читается.
  assert.deepEqual(J(run, '[{outcome: "helped", solved: false}, {outcome: "helped"}, {outcome: "fixed"}, {outcome: "bad"}, {outcome: "revealed"}].map(isSolved)'),
    [false, true, true, false, false]);
});

// Аудит MYTHOS, этап 5: у задания итога — равноценные варианты (variants), при пересдаче берётся следующий;
// попытка без номера (старая запись P.ctl) — первый вариант. Навыки, проверенные одними заданиями, — одна строка.
test('Э5: exam variants rotate on retake, keep skills; skills of the same items share one result row', () => {
  const data = mini([
    {id: 'c', kind: 'review', version: 2, check: 'control', goal: 'итог', blocks: [
      {choose: {skill: 'greet', items: [
        {q: 'A1', options: 'Hola. | Adiós.', variants: [{q: 'A2', options: 'Hola. | Adiós.'}, {q: 'A3', options: 'Adiós. | Hola.'}]},
        {q: 'B1', options: 'Hola. | Adiós.', skill: 'thanks', variants: [{q: 'B2', options: 'Hola. | Adiós.'}]},
        {q: 'C', options: 'sí | no'}]}},
      {write: {skill: ['thanks', 'polite'], items: [{q: 'W1', a: 'gracias', variants: [{q: 'W2', a: 'adiós'}]}]}}]},
    {id: 'n', kind: 'vocab', version: 2, goal: 'g', blocks: [{choose: {free: true, items: [{q: '?', options: 'sí | no'}]}}]}],
    {greet: {title: 'приветствие', lesson: 'u/c'}, thanks: {title: 'спасибо', lesson: 'u/c'}, polite: {title: 'вежливость', lesson: 'u/c'}});
  const run = context(data);
  const qs = () => J(run, 'S.steps.filter(isGraded).map(s => s.q)');
  const attempt = () => { run('S.outcomes = S.steps.filter(isGraded).map(s => ({outcome: "first", skill: s.skill})); finish()'); };
  run('startLesson(1)');
  assert.deepEqual(qs(), ['A1', 'B1', 'C', 'W1']);
  assert.deepEqual(J(run, 'S.steps.filter(isGraded)[1].skill'), ['thanks'], 'навык задания заменяет навык блока');
  attempt(); run('startLesson(1)');
  assert.deepEqual(qs(), ['A2', 'B2', 'C', 'W2'], 'пересдача — следующие варианты');
  assert.deepEqual(J(run, 'S.steps.filter(isGraded)[1].skill'), ['thanks'], 'вариант наследует навык задания');
  assert.deepEqual(J(run, 'S.steps.filter(isGraded)[3].a'), ['adiós']);
  attempt(); run('startLesson(1)');
  assert.deepEqual(qs(), ['A3', 'B1', 'C', 'W1'], 'по кругу: у каждой группы свой размер');
  // Старая запись попытки без номера — первый вариант.
  run('P.ctl["u/c"] = {best: 70}; startLesson(1)');
  assert.deepEqual(qs(), ['A1', 'B1', 'C', 'W1']);
  // «По темам»: у thanks есть ещё B, поэтому thanks и polite — разные строки.
  run('S.outcomes = S.steps.filter(isGraded).map((s, k) => ({outcome: k === 3 ? "bad" : "first", skill: s.skill})); finish()');
  const rows = J(run, 'S.topics.map(t => t.title + ":" + (t.n - t.wrong) + "/" + t.n)');
  assert.deepEqual(rows.sort(), ['вежливость:0/1', 'приветствие:2/2', 'спасибо:1/2'].sort());
  // Навыки ровно одних заданий сливаются в строку «спасибо · вежливость».
  const merged = mini([{id: 'c', kind: 'review', version: 2, check: 'control', goal: 'итог', blocks: [
    {write: {skill: ['thanks', 'polite'], items: [{q: 'W1', a: 'gracias'}, {q: 'W2', a: 'adiós'}]}}]}],
    {thanks: {title: 'спасибо', lesson: 'u/c'}, polite: {title: 'вежливость', lesson: 'u/c'}});
  const r2 = context(merged);
  r2('startLesson(1); S.outcomes = S.steps.filter(isGraded).map(s => ({outcome: "bad", skill: s.skill})); finish()');
  assert.deepEqual(J(r2, 'S.topics.map(t => [t.title, t.weak])'), [['спасибо · вежливость', true]]);
});

// ENG-09 / SYS-11: банк повторения навыков — блоки bank: true. В уроке их нет; повторение навыка берёт сначала их.
test('ENG-09: review bank blocks are not in the lesson, and skill review prefers them', () => {
  const data = mini([{id: 'g', kind: 'grammar', version: 2, goal: 'g', blocks: [
    {choose: {free: true, skill: 'greet', items: [{q: 'L1', options: 'Hola. | Adiós.'}, {q: 'L2', options: 'Hola. | Adiós.'}]}},
    {choose: {bank: true, skill: 'greet', items: [{q: 'B1', options: 'Hola. | Adiós.'}]}},
    {write: {bank: true, skill: 'greet', items: [{q: 'B2', a: 'hola'}]}}]}],
    {greet: {title: 'приветствие', lesson: 'u/g'}});
  const run = context(data);
  run('startLesson(1)');
  assert.deepEqual(J(run, 'S.steps.filter(isGraded).map(s => s.q)'), ['L1', 'L2'], 'банк в уроке не показывается');
  run('P.done["u/g"] = {stars: 3}; P.skills.greet = {s: 1, due: 0, seen: []}');
  assert.deepEqual(J(run, 'skillPool().map(x => x.step.q + (x.bank ? "*" : ""))').sort(), ['B1*', 'B2*', 'L1', 'L2']);
  assert.deepEqual(J(run, 'pickSkillSteps(["greet"], 2).map(s => s.q)').sort(), ['B1', 'B2'], 'сначала новые примеры из банка');
  // Показанные недавно задания банка уступают заданиям урока.
  run('P.skills.greet.seen = [keyHash(skillPool().find(x => x.step.q === "B1").key), keyHash(skillPool().find(x => x.step.q === "B2").key)]');
  assert.deepEqual(J(run, 'pickSkillSteps(["greet"], 2).map(s => s.q)').sort(), ['L1', 'L2']);
});

// Ключ задания различает задания с общим вопросом («Что нужно сделать?» + разная фраза, «¿Dónde está el gato?» + разная
// картинка, выбор и диктовка одной фразы): иначе повторение навыков считает их одним заданием.
test('ENG-09: every review task of the real course has its own key', () => {
  const run = context(site);
  const dup = J(run, `(() => { LESSONS.forEach(L => P.done[L.id] = {stars: 3}); const seen = new Map(), out = [];
    skillPool().forEach(x => { const k = x.tag + "|" + x.key; if (seen.has(k) && seen.get(k) !== x.step) out.push(k); seen.set(k, x.step); });
    return out; })()`);
  assert.deepEqual(dup, []);
});

test('приёмка 11: «Повторить правило» shows the rule the task is bound to, not the nearest screen', () => {
  const data = mini([{id: 'g', kind: 'grammar', version: 2, goal: 'g', blocks: [
    {rule: {id: 'gracias', text: 'Правило про **gracias**.'}},
    {choose: {free: true, items: [{q: 'Спасибо?', options: 'gracias | adiós'}]}},
    {rule: {id: 'adios', text: 'Правило про **adiós**.'}},
    {choose: {free: true, items: [{q: 'Пока?', options: 'adiós | gracias'}, {q: 'Ещё раз спасибо?', options: 'gracias | adiós', rule: 'gracias'}]}},
    {choose: {free: true, rule: 'none', items: [{q: 'Без правила', options: 'sí | no'}]}},
  ]}]);
  const run = context(data);
  run('startLesson(1)');
  const rule = q => run(`ruleHTML(S.steps.find(s => s.q === ${JSON.stringify(q)}))`);
  assert.match(rule('Спасибо?'), /про <b>gracias<\/b>/);
  assert.match(rule('Пока?'), /про <b>adiós<\/b>/);
  assert.match(rule('Ещё раз спасибо?'), /про <b>gracias<\/b>/, 'явная ссылка на правило, а не ближайший экран');
  assert.equal(rule('Без правила'), '');
});

test('приёмка 12: constructions are repeated by schedule — intervals grow on success, errors come back sooner', () => {
  const data = mini([
    {id: 'a', kind: 'vocab', version: 2, goal: 'g', blocks: [
      MORNING,
      {choose: {source: 'morning', skill: 'greet', items: [{q: 'Как дела у Лусии?', options: 'Bien. | Mal.'}]}},
      {choose: {free: true, skill: 'greet', items: [{q: '«Привет»', options: 'hola | adiós'}, {q: '«Пока»', options: 'adiós | hola'}]}}]},
    {id: 'b', kind: 'practice', version: 2, goal: 'g', blocks: [
      {review: {skills: ['greet'], n: 2}}, {choose: {free: true, items: [{q: 'Да?', options: 'sí | no'}]}}]}],
    {greet: {title: 'приветствие', lesson: 'u/a'}});
  const run = context(data);
  run('P.done["u/a"] = {stars: 3}');
  const pool = J(run, 'skillPool().map(x => x.step.q)');
  assert.deepEqual(pool.sort(), ['«Пока»', '«Привет»'], 'вопрос к диалогу в повторение не попадает');
  // Расписание: успех — интервал растёт, ошибка — завтра, ступень вниз.
  run('updateSkills([{outcome: "first", skill: ["greet"], key: "k1"}])');
  assert.equal(run('P.skills.greet.due - dayNum()'), 1);
  run('updateSkills([{outcome: "first", skill: ["greet"], key: "k1"}])');
  assert.equal(run('P.skills.greet.due - dayNum()'), 3);
  run('updateSkills([{outcome: "first", skill: ["greet"]}])');
  assert.equal(run('P.skills.greet.due - dayNum()'), 7);
  run('updateSkills([{outcome: "bad", skill: ["greet"]}, {outcome: "revealed", skill: ["greet"]}])');
  assert.equal(run('P.skills.greet.due - dayNum()'), 1);
  assert.equal(run('P.skills.greet.s'), 2);
  // Не пора — блок review урока ничего не вставляет; пора — вставляет 1–2 самостоятельных задания.
  run('P.skills.greet.due = dayNum() + 5; startLesson(2)');
  assert.equal(run('S.steps.filter(s => s.review).length'), 0);
  run('P.skills.greet.due = dayNum(); startLesson(2)');
  const rev = J(run, 'S.steps.filter(s => s.review).map(s => s.q)');
  assert.ok(rev.length >= 1 && rev.length <= 2 && !rev.includes('Как дела у Лусии?'), rev.join());
});

test('finishing a scripted lesson saves the progress and adds the version record', () => {
  const storage = new Map(), run = context(site, storage);
  const i = idx(run, 'saludos/vocab1');
  run(`startLesson(${i}); S.outcomes = Array.from({length: 10}, (_, k) => ({outcome: k < 9 ? "first" : "bad", skill: []})); finish()`);
  const P = J(run, 'P');
  assert.equal(P.done['saludos/vocab1'].stars, 3);
  assert.ok(P.words['buenos días'] && P.words['hasta mañana']);
  assert.ok(P.ver['saludos/vocab1'].v >= 1);
  assert.ok(J(run, `unpack(${storage.get('espanol-cada-dia.v1')})`).done['saludos/vocab1']);
});

test('context lines play in the character voice', () => {
  const run = context(site);
  run('AUDIO["@es-ES-AlvaroNeural|¡Hola!"] = "x"');
  const html = run('chatHTML({ lines: [["Pablo", "¡Hola!", "", "¡Hola!"]], cast: { Pablo: { v: "es-ES-AlvaroNeural", a: "" } } })');
  assert.match(html, /data-voice="es-ES-AlvaroNeural"/);
  assert.equal(run('canSay("¡Hola!", "es-ES-AlvaroNeural")'), true);
  assert.equal(run('audioId("¡Hola!", "es-ES-AlvaroNeural")'), 'x');
});

test('приёмка 1–7 на реальных уроках темы 01 и 02', () => {
  const run = context(site, new Map(), {audio: {}});
  run('say = () => {}');
  // 2: «Поздоровайтесь!» открывается заданием, без титульного экрана и кнопки «Начать».
  run(`startLesson(${idx(run, 'saludos/practice')})`);
  assert.equal(run('S.steps[0].type'), 'mc');
  assert.doesNotMatch(run('stepFoot(S.steps[0])'), /Начать/);
  // 1: «Как тебя зовут?» открывается разговором на вечеринке.
  run(`startLesson(${idx(run, 'presentarse/vocab')})`);
  assert.equal(run('S.steps[0].type'), 'theory');
  assert.ok(run('S.steps[0].blocks.some(b => b.t === "dialogue")'));
  // 3, 4: вопросы к двум диалогам «Утро в офисе» — каждый к своему.
  run(`startLesson(${idx(run, 'saludos/dialogue')})`);
  const at = q => run(`S.steps.findIndex(s => s.q === ${JSON.stringify(q)})`);
  const srcTitle = q => run(`LESSONS[S.li].blocks[S.steps[${at(q)}].src].title`);
  assert.equal(srcTitle('Как дела у Лусии утром?'), 'Утром');
  assert.equal(srcTitle('Как дела у Лусии вечером?'), 'Вечером');
  const i = at('Как дела у Лусии утром?');
  run(`S.at = ${i}; S.state = null; playerView()`);
  assert.match(run('stepBody(S.steps[S.at])'), /Показать диалог «Утром»/);
  run('S.state.pick = (S.steps[S.at].correct + 1) % 3; answer(false, S.steps[S.at])');
  const qs = J(run, 'S.steps.map(s => s.q)');
  assert.equal(qs.indexOf('Как дела у Лусии утром?', i + 1), i + 2, 'повтор — сразу после двух вопросов к этому диалогу');
  // 5: кофе — ясная формулировка и формат, пояснение к el cafe por favor.
  const coffee = J(run, 'S.steps.find(s => s.type === "write" && /кофе/.test(s.q))');
  assert.match(coffee.q, /Напишите по-испански: «Один кофе, пожалуйста»/);
  assert.equal(coffee.format, 'короткая фраза');
  for (const ok of ['Un café, por favor', 'Hola, un café, por favor', 'Buenos días, un café, por favor'])
    assert.equal(J(run, `writeResult(${JSON.stringify(coffee)}, ${JSON.stringify(ok)}).ok`), true, ok);
  const why = J(run, `writeResult(${JSON.stringify(coffee)}, "el cafe por favor").why`);
  assert.match(why.html, /<b>un<\/b> café: un значит «один»/);
  assert.match(why.html, /ударения/);
  // 6: «¡Hasta mañana, Pablo!» в практикуме — одна неверная плитка, потом верно → зелёный.
  run(`startLesson(${idx(run, 'saludos/practice')})`);
  const b = run('S.steps.findIndex(s => s.type === "build")');
  run(`S.at = ${b}; S.state = null; playerView(); SFX = []; sfx = ok => SFX.push(ok)`);
  const pick = t => run(`buildPick(S.state.tiles.findIndex((x, j) => !S.state.used[j] && tileKey(x) === tileKey(${JSON.stringify(t)})))`);
  pick('hasta'); pick('luego'); pick('mañana'); pick('Pablo');
  assert.equal(run('S.state.result'), 'good');
  assert.deepEqual(J(run, 'SFX'), [true]);
});

// ТЗ №1 темы 01 (U01-01, U01-05, U01-06, U01-07, U01-08): ввод и выбор на шагах, собранных из content/site/units/01_saludos.yaml.
test('тема 01: ответы на предложение, благодарность и извинение, два порядка в просьбе о кофе, подсказки Hola и tú', () => {
  const run = context(site, new Map(), {audio: {}});
  run('say = () => {}');
  const steps = id => { run(`startLesson(${idx(run, id)})`); return J(run, 'S.steps'); };
  const res = (st, typed) => J(run, `writeResult(${JSON.stringify(st)}, ${JSON.stringify(typed)})`);
  const plainQ = st => String(st.q || '').replace(/<[^>]+>/g, '');

  // U01-01: условие называет цель, ¡Hola! получает подсказку по ситуации; оба образца утра засчитываются.
  const greet = steps('saludos/vocab1').filter(s => s.type === 'write' && /Поздоровайтесь/.test(plainQ(s)));
  assert.equal(greet.length, 2);
  const [morning9, evening17] = greet;
  for (const st of greet) assert.match(plainQ(st), /по времени суток/);
  for (const ok of ['Buenos días', 'Hola, buenos días']) assert.equal(res(morning9, ok).ok, true, ok);
  for (const ok of ['Buenas tardes', 'Hola, buenas tardes']) assert.equal(res(evening17, ok).ok, true, ok);
  assert.match(res(morning9, 'Hola').why.html, /уместно.*утреннее приветствие/);
  assert.match(res(evening17, '¡Hola!').why.html, /уместно.*после обеда/);

  // U01-05: tú в заметке до ввода; без знака — подсказка про слово tú, забытый вопрос — прежняя подсказка.
  const v2 = steps('saludos/vocab2');
  const tip = J(run, 'LESSONS[S.li].blocks.find(b => b.id === "y_tu")');
  assert.match(JSON.stringify(tip), /tú.*означает «ты» и пишется со знаком ударения/);
  const tu = v2.find(s => s.type === 'write' && /¿Qué tal\?/.test(plainQ(s)));
  assert.ok(v2.findIndex(s => s.type === 'theory' && JSON.stringify(s).includes('пишется со знаком ударения')) < v2.indexOf(tu), 'заметка до ввода');
  assert.equal(res(tu, 'Bien, gracias. ¿Y tú?').ok, true);
  for (const bad of ['Bien, gracias. ¿Y tu?', 'Bien, ¿y tu?', 'Muy bien, ¿y tu?', 'Muy bien, gracias. ¿Y tu?', 'Bien, gracias, ¿y tu?']) {
    const r = res(tu, bad);
    assert.equal(r.ok, false, bad);
    assert.match(r.why.html, /<b>tú<\/b>.*знаком ударения/, bad);
  }
  assert.match(res(tu, 'Bien, gracias').why.html, /вопрос в ответ забыли/);

  // U01-08: оба порядка и приветствие засчитываются сразу и без «почти»; другое слово — вторая попытка.
  const d = steps('saludos/dialogue');
  const coffee = d.find(s => s.type === 'write' && /кофе/.test(plainQ(s)));
  assert.equal(coffee.a[0], 'Un café, por favor', 'первый образец');
  assert.ok(coffee.a.includes('Por favor, un café'), 'альтернатива «Por favor, un café» на месте');
  for (const ok of ['Por favor, un café', 'Un café, por favor', 'Hola, un café, por favor']) {
    const r = res(coffee, ok);
    assert.equal(r.ok, true, ok);
    assert.ok(!r.almost, `${ok}: без «почти»`);
  }
  run(`S.at = S.steps.findIndex(s => s.type === "write" && /кофе/.test(s.q)); S.state = null; playerView(); S.state.value = "Un vino, por favor"; writeCheck()`);
  assert.equal(run('S.state.result'), undefined, 'после первой ошибки — вторая попытка');
  assert.equal(run('S.state.tries'), 1);

  // U01-06, U01-07: morning — понятный обмен, два вопроса с ответом в репликах; lift — извинение и ответ.
  const L = J(run, 'LESSONS[S.li]');
  const src = id => L.blocks.find(b => b.t === 'dialogue' && b.id === id);
  const spoken = id => src(id).lines.map(l => l[1]).join(' ');
  assert.doesNotMatch(spoken('morning'), /Perdón|No, no/);
  assert.match(spoken('morning'), /¿Café\?.*¡Vale! ¡Muchas gracias, Pablo!.*De nada\./);
  const flat = t => t.toLowerCase().replace(/[¡!¿?.,]/g, '').trim();
  for (const id of ['morning', 'lift']) {
    const qs = d.filter(s => s.type === 'mc' && s.src != null && L.blocks[s.src].id === id);
    assert.equal(qs.length, id === 'morning' ? 2 : 1, id);
    // У лифта всего две реплики на экране: вопрос на смысл, чтобы ответ нельзя было списать.
    for (const q of qs) assert.equal(flat(spoken(id)).includes(flat(q.plain[q.correct])), id === 'morning', `${id}: «${q.plain[q.correct]}»`);
  }
  assert.ok(!d.some(s => /Почему Пабло говорит/.test(plainQ(s))));
  const lift = src('lift');
  assert.equal(lift.title, 'У лифта');
  assert.deepEqual(lift.lines.map(l => [l[0], l[1]]), [['Pablo', '¡Perdón, señora López!'], ['Señora López', 'No pasa nada.']]);
  assert.notEqual(lift.cast['Señora López'].v, lift.cast.Pablo.v);
  const wNo = d.findIndex(s => s.type === 'word' && s.word.es === 'no pasa nada');
  const qLift = d.findIndex(s => s.type === 'mc' && /Почему сеньора Лопес говорит «No pasa nada»/.test(plainQ(s)));
  assert.ok(wNo >= 0 && wNo < qLift, 'карточка no pasa nada до первой проверки');
  assert.equal(d[qLift - 1].type, 'theory', 'вопрос сразу после сцены у лифта');
  assert.equal(d[qLift].plain[d[qLift].correct], 'Пабло извинился, а не поблагодарил.');
  // Ошибка в вопросе к lift — повтор рядом, с открытой сценой «У лифта».
  run(`S.at = ${qLift}; S.state = null; playerView()`);
  assert.match(run('stepBody(S.steps[S.at])'), /Показать диалог «У лифта»/);
  run('S.state.pick = S.steps[S.at].plain.indexOf("Она прощается с Пабло."); answer(false, S.steps[S.at])');
  assert.equal(run(`S.steps[${qLift + 1}].srcOpen && LESSONS[S.li].blocks[S.steps[${qLift + 1}].src].id`), 'lift');

  // Финальный ответ на ¡Perdón, Pablo!: De nada — пояснение ошибки, No pasa nada — верно.
  run(`startLesson(${idx(run, 'saludos/dialogue')})`);
  const fin = run('S.steps.findIndex(s => s.type === "mc" && JSON.stringify(s).includes("¡Perdón, Pablo!"))');
  run(`S.at = ${fin}; S.state = null; playerView(); S.state.pick = S.steps[S.at].plain.indexOf("De nada."); answer(false, S.steps[S.at])`);
  const foot = run('stepFoot(S.steps[S.at])');
  assert.match(foot, /Верно: No pasa nada\./);
  assert.match(foot, /<i>De nada<\/i> говорят в ответ на благодарность/);
  const again = run('S.steps.length - 1');
  assert.match(run(`JSON.stringify(S.steps[${again}])`), /¡Perdón, Pablo!/, 'самостоятельное задание вернулось в конце');
  run(`S.at = ${again}; S.state = null; playerView(); S.state.pick = S.steps[S.at].correct; answer(true, S.steps[S.at])`);
  assert.equal(run('S.state.result'), 'good');
  assert.equal(run('S.steps[S.at].plain[S.steps[S.at].correct]'), 'No pasa nada.');
  // Проверка Sí, por favor в ответ на предложение сохранена.
  assert.equal(run('S.steps.find(s => s.type === "mc" && JSON.stringify(s.lines || []).includes("¿Café?") && s.plain[s.correct] === "¡Sí, por favor!") != null'), true);
});

test('тема 01: старое прохождение «Утро в офисе» (версия 2) сохраняется, но просит пройти версию 3', () => {
  const storage = new Map([['espanol-cada-dia.v1', JSON.stringify({done: {'saludos/dialogue': {stars: 3, acc: 100, at: '2026-11-09'}},
    ver: {'saludos/dialogue': {v: 2}}, xp: 40,
    // Ключи заданий старой версии (удалённый вопрос, прежние условия 9:00) — в истории навыков.
    skills: {polite: {s: 1, due: 0, n: 1, ok: 1, err: 0, seen: ['saludos/dialogue|почему пабло говорит perdón']},
      greeting_time: {s: 1, due: 0, n: 1, ok: 1, err: 0, seen: ['saludos/vocab1|☀️ 9:00. вы входите в офис.']}}})]]);
  const run = context(site, storage);
  run(`startLesson(${idx(run, 'saludos/dialogue')})`);
  assert.ok(run('S.steps.length') > 10, 'урок новой версии открывается при старых ключах в истории');
  const i = idx(run, 'saludos/dialogue');
  assert.ok(run(`LESSONS[${i}].version`) >= 3);   // 4 с 13.11 (задания на слух, аудит MYTHOS)
  assert.equal(run(`isDone(${i})`), true, 'старое прохождение не стёрто');
  assert.equal(run(`isOutdated(${i})`), true);
  assert.equal(run('P.done["saludos/dialogue"].stars'), 3);
  assert.equal(run('P.xp'), 40);
  assert.match(run('view.level = "A0"; courseView()'), /Урок обновлён — пройти новую версию/);
});

// ТЗ №2 темы 02 (U02-01 … U02-06): вопросы без опоры на невидимые подписи, допустимые ответы — на шагах из 02_presentarse.yaml.
test('тема 02: вопросы к разговорам по репликам, ответы миссии meet, ввод se llama, тест без двух верных вариантов', () => {
  const run = context(site, new Map(), {audio: {}});
  run('say = () => {}');
  const steps = id => { run(`startLesson(${idx(run, id)})`); return J(run, 'S.steps'); };
  const res = (st, typed) => J(run, `writeResult(${JSON.stringify(st)}, ${JSON.stringify(typed)})`);
  const plainQ = st => String(st.q || '').replace(/<[^>]+>/g, '');
  const lesson = () => J(run, 'LESSONS[S.li]');
  const opts = st => st.plain || st.options;   // у вопросов quiz варианты — в options

  // U02-05: миссия meet — «очень приятно» до и после имени; encantada и пропущенное «очень приятно» — подсказки.
  const meet = steps('presentarse/vocab').find(s => s.type === 'write' && /Ответьте: вас зовут Пабло/.test(plainQ(s)));
  for (const ok of ['Encantado, Ana. Me llamo Pablo', 'Mucho gusto. Me llamo Pablo', 'Mucho gusto, Ana. Me llamo Pablo',
    'Hola, me llamo Pablo. Encantado, Ana', 'Hola, me llamo Pablo. Mucho gusto, Ana', 'Hola, Ana. Encantado. Me llamo Pablo',
    'Hola, Ana. Mucho gusto. Me llamo Pablo', 'Me llamo Pablo. Encantado'])
    assert.equal(res(meet, ok).ok, true, ok);
  assert.equal(meet.a.length, 16);
  for (const bad of ['Encantada. Me llamo Pablo', 'Me llamo Pablo. Encantada, Ana', 'Encantada, Ana. Me llamo Pablo'])
    assert.match(res(meet, bad).why.html, /поэтому <b>encantado<\/b>/, bad);
  assert.match(res(meet, 'Me llamo Pablo').why.html, /добавьте «очень приятно»/);

  // U02-06: se llama — ввод в конце урока grammar, со своими подсказками.
  const g = steps('presentarse/grammar');
  const sl = g.find(s => s.type === 'write' && plainQ(s) === 'Её зовут Лусия.');
  assert.ok(sl && g.indexOf(sl) === g.length - 1, 'ввод se llama — последнее задание урока');
  for (const ok of ['Se llama Lucía', 'Ella se llama Lucía']) assert.equal(res(sl, ok).ok, true, ok);
  assert.match(res(sl, 'Es Lucía').why.html, /«это Лусия».*<b>se llama<\/b>/);
  assert.match(res(sl, 'Me llamo Lucía').why.html, /«меня зовут»/);
  assert.match(res(sl, 'Te llamas Lucía').why.html, /«тебя зовут»/);

  // U02-01, U02-02: в listening роли не спрашиваются, Елена на «ты», «Кто это сказал?» по звучащим репликам.
  const l = steps('presentarse/listening'), L = lesson();
  const cls = L.blocks.find(b => b.t === 'dialogue' && b.id === 'class');
  assert.match(cls.lines[0][1], /¿Cómo te llamas\?/);
  assert.doesNotMatch(cls.lines[0][1], /usted/);
  assert.ok(!l.some(s => s.type === 'match'), 'пар «Кто есть кто?» больше нет');
  const answers = JSON.stringify(l.map(s => opts(s) || s.pairs || []));
  assert.doesNotMatch(answers, /преподавательница — |ученик|ученица/);
  assert.ok(!l.some(s => /Как зовут преподавательницу/.test(plainQ(s))));
  const spoken = cls.lines.map(l => l[1]).join(' ');
  const who = (q, name, line) => {
    const st = l.find(s => s.type === 'mc' && plainQ(s) === q);
    assert.ok(st, q);
    assert.equal(opts(st)[st.correct], name, q);
    assert.equal(L.blocks[st.src].id, 'class', `${q}: source class`);
    assert.ok(spoken.includes(line), `${q}: «${line}» звучит в разговоре`);
  };
  who('Кто говорит «Encantada»?', 'Elena', 'Encantada, Iván.');
  who('Кто говорит «Mucho gusto»?', 'Olga', 'Mucho gusto.');
  who('Кто представляет Ольгу?', 'Iván', 'Es Olga.');

  // U02-03: вопрос к party — по реплике Аны, а не по русскому вступлению.
  const d = steps('presentarse/dialogue'), D = lesson();
  assert.ok(!d.some(s => /Кто такая Лусия/.test(plainQ(s))));
  const ana = d.find(s => s.type === 'mc' && plainQ(s) === 'Что Ана спрашивает о Лусии?');
  assert.equal(ana.plain[ana.correct], '¿Quién es ella?');
  assert.equal(D.blocks[ana.src].id, 'party');
  assert.match(D.blocks[ana.src].lines.map(l => l[1]).join(' '), /¿quién es ella\?/);

  // U02-04: в тесте один верный вариант «очень приятно» для Аны.
  const q = steps('presentarse/quiz').find(s => s.type === 'mc' && /очень приятно/.test(plainQ(s)));
  assert.deepEqual([...opts(q)].sort(), ['Encantada.', 'Encantado.']);
  assert.equal(opts(q)[q.correct], 'Encantada.');
});

test('тема 02: старое прохождение listening, dialogue и grammar (версия 2) сохраняется, но просит пройти версию 3', () => {
  const ids = ['presentarse/grammar', 'presentarse/dialogue', 'presentarse/listening'];
  const done = Object.fromEntries(ids.map(id => [id, {stars: 3, acc: 100, at: '2026-11-09'}]));
  const ver = Object.fromEntries(ids.map(id => [id, {v: 2}]));
  const run = context(site, new Map([['espanol-cada-dia.v1', JSON.stringify({done, ver, xp: 60})]]));
  for (const id of ids) {
    const i = idx(run, id);
    assert.ok(run(`LESSONS[${i}].version`) >= 3, id);   // ремонт по аудиту MYTHOS поднимает версии дальше
    assert.equal(run(`isDone(${i}) && isOutdated(${i})`), true, id);
    assert.equal(run(`P.done[${JSON.stringify(id)}].stars`), 3, id);
  }
  assert.equal(run(`isCurrent(${idx(run, 'presentarse/vocab')})`), false, 'vocab не пройден — и не отмечен');
  assert.equal(run('P.xp'), 60);
  assert.match(run('view.level = "A0"; courseView()'), /Урок обновлён — пройти новую версию/);
});

// ТЗ №3 (U03-01, U03-02, U03-04, U03-05, U01-02, U01-03): шаги из 03_en_clase.yaml и saludos/vocab1.
test('тема 03 и saludos/vocab1: вопрос о слове mochila, ответы про сыр, ввод в тесте темы, приветствия без подсказки', () => {
  const run = context(site, new Map(), {audio: {}});
  run('say = () => {}');
  const steps = id => { run(`startLesson(${idx(run, id)})`); return J(run, 'S.steps'); };
  const res = (st, typed) => J(run, `writeResult(${JSON.stringify(st)}, ${JSON.stringify(typed)})`);
  const plainQ = st => String(st.q || '').replace(/<[^>]+>/g, '');
  const opts = st => st.plain || st.options || [];
  const line = st => (st.lines || []).map(l => l[1]).join(' ');
  const offTopic = ['Muy bien, gracias.', 'No, gracias.', 'De nada.', '¿Cómo te llamas?'];

  // U03-01: вопрос о значении незнакомого mochila; неверные варианты — из той же функции.
  const d = steps('en_clase/dialogue');
  assert.ok(!d.some(s => /tarea/.test(plainQ(s))), 'нет условия про tarea');
  const moch = d.find(s => s.type === 'mc' && /mochila/.test(plainQ(s)));
  assert.equal(opts(moch)[moch.correct], 'Perdón, ¿qué significa «mochila»?');
  const malaga = d.find(s => s.type === 'mc' && /Málaga/.test(line(s)));
  assert.equal(opts(malaga)[malaga.correct], '¿Cómo se escribe?');
  assert.match(malaga.explain, /спрашивают о значении/);

  // U03-02, U03-04: миссия school.
  const pr = steps('en_clase/practice');
  const again = pr.find(s => s.type === 'mc' && /Попросите повторить/.test(plainQ(s)));
  assert.equal(opts(again)[again.correct], 'Otra vez, por favor.');
  for (const st of [moch, malaga, again]) for (const bad of offTopic) assert.ok(!opts(st).includes(bad), `${plainQ(st)}: ${bad}`);
  const cheese = pr.find(s => s.type === 'write' && /сыр/.test(plainQ(s)));
  assert.ok(!cheese.format, 'без требования «с артиклем»');
  for (const ok of ['el queso', 'queso', 'Se dice queso', 'Se dice «queso»']) assert.equal(res(cheese, ok).ok, true, ok);
  assert.equal(res(cheese, 'la queso').ok, false);

  // U03-05: ввод в тесте темы — с подсказками и в подсчёте результата.
  const qz = steps('en_clase/quiz');
  const w = qz.find(s => s.type === 'write');
  assert.ok(w && /Скажите об этом и попросите повторить/.test(plainQ(w)));
  for (const ok of ['No entiendo. Otra vez, por favor', 'Otra vez, por favor. No entiendo']) assert.equal(res(w, ok).ok, true, ok);
  assert.match(res(w, 'No entiendo').why.html, /Добавьте просьбу повторить/);
  assert.match(res(w, 'No entiendo. Más despacio, por favor').why.html, /«Ещё раз» — <b>otra vez<\/b>/);
  assert.equal(run('S.check'), 'soft');
  assert.equal(run('S.steps.filter(isGraded).some(s => s.type === "write")'), true, 'ввод — оцениваемое задание теста');
  const wi = qz.indexOf(w);
  run(`S.at = ${wi}; S.state = null; playerView(); S.state.value = "No entiendo. Otra vez, por favor"; writeCheck()`);
  assert.equal(run('S.graded'), 1);
  assert.equal(run('S.outcomes[0].key'), w.key);
  assert.equal(run('S.outcomes[0].outcome'), 'first');

  // U01-02, U01-03: оцениваемое время — 11:00; реплика Пабло не подсказывает ответ.
  const v1 = steps('saludos/vocab1');
  assert.ok(!v1.some(s => /13:30/.test(plainQ(s))));
  const eleven = v1.find(s => s.type === 'mc' && /^11:00/.test(plainQ(s)));
  assert.equal(opts(eleven)[eleven.correct], '¡Buenos días!');
  const night = v1.find(s => s.type === 'mc' && /^23:00\. Пабло/.test(plainQ(s)));
  assert.equal(line(night), '¡Hola, Lucía!');
  assert.doesNotMatch(line(night), /noches/i);
  assert.equal(opts(night)[night.correct], '¡Buenas noches, Pablo!');
});

test('тема 03: старое прохождение dialogue, practice и quiz (версия 2) сохраняется, но просит пройти версию 3', () => {
  const ids = ['en_clase/dialogue', 'en_clase/practice', 'en_clase/quiz'];
  const done = Object.fromEntries(ids.map(id => [id, {stars: 3, acc: 100, at: '2026-11-10'}]));
  const ver = Object.fromEntries(ids.map(id => [id, {v: 2}]));
  const run = context(site, new Map([['espanol-cada-dia.v1', JSON.stringify({done, ver, xp: 70})]]));
  for (const id of ids) {
    const i = idx(run, id);
    assert.ok(run(`LESSONS[${i}].version`) >= 3, id);   // en_clase/dialogue — 4 с 13.11 (No sé, аудит MYTHOS)
    assert.equal(run(`isDone(${i}) && isOutdated(${i})`), true, id);
    assert.equal(run(`P.done[${JSON.stringify(id)}].stars`), 3, id);
  }
  assert.equal(run('P.xp'), 70);
  assert.match(run('view.level = "A0"; courseView()'), /Урок обновлён — пройти новую версию/);
});

test('приёмка 8 на реальных уроках: numeros/dictado и hora/escucha без звука не засчитываются пустыми, с альтернативой — «без звука»', () => {
  for (const id of ['numeros/dictado', 'hora/escucha']) {
    const run = context(site);   // нет записей и испанского голоса
    const i = idx(run, id);
    run(`startLesson(${i})`);
    const listen = run('S.steps.filter(isListen).length');
    assert.ok(listen >= 5, `${id}: задания на слух на месте (${listen})`);
    assert.equal(run('audioOK(S.steps.find(isListen))'), false);
    // Ученик ничего не слышит и уходит из каждого задания «на потом»: не 100 %, урок не засчитан.
    run('S.steps = S.steps.map(s => isListen(s) ? {type: "deferred", orig: s} : s); finish()');
    assert.equal(run('S.graded'), 0, id);
    assert.equal(run(`!!P.done[${JSON.stringify(id)}]`), false, `${id}: пустой урок не засчитан`);
    // «Нет возможности слушать»: у каждого задания — письменная альтернатива, урок засчитан «без звука».
    run(`startLesson(${i}); S.noAudio = true`);
    for (let k = 0; k < 40 && run('S.kind') !== 'result'; k++) {
      run('enterStep(); playerView()');
      const t = run('S.steps[S.at].type');
      assert.notEqual(t, 'deferred', `${id}: задание без альтернативы`);
      if (t === 'write') run('S.state.value = S.steps[S.at].a[0]; writeCheck(); next()');
      else if (t === 'mc') run('S.state.pick = S.steps[S.at].correct; answer(true, S.steps[S.at]); next()');
      else run('next()');
    }
    assert.equal(run(`!!P.done[${JSON.stringify(id)}]`), true, id);
    assert.equal(run(`P.ver[${JSON.stringify(id)}].noaudio`), listen, `${id}: пометка «без звука»`);
  }
});

test('приёмка 10 на реальных итогах: familia/repaso, final/examen и fin_de_nivel/examen — контроль с порогом и слабыми темами', () => {
  for (const id of ['familia/repaso', 'final/examen', 'fin_de_nivel/examen']) {
    const run = context(site);
    const i = idx(run, id);
    assert.equal(run(`LESSONS[${i}].check`), 'control', `${id}: нет check: control`);
    assert.equal(run(`LESSONS[${i}].scripted`), true, `${id}: итог открывается сразу заданием, без титульного слайда`);
    run(`P.openAll = false; LESSONS.slice(0, ${i}).forEach(L => { P.done[L.id] = {stars: 3}; }); startLesson(${i})`);
    const graded = J(run, 'S.steps.filter(isGraded)');
    assert.ok(graded.length >= 8, `${id}: оцениваемых заданий ${graded.length}`);
    assert.ok(graded.every(s => s.skill.length), `${id}: у каждого задания итога есть навык`);
    // Половина ответов — с ошибкой: не сдан, следующий урок закрыт, слабые темы со ссылками на уроки.
    run('S.outcomes = S.steps.filter(isGraded).map((s, k) => ({outcome: k % 2 ? "bad" : "first", skill: s.skill})); finish()');
    assert.equal(run(`!!P.done[${JSON.stringify(id)}]`), false);
    assert.equal(run(`isOpen(${i + 1})`), false, 'следующий урок закрыт до сдачи итога');
    const res = run('resultView()');
    assert.match(res, /Нужно повторить/);
    assert.match(res, /data-lesson="\d+" data-free>Урок \d+/);
    // Почти всё с первой попытки, одна ошибка исправлена самим — сдан.
    run(`startLesson(${i}); S.outcomes = S.steps.filter(isGraded).map((s, k) => ({outcome: k === 0 ? "fixed" : "first", skill: s.skill})); finish()`);
    assert.equal(run(`!!P.done[${JSON.stringify(id)}]`), true);
    assert.equal(run(`isOpen(${i + 1})`), true);
  }
});

// Аудит MYTHOS, этап 5: итоги A0 и A1 по спецификации — на каждой попытке (основные задания, варианты, снова основные)
// одинаковый состав по видам, каждый навык спецификации — хотя бы в двух заданиях (иначе «слабая тема — обе ошибки» не
// сработает), а соседние попытки дают разные задания.
test('Э5: A0 and A1 exams match the spec on every attempt and change on retake', () => {
  const spec = {
    'familia/repaso': {n: [22, 24], listen: 4, read: 3, produce: 9, choose: 6,
      skills: ['tu_usted', 'me_llamo', 'tener_age', 'de_donde', 'gender', 'hay', 'profession', 'present_ar', 'ser_forms', 'possessives', 'family']},
    'final/examen': {n: [28, 30], listen: 6, read: 4, produce: 12, choose: 8,
      skills: ['adj_agreement', 'hay_esta', 'ser_estar', 'ir_a', 'present_er_ir', 'gustar', 'time', 'reflexive', 'stem_change',
               'prices', 'weather', 'ir_a_inf', 'doler', 'estar_gerund', 'datos_personales']},
  };
  for (const [id, sp] of Object.entries(spec)) {
    const run = context(site), i = idx(run, id), seen = [];
    for (const n of [0, 1, 2]) {
      run(`P = fresh(); P.openAll = true; P.ctl[${JSON.stringify(id)}] = {n: ${n}}; startLesson(${i})`);
      const st = J(run, `S.steps.filter(isGraded).map(s => ({type: s.type, say: !!s.say, read: s.src != null && LESSONS[${i}].blocks[s.src]?.t === "reading", skill: s.skill, q: s.key}))`);
      assert.ok(st.length >= sp.n[0] && st.length <= sp.n[1], `${id}, попытка ${n}: ${st.length} заданий`);
      const listen = st.filter(s => s.say), read = st.filter(s => !s.say && s.read), rest = st.filter(s => !s.say && !s.read);
      assert.equal(listen.length, sp.listen, `${id}, попытка ${n}: на слух`);
      assert.equal(read.length, sp.read, `${id}, попытка ${n}: чтение`);
      assert.equal(rest.filter(s => s.type !== 'mc').length, sp.produce, `${id}, попытка ${n}: ввод и сборка`);
      assert.equal(rest.filter(s => s.type === 'mc').length, sp.choose, `${id}, попытка ${n}: выбор формы`);
      for (const tag of sp.skills) assert.ok(st.filter(s => s.skill.includes(tag)).length >= 2, `${id}, попытка ${n}: навык ${tag} меньше чем в двух заданиях`);
      seen.push(st.map(s => s.q));
    }
    // Варианты не совпадают с основными ни в одном задании; третья попытка — снова основные.
    assert.equal(seen[0].filter((q, k) => q === seen[1][k]).length, 0, `${id}: у части заданий нет варианта`);
    assert.equal(seen[1].filter((q, k) => q === seen[2][k]).length, 0, `${id}: третья попытка повторяет вторую`);
  }
});

// Ученик видит только перевод: принимается любой верный испанский ответ, а не одно слово урока (synonyms.yaml).
test('карточки слов: верный синоним засчитан и в переводе, и в пропуске, чужое слово — нет', () => {
  const run = context(site), i = run(`LESSONS.findIndex(L => L.words.some(w => w.es === "mucho gusto"))`);
  const res = (es, variant, typed, recall) => J(run, `writeResult(practicePrompt(WORDS.get(${JSON.stringify(es)}), ${variant}, ${i}, ${recall}), ${JSON.stringify(typed)})`);
  for (const typed of ['Mucho gusto', 'encantado', 'Encantada', 'Es un placer'])
    for (const [variant, recall] of [[0, true], [0, false], [2, false]]) assert.equal(res('mucho gusto', variant, typed, recall).ok, true, typed);
  assert.equal(res('mucho gusto', 0, 'igualmente', true).ok, false);
  assert.equal(res('la cerveza', 0, 'el vino', true).ok, false);
  // Диктант: засчитывается только услышанное слово, а его замена без звука — обычный перевод.
  const dictation = J(run, `practicePrompt({...WORDS.get("mucho gusto"), say: "mucho gusto"}, 1, ${i})`);
  if (dictation.say) {
    assert.equal(J(run, `writeResult(${JSON.stringify(dictation)}, "encantado").ok`), false);
    assert.equal(J(run, `writeResult(altStep(${JSON.stringify(dictation)}), "encantado").ok`), true);
  }
  // Другое выражение — это не потерянное слово: подсказка не советует искать недостающую часть.
  assert.doesNotMatch(res('buenos días', 0, 'gracias', true).why, /Не хватает слов|лишние слова/);
});

// Все варианты карточек настоящего курса должны приниматься в шаге, который из этой карточки получается.
test('карточки слов: каждый вариант из synonyms.yaml принимается', () => {
  const bad = J(context(site), `(() => { const bad = [], seen = new Set();
    LESSONS.forEach((L, i) => L.words.forEach(w => { if (!w.also || seen.has(w.es)) return; seen.add(w.es);
      const recall = practicePrompt(w, 0, i, true), gap = practicePrompt(w, 0, i);
      if (recall.type === "write") w.also.forEach(x => writeResult(recall, x).ok || bad.push(w.es + " / " + x));
      if (gap.bare) gap.also.forEach(x => writeResult(gap, x).ok || bad.push("пропуск: " + w.es + " / " + x)); }));
    return bad; })()`);
  assert.deepEqual(bad, []);
});

test('word recall: a plain instruction, the translation and the picture (or a grey placeholder) in one row', () => {
  const run = context(site);
  const w = '{es: "el café", ru: "кофе; кафе", say: "el café", emoji: "", ex: []}';
  const at = level => run(`LESSONS.findIndex((L, i) => levelOf(i) === "${level}")`);
  const step = (word, level, variant = 0) => J(run, `practicePrompt(${word}, ${variant}, ${at(level)})`);
  assert.equal(step(w, 'A0').title, 'Напишите по-испански с артиклем');
  assert.equal(step(w, 'A0').q, 'кофе; кафе');
  // В первой теме B1 рядом с испанской командой — перевод (content/site/commands.yaml).
  assert.equal(step(w.replaceAll('el café', 'juntar'), 'B1').title, 'Escribe en español <small class="cmd">напишите по-испански</small>');
  assert.equal(step(w, 'B2').q, '¿Cómo se dice «кофе; кафе»? (con el o la)');
  // Диктант без звука превращается в то же задание.
  const silent = J(run, `altStep(practicePrompt({...${w}, img: "i/x.webp"}, 1, ${at('A0')}))`);
  assert.equal(silent.title, 'Напишите по-испански с артиклем');
  assert.equal(silent.img, 'el café');
  const view = (extra, level) => run(`(() => { const i = ${at(level)}, w = {...${w}, ...${extra}}; WORDS.set(w.es, w);
    startLesson(i); S.steps = [practicePrompt(w, 0, i)]; S.at = 0; S.state = null; render(); return playerView(); })()`);
  assert.match(view('{img: "i/x.webp"}', 'A0'), /class="qrow"><button[^>]*folio-art-qpic.*<\/button><div class="q qtext">кофе; кафе/s);
  assert.match(view('{ph: "b1_43_x"}', 'B1'), /class="qrow"><span class="qpic qph" data-ph="b1_43_x"/);
  // Эмодзи у слов не показываем нигде: ни на карточке, ни в задании, ни во всплывашке.
  const bare = `{...${w.replace('emoji: ""', 'emoji: "☕"')}, ph: "b1_43_x"}`;
  const card = run(`(() => { const w = ${bare}; startLesson(${at('B1')}); S.steps = [{type: "word", word: w}]; S.at = 0; S.state = null; return playerView(); })()`);
  assert.match(card, /<span class="pic qph" data-ph="b1_43_x"/);
  assert.doesNotMatch(card, /☕/);
  assert.doesNotMatch(run('lookup.toString() + stepBody.toString() + wordArt.toString()'), /\.emoji/);
});

test('reading rules show ready syllables in one line, not a formula falling apart in a narrow column', () => {
  const run = context(site);
  const tables = id => J(run, `LESSONS.find(L => L.id === "${id}").blocks.filter(b => b.t === "table")`);
  const heads = id => tables(id).map(b => b.rows.map(r => r[0].replace(/<[^>]*>/g, '')));
  assert.deepEqual(heads('start/consonants1'), [['h', 'j', 'ge gi'], ['gue gui', 'que qui'], ['ll', 'ñ']]);
  assert.deepEqual(heads('start/consonants2'), [['ce ci z', 'ca co cu', 'ch'], ['r и rr', 'v и b']]);
  assert.match(run(`blockHTML(LESSONS.find(L => L.id === "start/consonants2").blocks.find(b => b.t === "table"))`), /class="tbl tbl-letters"/);
});

// Приёмка 13: у каждого перестроенного урока есть карта слайдов (docs/site_slide_maps), и её сигнатура совпадает
// с шагами, которые строит движок (node tools/site_steps.cjs <урок> --done).
test('приёмка 13: slide maps match what the engine builds', () => {
  const dir = path.join(ROOT, 'docs/site_slide_maps');
  const maps = new Map();
  for (const f of fs.readdirSync(dir).filter(f => /^\d\d_.*\.md$/.test(f))) {
    let id = null;
    for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      const h = line.match(/^###? .*`([a-z_]+\/[a-z0-9_]+)`/);
      if (h) id = h[1];
      const m = line.match(/^Сигнатура: `(.+)`/);
      if (m && id) maps.set(id, m[1]);
    }
  }
  const run = context(site);
  run(SIG_CODE);
  // Тема, где перестроен хоть один урок, должна иметь карты всех своих уроков (и тесты темы тоже).
  const reworked = new Set(site.lessons.filter(L => (L.version || 1) >= 2).map(L => L.unit));
  for (const L of site.lessons.filter(L => reworked.has(L.unit))) {
    assert.ok(maps.has(L.id), `${L.id}: урок перестроенной темы без карты слайдов`);
    const i = idx(run, L.id);
    run(`P = fresh(); LESSONS.slice(0, ${i}).forEach(L => { P.done[L.id] = {stars: 3}; }); startLesson(${i})`);
    // V-вопросы на слова (recap) перемешиваются: сравниваем без порядка внутри них.
    const norm = sig => sig.replace(/V~?(×\d+)?( V~?(×\d+)?)*/g, 'V*');
    assert.equal(norm(run('signature(S.steps)')), norm(maps.get(L.id)), `${L.id}: карта и урок разошлись`);
  }
});

// ================================================================ A2: письмо по признакам, разговор по шагам, вход в уровень
const goStep = (run, pred) => run(`S.at = S.steps.findIndex(${pred}); S.state = null; render(); S.at`);

test('A2: compose checks the text by features and never marks it as an error', () => {
  const run = context(site);
  run(`startLesson(${idx(run, 'espanol_y_yo/para_que')})`);
  assert.ok(goStep(run, 'st => st.type === "compose"') >= 0);
  // Первая попытка без нужной конструкции: не ошибка, а список того, чего не хватает; можно дополнить.
  run('S.state.value = "Me gusta mucho"; composeCheck()');
  assert.equal(run('S.state.result'), undefined);
  assert.deepEqual(J(run, 'S.state.fb.map(c => c.ok)'), [true, false, true]);
  // Вторая попытка тоже не прошла: показывается образец, итог — «с подсказкой», не «ошибка»; задание не возвращается.
  const n = run('S.steps.length');
  run('S.state.value = "Me gusta mucho el idioma"; composeCheck()');
  assert.equal(run('S.state.result'), 'helped');
  assert.equal(run('S.steps.length'), n);
  assert.equal(J(run, 'S.outcomes.at(-1).outcome'), 'helped');
  assert.equal(J(run, 'S.outcomes.at(-1).solved'), false);
  assert.match(run('stepFoot(S.steps[S.at])'), /pfoot almost.*Сравните с образцом/s);
  assert.match(run('stepBody(S.steps[S.at])'), /Образец/);

  // Свой текст, который выполняет условия, засчитывается с первой попытки — и он не обязан совпадать с образцом.
  run(`startLesson(${idx(run, 'espanol_y_yo/para_que')})`);
  goStep(run, 'st => st.type === "compose"');
  run('S.state.value = "Estudio español porque mi familia vive en Valencia."; composeCheck()');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(J(run, 'S.outcomes.at(-1).outcome'), 'first');
  // После para нужен инфинитив: «para viajo» условие не выполняет.
  run(`startLesson(${idx(run, 'espanol_y_yo/para_que')})`);
  goStep(run, 'st => st.type === "compose"');
  run('S.state.value = "Estudio español para viajo mucho"; composeCheck()');
  assert.deepEqual(J(run, 'S.state.fb.map(c => c.ok)'), [true, true, false]);
  // «Показать образец» до ответа: ответ показан, а не ошибка.
  run('composeGive()');
  assert.equal(run('S.state.result'), 'revealed');
});

test('A2: compose points at words outside the course without grading them', () => {
  const run = context(site);
  const unknown = J(run, 'composeUnknown("Estudio español para trabajar en Madrid con Olga y xyzzy.")');
  assert.deepEqual(unknown, ['xyzzy']);
});

test('A2: chat walks turn by turn, keeps the transcript and never requeues a turn', () => {
  const run = context(site);
  run(`startLesson(${idx(run, 'espanol_y_yo/mision')})`);
  const kinds = J(run, 'S.steps.filter(st => st.chat).map(st => st.type + ":" + st.chat.k)');
  assert.deepEqual(kinds.slice(0, 8), ['build:0', 'write:1', 'write:2', 'write:3', 'write:4', 'write:5', 'compose:6', 'chatlog:7']);
  // Ход вводом: верный ответ попадает в ленту как реплика ученика.
  goStep(run, 'st => st.chat?.k === 1');
  const total = run('S.steps.length');
  run('S.state.value = "Me llamo Oleg Koval"; writeCheck()');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(J(run, 'S.chats[S.steps[S.at].chat.id][1].me'), 'Me llamo Oleg Koval');
  assert.equal(J(run, 'S.chats[S.steps[S.at].chat.id][1].model'), false);
  // Дважды неверно: в ленте — образец, разговор идёт дальше, ход в конец урока не уходит.
  goStep(run, 'st => st.chat?.k === 3');
  run('S.state.value = "xxx"; writeCheck(); S.state.value = "yyy"; writeCheck()');
  assert.equal(run('S.state.result'), 'bad');
  assert.equal(run('S.steps.length'), total);
  assert.equal(J(run, 'S.chats[S.steps[S.at].chat.id][3].me'), 'Tengo treinta años');
  assert.equal(J(run, 'S.chats[S.steps[S.at].chat.id][3].model'), true);
  // Следующий ход показывает предыдущий обмен и новую реплику собеседника.
  goStep(run, 'st => st.chat?.k === 4');
  const html = run('stepBody(S.steps[S.at])');
  assert.match(html, /¿Cuántos años tiene\?/);
  assert.match(html, /Tengo treinta años/);
  assert.match(html, /¿De dónde es\?/);
  // Лента в конце: все реплики собеседника, включая заключительную.
  goStep(run, 'st => st.type === "chatlog"');
  assert.match(run('stepBody(S.steps[S.at])'), /Perfecto\. Muchas gracias\./);
  // Ходы разговора — не материал для повторения навыков.
  assert.equal(run('skillPool().some(x => x.step.chat || x.step.type === "compose")'), false);
});

test('A2: the first lesson of the level is open without A1, the rest go in order', () => {
  const run = context(site);
  const a2 = idx(run, 'espanol_y_yo/intercambio');
  run('P = fresh()');
  assert.equal(run(`isOpen(${a2})`), true);
  assert.equal(run(`isOpen(${a2 + 1})`), false);
  // Уровень A1 по-прежнему открывается только после итога A0.
  const a1 = run('LESSONS.findIndex((L, i) => levelOf(i) === "A1")');
  assert.equal(run(`isOpen(${a1})`), false);
  assert.equal(run('levelStats("A2").n > 0'), true);
});

test('approved students can switch editions without unlocking owner features', () => {
  const run = context(site, new Map(), {siteAccount: '123'});
  assert.equal(run('ownerAccess'), false);
  assert.match(run('statsView()'), /action="\/english\/"[\s\S]*name="edition" value="english"/);
  assert.doesNotMatch(context(site)('statsView()'), /name="edition"/);
});

test('owner-only unlock bypasses release gates while legacy openAll does not', () => {
  const run = context({...site, openUnits: [], preview: false});
  assert.equal(run('unitClosed(0)'), true);
  assert.equal(run('isOpen(0)'), false);
  run('P.openAll = true');
  assert.equal(run('isOpen(0)'), false, 'progress flags never grant owner access');
  run('ownerAccess = true');
  assert.equal(run('unitClosed(0)'), false);
  assert.equal(run('isOpen(0)'), true);
  assert.equal(run('isOpen(LESSONS.length - 1)'), true);
  run('logout()');
  assert.equal(run('ownerAccess'), false);
  assert.equal(run('isOpen(LESSONS.length - 1)'), false);
});

test('lesson draft autosaves on next(), resumes on reopen, restarts with fresh, and clears on finish()', () => {
  const storage = new Map();
  const run = context(site, storage);
  const i = idx(run, 'saludos/vocab1');
  run(`startLesson(${i}); next(); next();`);
  assert.equal(run('S.at'), 2);
  assert.ok(storage.get('espanol-cada-dia.v1.lesson'), 'draft saved in localStorage');
  // Повторное открытие урока в новой сессии продолжает с шага 2.
  const run2 = context(site, storage);
  run2(`startLesson(${i})`);
  assert.equal(run2('S.at'), 2);
  assert.equal(run2('S.resumed'), true);
  assert.match(run2('playerView()'), /data-restart-lesson/);
  // Перезапуск с fresh сбрасывает на шаг 0.
  run2(`clearLessonDraft(); startLesson(${i}, { fresh: true })`);
  assert.equal(run2('S.at'), 0);
  assert.equal(run2('!!S.resumed'), false);
  // Завершение урока очищает черновик.
  run2(`next(); S.outcomes = [{outcome: "first", skill: []}]; finish()`);
  assert.equal(storage.has('espanol-cada-dia.v1.lesson'), false);
});


test('добавленная практика сохраняет маршрут ученика, прошедшего следующие уроки', () => {
  const run = context(site);
  const i = idx(run, 'saludos/escucha_vocab1');
  run(`LESSONS.slice(0, ${i}).forEach(L => P.done[L.id] = {stars: 2})`);
  assert.equal(run('currentIndex()'), i);
  const next = run(`LESSONS.findIndex((L, j) => j > ${i} && !L.supplemental)`);
  run(`P.done[LESSONS[${next}].id] = {stars: 3}`);
  assert.ok(run('currentIndex()') > next);
  assert.equal(run(`isOpen(${i}) && !isDone(${i})`), true);
  assert.equal(run(`P.done[LESSONS[${next}].id].stars`), 3);
});

test('placement: the first wrong written answer reveals the solution and earns no credit', () => {
  const run = context(site);
  run(`const quizIndex = LESSONS.findIndex(L => L.id === "saludos/quiz");
    const question = LESSONS[quizIndex].blocks.filter(b => b.t === "write")
      .flatMap(b => blockSteps(b, quizIndex)).find(st => st.q.includes("¡Perdón!"));
    S = newSession({kind: "placement", scope: {level: "A0"}, steps: [question], check: "control"});
    playerView(); S.state.value = "de nada"; primary()`);
  const html = run('playerView()');
  assert.match(html, /Правильный ответ: No pasa nada/);
  assert.match(html, /data-next>Продолжить/);
  assert.doesNotMatch(html, /Попробуйте ещё раз|data-primary/);
  run('S.state.value = "No pasa nada"; writeCheck()');
  assert.deepEqual(J(run, 'S.outcomes.map(o => o.outcome)'), ['bad']);
  assert.equal(run('scoreOf(S.outcomes)'), 0);
  assert.equal(run('S.at'), 0);
});

test('placement: a single omitted article earns partial credit and shows the matching answer', () => {
  const run = context(site);
  run(`const trabajo = LESSONS.findIndex(L => L.id === "trabajo/vocab2");
    const ana = LESSONS[trabajo].blocks.filter(b => b.t === "write")
      .flatMap(b => blockSteps(b, trabajo)).find(st => st.q === "Ана учится в университете.");
    function checkArticle(value, helps = 0, question = ana) {
      S = newSession({kind:"placement", scope:{level:"A0"}, steps:[question], check:"control"});
      playerView(); Object.assign(S.state, {value, helps}); primary();
      return scoreOf(S.outcomes);
    }`);
  assert.equal(run('checkArticle("ana estudia en universidad")'), 0.5);
  const html = run('playerView()');
  assert.match(html, /Частично верно · 0,5 балла/);
  assert.match(html, /Пропущен артикль «la»/);
  assert.match(html, /Правильный ответ: Ana estudia en la universidad/);
  assert.match(html, /data-next/);
  assert.equal(run('checkArticle("Ana estudia en universidad.", 1)'), 0.25);
  assert.match(run('playerView()'), /0,25 балла с подсказкой/);
  for (const article of ['la', 'una']) assert.equal(run(`checkArticle("Ana estudia en ${article} universidad")`), 1);
  for (const text of ['Ana estudia en el universidad', 'Ana estudio en universidad', 'Ana estudia la universidad', 'Ana estudia universidad']) {
    assert.equal(run(`checkArticle("${text}")`), 0);
  }
  for (const [answer, typed] of [['el libro', 'libro'], ['unos amigos', 'amigos'], ['Hacer la compra', 'hacer compra']]) {
    assert.equal(run(`checkArticle("${typed}", 0, {...ana, a:["Otro ejemplo", "${answer}"]})`), 0.5);
    assert.ok(run('playerView()').includes('Правильный ответ: ' + answer));
  }
  assert.equal(run('checkArticle("veo", 0, {...ana, a:["La veo"]})'), 0);
  assert.equal(run('writeResult(ana, "Ana estudia en universidad").ok'), false);
});

test('placement: every topic and level has distinct standalone questions', () => {
  const run = context(site);
  run('ownerAccess = true');
  for (const key of [...site.units.map(u => String(u.number)), 'A0', 'A1', 'A2']) {
    run(`startPlacement("${key}")`);
    const steps = J(run, 'S.steps.map(st => ({unit: LESSONS[st.li].unit, type: st.type, q: st.q, context: isCtx(st) || isListen(st) || !!st.img || !!st.lines?.length}))');
    const units = site.units.filter(u => u.level === key || String(u.number) === key);
    assert.equal(steps.length, key.startsWith('A') ? units.length * 2 : 8, key);
    assert.equal(new Set(steps.map(s => s.q)).size, steps.length);
    assert.ok(steps.every(s => s.q && !s.context));
    for (const u of units) {
      const types = new Set(steps.filter(s => s.unit === u.number).map(s => s.type));
      assert.deepEqual(types, new Set(['mc', 'write']), key);
    }
  }
});

test('course map: no channel shortcut, placement tests and legacy credit remain available', () => {
  const run = context(site);
  for (const level of ['A0', 'A1', 'A2']) {
    const map = run(`view.level = "${level}"; courseView()`);
    assert.doesNotMatch(map, /data-join|Я уже учусь в канале/);
    assert.ok(map.includes(`data-placement="${level}"`));
  }
  assert.equal(run('typeof joinFrom === "undefined" && typeof joinSheet === "undefined"'), true);
  run('P.done[LESSONS[0].id] = {joined:true, stars:1, acc:0, at:dayStr()}; P = unpack(pack(P))');
  assert.equal(run('isDone(0) && !isCurrent(0) && !isOutdated(0) && isOpen(1)'), true);
});

test('topic page: card with the next lesson, route states and separate lines for goal and steps', () => {
  const run = context(site);
  run('for (let i = 0; i < 9; i++) P.done[LESSONS[i].id] = {stars: i === 8 ? 2 : 3, acc: 95, at: dayStr()}; view.level = "A0"; view.academyTopic = String(LESSONS[9].unit)');
  const html = run('courseView()');
  assert.match(html, /class="ghero ac-hero"[\s\S]*?Дальше урок \d+: <b>/);
  assert.match(html, /class="step done"[\s\S]*?class="stars" role="img" aria-label="3 из 3"/);
  assert.equal((html.match(/aria-current="step"/g) || []).length, 1);
  assert.match(html, /class="step locked"[\s\S]*?aria-label="Закрыт"/);
  assert.match(html, /<small class="goal-line">[^<]+<\/small><small class="meta-line">(<span class="phone-mark">.*?<\/span>)?<span>Около \d+ шаг(а|ов)<\/span><\/small>/);
  assert.match(run('view.level = "A2"; view.academyTopic = String(LESSONS.filter(L => L.level === "A2").at(-1).unit); courseView()'), /class="ac-next">\s*<button/);
});

test('placement: failed attempt, retry and saved topic credit without fictitious rewards', () => {
  const run = context(site);
  assert.match(run('view.academyTopic = "0"; courseView()'), /data-placement="0"/);
  assert.equal(run('placementScope("1")'), null);
  run('startPlacement("0"); while (S.kind === "placement") { answer(S.at < 6, S.steps[S.at]); primary(); }');
  assert.match(run('resultView()'), /Пересдать тест/);
  assert.equal(run('Object.keys(P.done).length'), 0);
  run('P.done[LESSONS[0].id] = { stars: 3, acc: 91, at: dayStr() }; startPlacement("0"); while (S.kind === "placement") { answer(S.at < 7, S.steps[S.at]); primary(); }');
  assert.match(run('resultView()'), /Тест сдан/);
  run('P = unpack(pack(P))');
  assert.equal(run('P.done[LESSONS[0].id].acc'), 91);
  assert.equal(run('P.done[LESSONS[1].id].placement && !isCurrent(1) && !isOutdated(1)'), true);
  assert.equal(run('LESSONS[currentIndex()].unit'), 1);
  assert.equal(run('P.xp + Object.keys(P.words).length + Object.keys(P.skills).length'), 0);
  assert.match(run('view.academyTopic = "1"; courseView()'), /data-placement="1"/);
});

test('placement: control gates, closed units and exact pass threshold', () => {
  const run = context(site);
  run('COURSE.openUnits = [0]');
  assert.equal(run('placementScope("A0")'), null);
  run('COURSE.openUnits = null; ownerAccess = true');
  for (const unit of [8, 23, 42]) {
    run(`startPlacement("${unit}"); while (S.kind === "placement") { answer(true, S.steps[S.at]); primary(); }`);
    assert.equal(run(`isDone(LESSONS.findIndex(L => L.unit === ${unit} && L.check === "control"))`), false);
  }
  run('ownerAccess = false; P = fresh(); startPlacement("A1"); while (S.kind === "placement") { answer(S.at < 24, S.steps[S.at]); primary(); }');
  assert.equal(run('S.passed && S.score === PASS'), true);
  assert.equal(run('levelStats("A1").done === levelStats("A1").n'), true);
  assert.equal(run('levelStats("A0").done + levelStats("A2").done'), 0);
});

test('Every vocabulary card has spaced practice; new runs are limited to three cards', () => {
  const run=context(site);
  const seen=new Set();
  for(const [i,L] of site.lessons.entries()){
    run('P=fresh();startLesson('+i+')');
    const steps=run('S.steps');
    let n=0,learned=new Set();
    for(const st of steps){
      if(st.type==='word'){
        assert.ok(++n<=3,L.id);
        learned.add(st.word.es);
      }else if(run('isGraded(S.steps['+steps.indexOf(st)+'])'))n=0;
      if(!st.practice)continue;
      assert.ok(!L.check,L.id);
      for(const es of st.targets){
        assert.ok(learned.has(es),L.id+' / '+es);
        seen.add(es);
      }
      if(st.type==='write'){
        assert.ok(st.a[0] && !st.a[0].includes('/'),L.id);
        if(st.say)assert.ok(st.noaudio?.a[0]);
      }
      if(st.type==='match')assert.equal(new Set(st.pairs.map(p=>p[1])).size,st.pairs.length);
    }
    if(L.words.length>=5)assert.ok(steps.some(st=>st.practice&&st.type!=='match'),L.id);
    for(const w of L.words.filter(w=>w.srs))assert.ok(seen.has(w.es),L.id+' / '+w.es);
  }
  assert.equal(seen.size,new Set(site.lessons.flatMap(l=>l.words.map(w=>w.es))).size);
});

test('up to two more words per lesson are written from the translation, never the same word twice', () => {
  const run = context(site);
  let total = 0;
  for (const [i, L] of site.lessons.entries()) {
    run('P=fresh();startLesson(' + i + ')');
    const steps = J(run, 'S.steps.map(st => ({type: st.type, more: !!st.more, practice: !!st.practice, a: st.a, es: st.es, q: st.q, img: st.img, chat: !!st.chat, word: st.word?.es}))');
    const more = steps.filter(st => st.more);
    total += more.length;
    assert.ok(more.length <= 2, L.id);
    for (const st of more) {
      assert.equal(st.type, 'write', L.id);
      const same = steps.filter(x => x.type === 'write' && x.a?.[0] === st.a[0]);
      assert.equal(same.length, 1, `${L.id}: «${st.a[0]}» спросили дважды`);
      const k = steps.indexOf(st);
      assert.ok(steps.findIndex(x => x.word === st.a[0]) < k, L.id);
      assert.ok(!(steps[k - 1]?.chat && steps[k + 1]?.chat), `${L.id}: задание разорвало разговор`);
    }
  }
  assert.ok(total > 1000, String(total));
});

test('a lesson left unfinished before the extra words appeared goes on from the same step', () => {
  const run = context(site);
  const i = site.lessons.findIndex((L, k) => { run(`P=fresh();startLesson(${k})`); return run('S.steps.some(st => st.more)'); });
  const was = run('S.steps.filter(st => !st.more).length');
  run(`globalThis.__d = {id: LESSONS[${i}].id, v: LESSONS[${i}].version || 1, n: ${was}, at: 3}; localStorage.setItem(LESSON_DRAFT_KEY, JSON.stringify(__d)); startLesson(${i})`);
  assert.equal(run('S.at'), 3);
  assert.equal(run('S.steps.length'), was);
});

test('progress page shows the route by level, grammar and a hint for a new student', () => {
  const run = context({...site, videos: []});
  assert.match(run('statsView()'), /Пройдите первый урок/);
  run('for (let i = 0; i < 3; i++) { const L = LESSONS[i]; P.done[L.id] = {stars: 3, acc: 95}; P.ver[L.id] = {v: L.version || 1, stars: 3, acc: i ? 95 : 40}; }');
  const html = run('statsView()');
  assert.match(html, /Пройдено 3&nbsp;урока из&nbsp;/);
  assert.match(html, /class="st-here"><button data-level="A0"/);
  assert.match(html, /<details open><summary>/);
  assert.match(html, /Стоит потренировать[\s\S]*data-lesson="0"/);
  assert.match(html, /data-tab="grammar"/);
  assert.match(html, /data-reset="ask"/);
});

test('points, day streaks and daily word review are gone, old records stay intact', () => {
  const run = context({...site, videos: []});
  run('P.xp = 120; P.days = {"2026-12-20": 40}; P.streak = {n: 3, best: 5, last: "2026-12-20"}; P.words.hola = {s: 2, due: 1, t: 1}');
  run('startLesson(0); S.outcomes = [{outcome: "first", skill: []}]; finish()');
  assert.equal(run('S.passed && S.learned.length > 0'), true);
  assert.deepEqual(J(run, '[P.xp, P.days, P.streak, P.words.hola]'), [120, {'2026-12-20': 40}, {n: 3, best: 5, last: '2026-12-20'}, {s: 2, due: 1, t: 1}]);
  for (const page of ['resultView()', 'topBar()', 'homeView()', 'courseView()', 'statsView()'])
    assert.doesNotMatch(run(page), /(?<!п)опыт|дней подряд|Цель (на|дня)|data-daily|data-goal|закрепл/i, page);
});

test('No unsupported mastery claims, A1 gate and A2 return are explicit',()=>{
  const run=context(site);
  assert.match(run("view.level='A1';courseView()"),/завершите A0/);
  assert.doesNotMatch(run("courseView()"),/data-lesson="134"/);
  run("startLesson(0);S.outcomes=S.steps.filter(isGraded).map(s=>({outcome:'bad'}));finish()");
  assert.equal(run("isDone(0)&&isOpen(1)&&!mastered(0)"),true);
  assert.doesNotMatch(run("resultView()"),/Теперь вы можете/);
  assert.match(run("practicePanel()"),/Стоит потренировать/);
  assert.match(run("resultView()"), /Потренироваться · 2 задания/);
  run("startExtraPractice()");
  assert.equal(run("S.kind==='review' && S.steps.length===2 && S.steps.every(isGraded)"), true);
  assert.equal(run("mastered(0)"),false);
  run("P=fresh();startLesson(390);S.outcomes=S.steps.filter(isGraded).map(s=>({outcome:'first'}));finish();view.level=null");
  assert.match(run("courseView()"),/data-lesson="391"/);
  assert.match(run("courseView()"),/Тема 1 из 19 · Урок 2 из 23/);
  assert.match(run("startLesson(390);playerView()"), /<small>A2 · Тема 1 · Урок 1<\/small><b>Языковой обмен/);
  run("S.outcomes=[{outcome:'bad'}];finish()");
  assert.doesNotMatch(run("resultView()"), /Теперь вы можете/);
  assert.equal(run("mastered(390)"),true);
  run("P=fresh();startLesson(390);S.noAudioUsed=1;S.outcomes=[{outcome:'first'}];finish()");
  run("startLesson(390);S.outcomes=[{outcome:'bad'}];finish()");
  assert.equal(run("mastered(390)"),false);
  run("P=fresh();startPlacement('A2');S.outcomes=S.steps.map(()=>({outcome:'first'}));finishPlacement()");
  assert.match(run("courseView()"),/Экзамен · Пройти/);
  assert.doesNotMatch(run("courseView()"),/Экзамен · ✓/);
});

test('A2 project needs destination, date and company; natural sentence orders are accepted',()=>{
  const run=context(site);
  run('startLesson(850);const trip=S.steps.find(s=>s.chat&&s.type==="compose")');
  assert.equal(run('composeChecks(trip,"Fui a Madrid ayer.").every(c=>c.ok)'),false);
  for(const text of ["Fui a Madrid ayer con Ana.","Fui sola a Madrid el lunes."])
    assert.equal(run('composeChecks(trip,'+JSON.stringify(text)+').every(c=>c.ok)'),true,text);
  for(const [n,phrase] of [[90,'En la habitación hay tres sillas'],[748,'Volvió a llover ayer'],[793,'Nosotros nos conocimos en la universidad'],[799,'¿Cómo celebráis vosotros la Navidad?'],[815,'Se cena muy tarde en España'],[835,'Cenamos en un restaurante mexicano ayer']]){
    assert.equal(run("startLesson("+(n-1)+");S.steps.some(s=>s.type==='write'&&writeResult(s,"+JSON.stringify(phrase)+").ok)"),true,phrase);
  }
});

test('Listening series use independent alternatives with equivalent sound-off tasks',()=>{
  let count=0,series=0;
  // Тренировки на слух: выбор по записи и пропуск в услышанной фразе (заголовки меняются по расписанию commands.yaml).
  for(const l of site.lessons.filter(l=>/\/escucha_/.test(l.id))){
    const tasks=l.blocks.filter(b=>['choose','write'].includes(b.t)&&b.items.every(it=>it.say&&(b.t==='choose'||it.q))).flatMap(b=>b.items);
    if(!tasks.length)continue;
    series++;
    const hist=[];
    for(const item of tasks){
      count++;
      assert.ok(item.say&&item.noaudio?.q,l.id);
      if(item.a){assert.equal(item.noaudio.a[0],item.a[0]);assert.ok(item.q.includes('___'));continue}
      const opts=item.o.map(o=>o[1]);
      assert.deepEqual(opts,item.noaudio.o.map(o=>o[1]));
      assert.equal(new Set(opts).size,opts.length);
      if(hist.length>=2)assert.ok(!hist.at(-1).includes(opts[0]) || !hist.at(-2).includes(opts[0]),l.id);
      hist.push(opts);
    }
  }
  assert.ok(series>=116&&count>=803);
});


test('a drill without a goal shows no goal line and stays in the practice list', () => {
  const data = mini([
    {id: 'a', kind: 'vocab', version: 2, goal: 'здороваться', blocks: [{choose: {free: true, items: [{q: '?', options: 'sí | no'}]}}]},
    {id: 'b', kind: 'practice', version: 2, supplemental: true, title: 'На слух · Первые слова', blocks: [{choose: {free: true, items: [{q: '?', options: 'sí | no'}]}}]}]);
  const run = context(data);
  assert.equal(run('LESSONS[2].goal || ""'), '');
  run('startLesson(2)');
  const head = run('playerView()');
  assert.doesNotMatch(head, /Цель:/);
  assert.doesNotMatch(head, /data-ctx/);
  run('P.done[LESSONS[2].id] = {stars: 1, acc: 40}; P.ver[LESSONS[2].id] = {v: 2, acc: 40}');
  assert.match(run('practicePanel()'), /На слух · Первые слова/);
});

test('a gap from a card shows the sentence, its translation and only the instruction as its heading', () => {
  const data = mini([{id: 'a', kind: 'vocab', version: 2, goal: 'g', vocab: ['buenas noches — доброй ночи :: Buenas noches, Ana. — Спокойной ночи, Ана.'], blocks: [{learn: ['buenas noches']}]}]);
  const run = context(data);
  run('startLesson(1); S.steps = [practicePrompt(WORDS.get("buenas noches"), 0, 1)]; S.at = 0; S.state = null');
  const html = run('playerView()');
  assert.match(html, /___, Ana\./);
  assert.match(html, /Спокойной ночи, Ана\./);
  assert.doesNotMatch(html, /Вставьте выражение/, 'перевод слова в заголовок не попадает');
  assert.match(html, /class="kicker">Заполните пропуск</, 'с 27 декабря 2026 автор просит явное задание');
});

test('sort speaks the card on the screen: the first one on entry, then each next one', () => {
  const run = context(mini([{id: 'a', kind: 'vocab', version: 2, goal: 'g', blocks: [{choose: {free: true, items: [{q: '?', options: 'sí | no'}]}}]}]));
  run(`startLesson(1); globalThis.said = []; say = t => { if (t) said.push(t); }; S.noAudio = false;
    S.steps = [{type: 'sort', groups: [['el', [['libro', 'libro'], ['gato', 'gato']]], ['la', [['mesa', 'mesa']]]]}]; S.at = 0; S.state = null; render(); S.state.order = [[['libro', 'libro'], 0], [['mesa', 'mesa'], 1], [['gato', 'gato'], 0]]; enterStep()`);
  assert.deepEqual(J(run, 'said'), ['libro']);
  run('sortPick(0)');
  assert.deepEqual(J(run, 'said'), ['libro', 'mesa']);
  run('sortPick(0)');
  assert.deepEqual(J(run, 'said'), ['libro', 'mesa'], 'после ошибки карточка та же, звук не повторяется');
  run('sortPick(1); sortPick(0)');
  assert.deepEqual(J(run, 'said'), ['libro', 'mesa', 'gato'], 'после последней карточки лишнего звука нет');
});

test('build tiles keep names capitalized even when the course has the same ordinary word', () => {
  const run = context(site);
  const tiles = es => J(run, `buildTiles({es: ${JSON.stringify(es)}, extra: ["Buenos"]}, []).sort()`);
  assert.deepEqual(tiles('¡Buenas tardes, Lucía! ¿Qué tal?'), ['Lucía', 'buenas', 'buenos', 'qué', 'tal', 'tardes']);
  assert.ok(tiles('Lucía es de España.').includes('Lucía'));
  assert.ok(tiles('Rosa no pudo identificar las voces.').includes('Rosa'));
  assert.ok(tiles('Yo soy de Ucrania, ¿y tú?').includes('Ucrania'));
  assert.ok(tiles('¿Quién es? — Es Carlos.').every(t => t !== 'Es' && t !== 'Quién'));
});

// Просьба автора 27 декабря 2026: тире между репликами ученик не ставит — его показывает сама страница.
test('сборка фразы: тире — не плитка, в готовой фразе оно стоит само, неверный порядок не принимается', () => {
  const run = context(site);
  run(`startLesson(${idx(run, 'saludos/repaso_saludos')}); S.at = S.steps.findIndex(s => s.type === "build" && /García/.test(s.es)); S.state = null; playerView()`);
  const line = () => run('stepBody(S.steps[S.at])').match(/<div class="answer-line">([\s\S]*?)<\/div>/)[1].replace(/<[^>]+>/g, ' ').trim().split(/\s+/).join(' ');
  const pick = t => run(`buildPick(S.state.tiles.findIndex((x, j) => !S.state.used[j] && tileKey(x) === ${JSON.stringify(t)}))`);
  assert.deepEqual(J(run, 'S.state.tiles.slice().sort()'), ['García', 'de', 'nada', 'no', 'pasa', 'perdón', 'señor']);
  pick('perdón'); pick('señor'); pick('garcía');
  assert.equal(line(), '¡Perdón, señor García! —', 'тире появилось само');
  pick('pasa');
  assert.deepEqual([run('S.state.n'), run('S.state.miss')], [3, 1], 'после García нужно no, а не pasa');
  run('hint()');
  assert.equal(run('S.state.tiles[S.state.hint]'), 'no', 'подсказка указывает на слово, а не на тире');
  pick('no'); pick('pasa'); pick('nada');
  assert.equal(line(), '¡Perdón, señor García! — No pasa nada.');
  assert.equal(run('S.state.result'), 'good');
  assert.match(run('stepFoot(S.steps[S.at])'), /<span class="ans">¡Perdón, señor García! — No pasa nada\.<\/span>/);
  assert.equal(run('solvedSay(S.steps[S.at])'), '¡Perdón, señor García! — No pasa nada.', 'озвучка — вся фраза, как записана');
  // Тире, приклеенное к слову, на плитку тоже не попадает; в другом порядке знак встаёт на своё место.
  assert.ok(J(run, 'buildTiles({es: "—Ya has fregado, ¿no? —De eso nada."}, [])').every(t => !/[—–]/.test(t)));
  session(run, {type: 'build', es: 'Sí. — Vale, Ana.', alt: ['Vale, Ana. — Sí.'], extra: [], ru: 'x'}, null);
  run('playerView()');
  pick('vale'); pick('ana'); pick('sí');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(run('solvedSay(S.steps[0])'), 'Vale, Ana. — Sí.');
  // «Мастер фраз»: тире видно сразу и пустой клеткой не выглядит.
  const mf = run('mfSlots({es: "¿Qué tal? — Vamos tirando."}, {n: 0})');
  assert.match(mf, /<span class="tok-mark">—<\/span>/);
  assert.equal(mf.match(/class="slot/g).length, 4);
});

// Просьбы автора 27–28 декабря 2026: «Hola, soy Ana, ¿y tú?» верно и без yo; él можно опустить в каждой из двух реплик.
// Противопоставление («Él se llama Pablo y ella se llama Lucía») без местоимений не собирается — тоже его решение.
test('сборка фразы: местоимение-подлежащее можно опустить, знаки встают на место, фразу можно закончить раньше', () => {
  const run = context(site);
  const open = (id, es) => run(`startLesson(${idx(run, id)}); S.at = S.steps.findIndex(s => s.type === "build" && s.es === ${JSON.stringify(es)}); S.state = null; playerView()`);
  const line = () => run('stepBody(S.steps[S.at])').match(/<div class="answer-line">([\s\S]*?)<\/div>/)[1].replace(/<[^>]+>/g, ' ').trim().split(/\s+/).join(' ');
  const pick = t => run(`buildPick(S.state.tiles.findIndex((x, j) => !S.state.used[j] && tileKey(x) === ${JSON.stringify(t)}))`);
  // Каждое нажатие проверяем отдельно: ошибок нет ни на одном шаге, строка ответа читается как записанная фраза.
  const collect = (words, lines) => { words.forEach((w, k) => {
    pick(w);
    assert.deepEqual([run('S.state.n'), run('S.state.miss')], [k + 1, 0], `${words.slice(0, k + 1).join(' ')}: нажатие принято`);
    assert.equal(line(), lines[k]);
  }); };
  const ana = () => open('presentarse/drill_ser', 'Hola, yo soy Ana, ¿y tú?');
  ana(); collect(['hola', 'yo', 'soy', 'ana', 'y', 'tú'], ['Hola,', 'Hola, yo', 'Hola, yo soy', 'Hola, yo soy Ana,', 'Hola, yo soy Ana, ¿y', 'Hola, yo soy Ana, ¿y tú?']);
  assert.equal(run('S.state.result'), 'good');
  ana(); collect(['hola', 'soy', 'ana', 'y', 'tú'], ['Hola,', 'Hola, soy', 'Hola, soy Ana,', 'Hola, soy Ana, ¿y', 'Hola, soy Ana, ¿y tú?']);
  assert.equal(run('S.state.result'), 'good');
  assert.match(run('stepFoot(S.steps[S.at])'), /<span class="ans">Hola, soy Ana, ¿y tú\?<\/span>/);
  assert.equal(run('solvedSay(S.steps[S.at])'), 'Hola, soy Ana, ¿y tú?');
  ana(); pick('hola'); pick('es');
  assert.equal(run('S.state.miss'), 1, 'лишняя плитка es остаётся ошибкой');
  pick('soy'); pick('yo');
  assert.equal(run('S.state.miss'), 2, 'после soy плитка yo не нужна');
  run('hint()');
  assert.equal(run('S.state.tiles[S.state.hint]'), 'Ana', 'подсказка ведёт по выбранной фразе');

  const diego = () => open('presentarse/repaso_presentarse', '¿Quién es él? — Él es Diego.');
  for (const [words, whole] of [
    [['quién', 'es', 'él', 'él', 'es', 'diego'], '¿Quién es él? — Él es Diego.'],
    [['quién', 'es', 'él', 'es', 'diego'], '¿Quién es él? — Es Diego.'],   // «¿Quién es? — Él es Diego» — те же плитки в том же порядке
    [['quién', 'es', 'es', 'diego'], '¿Quién es? — Es Diego.']]) {
    diego(); words.forEach(pick);
    assert.deepEqual([run('S.state.result'), run('S.state.miss'), line()], ['good', 0, whole]);
  }
  diego(); pick('quién'); pick('es'); pick('es');
  assert.equal(line(), '¿Quién es? — Es', 'знак вопроса и тире появились без él');

  // Верная фраза — начало более длинной: ученик заканчивает её сам или продолжает.
  const age = () => open('numeros/edad', '¿Cuántos años tiene usted?');
  age(); ['cuántos', 'años'].forEach(pick);
  assert.doesNotMatch(run('stepFoot(S.steps[S.at])'), /Готово/);
  run('primary()');
  assert.equal(run('S.state.result || ""'), '', 'недособранную фразу закончить нельзя');
  pick('tiene');
  assert.equal(run('S.state.result || ""'), '');
  assert.match(run('stepFoot(S.steps[S.at])'), /data-primary>Готово</);
  run('hint()');
  assert.equal(run('S.state.tiles[S.state.hint]'), 'usted');
  run('primary()');
  assert.equal(run('S.state.result'), 'good');
  assert.equal(run('solvedSay(S.steps[S.at])'), '¿Cuántos años tiene?');
  age(); ['cuántos', 'años', 'tiene', 'usted'].forEach(pick);
  assert.deepEqual([run('S.state.result'), run('solvedSay(S.steps[S.at])')], ['good', '¿Cuántos años tiene usted?']);

  open('presentarse/drill_ser', 'Él se llama Pablo y ella se llama Lucía.');
  pick('se');
  assert.deepEqual([run('S.state.n'), run('S.state.miss')], [0, 1], 'в противопоставлении él обязательно');
  ['él', 'se', 'llama', 'pablo', 'y'].forEach(pick); pick('se');
  assert.deepEqual([run('S.state.n'), run('S.state.miss')], [5, 2], 'и ella тоже');

  // Карточка-фраза: вариант без usted приходит из других верных переводов карточки.
  const card = J(run, 'practicePrompt(WORDS.get("¿Cómo está usted?"), 1, 0)');
  assert.deepEqual([card.type, card.alt], ['build', ['¿Cómo está?']]);
  assert.deepEqual(J(run, 'cardOrders({es: "gracias a Dios", also: ["menos mal", "a Dios gracias", "gracias"]})'), ['a Dios gracias']);
});

test('весь курс: в каждой сборке фразы плитки — только слова, и фраза собирается целиком', () => {
  const run = context(site);
  const res = J(run, `(() => {
    const bad = [], phrases = new Set(), steps = [];
    LESSONS.forEach((L, i) => {
      for (const b of L.blocks) if (b.t === "build" || b.t === "chat") {
        const groups = Math.max(1, ...(b.items || []).map(it => (b.items || []).filter(x => it.vg != null && x.vg === it.vg).length));
        for (let n = 0; n < groups; n++) { P.ctl = {[L.id]: {n}}; steps.push(...blockSteps(b, i)); }   // и варианты для пересдачи
      }
      for (const w of L.words) for (const v of [1, 3, 5]) steps.push(practicePrompt(w, v, i));   // сборка из карточек слов
      for (const [es, ru] of L.sentences) steps.push({ type: "build", es, ru });                 // урок без сценария
    });
    P.ctl = {};
    for (const st of steps) {
      if (st.type !== "build" || buildWords(st.es).length < 2) continue;
      const id = st.es + "|" + (st.extra || []);
      if (phrases.has(id)) continue;
      phrases.add(id);
      for (const want of buildPhrases(st)) {
        S = newSession({ kind: "review", pool: [], steps: [st] }); playerView();
        const s = S.state;
        if (s.tiles.some(t => !/[\\p{L}\\p{N}]/u.test(t) || Array.isArray(st.alt) && /[—–]/.test(t))) bad.push("плитка: " + st.es);
        const words = buildWords(want), wrong = s.tiles.findIndex(t => s.cands.every(c => tileKey(c[0]) !== tileKey(t)));
        if (wrong >= 0) { buildPick(wrong); if (s.n || !s.miss) bad.push("принят неверный порядок: " + st.es); }
        for (const w of words) buildPick(s.tiles.findIndex((t, j) => !s.used[j] && tileKey(t) === tileKey(w)));
        if (!s.result) primary();   // короткая верная фраза, у которой есть и более длинный вариант: «Готово»
        if (!["good", "helped"].includes(s.result) || solvedSay(st) !== want) bad.push("не собирается: " + want);
      }
    }
    return { bad, n: phrases.size };
  })()`);
  assert.deepEqual(res.bad, []);
  assert.ok(res.n > 1800, `проверено фраз: ${res.n}`);
});

test('грамматика: плитка — слово, а не отдельный знак, и тире в ответе из плиток не требуется', () => {
  const dir = path.join(ROOT, 'content/grammar');
  let n = 0;
  const walk = (o, file) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o.tiles)) {
      n++;
      for (const t of o.tiles) assert.match(t, /[\p{L}\p{N}]/u, `${file}: ${o.tiles}`);
      for (const a of o.answers) assert.doesNotMatch(a, /(^|\s)[^\p{L}\p{N}\s]+(\s|$)/u, `${file}: ${a}`);
    }
    Object.values(o).forEach(v => walk(v, file));
  };
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) walk(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')), file);
  assert.ok(n > 300, `заданий с плитками: ${n}`);
});

test("Русская «с» вместо латинской «c» и невидимые знаки не делают верный ответ ошибкой", () => {
  const c = context(site);
  const res = (a, typed) => J(c, `writeResult({ type: "write", a: ${JSON.stringify(a)}, mistakes: {} }, ${JSON.stringify(typed)})`);
  assert.equal(res(["¿Cómo estás?"], "cómo estás").ok, true);
  assert.equal(res(["¿Cómo estás?"], "\u0441ómo estás").ok, true, "русская с");
  assert.equal(res(["¿Cómo estás?"], "\u0421\u043e\u0301mo estás").ok, true, "русские С и о с отдельным знаком ударения");
  assert.equal(res(["¿Cómo estás?"], "cómo\u200b estás").ok, true, "невидимый знак");
  assert.equal(res(["¿Cómo estás?"], "\u0441omo estás").ok, false, "ударение по-прежнему важно");
  assert.equal(res(["¿Cómo estás?"], "\u0441ómo está").ok, false);
  assert.equal(res(["сок"], "сок").ok, true, "русский ответ сравнивается как раньше");
});

test("Артикль виден в фразе, а не спрятан в пропуске", () => {
  const generic = /^(Восстановите слово|Впишите пропуск|Впишите слово|Вспомните слово|Escribe la palabra|Escucha y escribe|Recuerda la palabra)/;
  const article = /^(el|la|los|las|un|una|unos|unas) \S/i, bad = [];
  for (const L of site.lessons) for (const b of L.blocks || []) {
    if (b.t !== "write" || !generic.test(b.title)) continue;
    for (const it of b.items) for (const x of [it, it.noaudio]) {
      if (x && /_{2,}/.test(x.q || "") && x.a.every(a => article.test(a))) bad.push(`${L.id}: ${x.q} => ${x.a[0]}`);
    }
  }
  assert.deepEqual(bad, []);

  const c = context(site);
  const res = (q, a, typed) => J(c, `writeResult({ type: "write", q: ${JSON.stringify(q)}, a: [${JSON.stringify(a)}], mistakes: {} }, ${JSON.stringify(typed)})`);
  assert.equal(res("¿La ___? ¡Sí!", "guitarra", "guitarra").ok, true);
  const twice = res("¿La ___? ¡Sí!", "guitarra", "la guitarra");
  assert.deepEqual([twice.ok, twice.twice], [true, "la"], "повторил видимый артикль — верно, с пояснением");
  assert.equal(res("¿La ___? ¡Sí!", "guitarra", "el guitarra").ok, false);
  assert.equal(res("Mi abuelo tenía ___.", "barba", "la barba").ok, false, "артикля в фразе нет и он не нужен");
  const gap = J(c, `practicePrompt({es: "la costa", ru: "побережье", say: "la costa", ex: [["Valencia está en la costa.", "Валенсия на побережье."]]}, 0, 1)`);
  assert.match(gap.q, /^Valencia está en la ___\./);
  assert.deepEqual(gap.a, ["costa"]);
});

test('перевод чтения свёрнут в уроке и при повторном показе источника', () => {
  const run = context(site);
  const li = idx(run, 'saludos/reading_saludos');
  const src = run(`LESSONS[${li}].blocks.findIndex(b => b.t === 'reading')`);
  const block = `LESSONS[${li}].blocks[${src}]`;
  const closed = /<details class="reading-translation"><summary>Перевод на русский<\/summary>/;
  assert.match(run(`blockHTML(${block})`), closed);
  assert.doesNotMatch(run(`blockHTML({... ${block}, tr: ''})`), /reading-translation/);
  run('S = {state: {}, noAudio: true}');
  const panel = `srcPanel({li: ${li}, src: ${src}})`;
  assert.doesNotMatch(run(panel), /reading-translation/);
  run('S.state.result = true');
  assert.match(run(panel), closed);
});

test('пример свободного ответа доступен только под свёрнутой подсказкой', () => {
  const run = context(site);
  run('S = {state: {value: "Hola"}}');
  const html = run('composeHTML({format: "¡Buenos días, Pablo!"})');
  assert.match(html, /placeholder="Ваш ответ" aria-label="Ваш ответ на испанском">Hola<\/textarea>/);
  assert.match(html, /<details class="compose-hint"><summary>Подсказка<\/summary><div>¡Buenos días, Pablo!<\/div><\/details>/);
  assert.equal(html.split('¡Buenos días, Pablo!').length, 2);
  assert.doesNotMatch(run('composeHTML({})'), /compose-hint/);
});
