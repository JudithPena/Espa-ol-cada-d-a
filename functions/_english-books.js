import book from "../content/english-books/the-screaming-staircase/book.json" with {type: "json"};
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

const readables = [chapter01, chapter02, chapter03, chapter04, chapter05, chapter06, chapter07, chapter08, chapter09, chapter10, chapter11, chapter12];
export const englishBookAssets = "/english/assets/";
export const englishBookCount = level => Number(level === book.level);
const library = "/english/?section=books";
const shelf = `${library}&amp;level=${book.level}`;
const contents = `${shelf}&amp;book=${book.id}`;
const chapterUrl = number => `${contents}&amp;chapter=${number}`;
const asset = filename => `${englishBookAssets}${book.id}/${filename}`;
const esc = input => String(input).replace(/[&<>"']/g, ch => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[ch]));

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

function originalHTML(text, entries) {
  let end = 0, html = "";
  for (const {note, at, linked, id, number} of entries) {
    if (!linked) continue;
    const key = `${id}-${number}`;
    html += esc(text.slice(end, at)) + `<a class="book-term" id="term-${key}" href="#note-${key}">${esc(note.surface)}<sup>${number}</sup></a>`;
    end = at + note.surface.length;
  }
  html += esc(text.slice(end));
  return html.split(/\n+/).map(line => `<p>${line}</p>`).join("");
}

function notesHTML(entries) {
  if (!entries.length) return "";
  return `<h3 class="reader-subhead">Vocabulary</h3><ul class="reader-notes">${entries.map(({note, linked, number, id}) => `
    <li${linked ? ` id="note-${id}-${number}"` : ""}>
      ${linked ? `<a class="note-back" href="#term-${id}-${number}" aria-label="Back to expression ${number}">${number}</a>` : ""}
      <strong lang="en">${esc(note.term)}</strong> <span lang="ru">— ${inline(note.explanation)}</span></li>`).join("")}</ul>`;
}

function passage(block, index, count) {
  const id = `part-${index + 1}`;
  const entries = notesFor(block, id);
  return `<section class="panel reader-part" id="${id}"><h2>Part ${index + 1} of ${count}</h2>
    <div class="reader-original" lang="en">${originalHTML(block.en, entries)}</div>
    <details><summary>Translation</summary><div class="reader-translation" lang="ru">${paragraphHTML(block.ru)}</div></details>
    ${notesHTML(entries)}
    ${block.extras.map(extra => `<details class="reader-extra"><summary>${esc(extra.title)}</summary><div lang="ru">${paragraphHTML(extra.text)}</div></details>`).join("")}
  </section>`;
}

function cover() {
  return `<img class="english-book-cover" src="${asset(book.cover)}" alt="${esc(book.title)} book cover" width="720" height="1080">`;
}

function chapterList() {
  return book.parts.map((part, index) => {
    const end = book.parts[index + 1]?.first ?? book.chapters.length + 1;
    return `<section class="chapter-group"><h2>${esc(part.title)}</h2>
      <ol class="chapter-list" start="${part.first}">${book.chapters.slice(part.first - 1, end - 1).map(entry => {
        const label = `<span aria-hidden="true">${entry.icon}</span><strong>Chapter ${entry.number}</strong>`;
        return `<li>${entry.status === "published" ? `<a class="resource" href="${chapterUrl(entry.number)}">${label}<span aria-hidden="true">›</span></a>` :
          `<div class="resource chapter-draft">${label}<small>Coming soon</small></div>`}</li>`;
      }).join("")}</ol></section>`;
  }).join("");
}

function readChapter(chapter) {
  const {number, blocks, illustration} = chapter;
  const prev = readables.find(entry => entry.number === number - 1);
  const next = readables.find(entry => entry.number === number + 1);
  return {
    title: `Chapter ${number}`,
    back: contents,
    backLabel: "Contents",
    html: `<p class="muted">${esc(book.title)} · ${esc(book.author)}</p>
      <figure class="chapter-illustration"><img src="${asset(illustration.file)}" alt="${esc(illustration.alt)}" lang="ru" width="${illustration.width}" height="${illustration.height}"></figure>
      ${blocks.map((block, index) => passage(block, index, blocks.length)).join("")}
      ${chapter.summary ? `<details class="panel reader-summary"><summary>Chapter recap</summary><div lang="ru">${paragraphHTML(chapter.summary)}</div></details>` : ""}
      <nav class="reader-pages" aria-label="Chapters">
        ${prev ? `<a class="back" href="${chapterUrl(prev.number)}">← Chapter ${prev.number}</a>` : ""}
        <a class="back" href="${contents}">Contents</a>
        ${next ? `<a class="back" href="${chapterUrl(next.number)}">Chapter ${next.number} →</a>` : ""}
      </nav>`,
  };
}

export function englishBooks(params, level) {
  if (level !== book.level) return null;
  if (params.get("book") !== book.id) return {
    title: `English books · ${level}`, back: library, backLabel: "All levels",
    html: `<div class="resources"><a href="${contents}" class="resource english-book-card">${cover()}
      <span><strong>${esc(book.title)}</strong><small>${esc(book.author)} · ${book.chapters.length} chapters</small></span><span aria-hidden="true">›</span>
    </a></div>`,
  };
  const number = params.get("chapter");
  const chapter = readables.find(entry => String(entry.number) === number);
  if (chapter) return readChapter(chapter);
  return {
    title: book.title, back: shelf, backLabel: `Level ${level}`, cover: cover(),
    intro: `<p class="book-byline">${esc(book.author)} · ${esc(book.series)}</p><p lang="ru" class="book-annotation">${esc(book.annotation)}</p>`,
    html: chapterList(),
  };
}

export const englishBooksCSS = `
.english-book-card .english-book-cover { width: 60px; }
.english-book-cover { display: block; height: auto; max-width: 100%; border-radius: 8px; }
.english-book-hero { display: grid; grid-template-columns: minmax(0, 170px) minmax(0, 1fr); gap: 20px; align-items: center; padding: 16px; margin: 0; }
.book-byline { color: var(--muted); margin-top: 9px; font-weight: 650; }
.book-annotation { margin-top: 12px; }
.chapter-group { margin-top: 24px; }
.chapter-list, .reader-notes { list-style: none; margin: 10px 0 0; padding: 0; }
.chapter-list { display: grid; gap: 7px; }
.chapter-list .resource { min-height: 47px; padding-block: 8px; }
.chapter-draft { color: var(--muted); background: transparent; }
.chapter-illustration { margin: 19px 0; text-align: center; }
.chapter-illustration img { width: auto; max-width: min(100%, 340px); height: auto; border-radius: 8px; }
.reader-part { scroll-margin-top: 12px; overflow-wrap: anywhere; }
.reader-part h2 { font-size: 13px; color: var(--muted); margin-bottom: 12px; }
.reader-original { font: 500 clamp(17px, 4vw, 21px)/1.57 Georgia, serif; }
.reader-original p + p, .reader-translation p + p, .reader-extra p + p, .reader-summary p + p { margin-top: .58em; }
.reader-part details, .reader-summary { margin-top: 11px; }
.reader-part summary, .reader-summary summary { cursor: pointer; padding-block: 9px; min-height: 42px; font-weight: 650; color: var(--accent); }
.reader-translation, .reader-extra > div, .reader-summary > div { padding: 9px 12px; background: var(--bg); border-radius: 8px; }
.reader-subhead { font-size: 15px; margin: 14px 0 0; }
.reader-notes li { margin-block: 6px; }
.reader-notes li, .book-term { scroll-margin-block: 22px 86px; }
.book-term { color: var(--accent); font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .18em; }
.book-term sup { margin-left: .15em; font: 700 .65em/1 system-ui, sans-serif; }
.note-back { color: var(--accent); display: inline-grid; place-items: center; min-width: 28px; min-height: 26px; font-weight: 800; text-decoration: underline; }
.reader-notes li:target, .book-term:target { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 4px; }
.reader-pages { display: flex; flex-wrap: wrap; gap: 8px 18px; justify-content: space-between; margin-top: 14px; }
@media (max-width: 470px) {
  .english-book-hero { grid-template-columns: minmax(0, 1fr); justify-items: start; gap: 13px; }
  .english-book-hero .english-book-cover { width: min(100%, 168px); justify-self: center; }
}
`;
