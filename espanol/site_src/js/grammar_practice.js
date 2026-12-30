/* ================================================================ живые форматы упражнений грамматики */
// Работают в группах со `stages`: переписка и история (`thread`), голосовые и записки (`quotes`), сортировка (`sort`),
// одна фраза в разных ситуациях (`situations`), ответ своими словами (`own`), пояснения под конкретную ошибку (`mistakes`).
// Остальные группы рисует прежний код grammar_player.js. Описание полей — docs/grammar/GRAMMAR_UNIT_GUIDE.md.
const G_SORT_JOIN = ' · ';
const gPractice = group => Array.isArray(group?.stages);
const gStageAt = (group, qi) => (group.stages || []).filter(s => s.at <= qi).at(-1)?.name || '';
const gStageSizes = group => group.stages.map((s, i) => [s.name, (group.stages[i + 1]?.at ?? group.questions.length) - s.at]);
const gLower = text => text[0].toLowerCase() + text.slice(1);
const gStageLabel = group => [...new Set(group.stages.map(s => gLower(s.name)))].join(', ');
const gLang = text => /[а-яё]/i.test(text) ? '' : ' lang="es"';
const gInChat = (group, q) => group?.thread?.kind === 'chat' && !q.aside;
// Собеседник переспрашивает, а в свободном ответе видно ошибку: можно сразу попробовать ещё раз. В счёт идёт первый ответ.
const gSecondTry = (group, q) => gPractice(group) && (gInChat(group, q) || !!q.own);
const gPlainWords = text => ` ${grammarNormalize(text).replace(/[^\p{L}\p{M}\d]+/gu, ' ').trim()} `;
const gHasPhrase = (text, phrase) => gPlainWords(text).includes(gPlainWords(phrase));

