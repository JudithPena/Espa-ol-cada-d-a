/* ================================================================ утилиты */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = n => String(n).padStart(2, "0");
const dayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNum = (s = dayStr()) => Math.round(Date.parse(s + "T12:00:00Z") / 864e5);
// dayNum считает от полудня и округляет вверх (день D даёт D + 1), поэтому обратно — n − 1: numDay(dayNum(s)) === s.
const numDay = n => new Date((n - 1) * 864e5).toISOString().slice(0, 10);
const plural = (n, one, few, many) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? few : many; };
const words = n => `${n} ${plural(n, "слово", "слова", "слов")}`;

/* ================================================================ прогресс (в браузере ученика) */
const siteAccount = typeof document !== "undefined" ? document.documentElement?.dataset?.siteAccount : "";
const KEY = siteAccount ? `espanol-cada-dia.v1.${siteAccount}` : "espanol-cada-dia.v1";
// done — пройденные уроки (любой версии: открывают следующий урок, звёзды); ver — пройденная версия содержания
// урока (запись без неё — версия 1); skills — повторение конструкций; ctl — попытки итогов A0 и A1.
// words — слова, встреченные в пройденных уроках. xp, days, streak и goal остались от прежних опыта и серии дней (убраны
// с сайта 22.12.2026): страница их не меняет и не показывает, но хранит, чтобы не портить старые записи и копии на сервере.
// resetAt — время последнего сброса (мс): запись, сброшенная позже, при синхронизации побеждает целиком.
// reports — ответы ввода, которые ученик считает верными («Мой ответ тоже верный?»), не больше 50.
const fresh = () => ({ schema: 3, resetAt: 0, done: {}, ver: {}, skills: {}, ctl: {}, grammar: {}, grammarRead: {}, xp: 0, days: {}, streak: { n: 0, best: 0, last: "" }, words: {}, reports: [], goal: 30, openAll: false, sound: true });
// Запись прогресса в хранилище и на сервере — схема 3. В памяти страница держит обычные объекты; pack/unpack работают
// только на границе (браузер, сервер). Уроки, слова и грамматика — строками в поле z (packZ, unpackZ ниже); чего в курсе
// нет или что в строку не ложится, остаётся в прежних полях в виде схемы 2: записи массивами, дни — рядом чисел опыта.
// Запись без schema — прежний формат (объекты), читается как есть. Поле, которого нет в массиве, хранится объектом.
const dn = s => s ? dayNum(s) : 0, nd = n => n ? numDay(n) : "";
const fits = (o, keys) => o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every(k => keys.includes(k));
// Хеши последних заданий навыка (seen: число до 2^32 в base36) — одной строкой, по 6 знаков Z64 на хеш: навыков сотни,
// и кавычки с запятыми занимали треть. Прежняя страница видит такую строку одним незнакомым хешем и возвращает её как есть,
// поэтому рядом со строкой могут стоять отдельные хеши. Что на хеш не похоже (старые ключи заданий), не склеивается.
const packSeen = list => list.length > 1 && list.every(h => /^[1-9a-z][0-9a-z]{0,6}$/.test(h) && parseInt(h, 36) < 2 ** 32)
  ? [list.map(h => { let n = parseInt(h, 36), out = ""; for (let i = 0; i < 6; i++) { out += Z64[n % 64]; n = Math.floor(n / 64); } return out; }).join("")] : list;
const unpackSeen = list => list.flatMap(h => typeof h === "string" && /^([\w-]{6}){2,}$/.test(h)
  ? h.match(/.{6}/g).map(x => [...x].reduceRight((n, c) => n * 64 + Z64.indexOf(c), 0).toString(36)) : [h]);
