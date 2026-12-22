import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync, writeFileSync, mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const copy = join(mkdtempSync(join(tmpdir(), "r2-")), "audio.mjs");
writeFileSync(copy, readFileSync("functions/_site-audio.js"));
const {siteAudio} = await import(pathToFileURL(copy));
const data = new TextEncoder().encode("0123456789");
const bucket = {
  async head(key) { return key === "a/one.mp3" ? {size: 10, httpEtag: '"e"'} : null; },
  async get(key, {range} = {}) {
    if (key !== "a/one.mp3") return null;
    const m = range && /bytes=(\d*)-(\d*)/.exec(range.get("Range"));
    const offset = !m ? 0 : m[1] ? +m[1] : 10 - m[2], end = m && m[1] && m[2] ? Math.min(+m[2], 9) : 9;
    return {size: 10, httpEtag: '"e"', range: {offset, length: end - offset + 1}, body: data.slice(offset, end + 1)};
  },
};
const ask = (path, headers = {}, method = "GET", env = {SITE_AUDIO: bucket}) => siteAudio(new Request("https://x" + path, {headers, method}), env);

test("whole recording, part of it for Safari, and headers only", async () => {
  const full = await ask("/a/one.mp3");
  assert.equal(full.status, 200); assert.equal(await full.text(), "0123456789");
  assert.equal(full.headers.get("Content-Type"), "audio/mpeg"); assert.equal(full.headers.get("Content-Length"), "10");
  const start = await ask("/a/one.mp3", {Range: "bytes=0-1"});
  assert.equal(start.status, 206); assert.equal(start.headers.get("Content-Range"), "bytes 0-1/10"); assert.equal(await start.text(), "01");
  assert.equal((await ask("/a/one.mp3", {Range: "bytes=4-"})).headers.get("Content-Range"), "bytes 4-9/10");
  assert.equal((await ask("/a/one.mp3", {}, "HEAD")).headers.get("Content-Length"), "10");
});
test("without storage, a recording or a proper path the site itself answers", async () => {
  assert.equal(await ask("/a/one.mp3", {}, "GET", {}), null);
  for (const path of ["/a/missing.mp3", "/index.html", "/a/../x.json", "/a/one.txt"]) assert.equal(await ask(path), null);
  assert.equal(await ask("/a/one.mp3", {}, "GET", {SITE_AUDIO: {get() { throw new Error("down"); }}}), null);
});