/* ---------------------------------------------------------------- что именно не так в ответе */
// Ключ mistakes совпадает с ответом целиком; в сборке и в целой фразе достаточно, чтобы он встретился внутри.
function gMistakeEntry(q, text) {
  const inside = q.tiles || q.normalize === 'phrase', entered = grammarComparisonValue(q, text);
  return Object.entries(q.mistakes || {}).find(([key]) => inside ? gHasPhrase(text, key) : grammarComparisonValue(q, key) === entered)?.[1] || null;
}
const gSame = (a, b) => grammarNormalize(a) === grammarNormalize(b);
// Допустимый вариант одного пропуска («hice» вместо «he hecho»): ключ answerWarnings — значение пропуска, preferred — нужная форма.
const gSlotVariant = (q, value, expected) => Object.entries(q.answerWarnings || {}).find(([key, w]) => gSame(key, value) && gSame(w.preferred, expected))?.[1] || null;
// Значения пропусков внутри строки ответа. Ученик мог написать другое число слов, поэтому из всех разбиений берём то,
// где больше знакомых значений, а при равенстве — обычное, по gapWordCounts.
function gGapValues(q, text) {
  const words = String(text).trim().split(/\s+/), counts = q.gapWordCounts || Array(q.gapParts.length - 1).fill(1);
  const cut = (list, sizes) => { let at = 0; return sizes.map(n => list.slice(at, at += n).join(' ')); };
  const usual = cut(words, counts), right = q.answers.map(a => cut(a.split(' '), counts));
  const known = parts => parts.filter((v, i) => v && (right.some(r => gSame(r[i], v)) || gMistakeEntry(q, v) || right.some(r => gSlotVariant(q, v, r[i])))).length;
  const splits = (left, slots) => slots === 1 ? [[left]] : Array.from({length: Math.max(0, left - slots + 1)}, (_, i) => splits(left - i - 1, slots - 1).map(rest => [i + 1, ...rest])).flat();
  const rows = splits(words.length, counts.length).filter(s => s.at(-1) > 0).map(s => cut(words, s));
  // Обычное разбиение годится, только если в него вошли все слова: «Había estaba escuchando» — это «Había» и «estaba escuchando».
  if (!rows.length || usual.every(Boolean) && usual.join(' ') === words.join(' ')) rows.unshift(usual);
  return rows.reduce((best, parts) => known(parts) > known(best) ? parts : best);
}
// Все пропуски верны или заполнены допустимыми вариантами: ответ принят с жёлтым пояснением.
function gGapVariant(q, value) {
  if (!q.answerWarnings) return null;
  const values = gGapValues(q, value);
  for (const answer of q.answers) {
    const notes = gGapValues(q, answer).map((right, i) => gSame(right, values[i]) ? '' : gSlotVariant(q, values[i], right));
    if (notes.every(note => note !== null)) {
      const used = notes.filter(Boolean);
      return {status: 'almost', good: true, reason: 'variant', warning: {...used[0], explanation: [...new Set(used.map(w => w.explanation))].join(' ')}};
    }
  }
  return null;
}
// Ответ с несколькими пропусками читается по частям: «he hecho … hizo».
const gAnswerText = (q, value, group, gaps = null) => gPractice(group) && q.gapParts && value ? (gaps || gGapValues(q, value)).join(' … ') : gOptionLabel(q, value);
// Показываем не больше двух верных ответов и без вариантов, которые приняты только с пометкой.
const gBestAnswers = q => q.answers.filter(a => !q.answerWarnings?.[a]).slice(0, 2);
const gFormNote = text => grammarForms(text).errors[0]?.note || '';
function gGapNotes(q, values) {
  const fits = (v, r) => gSame(v, r) || !!gSlotVariant(q, v, r), hits = row => row.filter((r, i) => fits(values[i], r)).length;
  const best = q.answers.map(a => gGapValues(q, a)).reduce((a, b) => hits(b) > hits(a) ? b : a);
  const wrong = values.map((v, i) => [v, best[i], gMistakeEntry(q, v)]).filter(([v, r]) => !fits(v, r));
  const notes = wrong.map(([v, r, entry]) => entry?.note
    || (grammarMissingAccents(grammarNormalize(r), grammarNormalize(v)) ? `Не хватает знака ударения: ${r}.` : gFormNote(v)));
  const known = [...new Set(notes.filter(Boolean))], reply = wrong.map(([, , entry]) => entry?.reply).find(Boolean);
  return known.length ? {reason: notes.every(Boolean) ? 'mistake' : 'part', explanation: known.join(' '), ...(reply && {reply})} : null;
}
// Пояснение к ошибке {reason, explanation, reply}. С reason "mistake" оно стоит вместо общего explain, иначе — перед ним.
function grammarMistake(q, value, group, gaps = null) {
  if (!gPractice(group) || q.own || q.sort) return null;
  if (q.gapParts) return gGapNotes(q, gaps || gGapValues(q, value));
  const entry = gMistakeEntry(q, value);
  if (entry) return {reason: 'mistake', explanation: entry.note, reply: entry.reply};
  if (q.tiles) {
    const cut = text => grammarComparisonValue(q, text).split(' '), words = cut(value), known = q.answers.map(cut);
    if (known.some(k => [...k].sort().join(' ') === [...words].sort().join(' '))) return {reason: 'order', explanation: 'Слова выбраны верно, но порядок другой.'};
    if (words.length < Math.min(...known.map(k => k.length))) return {reason: 'missing', explanation: 'Во фразе не хватает слов.'};
    return null;
  }
  const note = !q.options && gFormNote(value);
  return note ? {reason: 'form', explanation: note} : null;
}
const gChatReply = (group, q, given) => grammarMistake(q, given.value, group, given.gapValues)?.reply || '¿Cómo? No entiendo.';
// Подсказка перед второй попыткой называет признак, но не верную форму.
function gTryHint(group, q, {value, gapValues}) {
  const known = grammarMistake(q, value, group, gapValues);
  if (['mistake', 'form'].includes(known?.reason)) return known.explanation;
  const result = grammarResult(q, value, group, !q.options && !q.tiles);
  if (/^accent/.test(result.reason || '')) return 'Буквы верные, проверь знак ударения.';
  if (result.reason === 'letter') return 'Проверь буквы ñ и ü.';
  return `${known ? known.explanation + ' ' : ''}${q.retryHint || 'Сравни форму с правилом.'}`;
}
// В переписке note — только подсказка, поэтому к ней добавляем общее объяснение.
const gWhy = (group, q, result) => grammarFeedbackExplanation(q, gInChat(group, q) ? {...result, reason: ''} : result);

