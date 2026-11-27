import assert from "node:assert/strict";
import {test} from "node:test";
import {onRequest} from "../functions/_middleware.js";

const origin = "https://espanolcadadia.pages.dev";
const session = "__Host-ecd-session=test";
const preference = "__Host-ecd-course=english";
const env = {SITE_ACCESS_REQUIRED: "1"};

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
  assert.equal(requests.length, 0);

  owner = false;
  assert.equal((await get("/english/?section=books")).status, 403);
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

  const exited = await select("spanish");
  assert.equal(exited.status, 303);
  assert.equal(exited.headers.get("Location"), "/");
  assert.match(exited.headers.get("Set-Cookie"), /Max-Age=0/);

  progressStatus = 503;
  assert.equal((await get("/english/")).status, 503);
  assert.equal(await (await get("/", `${session}; ${preference}`)).text(), "Spanish site");
  assert.ok(requests.every(([, method]) => method === "GET"));
});
