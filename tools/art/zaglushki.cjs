#!/usr/bin/env node
// Заглушки картинок для всех слов курса, у которых ещё нет картинки (B1 и выше).
//   node tools/art/zaglushki.cjs          — сколько заглушек ещё не заменено
//   node tools/art/zaglushki.cjs --write  — завести недостающие: content/art/zaglushki/<уровень>_<тема>_<слово>.webp
// Соответствие слов и файлов — content/art/zaglushki.json, список для автора — content/art/zaglushki/README.md.
// Уже заведённые имена и заменённые картинки не трогаем.
const fs = require('node:fs');
const path = require('node:path');
const {ROOT, siteData, context} = require('../site_vm.cjs');

const ART = path.join(ROOT || path.resolve(__dirname, '../..'), 'content/art');
const DIR = path.join(ART, 'zaglushki'), MAP = path.join(ART, 'zaglushki.json');
const blank = fs.readFileSync(path.join(ART, 'zaglushka.webp'));
const map = JSON.parse(fs.readFileSync(MAP, 'utf8'));
const slug = s => s.toLowerCase().replace(/ñ/g, 'ny').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const run = context(siteData());
const palabras = JSON.parse(fs.readFileSync(path.join(ART, 'palabras.json'), 'utf8')).cards;
const words = JSON.parse(run(`(() => {
  const out = new Map();   // first — слово просят вписать, рисуем в первую очередь
  LESSONS.forEach((L, i) => {
    if (['A0', 'A1', 'A2'].includes(levelOf(i))) return;
    for (const w of L.words) out.set(w.es, {es: w.es, ru: w.ru, level: levelOf(i), unit: L.unit});
    const T = practiceTexts(i);
    startLesson(i);
    for (const st of S.steps) if (st.practice && st.type === 'write' && [T.recall, T.recallArticle].includes(st.title)) {
      const w = out.get(st.targets[0]);
      if (w) w.first = true;
    }
  });
  return JSON.stringify([...out.values()]);
})()`)).filter(w => !palabras[w.es]);

const used = new Set(Object.values(map));
let added = 0;
for (const w of words) {
  if (map[w.es]) continue;
  const base = `${w.level.toLowerCase()}_${w.unit}_${slug(w.es)}`;
  let name = base;
  for (let k = 2; used.has(name); k++) name = `${base}_${k}`;
  used.add(name); map[w.es] = name; added++;
}
const file = name => path.join(DIR, `${name}.webp`);
const pending = es => !fs.existsSync(file(map[es])) || fs.readFileSync(file(map[es])).equals(blank);
if (process.argv.includes('--write')) {
  fs.mkdirSync(DIR, {recursive: true});
  for (const name of Object.values(map)) if (!fs.existsSync(file(name))) fs.writeFileSync(file(name), blank);
  const keys = Object.keys(map).sort((a, b) => map[a].localeCompare(map[b], 'en', {numeric: true}));
  fs.writeFileSync(MAP, JSON.stringify(Object.fromEntries(keys.map(k => [k, map[k]])), null, 1) + '\n');
  const info = new Map(words.map(w => [w.es, w]));
  const left = keys.filter(pending);
  fs.writeFileSync(path.join(DIR, 'README.md'), '# Картинки, которые ещё нужно нарисовать\n\n' +
    `Осталось: ${left.length}. Замените файл картинкой webp 360×360 с тем же именем — сайт подхватит её сам.\n` +
    'Список собирает `node tools/art/zaglushki.cjs --write`.\n\n' +
    [['Сначала: слово дают на карточке и просят вписать', left.filter(k => info.get(k)?.first)],
     ['Потом: слово только на карточке', left.filter(k => !info.get(k)?.first)]]
      .map(([title, list]) => `## ${title} (${list.length})\n\n| Файл | Слово | Перевод |\n|---|---|---|\n` +
        list.map(k => `| \`${map[k]}.webp\` | ${k} | ${(info.get(k)?.ru || '—').replace(/\|/g, '/')} |`).join('\n') + '\n').join('\n'));
}
console.log(`Слов: ${Object.keys(map).length}, новых: ${added}, заглушек осталось: ${Object.keys(map).filter(pending).length}`);