const packs = {
  done: [["stars", "acc", "at", "joined", "placement"], o => [o.stars || 0, o.acc || 0, dn(o.at), ...(o.placement ? [2] : o.joined ? [1] : [])],
         a => ({ stars: a[0], acc: a[1], at: nd(a[2]), ...(a[3] === 2 ? { placement: true } : a[3] ? { joined: true } : {}) })],
  ver: [["v", "stars", "acc", "at", "noaudio"], o => [o.v || 0, o.stars || 0, o.acc || 0, dn(o.at), ...(o.noaudio ? [o.noaudio] : [])],
        a => ({ v: a[0], stars: a[1], acc: a[2], at: nd(a[3]), ...(a[4] ? { noaudio: a[4] } : {}) })],
  words: [["s", "due", "t"], o => [o.s || 0, o.due || 0, ...(o.t ? [o.t] : [])], a => ({ s: a[0], due: a[1], ...(a[2] ? { t: a[2] } : {}) })],
  skills: [["s", "due", "ok", "err", "n", "last", "seen"], o => [o.s || 0, o.due || 0, o.ok || 0, o.err || 0, o.n || 0, dn(o.last), ...packSeen(o.seen || [])],
           a => ({ s: a[0], due: a[1], ok: a[2], err: a[3], n: a[4], ...(a[5] ? { last: nd(a[5]) } : {}), seen: unpackSeen(a.slice(6)) })],
};
// Версия урока, у которой звёзды, точность и дата те же, что у прохождения (обычный случай), — одним числом v.
const sameRun = (o, d) => d && fits(o, ["v", "stars", "acc", "at"]) && o.stars === d.stars && o.acc === d.acc && o.at === d.at && Number.isInteger(o.v);
function pack2(p) {
  const out = { ...p };
  for (const [field, [keys, to]] of Object.entries(packs))
    out[field] = Object.fromEntries(Object.entries(p[field] || {}).map(([k, o]) => [k,
      field === "ver" && sameRun(o, (p.done || {})[k]) ? o.v : fits(o, keys) && (field !== "done" || o.joined === undefined || o.joined === true) ? to(o) : o]));
  const days = Object.keys(p.days || {}).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).map(dayNum).sort((x, y) => x - y);
  if (days.length && days.length === Object.keys(p.days).length && days[days.length - 1] - days[0] < 4000)
    out.days = [days[0], ...Array.from({ length: days[days.length - 1] - days[0] + 1 }, (_, k) => p.days[numDay(days[0] + k)] || 0)];
  return out;
}
function unpack2(r) {
  const out = { ...r };
  for (const [field, [, , from]] of Object.entries(packs))
    out[field] = Object.fromEntries(Object.entries(r[field] || {}).map(([k, a]) => [k, Array.isArray(a) ? from(a)
      : field === "ver" && typeof a === "number" ? { v: a, stars: out.done[k]?.stars, acc: out.done[k]?.acc, at: out.done[k]?.at } : a]));
  if (Array.isArray(r.days)) out.days = Object.fromEntries(r.days.slice(1).map((x, k) => [numDay(r.days[0] + k), x]).filter(([, x]) => x));
  return out;
}
// Поле z: строка на раздел, записи по порядку времени. Запись — ключ (хеш из 6 знаков: слова и уроки берём из самого
// курса, поэтому их текст не храним) и числа переменной длины; время и срок — разницей с предыдущей записью.
// Все уроки и слова A0–B1 и вся грамматика — около 70 КБ вместо 250. Хеш, которого в курсе нет (запись новее страницы),
// живёт в памяти ключом «#хеш» и уходит обратно без изменений.
const Z64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function zHash(key) {
  let a = 2166136261, b = 5381;
  for (let i = 0; i < key.length; i++) { const c = key.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) + c | 0; }
  a ^= a >>> 15; b ^= b >>> 13;
  let out = "";
  for (let i = 0; i < 3; i++) out += Z64[a >>> i * 6 & 63] + Z64[b >>> i * 6 & 63];
  return out;
}
let zMaps = null;   // хеш → id урока и хеш → слово; два ключа с одним хешем: второй хранится текстом
function zKeys(kind) {
  if (!zMaps) {
    zMaps = { lesson: new Map(), word: new Map() };
    const add = (map, key) => { const h = zHash(key); if (!map.has(h)) map.set(h, key); };
    for (const L of COURSE.lessons || []) { add(zMaps.lesson, L.id); for (const w of L.words || []) add(zMaps.word, w.es); }
  }
  return zMaps[kind];
}
const zInt = n => { let v = n < 0 ? -n * 2 - 1 : n * 2, out = ""; do { const d = v % 32; v = Math.floor(v / 32); out += Z64[d + (v ? 32 : 0)]; } while (v); return out; };
// Разделы: какие ключи, сколько чисел в записи, какие из них — разницей с предыдущей; первое число — время (по нему порядок).
const zTables = {
  // v у прохождения — версия урока с тем же результатом (обычный случай), отдельной записи в ver тогда нет.
  done: { keys: "lesson", delta: [1, 0, 0], fields: [...packs.done[0], "v"],
    to: o => [dn(o.at), (o.stars || 0) + 4 * (o.placement ? 2 : o.joined ? 1 : 0) + 16 * (o.v || 0), o.acc || 0],
    from: ([at, x, acc]) => ({ ...packs.done[2]([x % 4, acc, at, (x >> 2) % 4]), v: x >> 4 }), ok: o => (o.stars || 0) < 4 && (o.joined === undefined || o.joined === true) },
  ver: { keys: "lesson", delta: [1, 0, 0, 0], fields: packs.ver[0],
    to: o => [dn(o.at), (o.stars || 0) + 4 * (o.v || 0), o.acc || 0, o.noaudio || 0],
    from: ([at, x, acc, noaudio]) => packs.ver[2]([x >> 2, x % 4, acc, at, noaudio]), ok: o => (o.stars || 0) < 4 },
  words: { keys: "word", delta: [1, 1, 0], fields: packs.words[0],
    to: o => [o.t || 0, o.due || 0, o.s || 0], from: ([t, due, s]) => packs.words[2]([s, due, t]), ok: () => true },
};
function packTable(records, T) {
  const map = zKeys(T.keys), rows = [], rest = {};
  for (const [key, o] of Object.entries(records || {})) {
    const h = /^#[\w-]{6}$/.test(key) ? key.slice(1) : zHash(key), known = key === "#" + h || map.get(h) === key;
    const row = known && fits(o, T.fields) && T.ok(o) ? T.to(o) : null;
    if (row && row.every(n => Number.isInteger(n) && n >= 0 && n < 2 ** 40)) rows.push([h, row]); else rest[key] = o;
  }
  rows.sort((x, y) => x[1][0] - y[1][0] || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
  let prev = T.delta.map(() => 0), text = "";
  for (const [h, row] of rows) { text += h + row.map((n, k) => zInt(T.delta[k] ? n - prev[k] : n)).join(""); prev = row; }
  return [text, rest];
}
function unpackTable(text, T) {
  const map = zKeys(T.keys), out = {};
  let at = 0, prev = T.delta.map(() => 0);
  const int = () => { let v = 0, m = 1, d; do { d = Z64.indexOf(text[at++]); if (d < 0) throw new Error("progress"); v += d % 32 * m; m *= 32; } while (d > 31); return v % 2 ? -(v + 1) / 2 : v / 2; };
  while (at < text.length) {
    const h = text.slice(at, at += 6);
    prev = T.delta.map((d, k) => int() + (d ? prev[k] : 0));
    out[map.get(h) || "#" + h] = T.from(prev);
  }
  return out;
}
// Грамматика: ключи «юнит/задание» собраны по юнитам, внутри — «задание верно всего …» и список прочитанных экранов.
function packUnits(records, to) {
  const units = {}, rest = {};
  for (const [key, o] of Object.entries(records || {})) {
    const cut = key.indexOf("/"), unit = key.slice(0, cut), id = key.slice(cut + 1), row = cut > 0 && id && !/\s/.test(id) ? to(o) : null;
    if (row) (units[unit] = units[unit] || []).push([id, ...row].join(" ")); else rest[key] = o;
  }
  return [Object.fromEntries(Object.entries(units).map(([u, list]) => [u, list.join(" ")])), rest];
}
function unpackUnits(units, size, from) {
  const out = {};
  for (const [unit, text] of Object.entries(units || {})) {
    const parts = text.split(" ");
    for (let i = 0; i < parts.length; i += size) out[`${unit}/${parts[i]}`] = from(parts.slice(i + 1, i + size).map(Number));
  }
  return out;
}
const scoreRow = o => fits(o, ["correct", "total"]) && Number.isInteger(o.correct) && Number.isInteger(o.total) ? [o.correct, o.total] : null;
function pack(p) {
  const { z: _, ...left } = p, z = {}, ver = { ...p.ver }, done = { ...p.done };
  for (const [id, d] of Object.entries(done)) if (ver[id] && sameRun(ver[id], d)) { done[id] = { ...d, v: ver[id].v }; delete ver[id]; }
  [z.done, left.done] = packTable(done, zTables.done);
  for (const id of Object.keys(left.done)) { left.done[id] = p.done[id]; if (p.ver?.[id]) ver[id] = p.ver[id]; }
  [z.ver, left.ver] = packTable(ver, zTables.ver);
  [z.words, left.words] = packTable(p.words, zTables.words);
  [z.grammar, left.grammar] = packUnits(p.grammar, scoreRow);
  [z.read, left.grammarRead] = packUnits(p.grammarRead, o => o === true ? [] : null);
  return { ...pack2(left), schema: 3, z };
}
function unpackZ(z) {
  const out = { done: unpackTable(z.done || "", zTables.done), ver: unpackTable(z.ver || "", zTables.ver), words: unpackTable(z.words || "", zTables.words),
    grammar: unpackUnits(z.grammar, 3, ([correct, total]) => ({ correct, total })), grammarRead: unpackUnits(z.read, 1, () => true) };
  for (const [id, { v, ...d }] of Object.entries(out.done)) { out.done[id] = d; if (v) out.ver[id] = { v, stars: d.stars, acc: d.acc, at: d.at }; }
  return out;
}
function unpack(r) {
  if (!r || typeof r !== "object" || (r.schema || 1) < 2) return r;
  const { z, ...rest } = r, out = unpack2(rest);
  if (!z || typeof z !== "object") return out;
  const old = unpackZ(z);
  // Страница прежней версии (открытая вкладка) поле z не читает, но хранит: её запись — схема 2 — дополняем им.
  if (r.schema < 3) return mergeProgress(out, { ...old, resetAt: r.resetAt });
  for (const [field, records] of Object.entries(old)) out[field] = { ...records, ...(out[field] || {}) };
  return out;
}
let P = fresh();
try { P = Object.assign(fresh(), unpack(JSON.parse(localStorage.getItem(KEY) || "{}"))); } catch (e) { /* без хранилища — прогресс только до перезагрузки */ }
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(pack(P))); } catch (e) {} };
const save = () => { saveLocal(); markDirty(); };

