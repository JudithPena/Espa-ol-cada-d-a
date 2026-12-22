import lockwood from "../content/english-books/the-screaming-staircase/book.json" with {type: "json"};
import chapter01 from "../content/english-books/the-screaming-staircase/chapter-01.json" with {type: "json"};
import chapter02 from "../content/english-books/the-screaming-staircase/chapter-02.json" with {type: "json"};
import chapter03 from "../content/english-books/the-screaming-staircase/chapter-03.json" with {type: "json"};
import chapter04 from "../content/english-books/the-screaming-staircase/chapter-04.json" with {type: "json"};
import chapter05 from "../content/english-books/the-screaming-staircase/chapter-05.json" with {type: "json"};
import chapter06 from "../content/english-books/the-screaming-staircase/chapter-06.json" with {type: "json"};
import chapter07 from "../content/english-books/the-screaming-staircase/chapter-07.json" with {type: "json"};
import chapter08 from "../content/english-books/the-screaming-staircase/chapter-08.json" with {type: "json"};
import chapter09 from "../content/english-books/the-screaming-staircase/chapter-09.json" with {type: "json"};
import chapter10 from "../content/english-books/the-screaming-staircase/chapter-10.json" with {type: "json"};
import chapter11 from "../content/english-books/the-screaming-staircase/chapter-11.json" with {type: "json"};
import chapter12 from "../content/english-books/the-screaming-staircase/chapter-12.json" with {type: "json"};
import chapter13 from "../content/english-books/the-screaming-staircase/chapter-13.json" with {type: "json"};
import chapter14 from "../content/english-books/the-screaming-staircase/chapter-14.json" with {type: "json"};
import chapter15 from "../content/english-books/the-screaming-staircase/chapter-15.json" with {type: "json"};
import chapter16 from "../content/english-books/the-screaming-staircase/chapter-16.json" with {type: "json"};
import chapter17 from "../content/english-books/the-screaming-staircase/chapter-17.json" with {type: "json"};
import chapter18 from "../content/english-books/the-screaming-staircase/chapter-18.json" with {type: "json"};
import chapter19 from "../content/english-books/the-screaming-staircase/chapter-19.json" with {type: "json"};
import chapter20 from "../content/english-books/the-screaming-staircase/chapter-20.json" with {type: "json"};
import chapter21 from "../content/english-books/the-screaming-staircase/chapter-21.json" with {type: "json"};
import chapter22 from "../content/english-books/the-screaming-staircase/chapter-22.json" with {type: "json"};
import chapter23 from "../content/english-books/the-screaming-staircase/chapter-23.json" with {type: "json"};
import chapter24 from "../content/english-books/the-screaming-staircase/chapter-24.json" with {type: "json"};
import chapter25 from "../content/english-books/the-screaming-staircase/chapter-25.json" with {type: "json"};
import chapter26 from "../content/english-books/the-screaming-staircase/chapter-26.json" with {type: "json"};
import killingMoon from "../content/english-books/killing-moon/book.json" with {type: "json"};
import killingMoonChapters from "../content/english-books/killing-moon/readings.json" with {type: "json"};
import rueMorgue from "../content/english-books/the-murders-in-the-rue-morgue/book.json" with {type: "json"};
import rueMorgueChapters from "../content/english-books/the-murders-in-the-rue-morgue/readings.json" with {type: "json"};
import newYorkers from "../content/english-books/new-yorkers/book.json" with {type: "json"};
import newYorkersChapters from "../content/english-books/new-yorkers/readings.json" with {type: "json"};
import karenSilkwood from "../content/english-books/the-death-of-karen-silkwood/book.json" with {type: "json"};
import karenSilkwoodChapters from "../content/english-books/the-death-of-karen-silkwood/readings.json" with {type: "json"};
import criesFromTheHeart from "../content/english-books/cries-from-the-heart/book.json" with {type: "json"};
import criesFromTheHeartChapters from "../content/english-books/cries-from-the-heart/readings.json" with {type: "json"};
import henryViii from "../content/english-books/henry-viii-and-his-six-wives/book.json" with {type: "json"};
import henryViiiChapters from "../content/english-books/henry-viii-and-his-six-wives/readings.json" with {type: "json"};
import fiveTowns from "../content/english-books/stories-from-the-five-towns/book.json" with {type: "json"};
import fiveTownsChapters from "../content/english-books/stories-from-the-five-towns/readings.json" with {type: "json"};
import thePiano from "../content/english-books/the-piano/book.json" with {type: "json"};
import thePianoChapters from "../content/english-books/the-piano/readings.json" with {type: "json"};
import earRings from "../content/english-books/ear-rings-from-frankfurt/book.json" with {type: "json"};
import earRingsChapters from "../content/english-books/ear-rings-from-frankfurt/readings.json" with {type: "json"};
import studyInScarlet from "../content/english-books/a-study-in-scarlet/book.json" with {type: "json"};
import signOfTheFour from "../content/english-books/the-sign-of-the-four/book.json" with {type: "json"};

