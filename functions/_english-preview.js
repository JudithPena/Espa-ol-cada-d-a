import {englishBooks, englishBookAssets, englishShelfLabel, englishBooksCSS, englishWordPopover} from "./_english-books.js";

const sections = {
  home: {label: "Home", icon: "🏠", title: "English Every Day"},
  course: {label: "Course", icon: "🗺️", title: "English course", description: "Lessons, dialogues and practice activities are in preparation."},
  grammar: {title: "English grammar", icon: "📐", summary: "Rules and interactive exercises", description: "Grammar explanations and exercises will be added here."},
  books: {title: "English books", icon: "📚", summary: "Reading, translations and explanations", description: "Annotated readings and book exercises will be added here."},
  videos: {title: "English videos", icon: "🎬", summary: "Video lessons and interactive subtitles", description: "Videos, subtitles and vocabulary notes will be added here."},
  review: {label: "Review", icon: "🔁", title: "English review", description: "Vocabulary and skills practice will appear here once lessons are available."},
  words: {label: "Words", icon: "📚", title: "English vocabulary", description: "Words from English lessons will appear here with translations and pronunciation."},
  progress: {label: "Progress", icon: "📈", title: "English progress", description: "Completed English lessons and practice activity will appear here."},
};

const tabs = ["home", "course", "review", "words", "progress"];
const resources = ["grammar", "videos", "books"];
const courseLevels = ["A0", "A1", "A2", "B1", "B2", "C1"];
const levelsBySection = {course: courseLevels, videos: [...courseLevels, "C2"], books: [...courseLevels.slice(1), "C2"]};

const sectionUrl = (section, level) => section === "home" ? "/english/" :
  `/english/?section=${section}${level ? `&amp;level=${level}` : ""}`;

function levelGrid(section) {
  return `<div class="levels">${levelsBySection[section].map(level => {
    const availability = (section === "books" && englishShelfLabel(level)) || "Coming soon";
    return `<a class="level" href="${sectionUrl(section, level)}"><strong>${level}</strong><small>${availability}</small></a>`;
  }).join("")}</div>`;
}

function homeContent() {
  return `<p class="muted">Owner preview.</p>
    <h2>Course levels</h2>${levelGrid("course")}
    <h2>More ways to learn</h2><div class="resources">${resources.map(key => {
      const section = sections[key];
      return `<a class="resource" href="${sectionUrl(key)}"><span class="resource-icon" aria-hidden="true">${section.icon}</span>
        <span><strong>${section.title}</strong><small>${section.summary}</small></span><span aria-hidden="true">›</span></a>`;
    }).join("")}</div>`;
}

function settings() {
  return `<section class="panel settings" aria-labelledby="settings-title"><h2 id="settings-title">Settings</h2>
    <form method="post" action="/english/">
      <span id="course-edition">Course edition</span>
      <span class="edition" role="group" aria-labelledby="course-edition">
        <button name="edition" value="spanish">Spanish</button><span aria-current="true">English</span>
      </span>
    </form></section>`;
}

function content(key, level) {
  if (key === "home") return homeContent();
  const levels = levelsBySection[key];
  if (levels && !level) return `<p class="muted">Choose a level.</p>${levelGrid(key)}`;
  return `<section class="panel empty"><span class="resource-icon" aria-hidden="true">${sections[key].icon}</span>
    <h2>Coming soon</h2><p>${sections[key].description}</p></section>
    ${key === "progress" ? settings() : ""}`;
}

function navigation(active) {
  return `<nav class="tabs" aria-label="Sections"><div class="wrap">${tabs.map(key => {
    const {label, icon} = sections[key];
    return `<a class="tab" href="${sectionUrl(key)}"${active === key ? ' aria-current="page"' : ""}>
      <span aria-hidden="true">${icon}</span>${label}</a>`;
  }).join("")}</div></nav>`;
}

