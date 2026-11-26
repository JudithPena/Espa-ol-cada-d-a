import assert from "node:assert/strict";
import {createHash, createHmac} from "node:crypto";
import {beforeEach, test} from "node:test";
import {makeToken, handleSite} from "../src/site.js";
import {handleAccess, handleAccessDecision, SiteAccess} from "../src/site-access.js";

const ORIGIN = "https://espanolcadadia.pages.dev";
const TOKEN = "bot-test-token";
let env, telegram;
const now = () => Math.floor(Date.now() / 1000);
function login(id = 42) {
  const fields = {id, first_name: "Ана", username: "ana", auth_date: now()};
  const check = Object.keys(fields).sort().map(key => `${key}=${fields[key]}`).join("\n");
  return {...fields, hash: createHmac("sha256", createHash("sha256").update(TOKEN).digest()).update(check).digest("hex")};
}
const cookies = response => response.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
const tg = async (_, method, payload) => { telegram.push({method, payload}); return {ok: true}; };
const call = (path, {body, cookie, method = body === undefined ? "GET" : "POST", origin = ORIGIN} = {}) =>
  handleAccess(new Request("https://bot.example/site/access/" + path, {
    method, headers: {Origin: origin, Cookie: cookie || ""},
    body: body === undefined ? undefined : JSON.stringify(body),
  }), env, tg);
const status = async (path, opts) => (await (await call(path, opts)).json()).status;
const callback = (action, index = 0) => telegram.filter(entry => entry.method === "sendMessage")[index].payload.reply_markup.inline_keyboard[0][action].callback_data;
const choose = (data, id = 99) => handleAccessDecision({
  id: "callback", data, from: {id}, message: {chat: {id: 99, type: "private"}, message_id: 13, text: "Заявка"},
}, env, tg);

beforeEach(() => {
  const objects = new Map(), progress = new Map();
  telegram = [];
  env = {
    TELEGRAM_BOT_TOKEN: TOKEN, ADMIN_CHAT_ID: "99", SITE_ACCESS_LEGACY_BEFORE: String(now() - 10),
    SITE_ACCESS: {
      idFromName: id => id,
      get(id) {
        if (!objects.has(id)) {
          const data = new Map();
          const storage = {get: async key => data.get(key), put: async (key, value) => data.set(key, value)};
          storage.transaction = fn => fn(storage);
          objects.set(id, new SiteAccess({storage}));
        }
        return {fetch: (url, init) => objects.get(id).fetch(new Request(url, init))};
      },
    },
    SRS: {get: async key => JSON.parse(progress.get(key) || "null"), put: async (key, value) => progress.set(key, value)},
  };
});

test("a new browser needs the owner’s approval, and keeps access after another login", async () => {
  const request = await call("login", {body: login()});
  const cookie = cookies(request);
  assert.equal((await request.json()).status, "pending");
  assert.ok(request.headers.getSetCookie().every(value => /Secure; HttpOnly; SameSite=Lax/.test(value)));
  assert.equal(await status("login", {body: login(), cookie}), "pending");
  assert.equal(telegram.filter(entry => entry.method === "sendMessage").length, 1);
  assert.equal((await call("progress", {cookie})).status, 401);
  const approve = callback(0);
  assert.ok(approve.length <= 64);
  await choose(approve, 42);
  assert.equal(await status("status", {cookie}), "pending");
  await choose(approve);
  assert.equal(await status("status", {cookie}), "approved");
  assert.equal(await status("login", {body: login(), cookie: cookie.split("; ")[0]}), "approved");
  assert.equal(telegram.filter(entry => entry.method === "sendMessage").length, 1);
  const revoke = telegram.find(entry => entry.method === "editMessageText").payload.reply_markup.inline_keyboard[0][0].callback_data;
  await choose(revoke);
  assert.equal(await status("status", {cookie}), "revoked");
  assert.equal((await call("progress", {cookie})).status, 401);
});

test("an existing browser migrates and progress stays per Telegram account after approval of a new browser", async () => {
  const old = await makeToken("42", TOKEN, Date.now() - 60000);
  const migration = await call("migrate", {body: {token: old}});
  const first = cookies(migration);
  assert.equal((await migration.json()).status, "approved");
  assert.equal(telegram.length, 0);
  const progress = {xp: 50, schema: 2};
  assert.equal((await call("progress", {body: progress, cookie: first, method: "PUT"})).status, 200);
  const second = cookies(await call("login", {body: login()}));
  assert.equal(await status("status", {cookie: second}), "pending");
  await choose(callback(0));
  assert.deepEqual((await (await call("progress", {cookie: second})).json()).progress, progress);
});

test("deny, reject forged and new legacy credentials, and let the owner in", async () => {
  const first = cookies(await call("login", {body: login()}));
  await choose(callback(1));
  assert.equal(await status("status", {cookie: first}), "denied");
  assert.equal(await status("login", {body: {...login(), id: 99}}), "invalid");
  assert.equal(await status("login", {body: login(99), origin: "https://elsewhere.example"}), "forbidden");
  const owner = cookies(await call("login", {body: login(99)}));
  assert.equal((await (await call("progress", {cookie: owner})).json()).owner, true);
  const fresh = await makeToken("42", TOKEN);
  assert.equal(await status("migrate", {body: {token: fresh}}), "invalid");
  assert.equal((await handleSite(new Request("https://bot.example/site/login", {
    method: "POST", body: JSON.stringify(login()),
  }), env)).status, 403);
});
