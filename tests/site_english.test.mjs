import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {onRequest} from "../functions/_middleware.js";

const origin = "https://espanolcadadia.pages.dev";
const session = "__Host-ecd-session=test";
const preference = "__Host-ecd-course=english";
const env = {SITE_ACCESS_REQUIRED: "1"};
const englishBook = "/english/?section=books&level=B2&book=the-screaming-staircase";
const coverPath = "/english/assets/the-screaming-staircase/cover-generated.webp";
const readerScript = "/english/assets/book-popover.js";

test("the English edition requires a verified owner and keeps its choice outside learning progress", async t => {
  let owner = true;
  let progressStatus = 200;
  const requests = [];
  t.mock.method(globalThis, "fetch", (url, options) => {
    const route = url.pathname;
    requests.push([route, options.method]);
    assert.match(options.headers.get("Cookie"), /__Host-ecd-session=test/);
    if (route === "/site/access/status") return Response.json({status: "approved", id: "123"});
    assert.equal(route, "/site/access/progress");
    return Response.json({owner, progress: {xp: 83, words: {}}}, {status: progressStatus});
  });

  const next = () => new Response("Spanish site");
  const get = (path, cookie = session, settings = env, method = "GET") => onRequest({
    request: new Request(origin + path, {method, headers: {Cookie: cookie}}), env: settings, next,
  });
  const select = (edition, formOrigin = origin) => onRequest({
    request: new Request(origin + "/english/", {
      method: "POST", headers: {Origin: formOrigin, Cookie: session}, body: new URLSearchParams({edition}),
    }), env, next,
  });

  assert.equal((await get("/english/", preference)).status, 401);
  assert.equal((await get("/english/", session, {})).status, 404);
  assert.equal((await get(coverPath, preference)).status, 401);
  assert.equal((await get(coverPath, session, {})).status, 404);
  assert.equal((await get(readerScript, preference)).status, 401);
  assert.equal(requests.length, 0);

  owner = false;
  assert.equal((await get("/english/?section=books")).status, 403);
  assert.equal((await get(englishBook + "&chapter=1")).status, 403);
  assert.equal((await get(coverPath)).status, 403);
  assert.equal((await get(readerScript)).status, 403);
  assert.equal((await select("english")).status, 403);
  assert.equal(await (await get("/", `${session}; ${preference}`)).text(), "Spanish site");

  owner = true;
  assert.equal((await select("english", "https://example.com")).status, 403);
  assert.equal((await select("unknown")).status, 400);
  const entered = await select("english");
  assert.equal(entered.status, 303);
  assert.equal(entered.headers.get("Location"), "/english/");
  assert.match(entered.headers.get("Set-Cookie"), /^__Host-ecd-course=english; Path=\/; Secure; HttpOnly; SameSite=Lax/);
  const reentered = await get("/", `${session}; ${preference}`);
  assert.equal(reentered.status, 302);
  assert.equal(reentered.headers.get("Location"), "/english/");
  assert.equal(await (await get("/", session)).text(), "Spanish site");

  for (const [query, title] of [
    ["", "English Every Day"], ["course&level=A0", "English course · A0"],
    ["grammar", "English grammar"], ["books&level=C2", "English books · C2"],
    ["videos&level=A0", "English videos · A0"], ["words", "English vocabulary"],
    ["review", "English review"], ["progress", "English progress"],
  ]) {
    const response = await get("/english/" + (query ? "?section=" + query : ""));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    const html = await response.text();
    assert.ok(html.includes(`<h1>${title}</h1>`), title);
    assert.ok(!html.includes('"xp":83'));
    if (query === "progress") assert.match(html, /name="edition" value="spanish"/);
  }
  assert.equal(await (await get("/english/", session, env, "HEAD")).text(), "");

  const library = await (await get("/english/?section=books&level=B2")).text();
  assert.match(library, /Jonathan Stroud · 26 chapters/);
  const contents = await (await get(englishBook)).text();
  assert.match(contents, /<h1>The Screaming Staircase<\/h1>/);
  assert.equal([...contents.matchAll(/<strong>Chapter \d+<\/strong>/g)].length, 26);
  assert.equal([...contents.matchAll(/&amp;chapter=\d+/g)].length, 19);
  assert.equal([...contents.matchAll(/class="chapter-thumbnail"/g)].length, 19);
  assert.equal(await (await get(englishBook + "&chapter=20")).text(), contents);
  const cover = await get(coverPath);
  assert.equal(cover.status, 200);
  assert.equal(cover.headers.get("Cache-Control"), "private, no-store");
  for (let n = 1; n <= 19; n++) {
    const chapterPage = await get(englishBook + "&chapter=" + n);
    const chapter = await chapterPage.text();
    assert.ok(chapter.includes(`<h1>Chapter ${n}</h1>`), n);
    assert.match(chapter, /<details><summary>Translation<\/summary>/);
    assert.match(chapter, /<h3 class="reader-subhead">Vocabulary<\/h3>/);
    assert.match(chapter, /class="panel english-book-hero english-chapter-hero"/);
    assert.ok(chapter.includes(`chapter-${String(n).padStart(2, "0")}-cover.webp`), n);
    assert.match(chapter, /<script defer src="\/english\/assets\/book-popover\.js"><\/script>/);
    assert.match(chapterPage.headers.get("Content-Security-Policy"), /script-src 'self'/);
    assert.match(chapter, /id="word-popover" class="book-popover" role="dialog"/);
    assert.match(chapter, /data-reader-lookup aria-haspopup="dialog" aria-controls="word-popover"/);
    const ids = Array.from(chapter.matchAll(/\bid="([^"]+)"/g), match => match[1]);
    const targets = new Set(ids);
    assert.equal(ids.length, targets.size, n);
    assert.ok([...chapter.matchAll(/href="#([^"]+)"/g)].every(([, target]) => targets.has(target)), n);
    if (n === 12) {
      const firstPart = chapter.split('id="part-2"')[0];
      assert.match(firstPart, /data-note-term[^>]*>clutter<\/button>/);
      assert.match(firstPart, /data-note-term[^>]*>dawn<\/button>/);
      assert.doesNotMatch(firstPart, /data-note-term[^>]*>(?:warm|scent|good|tea|flow through|dawn bright and clear)<\/button>/);
    }
  }

  const exited = await select("spanish");
  assert.equal(exited.status, 303);
  assert.equal(exited.headers.get("Location"), "/");
  assert.match(exited.headers.get("Set-Cookie"), /Max-Age=0/);

  progressStatus = 503;
  assert.equal((await get("/english/")).status, 503);
  assert.equal(await (await get("/", `${session}; ${preference}`)).text(), "Spanish site");
  assert.ok(requests.every(([, method]) => method === "GET"));
});

test("Lockwood annotations use B2+ headwords or reviewed fixed expressions with exact anchors", () => {
  const levels = new Set(["B2", "C1", "C2", "B2+"]);
  const excluded = new Set(["tea", "scent", "good", "warm", "breakfast"]);
  const source = new URL("../content/english-books/the-screaming-staircase/", import.meta.url);
  const book = JSON.parse(readFileSync(new URL("book.json", source), "utf8"));
  assert.equal(book.vocabulary_min_level, "B2");

  for (const entry of book.chapters.filter(chapter => chapter.status === "published")) {
    const name = "chapter-" + String(entry.number).padStart(2, "0") + ".json";
    const chapter = JSON.parse(readFileSync(new URL(name, source), "utf8"));
    for (const block of chapter.blocks) {
      let end = 0;
      const terms = new Set();
      for (const note of block.notes) {
        const at = block.en.indexOf(note.surface);
        assert.ok(at >= end && note.surface.length > 0, name + " " + note.term);
        assert.ok(levels.has(note.level) && !excluded.has(note.term), note.term);
        assert.ok(!terms.has(note.term), note.term);
        terms.add(note.term);
        if (note.kind === "word") {
          assert.match(note.term, /^[a-z]+(?:[-'][a-z]+)*$/);
          assert.match(note.surface, /^[a-z]+(?:[-’'][a-z]+)*$/i);
        } else {
          assert.equal(note.kind, "fixed");
          assert.match(note.term, / /);
        }
        end = at + note.surface.length;
      }
    }
  }
});
