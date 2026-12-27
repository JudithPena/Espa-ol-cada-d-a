// Автосборка espanol/site_template.html из модулей espanol/site_src/ для Node-тестов и инструментов.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'espanol/site_src');
const TEMPLATE_PATH = path.join(ROOT, 'espanol/site_template.html');

const CSS_MODULES = [
  'styles/base.css',
  'styles/books_videos.css',
  'styles/book_popover.css',
  'styles/layout.css',
  'styles/lesson.css',
  'styles/grammar.css',
  'styles/grammar_reference.css',
];

const JS_MODULES = [
  'js/core.js',
  'js/course_engine.js',
  'js/answer_forms.js',
  'js/home.js',
  'js/grammar_core.js',
  'js/grammar_forms.js',
  'js/grammar_practice.js',
  'js/grammar_reference.js',
  'js/books_videos.js',
  'js/course_views.js',
  'js/app.js',
];

function readMod(rel) {
  const text = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
  return text.endsWith('\n') ? text.slice(0, -1) : text;
}

function assembleSiteTemplate() {
  const shell = fs.readFileSync(path.join(SRC_DIR, 'shell.html'), 'utf8');
  const css = CSS_MODULES.map(readMod).join('\n');
  const js = JS_MODULES.map(readMod).join('\n');
  return shell.replace('/*__SITE_CSS__*/', () => css).replace('/*__SITE_JS__*/', () => js);
}

function loadSiteTemplate() {
  const moduleFiles = ['shell.html', ...CSS_MODULES, ...JS_MODULES].map(rel => path.join(SRC_DIR, rel));
  if (moduleFiles.every(p => fs.existsSync(p))) {
    const latestSrc = Math.max(...moduleFiles.map(p => fs.statSync(p).mtimeMs));
    const tplExists = fs.existsSync(TEMPLATE_PATH);
    const tplMtime = tplExists ? fs.statSync(TEMPLATE_PATH).mtimeMs : 0;
    if (!tplExists || latestSrc > tplMtime) {
      const assembled = assembleSiteTemplate();
      const current = tplExists ? fs.readFileSync(TEMPLATE_PATH, 'utf8') : null;
      if (current !== assembled) {
        fs.writeFileSync(TEMPLATE_PATH, assembled, 'utf8');
      }
      return assembled;
    }
  }
  return fs.readFileSync(TEMPLATE_PATH, 'utf8');
}

module.exports = {
  CSS_MODULES,
  JS_MODULES,
  assembleSiteTemplate,
  loadSiteTemplate,
};