/* ---------------------------------------------------------------- вторая попытка */
// Первый неверный ответ остаётся в счёте: value возвращается к нему, а второй ответ хранится отдельно.
function gKeepFirst(q, response, assessment) {
  response.first = {value: response.value, gapValues: response.gapValues, ...assessment};
  if (q.options) response.value = '';
}
function gKeepSecond(response, assessment) {
  response.second = {value: response.value, gapValues: response.gapValues, ...assessment};
  Object.assign(response, response.first);
}
const gWords = text => (String(text).match(/[\p{L}\p{M}]+/gu) || []).length;
// Проверять можно, когда ответ набран и отличается от неудачной попытки.
const gReady = (q, response) => !!response.value.trim() && response.value.trim() !== response.first?.value.trim() && (!q?.own || gWords(response.value) >= 3);
const gTried = (response, value) => response.checked ? response.second?.value === value && !response.second.good : response.first?.value === value;
function gTryNote(group, q, response) {
  return `<div class="fb gtry" tabindex="0" role="region" aria-label="Подсказка"><h3 role="status">Пока неверно. Попробуй ещё раз</h3>${q.own ? gOwnMistakes(q, response.first.value) : `<p>${esc(gTryHint(group, q, response.first))}</p>`}</div>`;
}

/* ---------------------------------------------------------------- голос и цитаты */
const gCanHear = line => !!line.voice && canSay(line.es);
function gVoiceBubble(line, open) {
  return `<div class="gvoice"><button type="button" class="play" data-say="${esc(line.es)}" aria-label="Послушать${line.who ? ': ' + esc(line.who) : ''}">▶</button><span class="gwave" aria-hidden="true"></span><details class="gvoice-text"${open ? ' open' : ''}><summary>${open ? 'Текст' : 'Показать текст'}</summary><p lang="es">${esc(line.es)}</p></details></div>`;
}
const gLineText = (line, open) => `${gCanHear(line) ? gVoiceBubble(line, open) : `<p lang="es">${esc(line.es)}</p>`}${line.ru ? `<small>${esc(line.ru)}</small>` : ''}`;
function gQuotes(q, response) {
  if (!q.quotes) return '';
  return `<div class="gquotes">${q.quotes.map(line => `<figure class="gquote">${line.who ? `<figcaption>${esc(line.who)}</figcaption>` : ''}${gLineText(line, !!response.checked)}</figure>`).join('')}</div>`;
}

