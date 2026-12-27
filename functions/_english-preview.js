import {englishBooks, englishBookAssets, englishShelfLabel, englishBooksCSS, englishWordPopover} from "./_english-books.js";

const courseLevels = ["A0", "A1", "A2", "B1", "B2", "C1"];
const bookLevels = [...courseLevels.slice(1), "C2"];
const library = "/english/?section=books";
const icons = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  course: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>',
  progress: '<path d="M4 20h16M7 16v-4M12 16V7M17 16v-7"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
};
const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
const soon = `<small class="soon">${icon("lock")}Coming soon</small>`;

function shelves() {
  return `<p class="muted">Choose a level.</p><div class="levels">${bookLevels.map(level => {
    const label = englishShelfLabel(level);
    return label
      ? `<a class="level" href="${library}&amp;level=${level}"><strong>${level}</strong><small>${label}</small></a>`
      : `<div class="level" aria-disabled="true"><strong>${level}</strong>${soon}</div>`;
  }).join("")}</div>`;
}

function homeContent() {
  const levels = courseLevels.map(level => `<li aria-disabled="true">
    <div class="art"><img src="/academy/en-${level}.webp" alt="">${icon("lock")}</div>
    <div class="caption"><b>${level}</b><small>Coming soon</small></div></li>`);
  return `<section class="home-course"><h1>Course levels</h1><ul class="levels">${levels.join("")}</ul></section>
    <section><h2>More English</h2><div class="doors">
      <div class="door grammar" aria-disabled="true"><div>Grammar${soon}</div><span class="tiles" aria-hidden="true">Aa</span></div>
      <a class="door books" href="${library}"><div>English books ${icon("next")}<small>Translations and notes</small></div><img src="/academy/en-books.webp" alt=""></a>
      <div class="door videos" aria-disabled="true"><div>Videos${soon}</div><img src="/academy/en-london.webp" alt=""></div>
    </div></section>`;
}

function progress() {
  return `<section class="panel" aria-disabled="true"><h2>Course progress</h2>${soon}</section>
    <section class="panel settings" aria-labelledby="settings-title"><h2 id="settings-title">Settings</h2>
    <form method="post" action="/english/">
      <span id="course-edition">Course edition</span>
      <span class="edition" role="group" aria-labelledby="course-edition">
        <button name="edition" value="spanish">Spanish</button><span aria-current="true">English</span>
      </span>
    </form></section>`;
}

