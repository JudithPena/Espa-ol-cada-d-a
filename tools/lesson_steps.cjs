#!/usr/bin/env node
// Число шагов урока для строки «Около N шагов» на странице темы (LESSON_STEPS в course_views.js).
//   node tools/lesson_steps.cjs            — сверить; --write — дописать недостающие (старые значения не меняются)
const fs = require('node:fs');
const path = require('node:path');
const {ROOT, siteData, context} = require('./site_vm.cjs');

const file = path.join(ROOT, 'espanol/site_src/js/course_views.js');
const text = fs.readFileSync(file, 'utf8');
const m = text.match(/const LESSON_STEPS = \[([\d,\s]*)\]/);
const old = m[1].split(',').map(Number);
const run = context(siteData());
const now = JSON.parse(run('JSON.stringify(LESSONS.map((L, i) => { startLesson(i); return S.steps.length; }))'));
const differ = old.filter((n, k) => n !== now[k]).length;
console.log(`уроков ${now.length}, в списке ${old.length}, разошлось ${differ}`);
if (process.argv.includes('--write')) {
  fs.writeFileSync(file, text.replace(m[0], `const LESSON_STEPS = [${[...old, ...now.slice(old.length)].join(',')}]`));
  console.log('записано: course_views.js — теперь python -m espanol build-template');
}