/* ---------------------------------------------------------------- переписка и история */
// Первая буква предложения заглавная, даже если ученик вписал её строчной; теги <b> пропускаем.
const gCapital = text => text.replace(/(^|[.!?]\s+)((?:<b>|[¿¡«"\s])*)(\p{Ll})/gu, (_, end, lead, letter) => end + lead + letter.toLocaleUpperCase('es'));
// Готовая фраза с ответом ученика: ответ стоит в пропуске.
function gSpoken(q, value, gaps = null) {
  const said = String(value).trim();
  if (q.own) return said;
  const text = q.gapParts ? gComposeGaps(q.gapParts, gaps || gGapValues(q, value)) : q.prompt.includes('___') ? q.prompt.replace('___', () => said) : said;
  return gCapital(text);
}
// Собранная из плиток фраза показывается со знаками препинания, как в answers.
const gWritten = (q, value) => q.tiles && q.answers.find(a => grammarComparisonValue(q, a) === grammarComparisonValue(q, value)) || value;
const gSaidRight = (q, given) => given?.value && (given.good || q.own) ? gSpoken(q, gWritten(q, given.value), given.gapValues) : gSpoken(q, q.answers[0]);
// В истории выделяем только то, что вписал ученик: целые предложения остаются обычным текстом.
function gStoryPhrase(q, given) {
  const right = given?.good ? given : {value: q.answers[0]}, mark = text => `<b>${esc(text)}</b>`, said = String(gWritten(q, right.value)).trim();
  if (q.own || !/[\p{L}\d]/u.test(q.gapParts ? q.gapParts.join('') : q.prompt.replace('___', ''))) return esc(gSpoken(q, said));
  const gaps = q.gapParts && (right.gapValues || gGapValues(q, said));
  const html = gaps ? q.gapParts.map((part, i) => esc(part) + (i < gaps.length ? mark(gaps[i]) : '')).join('') : q.prompt.split('___').map(esc).join(mark(said));
  return gCapital(html);
}
function gChatItems(group, qi, response, attempt) {
  const items = [];
  group.questions.slice(0, qi + 1).forEach((q, i) => {
    if (q.aside) return;
    const given = i < qi ? attempt?.responses[i] : response, open = i < qi || !!response.checked;
    const add = (lines, extra) => (lines || []).forEach(line => items.push({...line, ...extra, open}));
    add(q.lines);
    const failed = given?.first || (given?.checked && !given.good ? given : null);
    if (failed?.value && !q.own) {
      add([{es: gSpoken(q, failed.value, failed.gapValues)}], {me: true, wrong: true});
      add([{es: gChatReply(group, q, failed)}]);
    }
    if (!open) return;
    add([{es: gSaidRight(q, given?.second || given)}], {me: true});
    add(q.after);
  });
  return items;
}
function gChat(group, qi, response, attempt) {
  const {name, note} = group.thread;
  const bubbles = gChatItems(group, qi, response, attempt).map(item => `<div class="gmsg${item.me ? ' is-me' : ''}${item.wrong ? ' is-wrong' : ''}">${item.who ? `<b class="gmsg-who">${esc(item.who)}</b>` : ''}${item.me ? '<span class="sr-only">Ты: </span>' : ''}${item.wrong ? `<p lang="es"><s>${esc(item.es)}</s></p>` : gLineText(item, item.open)}</div>`).join('');
  return `<section class="gchat" aria-label="Переписка: ${esc(name)}"><header><span class="gchat-face" aria-hidden="true">${esc(name[0])}</span><span><b>${esc(name)}</b>${note ? `<small>${esc(note)}</small>` : ''}</span></header><div class="gthread" tabindex="0" role="log" aria-label="Сообщения">${bubbles || '<p class="muted">Начни разговор.</p>'}</div></section>`;
}
// История складывается из прошлых предложений в верном виде, текущее предложение стоит в самом задании.
function gStory(group, qi, response, attempt) {
  const {name, note} = group.thread, say = lines => (lines || []).map(line => esc(line.es));
  const text = group.questions.slice(0, qi + 1).flatMap((q, i) => q.aside ? [] : [...say(q.lines), ...(i < qi ? [gStoryPhrase(q, attempt?.responses[i]), ...say(q.after)] : [])]).join(' ');
  return text && `<section class="gstory" aria-label="История"><header><b${gLang(name)}>${esc(name)}</b>${note ? `<small>${esc(note)}</small>` : ''}</header><div class="gthread" tabindex="0" role="region" aria-label="Текст истории"><p lang="es">${text}</p></div></section>`;
}
function gThread(group, qi, response, attempt) {
  if (!group.thread || group.questions[qi].aside && group.questions.slice(0, qi).every(q => q.aside)) return '';   // разговор ещё не начался
  const chat = group.thread.kind === 'chat', view = (chat ? gChat : gStory)(group, qi, response, attempt);
  return group.questions[qi].aside && view ? `<details class="gthread-fold"><summary>${chat ? 'Перечитать переписку' : 'Перечитать текст'}</summary>${view}</details>` : view;
}
// Последнее сообщение всегда на виду: лента прокручивается сама, экран при этом стоит на месте.
function gThreadToEnd() {
  document.querySelectorAll?.('.gthread')?.forEach?.(box => { box.scrollTop = box.scrollHeight; });
}

/* ---------------------------------------------------------------- сортировка */
function gSortView(q, response) {
  const {columns, cards} = q.sort, placed = response.placed || {}, named = new Set(cards.map(card => card.who)).size > 1;   // одно имя на всех не повторяем
  return `<ol class="gsort" data-gcolumns="${columns.length}">${cards.map((card, i) => {
    const right = card.column === placed[i], state = response.checked ? right ? ' is-right' : ' is-wrong' : '';
    const buttons = columns.map((name, k) => `<button type="button" class="gsort-pick${response.checked && k === card.column ? ' is-answer' : ''}" data-gsort="${i}" data-gcolumn="${k}" aria-pressed="${placed[i] === k}" ${response.checked ? 'disabled' : ''}>${esc(name)}</button>`).join('');
    return `<li class="gsort-card${state}">${card.who && named ? `<b class="gsort-who">${esc(card.who)}</b>` : ''}${gLineText(card, !!response.checked)}<div class="gsort-columns" role="group" aria-label="Карточка ${i + 1}: куда отнести">${buttons}</div>${response.checked ? `<p class="gsort-note"><b>${right ? 'Верно.' : 'Неверно.'}</b> ${esc(card.note)}</p>` : ''}</li>`;
  }).join('')}</ol>`;
}
function gSortPick(index, column) {
  if (!G || G.ended || G.recovery) return;
  const step = G.steps[G.at], response = gResponse(step), q = gGroups(gUnit()).find(g => g.id === step.group)?.questions[step.qi];
  if (!q?.sort?.cards[index] || !q.sort.columns[column] || !response || response.checked) return;
  response.placed ||= {}; response.placed[index] = column;
  const all = q.sort.cards.every((_, i) => response.placed[i] !== undefined);
  response.value = all ? q.sort.cards.map((_, i) => q.sort.columns[response.placed[i]]).join(G_SORT_JOIN) : '';
  gSave();
  document.querySelectorAll?.(`[data-gsort="${index}"]`)?.forEach?.(b => b.setAttribute('aria-pressed', String(+b.dataset.gcolumn === column)));
  gTyped(q, response);
}
function gSortMarks(q, value) {   // какие карточки разложены верно: по сохранённой строке ответа
  const names = String(value).split(G_SORT_JOIN);
  return q.sort.cards.map((card, i) => q.sort.columns[card.column] === names[i]);
}

/* ---------------------------------------------------------------- одна фраза, разные ситуации */
// Ширина поля не должна подсказывать, простая форма в пропуске или составная: берём одну на весь вопрос.
const gGapWidth = (q, group, i) => (gPractice(group) ? Math.max(...(q.gapWordCounts || [1])) : q.gapWordCounts?.[i]) || 1;
function gSituationRows(q, response, group) {
  const values = response.gapValues || (response.value ? gGapValues(q, response.value) : []);
  const wrong = response.checked && !response.good ? gGapMistakes(q, response, group)?.wrong : null;
  const field = i => `<span class="ggap-control"><input class="ginput ggap-input ${wrong?.[i] ? 'ggap-incorrect' : ''}" id="${i ? 'g-answer-' + i : 'g-answer'}" data-ggap="${i}" data-gwords="${gGapWidth(q, group, i)}" aria-label="Ситуация ${i + 1}${wrong?.[i] ? ', неверно' : ''}" lang="es" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="…" value="${esc(values[i] || '')}" ${response.checked ? 'disabled' : ''}></span>`;
  const rows = gStickMark(q.gapParts.map((part, i) => esc(part) + (i < q.gapParts.length - 1 ? field(i) : '')).join('')).split('\n');
  return `<div class="gfill-sentence gsituations">${rows.map((row, i) => `<div class="gsituation"><p class="gsituation-when">${esc(q.situations[i])}</p><p class="ggap-line" lang="es">${row}</p></div>`).join('')}${response.checked ? '' : gCharsPanel(q, 'g-answer')}</div>`;
}

/* ---------------------------------------------------------------- ответ своими словами */
function gOwnNeeds(q, text, scan = grammarForms(text)) {
  return q.own.needs.map(need => {
    const count = need.count || 1, fits = f => f.tense === need.tense && (!need.self || f.who.includes(0) || f.who.includes(3));
    const have = need.tense ? new Set(scan.forms.filter(fits).map(f => f.text.toLowerCase())).size : 0;
    const done = need.tense ? have >= count : need.no ? scan.forms.some(f => f.neg) : need.question ? /\?/.test(text) : need.words.some(w => gHasPhrase(text, w));
    return {...need, done, have, count};
  });
}
function grammarOwnResult(q, value) {
  const scan = grammarForms(value), needs = gOwnNeeds(q, value, scan), tenses = needs.filter(n => n.tense), left = needs.filter(n => !n.done), soft = scan.soft[0];
  if (scan.errors.length) return {status: 'wrong', good: false, reason: 'own-errors'};
  const almost = (reason, message, explanation) => ({status: 'almost', good: true, reason, warning: {message, explanation}});
  if (tenses.length && tenses.every(n => !n.have)) {
    // О будущем верно говорят обе формы: comeré и voy a comer. Соседняя форма не ошибка, но задание тренирует другую.
    const future = {futuro: 'futuro simple', ir_a: 'ir a + инфинитив'}, twin = tenses.length === 1 && {futuro: 'ir_a', ir_a: 'futuro'}[tenses[0].tense];
    if (twin && scan.forms.some(f => f.tense === twin)) return almost('own-twin', 'Так тоже говорят', `Фразы верные, в них ${future[twin]}. Это задание тренирует ${future[tenses[0].tense]}.`);
    return {status: 'wrong', good: false, reason: 'own-none'};
  }
  if (left.length) return almost('own-left', 'Формы верные, но выполнено не всё', `Не хватает: ${left.map(n => gLower(n.label)).join('; ')}.`);
  if (soft) return almost('own-soft', 'Почти правильно!', `«${soft.text}»: ${gLower(soft.note)}`);
  return {status: 'correct', good: true};
}
const gNeedList = (q, text) => gOwnNeeds(q, text).map(n => `<li class="${n.done ? 'is-done' : ''}">${esc(n.label)}${n.count > 1 ? ` <span class="gneed-count">${Math.min(n.have, n.count)} из ${n.count}</span>` : ''}${n.done ? '<span class="sr-only">, выполнено</span>' : ''}</li>`).join('');
function gOwnMistakes(q, text) {
  const {errors} = grammarForms(text);
  return errors.length ? `<ul class="gown-errors">${errors.map(e => `<li><b lang="es">${esc(e.text)}</b> → <b lang="es">${esc(e.fix)}</b>. ${esc(e.note)}</li>`).join('')}</ul>` : '<p>В ответе пока нет ни одной нужной формы.</p>';
}
function gOwnView(q, response, group) {
  if (response.checked) return gInChat(group, q) ? '' : `<p class="gown-text" lang="es">${esc((response.second || response).value)}</p>`;
  return `<div class="gown"><ul class="gneeds" aria-label="Что должно быть в ответе">${gNeedList(q, response.value)}</ul><label class="sr-only" for="g-answer">Ответ на испанском</label><textarea class="ginput gphrase-input gown-input" id="g-answer" data-gown lang="es" autocomplete="off" autocapitalize="sentences" spellcheck="false" rows="4" placeholder="Пиши по-испански">${esc(response.value)}</textarea>${gCharsPanel(q)}<p class="muted gown-scope">Проверяются только формы глаголов. Остальной текст страница не оценивает.</p></div>`;
}
// Ответ меняется: кнопка «Проверить» и список требований обновляются без перерисовки экрана.
function gTyped(q, response) {
  const check = document.querySelector('[data-gcheck]'); if (check) check.disabled = !gReady(q, response);
  const list = q?.own && document.querySelector('.gneeds'); if (list) list.innerHTML = gNeedList(q, response.value);
}

/* ---------------------------------------------------------------- экран вопроса */
// Прямое задание под описанием ситуации: описание само не говорит, что делать («Утро маленькой Лоли»).
// У выбора со своим вопросом, сортировки и свободного ответа задание уже стоит в prompt.
function gTask(q, response) {
  if (response.checked || q.sort || q.own) return '';
  if (q.sourceParts) return q.context?.toLowerCase().includes('исправь') ? '' : 'Исправь выделенное слово';
  if (q.tiles) return 'Собери фразу';
  if (q.options && !/[\p{L}]/u.test(q.prompt)) return 'Выбери ответ';
  if (!q.gapParts && !q.prompt.includes('___')) return '';
  return (q.gapParts?.length || 2) > 2 ? 'Заполни пропуски' : 'Заполни пропуск';
}
const gTaskLine = (q, response) => { const task = gTask(q, response); return task && `<p class="gtask">${esc(task)}</p>`; };
// Кусок экрана вместо обычного поля ответа; null — вопрос рисует прежний код.
function gPracticeSentence(q, response, group, mode, options) {
  const prompt = /[\p{L}¿¡]/u.test(q.prompt.replace('___', '')) ? `<p class="gquestion-sentence"${gLang(q.prompt)}>${gBlank(q.prompt)}</p>` : '';
  if (mode === 'sort') return prompt + gSortView(q, response);
  if (mode === 'own') return prompt + gOwnView(q, response, group);
  if (q.situations) return gSituationRows(q, response, group);
  if (gInChat(group, q) && response.checked && !q.options) return '';   // ответ уже стоит в ленте
  return q.options || mode === 'build' ? prompt + options : null;
}

/* ---------------------------------------------------------------- разбор */
const gFirstCounts = '<p class="muted">В результат идёт первый ответ. Вопрос вернётся в работе над ошибками.</p>';
function gOwnForms(text) {
  const forms = grammarForms(text).forms.map(f => gLower(f.text));
  return forms.length ? `<span class="ex">Формы в твоём ответе: ${forms.map(f => `<b lang="es">${esc(f)}</b>`).join(', ')}.</span>` : '';
}
function gPracticeTitle(response) {
  if (response.second) return response.second.good ? 'Теперь верно' : 'Пока неверно';
  return grammarFeedbackTitle(response);
}
// Цвет подвала: исправленный со второй попытки ответ — жёлтый.
const gPracticeTone = ({second, status, good}) => (second ? second.good : status === 'almost') ? 'almost' : good ? 'good' : 'bad';
function gPracticeMistake(q, response, group, accepted) {
  const said = gAnswerText(q, response.value, group, response.gapValues), why = grammarFeedbackExplanation(q, response) || 'Сравни свою форму с правилом.';
  return `<span class="ans">Верный ответ: ${accepted.map(esc).join(' / ')}</span><p>Твой ответ: <b${gLang(said)}>${esc(said)}</b>${/[.!?]$/.test(said) ? '' : '.'}</p><p>Почему: ${esc(why)}</p>`;
}
function gPracticeFeedback(q, response, group) {
  const last = response.second || response, counts = response.second ? gFirstCounts : '';
  if (q.own) {
    const text = last.good ? `${gOwnForms(last.value)}<span class="ex">${esc(grammarFeedbackExplanation(q, last))}</span>` : `${gOwnMistakes(q, last.value)}<p>${esc(q.explain)}</p>`;
    return `${text}<details class="gsample"><summary>Как мог бы звучать ответ</summary><p lang="es">${esc(q.answers[0])}</p></details>${counts}`;
  }
  if (last.good) return `${grammarAccentHint(last)}<span class="ex">${esc(gWhy(group, q, last))}</span>${counts}`;
  if (q.sort) {
    const marks = gSortMarks(q, response.value);
    return `<span class="ans">Верно: ${marks.filter(Boolean).length} из ${marks.length}</span><p>${esc(q.explain)}</p>`;
  }
  const result = {...response, ...last, ...(q.gapParts ? grammarMistake(q, last.value, group, last.gapValues) : null)};
  if (response.second && result.explanation === response.first.explanation) result.explanation = '';   // эту подсказку ученик уже видел
  return gMistakeAnalysis(q, gInChat(group, q) ? {...result, reason: ''} : result, group);
}
// Один вопрос в списке «Разбор ошибок»: показываем то, что ученик видел, а не служебную строку ответа.
function gErrorCard(group, qi, response, number) {
  const q = group.questions[qi], value = response?.value || '';
  const quotes = (q.quotes || []).map(line => `<p lang="es">«${esc(line.es)}»</p>`).join('');
  const rows = q.situations ? q.gapParts.join('…').split('\n').map((row, i) => `<p>${esc(q.situations[i])} <span lang="es">${esc(row)}</span></p>`).join('') : /\p{L}/u.test(q.prompt.replace('___', '')) ? `<p${gLang(q.prompt)}>${gBlank(q.prompt)}</p>` : '';
  const list = items => `<ul class="gerror-answers">${items.join('')}</ul>`, marks = q.sort && gSortMarks(q, value);
  const answers = q.sort ? `<h4>Эти карточки стоят иначе</h4>${list(q.sort.cards.map((card, i) => marks[i] ? '' : `<li><span lang="es">${esc(card.es)}</span> — ${esc(q.sort.columns[card.column])}</li>`))}`
    : `<h4>Твой ответ</h4><p class="gerror-entered"${gLang(value)}>${esc(gAnswerText(q, value, group, response?.gapValues))}</p><h4>${q.own ? 'Пример ответа' : gBestAnswers(q).length > 1 ? 'Правильные варианты' : 'Правильный ответ'}</h4>${list(gBestAnswers(q).map(a => `<li${gLang(a)}>${esc(gAnswerText(q, a, group))}</li>`))}`;
  const result = grammarResult(q, value, group, gQuestionMode(q, {value}) === 'input');
  return `<article class="gerror-item"><h4>Ошибка ${number} · Вопрос ${qi + 1}</h4><p>${esc(q.context)}</p>${quotes}${rows}${answers}<h4>Почему ответ не подходит</h4>${q.own ? gOwnMistakes(q, value) : `<p>${esc(gWhy(group, q, result))}</p>`}</article>`;
}