/* ================================================================ вход через Telegram и копия прогресса на сервере */
// Без входа прогресс живёт только в браузере. После входа его копия лежит у бота на Cloudflare (ключ — номер
// в Telegram), поэтому очистка данных браузера и другое устройство ничего не стирают. На сервер отправляем редко
// (раз в 5 минут и при закрытии страницы): у бесплатного хранилища дневной лимит записей, общий с ботом.
const TOKEN_KEY = "espanol-cada-dia.token", NAME_KEY = "espanol-cada-dia.name";
const API = COURSE.api || "", MAIN_HOST = "espanolcadadia.pages.dev", SYNC_EVERY = 5 * 60e3;
const store = { get: k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
  set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
let token = siteAccount || store.get(TOKEN_KEY);
// Owner access is granted only by the server for a verified Telegram session, not by browser progress.
let ownerAccess = false;
const sync = { dirty: false, timer: 0, last: 0, sent: "", busy: false, done: !token, promise: null };

// Объединение двух копий: только «объединить» и «взять большее», поэтому повторная синхронизация ничего не раздувает.
// Сброс прогресса — исключение: если копии сброшены в разное время, побеждает целиком та, что сброшена позже, —
// иначе старая копия сервера или другого устройства вернула бы сброшенное. У слова побеждает последний ответ (t),
// а не бо́льшая ступень: ошибка в повторении не «вспоминается» из старой копии.
function mergeProgress(a, b) {
  b = b || {};
  const ra = a.resetAt || 0, rb = b.resetAt || 0;
  if (ra !== rb) return ra > rb ? { ...a } : { ...b };
  const pristine = !Object.keys(a.done || {}).length && !(a.xp > 0) && !Object.keys(a.words || {}).length;
  const out = pristine ? { ...a, ...b } : { ...b, ...a };   // настройки: в пустом браузере берём сохранённые
  out.done = { ...(b.done || {}) };
  for (const [id, d] of Object.entries(a.done || {})) if (!out.done[id] || (d.stars || 0) >= (out.done[id].stars || 0)) out.done[id] = d;
  out.words = { ...(b.words || {}) };
  for (const [w, s] of Object.entries(a.words || {})) {
    const o = out.words[w];
    const ta = s.t || 0, tb = o ? o.t || 0 : 0;
    if (!o || ta > tb || (ta === tb && ((s.s || 0) > (o.s || 0) || ((s.s || 0) === (o.s || 0) && (s.due || 0) >= (o.due || 0))))) out.words[w] = s;
  }
  out.grammar = { ...(b.grammar || {}) };
  out.grammarRead = { ...(b.grammarRead || {}), ...(a.grammarRead || {}) };
  for (const [id, result] of Object.entries(a.grammar || {})) {
    if (!out.grammar[id] || result.correct >= out.grammar[id].correct) out.grammar[id] = result;
  }
  out.days = { ...(b.days || {}) };
  for (const [d, v] of Object.entries(a.days || {})) out.days[d] = Math.max(v, out.days[d] || 0);
  // Опыт: занятия на двух устройствах в разные дни складываются (по дням), а не берётся бо́льший из двух итогов.
  out.xp = Math.max(a.xp || 0, b.xp || 0, Object.values(out.days).reduce((x, y) => x + (+y || 0), 0));
  const rep = [...(b.reports || []), ...(a.reports || [])];
  out.reports = rep.filter((r, k) => rep.findIndex(x => x.k === r.k && x.a === r.a) === k).slice(-50);
  out.resetAt = ra; out.schema = 3;
  // Версии уроков, навыки и попытки итогов: из двух записей берём «бо́льшую», поэтому повтор ничего не меняет.
  const better = (x, y, cmp) => { const o = { ...(y || {}) }; for (const [k, v] of Object.entries(x || {})) if (!o[k] || cmp(v, o[k]) >= 0) o[k] = v; return o; };
  out.ver = better(a.ver, b.ver, (x, y) => (x.v || 0) - (y.v || 0) || Number(!!y.noaudio) - Number(!!x.noaudio) || (x.acc || 0) - (y.acc || 0) || (x.stars || 0) - (y.stars || 0) || String(x.at || "").localeCompare(String(y.at || "")));
  out.skills = better(a.skills, b.skills, (x, y) => (x.n || 0) - (y.n || 0) || (x.due || 0) - (y.due || 0));
  out.ctl = better(a.ctl, b.ctl, (x, y) => (x.n || 0) - (y.n || 0) || (x.best || 0) - (y.best || 0));
  const sa = a.streak || {}, sb = b.streak || {}, newer = (sa.last || "") >= (sb.last || "") ? sa : sb;
  out.streak = { n: newer.n || 0, last: newer.last || "", best: Math.max(sa.best || 0, sb.best || 0, newer.n || 0) };
  return out;
}

function logout(msg) { token = ""; ownerAccess = false; store.set(TOKEN_KEY, ""); store.set(NAME_KEY, ""); if (msg) toast(msg); }
async function signOut() {
  if (!siteAccount) { logout("Вы вышли, прогресс остался в этом браузере"); render(); return; }
  try {
    await push(true);
    const response = await fetch("/auth/logout", {method: "POST"});
    if (!response.ok) throw new Error("logout");
    logout();
    location.replace("/");
  } catch (_) { toast("Не удалось выйти. Попробуйте ещё раз."); }
}
function expiredLogin() {
  if (siteAccount) location.reload();
  else logout("Войдите снова: срок входа закончился");
}
// Сброс: новая пустая запись с отметкой времени и сразу на сервер — не через 5 минут, иначе синхронизация вернёт старое.
function resetProgress() {
  const keep = { goal: P.goal, sound: P.sound, autoDlg: P.autoDlg, dlgRate: P.dlgRate };
  P = Object.assign(fresh(), Object.fromEntries(Object.entries(keep).filter(([, v]) => v !== undefined)), { resetAt: Date.now() });
  if (typeof grammarAttempts !== "undefined") { grammarAttempts.clear(); grammarDrafts.clear(); store.set(G_SESSION_KEY, ""); store.set(G_ATTEMPTS_KEY, ""); }
  if (typeof clearLessonDraft === "function") clearLessonDraft();
  save(); push(true);
}
function markDirty() {
  if (!token) return;
  sync.dirty = true;
  if (!sync.timer) sync.timer = setTimeout(() => { sync.timer = 0; push(); }, SYNC_EVERY);
}
async function api(path, init = {}) {
  const headers = { "Content-Type": "application/json" };
  if (!siteAccount) headers.Authorization = "Bearer " + token;
  const r = await fetch(siteAccount ? "/auth/progress" : API + path, { ...init, headers });
  if (r.status === 401) { expiredLogin(); throw new Error("unauthorized"); }
  if (!r.ok) throw new Error("http " + r.status);
  return r.json();
}
// Забрать копию с сервера, объединить с этим браузером, при изменении записать обратно.
function syncNow(render_ = true) {
  if (!token) { sync.done = true; return Promise.resolve(); }
  if (sync.busy && sync.promise) return sync.promise;
  sync.busy = true;
  sync.promise = (async () => {
    try {
      const { progress, owner } = await api("/site/progress");
      ownerAccess = owner === true;
      P = Object.assign(fresh(), mergeProgress(P, unpack(progress)));
      saveLocal();
      const mine = JSON.stringify(pack(P));
      sync.sent = JSON.stringify(progress || null) === mine ? mine : sync.sent;
      sync.busy = false;
      sync.done = true;
      await push(true);
      if (render_ && !S) render();
    } catch (e) { /* нет сети или вход закончился: прогресс останется в браузере */ } finally { sync.busy = false; sync.done = true; }
  })();
  return sync.promise;
}
async function push(force = false, keepalive = false) {
  if (!token || (!force && !sync.dirty)) return;
  const body = JSON.stringify(pack(P));
  if (body === sync.sent) { sync.dirty = false; return; }
  if (keepalive && body.length > 60000) keepalive = false;
  try {
    const headers = { "Content-Type": "application/json" };
    if (!siteAccount) headers.Authorization = "Bearer " + token;
    const r = await fetch(siteAccount ? "/auth/progress" : API + "/site/progress", { method: "PUT", keepalive, body, headers });
    if (r.status === 401) return expiredLogin();
    // На сервере запись сброшена позже, чем эта (сброс на другом устройстве): берём её, а свою не отправляем.
    if (r.status === 409) {
      const { progress } = await r.json();
      P = Object.assign(fresh(), mergeProgress(P, unpack(progress)));
      saveLocal(); sync.sent = JSON.stringify(pack(P)); sync.dirty = false; clearTimeout(sync.timer); sync.timer = 0;
      if (!S) render();
      return;
    }
    if (r.ok) { sync.sent = body; sync.dirty = false; sync.last = Date.now(); clearTimeout(sync.timer); sync.timer = 0; }
  } catch (e) { /* повторим при следующем изменении */ }
}
window.onTelegramAuth = async user => {
  try {
    const r = await fetch(API + "/site/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(user) });
    if (!r.ok) throw new Error("login");
    token = (await r.json()).token; ownerAccess = false; store.set(TOKEN_KEY, token); store.set(NAME_KEY, user.first_name || user.username || "");
    await syncNow(); render(); toast("Вы вошли: прогресс сохраняется");
  } catch (e) { toast("Не удалось войти, попробуйте ещё раз"); }
};
function mountLogin() {
  const box = document.getElementById("tglogin");
  if (!box || !COURSE.bot) return;
  const s = document.createElement("script");
  s.async = true; s.src = "https://telegram.org/js/telegram-widget.js?22";
  s.dataset.telegramLogin = COURSE.bot; s.dataset.size = "large"; s.dataset.radius = "12"; s.dataset.onauth = "onTelegramAuth(user)";
  box.appendChild(s);
}
function accountPanel() {
  if (!API) return "";
  const name = store.get(NAME_KEY);
  if (token) return `<div class="st-login"><span>Прогресс сохраняется в Telegram${name ? `: ${esc(name)}` : ""}</span>${ownerAccess ? '<p class="muted">Режим автора: все существующие уроки и упражнения открыты.</p>' : ""}
    <div class="st-buttons"><button class="btn ghost" data-sync>Сохранить сейчас</button><button class="btn ghost" data-logout>Выйти</button></div></div>`;
  if (location.hostname !== MAIN_HOST) return `<div class="st-login"><span class="muted">Вход через Telegram работает на основном сайте.</span></div>`;
  return `<div class="st-login"><b>Сохраните прогресс</b><span>Войдите через Telegram: прогресс не пропадёт, даже если очистить данные браузера.</span><div id="tglogin"></div></div>`;
}
addEventListener("pagehide", () => { push(false, true); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") push(false, true);
  else if (token && Date.now() - sync.last > 60e3) syncNow();
});
try { navigator.storage?.persist?.(); } catch (e) { /* не страшно */ }
if (token) setTimeout(() => syncNow(), 800);

const LESSONS = COURSE.lessons;

// Все слова курса по написанию: в каком уроке слово впервые появилось.
const WORDS = new Map();
LESSONS.forEach((L, i) => L.words.forEach(w => { if (!WORDS.has(w.es)) WORDS.set(w.es, { ...w, li: i }); }));
const FORMS = COURSE.forms || {};   // форма слова → слово курса: «tengo» → «tener»

const isDone = i => !!P.done[LESSONS[i].id];
// Версия содержания: прохождение старой версии (запись без ver — версия 1) не подтверждает новые цели урока.
// Старые отметки joined сохраняют доступ к урокам, но не подтверждают прохождение конкретной версии.
const verOf = i => { const L = LESSONS[i], d = P.done[L.id]; return P.ver?.[L.id]?.v || (d && !d.joined && !d.placement ? 1 : 0); };
const isCurrent = i => isDone(i) && verOf(i) >= (LESSONS[i].version || 1);
const isOutdated = i => isDone(i) && !P.done[LESSONS[i].id].joined && !P.done[LESSONS[i].id].placement && !isCurrent(i);
// Темы, которые ещё прорабатываются, на основном сайте закрыты для всех (site_open_units в course.yaml).
const unitClosed = i => !ownerAccess && !COURSE.preview && Array.isArray(COURSE.openUnits) && !COURSE.openUnits.includes(LESSONS[i]?.unit);
// Уровни после A1 открыты независимо: первый урок уровня доступен и тому, кто пришёл с готовым A1 (внутри уровня — по порядку).
const levelStart = i => i > 0 && levelOf(i) !== levelOf(i - 1) && !["A0", "A1"].includes(levelOf(i));
function passedSupplement(i) {
  if (!LESSONS[i].supplemental) return false;
  for (let j = i + 1; j < LESSONS.length && levelOf(j) === levelOf(i); j++) {
    if (!LESSONS[j].supplemental && isDone(j)) return true;
  }
  return false;
}
const isOpen = i => !unitClosed(i) && (ownerAccess || COURSE.preview || i === 0 || isDone(i - 1) || isDone(i) || levelStart(i) || passedSupplement(i));
const courseLevelKey = KEY + ".courseLevel";
const lastLevel = () => LEVELS.includes(store.get(courseLevelKey)) ? store.get(courseLevelKey) : null;
const currentIndex = () => { const i = LESSONS.findIndex((_, k) => !isDone(k) && !passedSupplement(k)); return i < 0 ? LESSONS.length - 1 : i; };
const knownPool = upto => [...WORDS.values()].filter(w => w.li <= upto);
const nowMin = () => Math.floor(Date.now() / 6e4);

/* ================================================================ озвучка (голос браузера) */
// Озвучка: готовые записи нейроголосами (папка a/, карта COURSE.audio: текст → файл, реплика диалога — «@N|текст»).
// Голос телефона — только запасной и только если в телефоне есть испанский голос: иначе он читает
// испанский русским голосом, и лучше промолчать.
const AUDIO = COURSE.audio || {};
const HAS_AUDIO = Object.keys(AUDIO).length > 0 || !!COURSE.resources?.recorded || LESSONS.some(lesson => lesson.recordedAudio);
const SPEECH = "speechSynthesis" in window;
const TTS = { ok: HAS_AUDIO || SPEECH, voice: null };
const clean = t => String(t ?? "").replace(/\s+/g, " ").trim();
function pickVoice() {
  if (!SPEECH) return;
  const vs = speechSynthesis.getVoices();
  TTS.voice = vs.find(v => /^es[-_]ES/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
}
if (SPEECH) { pickVoice(); speechSynthesis.addEventListener?.("voiceschanged", pickVoice); }
function grammarRecordingId(text) {
  return typeof gUnit === "function" ? gUnit()?.recordedAudio?.[clean(text)] : null;
}
function audioId(text, voice) {
  const key = clean(text), spoken = voice ? `@${voice}|${key}` : null;
  const recorded = LESSONS[S?.li]?.recordedAudio;
  const grammarRecording = grammarRecordingId(key) || (typeof gUnit === "function" ? gUnit()?.voiceAudio?.[key] : null);
  const referenceRecording = typeof view !== "undefined" && view.tab === "grammar-reference" ? COURSE.grammarReference?.audio?.[key] : null;
  return grammarRecording || referenceRecording || (spoken && (recorded?.[spoken] || AUDIO[spoken])) || recorded?.[key] || AUDIO[key] || null;
}
const canSay = (text, voice) => !!text && (!!audioId(text, voice) || (SPEECH && (TTS.voice || (pickVoice(), TTS.voice))));
// Один плеер на всю страницу: новая запись всегда останавливает прежнюю, две дорожки сразу не звучат.
// clipGen — номер текущей записи: обработчики остановленной записи (onended, onerror) уже ничего не делают.
let player = null, audioQueue = [], clipGen = 0;
function hush() {
  clipGen++;
  if (player) { player.onended = player.onerror = null; try { player.pause(); } catch (e) {} if (player.hasAttribute?.("data-grammar-recording")) { player.removeAttribute("data-grammar-recording"); player.remove(); } }
  if (SPEECH) { try { speechSynthesis.cancel(); } catch (e) {} }
}
function stopSpeech() {
  audioQueue = [];
  dlgReset();
  hush();
  if (typeof stopBookAudio === "function") stopBookAudio();
}
function setRate(rate) {
  player.defaultPlaybackRate = player.playbackRate = rate;   // после src: загрузка сбрасывает скорость
  player.preservesPitch = player.webkitPreservesPitch = true;   // замедление без «низкого» голоса
}
function playNext() {
  const next = audioQueue.shift();
  if (!next) return;
  player = player || new Audio();
  if (next.grammarRecording) {
    player.hidden = true;
    player.dataset.grammarRecording = "ElevenLabs";
    if (!player.isConnected) document.body.append(player);
  }
  player.onended = playNext;
  // Запись не загрузилась: испанский голос телефона, если он есть; иначе задание на слух покажет «Запись не
  // загрузилась» и «Попробовать снова» (ошибка ученика это не ошибка).
  player.onerror = () => {
    player.onerror = null;
    if (next.grammarRecording) toast("Запись ElevenLabs не загрузилась. Попробуй ещё раз.");
    else if (!speakText(next.text, next.slow)) audioTrouble(next.text, "fail");
    playNext();
  };
  player.src = `a/${next.id}.mp3`;
  setRate(next.slow ? 0.7 : 1);
  player.play()?.catch?.(err => {
    if (err?.name === "NotAllowedError") {
      if (next.grammarRecording) toast("Нажми кнопку ещё раз для воспроизведения записи.");
      else audioTrouble(next.text, "blocked");
    }
  });
}
// Звук задания на слух не включился: статус на экране задания (только если это его фраза и ответа ещё нет).
function audioTrouble(text, kind) {
  const st = S?.steps?.[S.at];
  if (!st || !S.state || S.state.result || clean(listenText(st)) !== clean(text)) return;
  if (S.state.audio === kind) return;
  S.state.audio = kind; render();
}
function speakText(text, slow = false) {
  if (!SPEECH || !TTS.voice && (pickVoice(), !TTS.voice)) return false;
  try {
    const u = new SpeechSynthesisUtterance(clean(text));
    u.lang = "es-ES"; u.voice = TTS.voice; u.rate = slow ? 0.6 : 0.9;
    speechSynthesis.speak(u); return true;
  } catch (e) { return false; }
}
// Одна запись с концом и ошибкой: так играют реплики диалога. Нет записи или она не загрузилась —
// испанский голос телефона, если он есть; иначе onfail.
function playClip(text, { voice = null, gender = "f", rate = 1, onend = () => {}, onfail = () => {}, onblock = onfail } = {}) {
  hush(); audioQueue = [];
  const gen = clipGen, live = f => (...a) => { if (gen === clipGen) f(...a); };
  const viaSpeech = () => {
    if (!SPEECH || !TTS.voice && (pickVoice(), !TTS.voice)) return false;
    try {
      const u = new SpeechSynthesisUtterance(clean(text));
      u.lang = "es-ES"; u.voice = TTS.voice; u.rate = 0.9 * rate; u.pitch = gender === "m" ? 0.8 : 1.1;
      u.onend = live(onend); u.onerror = live(onfail);
      speechSynthesis.speak(u); DLG.via = "speech"; return true;
    } catch (e) { return false; }
  };
  const id = audioId(text, voice);
  if (!id) { if (!viaSpeech()) onfail(); return; }
  player = player || new Audio();
  DLG.via = "audio";
  player.onended = live(onend);
  player.onerror = live(() => { if (player) player.onerror = null; if (!viaSpeech()) onfail(); });
  player.src = `a/${id}.mp3`;
  setRate(rate);
  player.play()?.catch?.(live(err => { if (err?.name === "NotAllowedError") onblock(); }));
}
function say(text, { slow = false, queue = false, pitch = 1, voice = null } = {}) {
  if (!text) return;
  if (!queue) stopSpeech();
  const id = audioId(text, voice);
  if (id) {
    audioQueue.push({ id, slow, text, grammarRecording: !!grammarRecordingId(text) });
    if (!queue || !player || player.paused || player.ended) playNext();
    return;
  }
  if (!SPEECH || !TTS.voice && (pickVoice(), !TTS.voice)) return;   // нет записи и нет испанского голоса — молчим
  try {
    const u = new SpeechSynthesisUtterance(clean(text));
    u.lang = "es-ES"; u.voice = TTS.voice;
    u.rate = slow ? 0.6 : 0.9; u.pitch = pitch;
    speechSynthesis.speak(u);
  } catch (e) {}
}
const playBtn = (text, cls = "") => `<button class="play ${cls}" data-say="${esc(text)}" ${grammarRecordingId(text) ? 'title="ElevenLabs · Daniel"' : ""} aria-label="Послушать">▶</button>`;
const slowBtn = text => `<button class="play slow" data-slow data-say="${esc(text)}" aria-label="Медленно — послушать ещё раз">Медленно</button>`;

/* ================================================================ диалог (общий компонент для всех уровней) */
// Блок урока {t: "dialogue", title, hidden, cast: {имя: {v: голос, g: пол}}, lines: [[имя, es, ru, озвучка]]}.
// Реплики — сообщения без аватаров: имя цветом собеседника, ▶ внутри реплики (и вся реплика нажимается).
// Над диалогами экрана — одна общая панель (dlgPanelHTML): «Слушать» / «Пауза» / «Продолжить» / «Повторить», скорость 1× / 0,75×
// (запоминается) и «Перевод» для всех диалогов экрана (у задания на слух сначала «Показать текст»).
// Панель играет выбранный диалог: если на экране их два, выбранный обведён, выбрать — нажать заголовок или реплику.
// У каждого персонажа свой голос (site_audio.CAST), текущая реплика подсвечена. Ушли с экрана — тишина (render).
const DLG = { box: null, i: -1, mode: "idle", solo: false, gap: false, timer: 0, via: "audio" };
const DLG_PAUSE = 650;   // мс между репликами
const dlgRate = () => P.dlgRate === 0.75 ? 0.75 : 1;
// Аватар: иллюстрация персонажа (COURSE.avatars[slug]) или нейтральная иконка человека, пока иллюстрации нет.
const AVATARS = COURSE.avatars || {};
const AVA_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.5" fill="currentColor"/><path d="M3 23c0-5.2 4-8.5 9-8.5s9 3.3 9 8.5z" fill="currentColor"/></svg>`;
const avaHTML = slug => `<span class="ava" aria-hidden="true">${AVATARS[slug] ? `<img src="${AVATARS[slug]}" alt="">` : AVA_ICON}</span>`;
function dialogueHTML(b, sel = false) {
  const names = [...new Set(b.lines.map(l => l[0]))];
  return `<section class="dlg hide-tr${sel ? " sel" : ""}" data-dlg>
    ${b.titled ? `<div class="dlg-head"><span class="dlg-now" aria-live="polite"></span></div>`   // название — в верхней части экрана, выбирать не из чего
      : `<button class="dlg-head" data-dlg-pick aria-pressed="${sel}"><span class="ttl">${b.title || "Диалог"}</span><span class="dlg-now" aria-live="polite"></span></button>`}
    <div ${b.hidden ? "hidden data-hidden-text " : ""}class="dlg-lines">${b.lines.map(([who, es, ru, sp], k) => {
      const c = b.cast?.[who] || { v: "", g: "f", a: "" }, n = names.indexOf(who);
      return `<div class="msg t${n % 4}${n % 2 ? " r" : ""}" data-say-line="${esc(sp)}" data-voice="${esc(c.v)}" data-g="${c.g}">
        ${avaHTML(c.a)}<span class="who">${esc(who)}</span>
        <div class="bubble" data-line="${k}"><span class="es">${es}</span>${canSay(sp) ? `<button class="lplay" data-line="${k}" aria-label="Послушать реплику">▶</button>` : ""}<small>${ru}</small>${typeof S !== "undefined" && S?.kind === "lesson" && ru ? '<button class="ac-line" data-ac-line aria-expanded="false">Перевод</button>' : ""}</div>
      </div>`;
    }).join("")}</div>
  </section>`;
}
function dlgPanelHTML(blocks) {
  const audible = blocks.some(b => b.lines.some(l => canSay(l[3])));
  return `<div class="dlg-panel" data-dlg-panel>
    ${audible ? `<button class="dlg-play" data-dlg-all>▶ Слушать</button>
    <span class="dlg-speed" role="group" aria-label="Скорость">${[[1, "1×"], [0.75, "0,75×"]].map(([r, t]) =>
      `<button data-dlg-rate="${r}" aria-pressed="${dlgRate() === r}">${t}</button>`).join("")}</span>` : ""}
    <button class="dlg-tr" data-dlg-tr aria-pressed="false">${blocks.some(b => b.hidden) ? "Показать текст" : "Перевод"}</button>
    ${blocks.some(b => b.hidden) && S && !S.noAudio ? `<button class="linkbtn" data-noaudio>Нет возможности слушать</button>` : ""}
  </div>`;
}
// Экран объяснения: общая панель — перед первым диалогом, он же выбран.
function theoryHTML(blocks) {
  // «Нет возможности слушать» на экране слухового диалога: текст открыт, задания к нему пойдут «без звука».
  if (S?.noAudio) blocks = blocks.map(b => b.t === "dialogue" && b.hidden ? { ...b, hidden: false } : b);
  const dl = blocks.filter(b => b.t === "dialogue");
  let first = true;
  return `<div class="theory${dl.length > 1 ? " multi" : ""}">${blocks.map(b =>
    b.t === "dialogue" && first ? (first = false, dlgPanelHTML(dl) + dialogueHTML(b, true)) : blockHTML(b)).join("")}</div>`;
}
const dlgMsgs = box => box ? [...box.querySelectorAll(".msg")] : [];
const dlgBoxes = () => [...document.querySelectorAll(".dlg[data-dlg]")];
const dlgSel = () => document.querySelector(".dlg.sel") || dlgBoxes()[0];
const dlgPanel = () => document.querySelector("[data-dlg-panel]");
const REDUCED_MOTION = matchMedia?.("(prefers-reduced-motion: reduce)");
const DLG_BETWEEN = 1200;   // мс между диалогами одного экрана
const DLG_AUTO_DELAY = 700; // мс до автозапуска после открытия слайда
// Кнопка панели: «Слушать» → «Пауза» → «Продолжить»; после конца всех диалогов экрана — «Повторить».
function dlgPaint() {
  const box = DLG.box, whole = !!box && !DLG.solo && DLG.mode !== "idle";
  if (box) {
    const msgs = dlgMsgs(box);
    msgs.forEach((m, k) => m.classList.toggle("on", k === DLG.i));
    const now = box.querySelector(".dlg-now");
    if (now) now.textContent = whole && DLG.i >= 0 ? `${DLG.i + 1} / ${msgs.length}` : "";
  }
  const btn = document.querySelector("[data-dlg-all]");
  if (btn) {
    btn.textContent = whole ? (DLG.mode === "play" ? "❚❚ Пауза" : "▶ Продолжить") : dlgPanel()?.dataset.done ? "↻ Повторить" : "▶ Слушать";
    btn.classList.toggle("on", whole && DLG.mode === "play");
  }
}
function dlgReset() {
  clearTimeout(DLG.timer);
  if (DLG.box) { DLG.i = -1; DLG.mode = "idle"; DLG.solo = false; dlgPaint(); }
  Object.assign(DLG, { box: null, i: -1, mode: "idle", solo: false, gap: false, auto: false });
  dlgPaint();
}
function dlgMark(box) {   // выбранный (и играющий) диалог обведён
  dlgBoxes().forEach(d => {
    d.classList.toggle("sel", d === box);
    d.querySelector("[data-dlg-pick]")?.setAttribute("aria-pressed", d === box);
  });
}
function dlgPick(box) {
  if (!box || box.classList.contains("sel")) return;
  stopSpeech();
  delete dlgPanel()?.dataset.done;
  dlgMark(box); dlgPaint();
}
function dlgScroll(el) {
  el.scrollIntoView?.({ block: "nearest", behavior: REDUCED_MOTION?.matches ? "auto" : "smooth" });
}
function dlgLine(i) {
  const m = dlgMsgs(DLG.box)[i];
  if (!m) return stopSpeech();
  DLG.i = i; DLG.gap = false; dlgPaint();
  if (!DLG.solo && !DLG.box.querySelector("[data-hidden-text][hidden]")) dlgScroll(m);
  const last = i + 1 >= dlgMsgs(DLG.box).length;
  playClip(m.dataset.sayLine, { voice: m.dataset.voice, gender: m.dataset.g, rate: dlgRate(),
    onend: () => {
      if (DLG.solo) return stopSpeech();
      DLG.gap = true;
      DLG.timer = setTimeout(() => { if (DLG.mode === "play") dlgNext(); }, last ? DLG_BETWEEN : DLG_PAUSE);
    },
    onfail: () => { stopSpeech(); toast("Озвучка не загрузилась. Проверьте интернет и попробуйте ещё раз"); },
    // Браузер не разрешил звук без нажатия: молча остаёмся на «Слушать», ограничение не обходим.
    onblock: () => { const auto = DLG.auto; stopSpeech(); if (!auto) toast("Браузер не дал включить звук. Нажмите ещё раз"); } });
}
// Следующая реплика; после последней — следующий диалог экрана; после последнего диалога — «Повторить».
function dlgNext() {
  if (DLG.i + 1 < dlgMsgs(DLG.box).length) return dlgLine(DLG.i + 1);
  const boxes = dlgBoxes(), nextBox = boxes[boxes.indexOf(DLG.box) + 1];
  if (!nextBox) { const panel = dlgPanel(); if (panel) panel.dataset.done = "1"; return stopSpeech(); }
  DLG.i = -1; dlgPaint();   // снять подсветку с прошлого диалога
  DLG.box = nextBox; dlgMark(nextBox);
  if (!nextBox.querySelector("[data-hidden-text][hidden]")) dlgScroll(nextBox.querySelector(".dlg-head") || nextBox);
  dlgLine(0);
}
function dlgStart(box, auto = false) {
  stopSpeech();
  delete dlgPanel()?.dataset.done;
  dlgMark(box);
  Object.assign(DLG, { box, mode: "play", solo: false, auto });
  dlgLine(0);
}
// Кнопка панели.
function dlgMain() {
  if (DLG.box && !DLG.solo && DLG.mode === "play") {   // пауза
    DLG.mode = "pause"; clearTimeout(DLG.timer);
    if (DLG.via === "speech") hush(); else player?.pause();
    return dlgPaint();
  }
  if (DLG.box && !DLG.solo && DLG.mode === "pause") {   // продолжить с того же места
    DLG.mode = "play"; DLG.auto = false;
    if (DLG.gap) return dlgNext();
    if (DLG.via === "speech" || !player) return dlgLine(DLG.i);
    player.play()?.catch?.(() => dlgLine(DLG.i));
    return dlgPaint();
  }
  dlgStart(dlgPanel()?.dataset.done ? dlgBoxes()[0] : dlgSel());   // «Повторить» — с первого диалога
}
function dlgSolo(box, i) {   // одна реплика: общий диалог останавливается
  stopSpeech();
  dlgMark(box);
  Object.assign(DLG, { box, mode: "idle", solo: true });
  dlgLine(i);
}
function dlgSetRate(rate) {
  P.dlgRate = rate; save();
  document.querySelectorAll("[data-dlg-rate]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.dlgRate === rate));
  if (DLG.box && DLG.via === "audio" && player) setRate(rate);
}
// «Перевод» — для всех диалогов экрана; у задания на слух первое нажатие показывает текст.
function dlgTranslate(btn) {
  const boxes = dlgBoxes();
  const hidden = boxes.map(b => b.querySelector("[data-hidden-text]")).filter(h => h && h.hidden);
  if (hidden.length) { hidden.forEach(h => { h.hidden = false; }); btn.textContent = "Перевод"; return; }
  const show = btn.getAttribute("aria-pressed") !== "true";
  btn.setAttribute("aria-pressed", show);
  boxes.forEach(b => b.classList.toggle("hide-tr", !show));
}
// Автозапуск: при первом открытии слайда с диалогами в этом прохождении урока (S.dlgAuto), если не выключен
// в «Прогрессе» (P.autoDlg). Назад на тот же слайд — тишина. Следующий слайд сам не открывается.
let dlgAutoTimer = 0;
function dlgAutoplay() {
  clearTimeout(dlgAutoTimer);
  const st = S?.steps?.[S.at];
  if (!st || st.type !== "theory" || P.autoDlg === false || !dlgBoxes().length) return;
  S.dlgAuto = S.dlgAuto || new Set();   // по самому шагу, а не номеру: повтор вопроса сдвигает номера шагов
  if (S.dlgAuto.has(st)) return;
  S.dlgAuto.add(st);
  const at = S.at, first = dlgBoxes()[0];
  dlgAutoTimer = setTimeout(() => {
    if (S?.at === at && first.isConnected && !DLG.box) dlgStart(first, true);
  }, DLG_AUTO_DELAY);
}
document.addEventListener("visibilitychange", () => { if (document.hidden && DLG.box && !DLG.solo && DLG.mode === "play") dlgMain(); });
addEventListener("pagehide", () => stopSpeech());