const css = `
:root {
  color-scheme: light dark;
  --bg: #f4f6fb; --card: #fff; --ink: #18203d; --muted: #5b6585; --line: #d9dfec;
  --accent: #2346c4; --on-accent: #fff;
  font: 500 16px/1.55 "Segoe UI", system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0e1225; --card: #171d35; --ink: #e8ecfa; --muted: #9ba5c8; --line: #2b3458;
    --accent: #8aa2ff; --on-accent: #0e1225;
  }
}
* { box-sizing: border-box; }
body { background: var(--bg); color: var(--ink); margin: 0; }
a { color: inherit; text-decoration: none; }
button { font: inherit; cursor: pointer; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.wrap { width: min(100%, 640px); margin-inline: auto; padding-inline: 16px; }
.top { border-bottom: 1px solid var(--line); }
.brand { display: inline-flex; align-items: center; min-height: 54px; font-weight: 800; }
.brand span { color: var(--accent); margin-left: .35em; }
main.wrap { padding-top: 22px; padding-bottom: calc(92px + env(safe-area-inset-bottom)); }
h1, h2, p { margin: 0; }
h1 { font-size: clamp(26px, 6vw, 34px); line-height: 1.15; }
h2 { font-size: 18px; line-height: 1.3; }
main > h2 { margin-top: 24px; }
.muted, .empty p, small { color: var(--muted); }
.muted { margin-top: 10px; }
.levels { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
.level, .resource, .panel { background: var(--card); border: 1px solid var(--line); border-radius: 16px; }
.level { display: grid; justify-items: center; text-align: center; padding: 12px 4px; }
.level strong { color: var(--accent); font-size: 25px; }
small { display: block; line-height: 1.35; }
.resources { display: grid; gap: 10px; margin-top: 12px; }
.resource { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; padding: 13px; }
.resource-icon { font-size: 28px; line-height: 1; }
.resource small { margin-top: 3px; }
.level:hover, .resource:hover { border-color: var(--accent); }
.back { color: var(--accent); display: inline-flex; align-items: center; min-height: 44px; }
.panel { padding: 18px; margin-top: 16px; }
.empty { display: grid; justify-items: center; text-align: center; gap: 8px; padding-block: 28px; }
.settings form { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-top: 12px; }
.edition { display: inline-flex; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.edition > * { display: inline-flex; align-items: center; min-height: 44px; padding: 6px 12px; font-size: 14px; font-weight: 700; }
.edition button { background: var(--card); color: var(--ink); border: 0; }
.edition button:focus-visible { outline-offset: -4px; }
.edition [aria-current] { background: var(--accent); color: var(--on-accent); }
.tabs { position: fixed; inset: auto 0 0; padding-bottom: env(safe-area-inset-bottom); background: var(--card); border-top: 1px solid var(--line); }
.tabs .wrap { display: grid; grid-template-columns: repeat(5, 1fr); }
.tab { display: grid; justify-items: center; gap: 1px; padding: 7px 0; font-size: 12px; font-weight: 700; color: var(--muted); }
.tab span { font-size: 21px; }
.tab[aria-current] { color: var(--accent); }
`;

export async function englishPage(url, head) {
  const requested = url.searchParams.get("section");
  const key = Object.hasOwn(sections, requested) ? requested : "home";
  const requestedLevel = url.searchParams.get("level");
  const level = levelsBySection[key]?.includes(requestedLevel) ? requestedLevel : null;
  const bookPage = key === "books" ? await englishBooks(url.searchParams, level) : null;
  if (bookPage?.redirect) return new Response(null, {
    status: 308, headers: {Location: bookPage.redirect, "Cache-Control": "private, no-store"},
  });
  const title = bookPage?.title ?? (sections[key].title + (level ? ` · ${level}` : ""));
  const back = bookPage?.back ?? (level ? sectionUrl(key) : resources.includes(key) ? sectionUrl("home") : null);
  const backLabel = bookPage?.backLabel ?? (level ? "All levels" : "Home");
  const active = resources.includes(key) ? "home" : key;
  const heading = `<h1>${title}</h1>${bookPage?.intro ?? ""}`;
  const hero = bookPage?.cover ? `<div class="panel english-book-hero${bookPage.reader ? " english-chapter-hero" : ""}"><div>${heading}</div>${bookPage.cover}</div>` : heading;
  const readerAssets = bookPage?.reader ? `<link rel="stylesheet" href="${englishBookAssets}book-popover.css"><script defer src="${englishBookAssets}book-popover.js"></script>` : "";
  return new Response(head ? null : `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title><style>${css}${key === "books" ? englishBooksCSS : ""}</style>${readerAssets}</head><body>
<header class="top"><div class="wrap"><a class="brand" href="/english/">English <span>Every Day</span></a></div></header>
<main class="wrap">${back ? `<a class="back" href="${back}">← ${backLabel}</a>` : ""}
  ${hero}${bookPage?.html ?? content(key, level)}
</main>${navigation(active)}${bookPage?.reader ? englishWordPopover : ""}</body></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'${bookPage?.reader ? " 'self'; script-src 'self'" : ""}; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,
    },
  });
}
