import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {onRequest} from "../functions/_middleware.js";

const origin = "https://espanolcadadia.pages.dev";
const session = "__Host-ecd-session=test";
const preference = "__Host-ecd-course=english";
const env = {SITE_ACCESS_REQUIRED: "1"};
const englishBook = "/english/?section=books&level=B2&book=the-screaming-staircase";
const killingMoon = "/english/?section=books&level=C1&book=killing-moon";
const coverPath = "/english/assets/the-screaming-staircase/cover-generated.webp";
const killingMoonCover = "/english/assets/killing-moon/cover-generated.webp";
const sherlockShelf = "/english/?section=books&level=C2";
const scarlet = sherlockShelf + "&book=a-study-in-scarlet";
const signOfFour = sherlockShelf + "&book=the-sign-of-the-four";
const legacyScarlet = "/english/?section=books&level=C1&book=a-study-in-scarlet";
const scarletCover = "/english/assets/sherlock-holmes/scarlet.webp";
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
  assert.equal((await get(killingMoon + "&chapter=0", preference)).status, 401);
  assert.equal((await get(killingMoon + "&chapter=54", preference)).status, 401);
  assert.equal((await get(killingMoonCover, preference)).status, 401);
  assert.equal((await get(scarlet + "&chapter=8", preference)).status, 401);
  assert.equal((await get(legacyScarlet, preference)).status, 401);
  assert.equal((await get(scarletCover, preference)).status, 401);
  assert.equal((await get(coverPath, session, {})).status, 404);
  assert.equal((await get(readerScript, preference)).status, 401);
  assert.equal(requests.length, 0);

  owner = false;
  assert.equal((await get("/english/?section=books")).status, 403);
  assert.equal((await get(englishBook + "&chapter=1")).status, 403);
  assert.equal((await get(killingMoon + "&chapter=7")).status, 403);
  assert.equal((await get(killingMoonCover)).status, 403);
  assert.equal((await get(scarlet + "&chapter=1")).status, 403);
  assert.equal((await get(scarletCover)).status, 403);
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
  assert.doesNotMatch(library, /Killing Moon/);
  const levels = await (await get("/english/?section=books")).text();
  assert.match(levels, /<strong>B2<\/strong><small>1 book<\/small>/);
  assert.match(levels, /<strong>C1<\/strong><small>1 book<\/small>/);
  assert.match(levels, /<strong>C2<\/strong><small>60 works<\/small>/);
  const advanced = await (await get("/english/?section=books&level=C1")).text();
  assert.match(advanced, /Jo Nesbø · 54 chapters/);
  assert.doesNotMatch(advanced, /A Study in Scarlet|Sherlock Holmes/);
  const sherlockIndex = await (await get(sherlockShelf)).text();
  assert.match(sherlockIndex, /<h2 id="sherlock-title">Sherlock Holmes<\/h2>/);
  assert.match(sherlockIndex, /<h3>Novels<\/h3>/);
  assert.equal([...sherlockIndex.matchAll(/href="[^"]*&amp;book=/g)].length, 4);
  assert.equal([...sherlockIndex.matchAll(/href="[^"]*&amp;collection=/g)].length, 5);
  assert.match(sherlockIndex, /<strong>A Study in Scarlet<\/strong><small>14 chapters<\/small>/);
  assert.match(sherlockIndex, /<strong>The Sign of the Four<\/strong><small>12 chapters<\/small>/);
  const redirected = await get(legacyScarlet + "&chapter=8");
  assert.equal(redirected.status, 308);
  assert.equal(redirected.headers.get("Location"), scarlet + "&chapter=8");
  const sherlockData = JSON.parse(readFileSync(new URL("../content/english-books/sherlock-holmes/catalog.json", import.meta.url), "utf8"));
  const storyCovers = new Set();
  for (const collection of sherlockData.collections) {
    const collectionUrl = sherlockShelf + "&collection=" + collection.id;
    const overview = await (await get(collectionUrl)).text();
    assert.ok(overview.includes(`<h1>${collection.title}</h1>`));
    assert.equal([...overview.matchAll(/href="[^"]*&amp;book=/g)].length, collection.works.length);
    assert.equal((await get(`/english/assets/sherlock-holmes/${collection.cover}`)).status, 200);
    assert.equal([...overview.matchAll(/<small>\d+ parts<\/small>/g)].length, collection.works.length);
    assert.doesNotMatch(overview, /Coming soon/);
    for (const work of collection.works) {
      const artwork = `/english/assets/sherlock-holmes/${work.cover}`;
      assert.equal(work.cover, `${work.id}.webp`);
      assert.ok(!storyCovers.has(artwork));
      storyCovers.add(artwork);
      assert.ok(overview.includes(`src="${artwork}"`), work.id);
      assert.equal(readFileSync(new URL(`../content/english-books/sherlock-holmes/assets/${work.cover}`, import.meta.url)).toString("ascii", 8, 12), "WEBP");
      const story = await (await get(sherlockShelf + "&book=" + work.id + "&chapter=1")).text();
      assert.ok(story.includes(`<h1>${work.title}</h1>`), work.id);
      assert.ok(story.includes(collectionUrl.replaceAll("&", "&amp;")), work.id);
      assert.ok(story.includes(`src="${artwork}"`), work.id);
      assert.match(story, /<div class="reader-original"/);
      assert.match(story, /<summary>Translation<\/summary>/);
      assert.match(story, /<div id="word-popover"/);
      assert.match(story, /Back to collection/);
      assert.doesNotMatch(story, /<h2>Coming soon<\/h2>/);
    }
  }
  assert.equal(storyCovers.size, 56);
  const hound = sherlockShelf + "&book=the-hound-of-the-baskervilles";
  const valley = sherlockShelf + "&book=the-valley-of-fear";
  for (const [url, title] of [[hound, "The Hound of the Baskervilles"], [valley, "The Valley of Fear"]]) {
    const contents = await (await get(url)).text();
    assert.ok(contents.includes(`<h1>${title}</h1>`));
    assert.equal([...contents.matchAll(/&amp;chapter=\d+/g)].length, 15);
  }
  const epilogue = await (await get(valley + "&chapter=15")).text();
  assert.match(epilogue, /<h1>Epilogue<\/h1>/);
  assert.match(epilogue, /&amp;chapter=14">← Chapter VII/);
  const drawing = "/english/assets/sherlock-holmes/source-figure-653-1.png";
  const dancingMen = await (await get(sherlockShelf + "&book=the-dancing-men")).text();
  assert.ok(dancingMen.includes(`src="${drawing}"`));
  assert.equal((await get(drawing)).status, 200);
  assert.equal((await get(drawing, preference)).status, 401);
  const scarletContents = await (await get(scarlet)).text();
  assert.match(scarletContents, /<h1>A Study in Scarlet<\/h1>/);
  assert.match(scarletContents, /<h2>Part I · From the Reminiscences/);
  assert.match(scarletContents, /<h2>Part II · The Country of the Saints<\/h2>/);
  assert.equal([...scarletContents.matchAll(/&amp;chapter=\d+/g)].length, 14);
  assert.equal((await get(scarletCover)).status, 200);
  const scarletOpening = await (await get(scarlet + "&chapter=1")).text();
  assert.match(scarletOpening, /<h1>Chapter I · Mr\. Sherlock Holmes<\/h1>/);
  assert.match(scarletOpening, /data-note-term[^>]*>Fifth Northumberland Fusiliers<\/button>/);
  assert.match(scarletOpening, /data-note-term[^>]*>to prescribe<\/button>/);
  assert.match(scarletOpening, /<strong>Пятый Нортумберлендский фузилёрный полк<\/strong>/);
  const scarletSecondPart = await (await get(scarlet + "&chapter=8")).text();
  assert.match(scarletSecondPart, /<h1>Chapter I · On the Great Alkali Plain<\/h1>/);
  assert.match(scarletSecondPart, /&amp;chapter=7">← Chapter VII · Light in the Darkness/);
  assert.match(scarletSecondPart, /&amp;chapter=9">Chapter II · The Flower of Utah →/);
  const scarletEnd = await (await get(scarlet + "&chapter=14")).text();
  assert.match(scarletEnd, /<h1>Chapter VII · The Conclusion<\/h1>/);
  assert.match(scarletEnd, /nummos contemplor in arca/);
  assert.doesNotMatch(scarletEnd, /&amp;chapter=15|Chapter recap/);
  const signContents = await (await get(signOfFour)).text();
  assert.match(signContents, /<h1>The Sign of the Four<\/h1>/);
  assert.doesNotMatch(signContents, /Coming soon/);
  assert.equal([...signContents.matchAll(/&amp;chapter=\d+/g)].length, 12);
  assert.equal((await get("/english/assets/sherlock-holmes/thames.webp")).status, 200);
  const signOpening = await (await get(signOfFour + "&chapter=1")).text();
  assert.match(signOpening, /<h1>Chapter I · The Science of Deduction<\/h1>/);
  assert.match(signOpening, /data-note-term[^>]*>hypodermic syringe<\/button>/);
  assert.match(signOpening, /<strong>шприц для подкожных инъекций<\/strong>/);
  const signEnd = await (await get(signOfFour + "&chapter=12")).text();
  assert.match(signEnd, /<h1>Chapter XII · The Strange Story of Jonathan Small<\/h1>/);
  assert.match(signEnd, /&amp;chapter=11">← Chapter XI · The Great Agra Treasure/);
  assert.match(signEnd, /cocaine-bottle/);
  assert.doesNotMatch(signEnd, /&amp;chapter=13|Chapter recap/);
  assert.doesNotMatch(advanced, /The Screaming Staircase/);
  const moonContents = await (await get(killingMoon)).text();
  assert.match(moonContents, /<h1>Killing Moon<\/h1>/);
  assert.match(moonContents, /<strong>Chapter 5 · Scorpion tail<\/strong>/);
  assert.equal([...moonContents.matchAll(/&amp;chapter=\d+/g)].length, 55);
  assert.doesNotMatch(moonContents, /class="resource chapter-draft"/);
  assert.equal(await (await get(killingMoon + "&chapter=55")).text(), moonContents);
  assert.equal((await get(killingMoonCover)).status, 200);
  const prologue = await (await get(killingMoon + "&chapter=0")).text();
  assert.match(prologue, /<h1>Prologue<\/h1>/);
  assert.match(prologue, /<details><summary>Translation<\/summary>/);
  assert.match(prologue, /<div class="reader-translation" lang="ru">[\s\S]*?<strong>налитым кровью<\/strong>/);
  assert.match(prologue, /id="word-popover"/);
  assert.match(prologue, /&amp;chapter=1">Chapter 1 →/);
  assert.doesNotMatch(prologue, /Chapter recap/);
  const chapter7 = await (await get(killingMoon + "&chapter=7")).text();
  assert.match(chapter7, /<h1>Chapter 7<\/h1>/);
  assert.match(chapter7, /&amp;chapter=6">← Chapter 6 · Life on Mars/);
  assert.match(chapter7, /&amp;chapter=8">Chapter 8 · Tetris →/);
  const chapter8 = await (await get(killingMoon + "&chapter=8")).text();
  assert.match(chapter8, /<a class="book-term" id="term-part-9-1"[^>]*>Forensic Medical Institute<sup/);
  assert.match(chapter8, /data-note-term[^>]*>Forensic Medical Institute<\/button>/);
  assert.match(chapter8, /<strong>Института судебной медицины<\/strong>/);
  const chapter17 = await (await get(killingMoon + "&chapter=17")).text();
  assert.match(chapter17, /data-note-term[^>]*>to come up with<\/button>/);
  assert.match(chapter17, /data-note-term[^>]*>circumstantial evidence<\/button>/);
  const chapter14 = await (await get(killingMoon + "&chapter=14")).text();
  assert.match(chapter14, /<h1>Chapter 14 · Snuff bullet<\/h1>/);
  assert.match(chapter14, /&amp;chapter=13">← Chapter 13 · The Aune group/);
  assert.match(chapter14, /<summary>Useful expression<\/summary>/);
  assert.match(chapter14, /&amp;chapter=15">Chapter 15 →/);
  assert.doesNotMatch(chapter14, /Chapter recap/);
  const chapter15 = await (await get(killingMoon + "&chapter=15")).text();
  assert.match(chapter15, /<h1>Chapter 15<\/h1>/);
  assert.match(chapter15, /<strong>это время оплачивается<\/strong>/);
  assert.match(chapter15, /<summary>Useful expression<\/summary>/);
  const chapter24 = await (await get(killingMoon + "&chapter=24")).text();
  assert.match(chapter24, /<h1>Chapter 24 · Cannibal<\/h1>/);
  assert.match(chapter24, /&amp;chapter=23">← Chapter 23 · The yellow log/);
  assert.match(chapter24, /&amp;chapter=25">Chapter 25 · Cocaine blues →/);
  const chapter25 = await (await get(killingMoon + "&chapter=25")).text();
  assert.match(chapter25, /<h1>Chapter 25 · Cocaine blues<\/h1>/);
  assert.match(chapter25, /<summary>Useful expression<\/summary>/);
  assert.match(chapter25, /<details><summary>Translation<\/summary>/);
  const chapter54 = await (await get(killingMoon + "&chapter=54")).text();
  assert.match(chapter54, /<h1>Chapter 54<\/h1>/);
  assert.match(chapter54, /&amp;chapter=53">← Chapter 53 · Fool/);
  assert.match(chapter54, /id="word-popover"/);
  assert.doesNotMatch(chapter54, /&amp;chapter=55|Chapter recap/);
  const contents = await (await get(englishBook)).text();
  assert.match(contents, /<h1>The Screaming Staircase<\/h1>/);
  assert.equal([...contents.matchAll(/<strong>Chapter \d+<\/strong>/g)].length, 26);
  assert.equal([...contents.matchAll(/&amp;chapter=\d+/g)].length, 26);
  assert.equal([...contents.matchAll(/class="chapter-thumbnail"/g)].length, 26);
  assert.equal(await (await get(englishBook + "&chapter=27")).text(), contents);
  const cover = await get(coverPath);
  assert.equal(cover.status, 200);
  assert.equal(cover.headers.get("Cache-Control"), "private, no-store");
  for (let n = 1; n <= 26; n++) {
    const chapterPage = await get(englishBook + "&chapter=" + n);
    const chapter = await chapterPage.text();
    assert.ok(chapter.includes(`<h1>Chapter ${n}</h1>`), n);
    assert.match(chapter, /<details><summary>Translation<\/summary>/);
    assert.doesNotMatch(chapter, /Chapter recap/);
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
    if (n === 2) {
      assert.match(chapter, /data-note-term[^>]*>iron filings<\/button>/);
      assert.match(chapter, /<strong>железные опилки<\/strong>/);
    }
    if (n === 12) {
      const firstPart = chapter.split('id="part-2"')[0];
      assert.match(firstPart, /data-note-term[^>]*>clutter<\/button>/);
      assert.match(firstPart, /data-note-term[^>]*>to dawn<\/button>/);
      assert.doesNotMatch(firstPart, /data-note-term[^>]*>(?:warm|scent|good|tea|flow through|dawn bright and clear)<\/button>/);
      assert.match(firstPart, /<strong>занялся<\/strong>/);
      assert.match(firstPart, /<strong>капля<\/strong> варенья/);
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

test("Killing Moon contains a continuous B2+ analysis from the prologue through chapter 54", () => {
  const source = new URL("../content/english-books/killing-moon/", import.meta.url);
  const book = JSON.parse(readFileSync(new URL("book.json", source), "utf8"));
  const readings = JSON.parse(readFileSync(new URL("readings.json", source), "utf8"));
  assert.equal(book.level, "C1");
  assert.equal(book.vocabulary_min_level, "B2");
  assert.deepEqual(readings.map(chapter => chapter.number), Array.from({length: 55}, (_, n) => n));
  assert.deepEqual(book.chapters.filter(chapter => chapter.status === "published").map(chapter => chapter.number),
    readings.map(chapter => chapter.number));
  assert.match(readings[0].blocks[0].en, /OSLO/);
  assert.match(readings[7].blocks.at(-1).en, /worm egg in his mind\.$/);
  assert.match(readings[14].blocks.at(-1).en, /he finally fell asleep\.$/);
  assert.match(readings[15].blocks[0].en, /^TRULS LOOKED AT HIS WATCH\./);
  assert.match(readings[24].blocks.at(-1).en, /block out what that made her\.$/);
  assert.match(readings[25].blocks[0].en, /^THE AUNE GROUP HAD GATHERED/);
  assert.ok(readings[28].blocks.some(block => block.en.includes("smiled that enigmatic smile")));
  assert.match(readings[54].blocks.at(-1).en, /had always been afraid of priests\.$/);
  for (const {number, blocks} of readings) {
    for (const {en, ru, notes} of blocks) {
      assert.ok(en.trim());
      if (number >= 25) assert.ok(en.split(/\s+/).length <= 165, number);
      assert.match(ru, /[А-Яа-яЁё]/);
      if (number >= 8) assert.equal([...ru.matchAll(/\*\*[^*\n]+\*\*/g)].length, notes.length);
      let end = 0;
      for (const {term, surface, level, kind} of notes) {
        const at = en.indexOf(surface);
        assert.ok(at >= end && surface.length > 0, term);
        assert.match(level, /^(B2\+?|C[12])$/);
        if (kind === "word") assert.match(term, /^(?:to )?[a-z]+(?:[-'][a-z]+)*$/);
        end = at + surface.length;
      }
    }
  }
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
          assert.match(note.term, /^(?:to )?[a-z]+(?:[-'][a-z]+)*$/);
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

for (const [id, chapterCount, volumeStarts] of [
  ["a-study-in-scarlet", 14, [1, 8]],
  ["the-sign-of-the-four", 12, [1]],
  ["the-hound-of-the-baskervilles", 15, [1]],
  ["the-valley-of-fear", 15, [1, 8]],
]) test(`${id} has a complete set of chapters with paired passages and matching vocabulary anchors`, () => {
  const source = new URL(`../content/english-books/${id}/`, import.meta.url);
  const book = JSON.parse(readFileSync(new URL("book.json", source), "utf8"));
  const readings = JSON.parse(readFileSync(new URL("readings.json", source), "utf8"));

  assert.equal(book.level, "C2");
  assert.equal(book.vocabulary_min_level, "B2");
  assert.deepEqual(book.parts.map(part => part.first), volumeStarts);
  assert.deepEqual(readings.map(chapter => chapter.number), Array.from({length: chapterCount}, (_, n) => n + 1));
  assert.deepEqual(book.chapters.map(({number, displayNumber, title, status}) => ({number, displayNumber, title, status})),
    readings.map(({number, displayNumber, title}) => ({number, displayNumber, title, status: "published"})));
  for (const chapter of readings) assertPairedPassages(chapter.blocks);
});

test("The five Sherlock Holmes collections contain all 56 stories with matched original and translation", () => {
  const catalog = JSON.parse(readFileSync(new URL("../content/english-books/sherlock-holmes/catalog.json", import.meta.url), "utf8"));
  const collected = new Map();
  for (const collection of catalog.collections) {
    const source = new URL(`../content/english-books/${collection.id}/readings.json`, import.meta.url);
    const entries = JSON.parse(readFileSync(source, "utf8"));
    assert.deepEqual(Object.keys(entries), collection.works.map(work => work.id));
    for (const [id, blocks] of Object.entries(entries)) {
      assert.ok(!collected.has(id), id);
      assertPairedPassages(blocks);
      collected.set(id, blocks);
    }
  }
  assert.equal(collected.size, 56);
  const readings = Object.fromEntries(collected);
  const scandal = readings["a-scandal-in-bohemia"];
  assert.match(scandal[0].en, /^I\nTo Sherlock Holmes/);
  assert.match(scandal.at(-1).en, /honourable title of the woman\.$/);
  assert.match(scandal.at(-1).ru, /та самая женщина/);
  const twistedLip = readings["the-man-with-the-twisted-lip"].map(block => block.en).join(" ");
  assert.match(twistedLip, /This is my friend, Dr\. Watson\. He has been of most vital use/);
});

function assertPairedPassages(blocks) {
  assert.ok(blocks.length > 0);
  for (const {en, ru, notes, extras} of blocks) {
    assert.match(en, /[a-z]/i);
    assert.match(ru, /[а-яё]/i);
    assert.equal([...ru.matchAll(/\*\*[^*\n]+\*\*/g)].length, notes.length);
    const terms = new Set();
    let end = 0;
    for (const {term, surface, level, kind} of notes) {
      const at = en.indexOf(surface);
      assert.ok(at >= end && surface.length > 0, term);
      assert.match(level, /^(B2\+?|C[12])$/);
      assert.ok(!terms.has(term), term);
      terms.add(term);
      if (kind === "word") assert.match(term, /^(?:to )?\p{Script=Latin}+(?:[-'’]\p{Script=Latin}+)*$/iu);
      else assert.equal(kind, "fixed");
      end = at + surface.length;
    }
    assert.ok(extras.every(extra => ["Useful expression", "Grammar note", "Usage note"].includes(extra.title)));
  }
}