import baskervilles from "../content/english-books/the-hound-of-the-baskervilles/book.json" with {type: "json"};
import valleyOfFear from "../content/english-books/the-valley-of-fear/book.json" with {type: "json"};

import sherlock from "../content/english-books/sherlock-holmes/catalog.json" with {type: "json"};
import sherlockReadings from "../content/english-books/sherlock-holmes/packed-readings.json" with {type: "json"};
import {sherlockBooksCSS} from "./_sherlock-covers.js";

const lockwoodChapters = [chapter01, chapter02, chapter03, chapter04, chapter05, chapter06, chapter07, chapter08,
  chapter09, chapter10, chapter11, chapter12, chapter13, chapter14, chapter15, chapter16,
  chapter17, chapter18, chapter19, chapter20, chapter21, chapter22, chapter23, chapter24, chapter25, chapter26];
const catalog = [
  {book: rueMorgue, readings: rueMorgueChapters},
  {book: newYorkers, readings: newYorkersChapters},
  {book: karenSilkwood, readings: karenSilkwoodChapters},
  {book: criesFromTheHeart, readings: criesFromTheHeartChapters},
  {book: henryViii, readings: henryViiiChapters},
  {book: fiveTowns, readings: fiveTownsChapters},
  {book: thePiano, readings: thePianoChapters},
  {book: earRings, readings: earRingsChapters},
  {book: lockwood, readings: lockwoodChapters},
  {book: killingMoon, readings: killingMoonChapters},
  {book: studyInScarlet},
  {book: signOfTheFour},
  {book: baskervilles},
  {book: valleyOfFear},
];
export const englishBookAssets = "/english/assets/";
const sherlockNovelIds = new Set(sherlock.novels.map(novel => novel.id));
const sherlockNovels = sherlock.novels.map(novel => {
  const published = catalog.find(({book}) => book.id === novel.id && book.level === sherlock.level);
  return published ? {...novel, ...published.book} : novel;
});
function onSherlockShelf(book) {
  return book.level === sherlock.level && sherlockNovelIds.has(book.id);
}
const sherlockStories = sherlock.collections.flatMap(collection => collection.works.map(work => ({
  ...work, theme: collection.theme, collection: collection.id,
})));
const sherlockWorks = [...sherlockNovels, ...sherlockStories];
export function englishShelfLabel(level) {
  const bookCount = catalog.filter(({book}) => book.level === level && !onSherlockShelf(book)).length;
  if (level === sherlock.level) return `${sherlockWorks.length + bookCount} works`;
  return bookCount ? `${bookCount} book${bookCount === 1 ? "" : "s"}` : "";
}
const library = "/english/?section=books";
const shelf = level => `${library}&amp;level=${level}`;
const contents = book => `${shelf(book.level)}&amp;book=${book.id}`;
const chapterUrl = (book, number) => `${contents(book)}&amp;chapter=${number}`;
const asset = (book, filename) => `${englishBookAssets}${book.id}/${filename}`;
const esc = input => String(input).replace(/[&<>"']/g, ch => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[ch]));
function chapterName({number, displayNumber = number, title}) {
  if (number === 0) return "Prologue";
  if (displayNumber === null) return title;
  return `Chapter ${displayNumber}${title ? ` · ${title}` : ""}`;
}

function inline(text) {
  return esc(text).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}

function paragraphHTML(text) {
  return text.trim().split(/\n+/).map(line => `<p>${inline(line)}</p>`).join("");
}

function notesFor(block, id) {
  const candidates = block.notes.map(note => ({note, at: note.surface && !note.surface.includes("\n") ? block.en.indexOf(note.surface) : -1}));
  candidates.sort((a, b) => (a.at < 0 ? Infinity : a.at) - (b.at < 0 ? Infinity : b.at));
  let previousEnd = 0, number = 0;
  return candidates.map(({note, at}) => {
    const linked = at >= previousEnd;
    if (linked) previousEnd = at + note.surface.length;
    return {note, at, linked, number: linked ? ++number : 0, id};
  });
}

function originalHTML(text, entries, figures = []) {
  let end = 0, html = "";
  for (const {note, at, linked, id, number} of entries) {
    if (!linked) continue;
    const key = `${id}-${number}`;
    html += esc(text.slice(end, at)) + `<a class="book-term" id="term-${key}" href="#note-${key}" role="button" data-reader-lookup aria-haspopup="dialog" aria-controls="word-popover" aria-expanded="false">${esc(note.surface)}<sup aria-hidden="true">${number}</sup></a>`;
    end = at + note.surface.length;
  }
  html += esc(text.slice(end));
  const art = after => figures.filter(figure => figure.after === after).map(figure =>
    `<figure class="reader-source-figure"><img src="${asset(sherlock, esc(figure.file))}" alt="${esc(figure.alt)}"
      lang="ru" width="${esc(figure.width)}" height="${esc(figure.height)}" loading="lazy"></figure>`,
  ).join("");
  return art(0) + html.split(/\n+/).map((line, index) => `<p>${line}</p>${art(index + 1)}`).join("");
}

function notesHTML(entries) {
  if (!entries.length) return "";
  return `<h3 class="reader-subhead">Vocabulary</h3><ul class="reader-notes">${entries.map(({note, linked, number, id}) => `
    <li data-reader-note${linked ? ` id="note-${id}-${number}"` : ""}>
      ${linked ? `<a class="note-back" href="#term-${id}-${number}" aria-label="Back to expression ${number}">${number}</a>` : ""}
      <button type="button" class="reader-note-term" data-note-term data-reader-lookup aria-haspopup="dialog" aria-controls="word-popover" aria-expanded="false">${esc(note.term)}</button>
      <span lang="ru">— <span data-note-definition>${inline(note.explanation)}</span></span></li>`).join("")}</ul>`;
}

function passage(block, index, count) {
  const id = `part-${index + 1}`;
  const entries = notesFor(block, id);
  return `<section class="panel reader-part" id="${id}"><h2>Part ${index + 1} of ${count}</h2>
    <div class="reader-original" lang="en">${originalHTML(block.en, entries, block.figures)}</div>
    <details><summary>Translation</summary><div class="reader-translation" lang="ru">${paragraphHTML(block.ru)}</div></details>
    ${notesHTML(entries)}
    ${block.extras.map(extra => `<details class="reader-extra"><summary>${esc(extra.title)}</summary><div lang="ru">${paragraphHTML(extra.text)}</div></details>`).join("")}
  </section>`;
}

function cover(book, lazy = false) {
  const sherlockWork = sherlockNovels.find(novel => novel.id === book.id);
  if (sherlockWork) return sherlockCover(sherlockWork, lazy);
  if (!book.cover) {
    return `<div class="english-book-cover english-book-cover-text" aria-hidden="true"><span>${esc(book.level)}</span><strong>${esc(book.title)}</strong></div>`;
  }
  return `<img class="english-book-cover" src="${asset(book, book.cover)}" alt="${esc(book.title)} book cover" width="720" height="1080"${lazy ? ' loading="lazy"' : ""}>`;
}

const sherlockShelf = shelf(sherlock.level);
const sherlockWorkUrl = id => `${sherlockShelf}&amp;book=${esc(id)}`;
const sherlockCollectionUrl = id => `${sherlockShelf}&amp;collection=${esc(id)}`;

function sherlockCover(work, lazy = false) {
  return `<div class="english-book-cover sherlock-cover sherlock-theme-${esc(work.theme)}${work.title.length > 26 ? " is-long" : ""}" aria-hidden="true">
    <img src="${asset(sherlock, esc(work.cover))}" alt="" width="720" height="${work.theme === "scarlet" ? 1080 : 720}" decoding="async"${lazy ? ' loading="lazy"' : ""}>
    <span class="sherlock-cover-series">${esc(sherlock.title)}</span>
    <span class="sherlock-cover-plaque"><span class="sherlock-cover-title">${esc(work.title)}</span><span class="sherlock-cover-author">${esc(sherlock.author)}</span></span>
  </div>`;
}

function sherlockCard(work, url, status) {
  return `<li><a class="resource sherlock-card" href="${url}">${sherlockCover(work, true)}
    <span><strong>${esc(work.title)}</strong><small>${esc(status)}</small></span></a></li>`;
}

function sherlockGrid(cards) {
  return `<ul class="sherlock-grid">${cards.join("")}</ul>`;
}

function sherlockLibrary() {
  return `<section class="sherlock-shelf" aria-labelledby="sherlock-title">
    <h2 id="sherlock-title">${esc(sherlock.title)}</h2><p class="book-byline">${esc(sherlock.author)}</p>
    <h3>Novels</h3>${sherlockGrid(sherlockNovels.map(work => sherlockCard(work, sherlockWorkUrl(work.id), work.chapters ? `${work.chapters.length} chapters` : "Coming soon")))}
    <h3>Story collections</h3>${sherlockGrid(sherlock.collections.map(collection => sherlockCard(collection, sherlockCollectionUrl(collection.id), `${collection.works.length} stories`)))}
  </section>`;
}

function sherlockIntro(work) {
  return `<p class="book-byline">${esc(sherlock.author)} · ${esc(sherlock.title)}</p><p lang="ru" class="book-annotation">${esc(work.annotation)}</p>`;
}

function sherlockWorkPage(work, blocks) {
  const collection = sherlock.collections.find(entry => entry.id === work.collection);
  const back = collection ? sherlockCollectionUrl(collection.id) : sherlockShelf;
  return {
    title: esc(work.title), cover: sherlockCover(work), intro: sherlockIntro(work),
    back,
    backLabel: collection ? "Collection" : `Level ${sherlock.level}`,
    reader: Boolean(blocks),
    html: blocks
      ? `${renderPassages(blocks)}
        <nav class="reader-pages" aria-label="Story collection"><a class="back" href="${back}">Back to collection</a></nav>`
      : '<section class="panel empty"><h2>Coming soon</h2></section>',
  };
}

function sherlockCollection(collection, sizes) {
  return {
    title: esc(collection.title), cover: sherlockCover(collection), intro: sherlockIntro(collection),
    back: sherlockShelf, backLabel: `Level ${sherlock.level}`,
    html: sherlockGrid(sherlockStories.filter(work => work.collection === collection.id)
      .map(work => sherlockCard(work, sherlockWorkUrl(work.id),
        sizes[work.id] ? `${sizes[work.id]} parts` : "Coming soon"))),
  };
}

function chapterCover(book, image, thumbnail = false) {
  return `<img class="${thumbnail ? "chapter-thumbnail" : "english-book-cover"}" src="${asset(book, image.file)}"
    ${thumbnail ? 'alt="" loading="lazy"' : `alt="${esc(image.alt)}" lang="ru" fetchpriority="high"`}
    width="${image.width}" height="${image.height}">`;
}

function chapterList(book, readings) {
  const parts = book.parts?.length ? book.parts : [{title: "Contents", first: 1}];
  return parts.map((part, index) => {
    const end = parts[index + 1]?.first ?? Infinity;
    return `<section class="chapter-group"><h2>${esc(part.title)}</h2>
      <ol class="chapter-list" start="${part.first}">${book.chapters.filter(chapter => chapter.number >= part.first && chapter.number < end).map(entry => {
        const image = readings.find(chapter => chapter.number === entry.number)?.cover;
        const label = `${image ? chapterCover(book, image, true) : `<span aria-hidden="true">${esc(entry.icon)}</span>`}<strong>${esc(chapterName(entry))}</strong>`;
        return `<li>${entry.status === "published" ? `<a class="resource" href="${chapterUrl(book, entry.number)}">${label}<span aria-hidden="true">›</span></a>` :
          `<div class="resource chapter-draft">${label}<small>Coming soon</small></div>`}</li>`;
      }).join("")}</ol></section>`;
  }).join("");
}

function renderPassages(blocks) {
  return blocks.map((block, index) => passage(block, index, blocks.length)).join("");
}

function readChapter(book, chapter, readings) {
  const {number, blocks, illustration} = chapter;
  const prev = readings.find(entry => entry.number === number - 1);
  const next = readings.find(entry => entry.number === number + 1);
  const image = chapter.cover ?? illustration;
  return {
    title: esc(chapterName(chapter)),
    back: contents(book),
    backLabel: "Contents",
    reader: true,
    cover: image ? chapterCover(book, image) : "",
    intro: `<p class="book-byline">${esc(book.title)} · ${esc(book.author)}${chapter.day ? ` · ${esc(chapter.day)}` : ""}</p>`,
    html: `${renderPassages(blocks)}
      <nav class="reader-pages" aria-label="Chapters">
        ${prev ? `<a class="back" href="${chapterUrl(book, prev.number)}">← ${esc(chapterName(prev))}</a>` : ""}
        <a class="back" href="${contents(book)}">Contents</a>
        ${next ? `<a class="back" href="${chapterUrl(book, next.number)}">${esc(chapterName(next))} →</a>` : ""}
      </nav>`,
  };
}

export const englishWordPopover = `<div id="word-popover" class="book-popover" role="dialog" aria-labelledby="word-popover-term" aria-describedby="word-popover-definition" hidden>
  <div class="book-popover-head"><span class="book-popover-num" aria-hidden="true"></span>
    <strong class="book-popover-term" id="word-popover-term" lang="en"></strong>
    <button class="book-popover-close" type="button" aria-label="Close definition">×</button></div>
  <p class="book-popover-body" id="word-popover-definition" lang="ru"></p>
</div>`;

function regularBookCards(books) {
  if (!books.length) return "";
  return `<div class="resources">${books.map(({book}) => `<a href="${contents(book)}" class="resource english-book-card">${cover(book, true)}
    <span><strong>${esc(book.title)}</strong><small>${esc(book.author)} · ${book.chapters.filter(chapter => chapter.number > 0).length} chapters</small></span><span aria-hidden="true">›</span>
  </a>`).join("")}</div>`;
}

async function loadReading(group, part) {
  const payload = sherlockReadings[group]?.[part];
  if (!payload) return null;
  const compressed = atob(payload);
  const bytes = new Uint8Array(compressed.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = compressed.charCodeAt(i);
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
}

export async function englishBooks(params, level) {
  const bookId = params.get("book");
  if (bookId === studyInScarlet.id && level === "C1") {
    const canonical = new URLSearchParams(params);
    canonical.set("level", studyInScarlet.level);
    return {redirect: `/english/?${canonical}`};
  }

  const books = catalog.filter(({book}) => book.level === level);
  const entry = books.find(({book}) => bookId === book.id);
  if (!entry) {
    const isSherlockShelf = level === sherlock.level;
    if (isSherlockShelf) {
      const work = sherlockWorks.find(item => item.id === bookId);
      if (work) return sherlockWorkPage(work, work.collection ? await loadReading(work.collection, work.id) : null);
      const collection = sherlock.collections.find(item => item.id === params.get("collection"));
      if (collection) return sherlockCollection(collection, await loadReading(collection.id, "index") ?? {});
    }
    if (!books.length && !isSherlockShelf) return null;
    return {
      title: `English books · ${level}`, back: library, backLabel: "All levels",
      html: regularBookCards(books.filter(({book}) => !onSherlockShelf(book))) + (isSherlockShelf ? sherlockLibrary() : ""),
    };
  }
  const {book, readings} = entry;
  const number = params.get("chapter");
  const published = readings ?? book.chapters.filter(chapter => chapter.status === "published");
  const selected = published.find(chapter => String(chapter.number) === number);
  if (selected) {
    const chapter = readings ? selected : await loadReading(book.id, selected.number);
    if (!chapter) throw new Error("Missing published English book chapter");
    return readChapter(book, chapter, published);
  }
  return {
    title: esc(book.title), back: shelf(level), backLabel: `Level ${level}`, cover: cover(book),
    intro: `<p class="book-byline">${esc(book.author)} · ${esc(book.series)}${book.translator ? ` · Translated by ${esc(book.translator)}` : ""}</p><p lang="ru" class="book-annotation">${esc(book.annotation)}</p>`,
    html: chapterList(book, readings ?? book.chapters),
  };
}

export const englishBooksCSS = `
.english-book-card .english-book-cover { width: 60px; }
.reader-source-figure { margin: 1em auto; }
.reader-source-figure img { display: block; max-width: 100%; height: auto; margin-inline: auto; }
.english-book-cover { display: block; height: auto; max-width: 100%; border-radius: 8px; }
.english-book-cover-text { display: flex; flex-direction: column; justify-content: space-between; aspect-ratio: 2 / 3; padding: 10px 8px; background: linear-gradient(155deg, #1e3a8a, #0f172a); color: #f8fafc; font-family: Georgia, serif; box-sizing: border-box; overflow: hidden; }
.english-book-cover-text span { font: 700 10px/1 system-ui, sans-serif; letter-spacing: .06em; opacity: .85; text-transform: uppercase; }
.english-book-cover-text strong { font-size: clamp(9px, 1.4vw, 15px); line-height: 1.15; overflow-wrap: anywhere; }
.english-book-card .english-book-cover-text { padding: 6px 5px; }
.english-book-card .english-book-cover-text strong { font-size: 8px; }
.english-book-hero { display: grid; grid-template-columns: minmax(0, 170px) minmax(0, 1fr); grid-template-areas: "cover info"; gap: 20px; align-items: center; padding: 16px; margin: 0; }
.english-book-hero .english-book-cover { grid-area: cover; }
.english-book-hero > div { grid-area: info; }
.english-chapter-hero { grid-template-columns: minmax(0, 216px) minmax(0, 1fr); gap: clamp(18px, 5vw, 34px); }
.english-chapter-hero h1 { font-family: Georgia, serif; }
.english-chapter-hero .english-book-cover { box-shadow: 0 5px 18px #03081145; }
.book-byline { color: var(--muted); margin-top: 9px; font-weight: 650; }
.book-annotation { margin-top: 12px; }
.chapter-group { margin-top: 24px; }
.chapter-list, .reader-notes { list-style: none; margin: 10px 0 0; padding: 0; }
.chapter-list { display: grid; gap: 7px; }
.chapter-list .resource { min-height: 47px; padding-block: 8px; }
.chapter-thumbnail { display: block; width: 30px; height: 45px; border-radius: 4px; object-fit: contain; }
.chapter-draft { color: var(--muted); background: transparent; }
.reader-part { scroll-margin-top: 12px; overflow-wrap: anywhere; }
.reader-part h2 { font-size: 13px; color: var(--muted); margin-bottom: 12px; }
.reader-original { font: 500 clamp(17px, 4vw, 21px)/1.57 Georgia, serif; }
.reader-original p + p, .reader-translation p + p, .reader-extra p + p { margin-top: .58em; }
.reader-part details { margin-top: 11px; }
.reader-part summary { cursor: pointer; padding-block: 9px; min-height: 42px; font-weight: 650; color: var(--accent); }
.reader-translation, .reader-extra > div { padding: 9px 12px; background: var(--bg); border-radius: 8px; }
.reader-subhead { font-size: 15px; margin: 14px 0 0; }
.reader-notes li { margin-block: 6px; }
.reader-notes li, .book-term { scroll-margin-block: 22px 86px; }
.book-term, .reader-note-term { color: var(--accent); font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .18em; touch-action: manipulation; }
.reader-note-term { display: inline; background: transparent; border: 0; padding: 0; text-align: start; }
[data-reader-lookup][aria-expanded="true"] { background: color-mix(in srgb, var(--accent) 12%, var(--card)); border-radius: 4px; }
.book-term sup { margin-left: .15em; font: 700 .65em/1 system-ui, sans-serif; }
.note-back { color: var(--accent); display: inline-grid; place-items: center; min-width: 28px; min-height: 26px; font-weight: 800; text-decoration: underline; }
.reader-notes li:target, .book-term:target { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
.reader-pages { display: flex; flex-wrap: wrap; gap: 8px 18px; justify-content: space-between; margin-top: 14px; }
#word-popover { --surface: var(--card); --sunken: var(--bg); --accent-soft: color-mix(in srgb, var(--accent) 14%, var(--card)); position: fixed; }
#word-popover .book-popover-body { overflow: auto; overscroll-behavior: contain; }
#word-popover .book-popover-close { width: 34px; height: 34px; }
@media (max-width: 470px) {
  .english-book-hero { grid-template-columns: minmax(0, 1fr); grid-template-areas: "cover" "info"; justify-items: start; gap: 13px; }
  .english-book-hero .english-book-cover { width: min(100%, 168px); justify-self: center; }
  .english-chapter-hero { grid-template-areas: "info" "cover"; justify-items: center; text-align: center; }
  .english-chapter-hero .english-book-cover { width: min(100%, 206px); }
}
${sherlockBooksCSS}`;