function navigation(active) {
  const tab = (key, label, href) => `<a class="tab" href="${href}"${active === key ? ' aria-current="page"' : ""}>${icon(key)}${label}</a>`;
  return `<nav class="tabs" aria-label="Sections"><div class="wrap">
    ${tab("home", "Home", "/english/")}
    <span class="tab" aria-disabled="true">${icon("course")}<span>Course ${icon("lock")}</span></span>
    ${tab("progress", "Progress", "/english/?section=progress")}
  </div></nav>`;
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
.resource small { margin-top: 3px; }
a.level:hover, a.resource:hover { border-color: var(--accent); }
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
.tabs .wrap { display: grid; grid-template-columns: repeat(3, 1fr); }
.tab { display: grid; justify-items: center; gap: 1px; padding: 7px 0; font-size: 12px; font-weight: 700; color: var(--muted); }
.tab[aria-current] { color: var(--accent); }
.icon { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.soon { display: flex; align-items: center; gap: 4px; margin-top: 4px; }
small .icon, .tab span .icon { width: 1em; height: 1em; vertical-align: -.12em; }
[aria-disabled] { cursor: default; }
.level[aria-disabled] strong { color: var(--muted); }
.level .soon { flex-wrap: wrap; justify-content: center; margin: 0; }
`;

const homeCSS = `
.landing { background: linear-gradient(color-mix(in srgb, #6dc2fd 18%, var(--bg)), var(--bg) 85%); min-height: 100vh; }
.landing :is(.top .wrap, main.wrap) { width: min(100%, 1192px); }
.landing .top { position: relative; border: 0; padding-top: 12px; }
.landing .brand { min-height: 44px; padding: 0 18px; border-radius: 24px; background: var(--card); box-shadow: 0 4px 14px #18203d2e; }
.panorama { position: absolute; width: 100%; height: clamp(240px, 34vw, 640px); object-fit: cover; object-position: 74% top; mask-image: linear-gradient(black 62%, transparent); }
.landing main { position: relative; padding-top: clamp(72px, 16vw, 230px); }
.home-course { padding: clamp(12px, 2.5vw, 26px); background: var(--card); border-radius: 24px; box-shadow: 0 12px 34px #18203d20; margin-bottom: 22px; }
.home-course h1 { font-size: clamp(21px, 4vw, 28px); }
.landing h2 { font-size: clamp(19px, 3vw, 23px); }
.landing .levels, .doors { list-style: none; padding: 0; margin: 14px 0 0; gap: clamp(8px, 1.6vw, 20px); }
.landing li { background: var(--bg); overflow: hidden; border-radius: 16px; }
.art { display: grid; place-items: center; }
.art > * { grid-area: 1 / 1; }
.art img { display: block; width: 100%; height: clamp(76px, 15vw, 116px); object-fit: cover; opacity: .68; }
.art img[src$="en-A1.webp"] { object-position: 85% center; }
.art .icon { position: relative; padding: 8px; width: 38px; height: 38px; background: var(--card); border-radius: 50%; }
.caption { padding: 8px 6px 12px; text-align: center; color: var(--muted); }
.caption b { font-size: 22px; line-height: 1.25; }
.caption small { font-size: clamp(11px, 2.8vw, 15px); }
.doors { display: grid; }
.door { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 16px; border-radius: 20px; font-size: 19px; font-weight: 750; background: color-mix(in srgb, var(--tint) 20%, var(--card)); }
.door small { font-size: 14px; font-weight: 500; margin-top: 4px; color: inherit; }
.door img, .tiles { width: 34%; height: 76px; object-fit: cover; border-radius: 14px; }
.tiles { display: grid; place-items: center; background: #31599a; color: #fff5dc; font: bold 38px Georgia, serif; }
.grammar { --tint: #608df8; }
.books { --tint: #ff923c; }
.books .icon { width: 1em; height: 1em; vertical-align: -.13em; }
.books:hover, .books:focus-visible { text-decoration: underline; }
.videos { --tint: #38b890; }
.videos img { object-position: right; }
@media (min-width: 600px) {
  .caption { display: flex; align-items: center; justify-content: space-between; padding: 12px; }
  .caption b { font-size: 28px; }
  .doors { grid-template-columns: 1fr 1fr; }
  .videos { grid-column: 1 / -1; }
}
@media (min-width: 1000px) {
  .doors { grid-template-columns: repeat(3, 1fr); }
  .videos { grid-column: auto; }
  .landing main { padding-top: clamp(72px, 38vh - 185px, 230px); }
  .panorama { height: clamp(260px, 48vh, 560px); }
  .art img { height: clamp(84px, 11vh, 116px); }
}
@media (min-width: 1000px) and (max-height: 820px) {
  .home-course { padding: 16px 22px; margin-bottom: 14px; }
  .landing .levels { row-gap: 12px; }
  .caption { padding-block: 6px; }
}
`;

export async function englishPage(url, head) {
  const requested = url.searchParams.get("section");
  const key = requested === "books" || requested === "progress" ? requested : "home";
  const level = url.searchParams.get("level");
  const bookPage = key === "books" && bookLevels.includes(level) && englishShelfLabel(level)
    ? await englishBooks(url.searchParams, level) : null;
  if (bookPage?.redirect) return new Response(null, {
    status: 308, headers: {Location: bookPage.redirect, "Cache-Control": "private, no-store"},
  });
  const title = bookPage?.title ?? {home: "English Every Day", books: "English books", progress: "English progress"}[key];
  const back = bookPage?.back ?? (key === "books" ? "/english/" : null);
  const backLabel = bookPage?.backLabel ?? "Home";
  const heading = `<h1>${title}</h1>${bookPage?.intro ?? ""}`;
  const hero = bookPage?.cover ? `<div class="panel english-book-hero${bookPage.reader ? " english-chapter-hero" : ""}"><div>${heading}</div>${bookPage.cover}</div>` : heading;
  const main = key === "home" ? homeContent() : hero + (bookPage?.html ?? (key === "books" ? shelves() : progress()));
  const readerAssets = bookPage?.reader ? `<link rel="stylesheet" href="${englishBookAssets}book-popover.css"><script defer src="${englishBookAssets}book-popover.js"></script>` : "";
  return new Response(head ? null : `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title><style>${css}${key === "books" ? englishBooksCSS : key === "home" ? homeCSS : ""}</style>${readerAssets}</head><body class="${key === "home" ? "landing" : key}">
${key === "home" ? '<img class="panorama" src="/academy/en-home.webp" alt="" fetchpriority="high">' : ""}
<header class="top"><div class="wrap"><a class="brand" href="/english/">English <span>Every Day</span></a></div></header>
<main class="wrap">${back ? `<a class="back" href="${back}">← ${backLabel}</a>` : ""}
  ${main}
</main>${navigation(key === "progress" ? "progress" : "home")}${bookPage?.reader ? englishWordPopover : ""}</body></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'${bookPage?.reader ? " 'self'; script-src 'self'" : ""}; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,
    },
  });
}
