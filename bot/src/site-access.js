import { handleProgress, readToken, verifyLogin } from "./site.js";

const SITE_ORIGIN = "https://espanolcadadia.pages.dev";
const SESSION = "__Host-ecd-session";
const DEVICE = "__Host-ecd-browser";
const SESSION_TIME = 180 * 24 * 3600;
const DEVICE_TIME = 365 * 24 * 3600;
const USER_ID = /^[1-9]\d{0,15}$/;
const DEVICE_ID = /^[a-f0-9]{32}$/;
const encoder = new TextEncoder();
const json = (data, status = 200) => Response.json(data, {status, headers: {"Cache-Control": "no-store"}});
const owner = (env, id) => Boolean(env.ADMIN_CHAT_ID) && id === String(env.ADMIN_CHAT_ID);

function cookie(request, name) {
  return (request.headers.get("Cookie") || "").split(";").map(value => value.trim())
    .find(value => value.startsWith(name + "="))?.slice(name.length + 1) || "";
}
function setCookie(response, name, value, age) {
  response.headers.append("Set-Cookie", `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`);
}
async function signingKey(env) {
  return crypto.subtle.importKey("raw", encoder.encode(env.TELEGRAM_BOT_TOKEN),
    {name: "HMAC", hash: "SHA-256"}, false, ["sign", "verify"]);
}
const signedText = body => encoder.encode(`site-browser-session-v1:${body}`);
async function sessionToken(env, id, device) {
  const body = `${id}.${device}.${Math.floor(Date.now() / 1000) + SESSION_TIME}`;
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await signingKey(env), signedText(body)));
  return `${body}.${Array.from(signature, byte => byte.toString(16).padStart(2, "0")).join("")}`;
}
async function session(request, env) {
  const [id, device, expires, signature, extra] = cookie(request, SESSION).split(".");
  if (!USER_ID.test(id) || !DEVICE_ID.test(device) || cookie(request, DEVICE) !== device ||
      !/^\d{10}$/.test(expires) || Number(expires) * 1000 <= Date.now() || !/^[a-f0-9]{64}$/.test(signature) || extra !== undefined) return null;
  const bytes = Uint8Array.from(signature.match(/../g), byte => Number.parseInt(byte, 16));
  return await crypto.subtle.verify("HMAC", await signingKey(env), bytes, signedText(`${id}.${device}.${expires}`))
    ? {id, device} : null;
}
async function deviceStore(env, id, operation, device, extra = {}) {
  const response = await env.SITE_ACCESS.get(env.SITE_ACCESS.idFromName(id)).fetch("https://site-access.internal/", {
    method: "POST", body: JSON.stringify({operation, device, ...extra}),
  });
  if (!response.ok) throw new Error("access store unavailable");
  return response.json();
}

export class SiteAccess {
  constructor(ctx) { this.storage = ctx.storage; }

  async fetch(request) {
    const {operation, device, decision} = await request.json();
    const key = `browser:${device}`;
    if (operation === "status") return json({status: (await this.storage.get(key))?.status || "signed-out"});
    const result = await this.storage.transaction(async tx => {
      const record = await tx.get(key);
      if (operation === "migrate") {
        if (record?.status === "denied" || record?.status === "revoked") return {status: record.status};
        await tx.put(key, {status: "approved"});
        return {status: "approved"};
      }
      if (operation === "request") {
        if (record && (record.status !== "pending" || record.notified)) return {status: record.status};
        const now = Date.now();
        if ((await tx.get("next-notice") || 0) > now) return {status: record ? "retry" : "rate-limited"};
        await tx.put("next-notice", now + 30000);
        await tx.put(key, {status: "pending", notified: false});
        return {status: "pending", notify: true};
      }
      if (operation === "notified") {
        if (record?.status === "pending") await tx.put(key, {...record, notified: true});
        return {status: record?.status};
      }
      if (operation === "decision") {
        const next = decision === "r" ? "revoked" : decision === "a" ? "approved" : "denied";
        if ((decision === "r" && record?.status === "approved") ||
            (decision !== "r" && record?.status === "pending")) {
          await tx.put(key, {status: next});
          return {status: next, changed: true};
        }
        return {status: record?.status, changed: false};
      }
      return {};
    });
    return json(result);
  }
}

function validTelegramUser(data) {
  const fields = new Set(["id", "first_name", "last_name", "username", "photo_url", "auth_date", "hash"]);
  const age = Date.now() / 1000 - Number(data?.auth_date);
  return data && USER_ID.test(String(data.id)) && age >= -60 && age <= 300 &&
    Object.entries(data).every(([key, value]) => fields.has(key) &&
      (typeof value === "string" || typeof value === "number") && !/[\r\n]/.test(String(value)));
}

export async function handleAccess(request, env, tg) {
  const route = new URL(request.url).pathname.split("/").at(-1);
  const cutoff = Number(env.SITE_ACCESS_LEGACY_BEFORE);
  if (!(cutoff > 0) || !env.SITE_ACCESS || !env.ADMIN_CHAT_ID) return json({status: "unavailable"}, 503);
  const method = request.method;
  if (method !== "GET" && request.headers.get("Origin") !== SITE_ORIGIN) return json({status: "forbidden"}, 403);
  try {
    if (route === "logout" && method === "POST") {
      const response = json({status: "signed-out"});
      setCookie(response, SESSION, "", 0);
      return response;
    }
    if ((route === "login" || route === "migrate") && method === "POST") {
      const credentials = await request.json();
      const migration = route === "migrate";
      const id = migration ? await readToken(credentials?.token, env.TELEGRAM_BOT_TOKEN, Date.now(), cutoff)
        : validTelegramUser(credentials) && await verifyLogin(credentials, env.TELEGRAM_BOT_TOKEN) && String(credentials.id);
      if (!id) return json({status: "invalid"}, 401);
      const savedDevice = cookie(request, DEVICE);
      const device = DEVICE_ID.test(savedDevice) ? savedDevice : crypto.randomUUID().replaceAll("-", "");
      const record = owner(env, id) ? {status: "approved"} : await deviceStore(env, id, migration ? "migrate" : "request", device);
      if (record.notify) {
        const name = [credentials.first_name, credentials.last_name].filter(Boolean).join(" ").slice(0, 160);
        const username = credentials.username ? ` (@${String(credentials.username).slice(0, 32)})` : "";
        const notice = await tg(env, "sendMessage", {
          chat_id: env.ADMIN_CHAT_ID,
          text: `Запрос доступа к Español cada día\n${name || "Пользователь Telegram"}${username}\nTelegram ID ${id}\nНовый браузер`,
          reply_markup: {inline_keyboard: [[
            {text: "Одобрить", callback_data: `site-access:a:${id}:${device}`},
            {text: "Отказать", callback_data: `site-access:d:${id}:${device}`},
          ]]},
        });
        if (notice?.ok) await deviceStore(env, id, "notified", device);
        else record.status = "retry";
      }
      const response = json({status: record.status, id: record.status === "approved" ? id : undefined});
      setCookie(response, DEVICE, device, DEVICE_TIME);
      setCookie(response, SESSION, await sessionToken(env, id, device), SESSION_TIME);
      return response;
    }
    const current = await session(request, env);
    const status = !current ? "signed-out" : owner(env, current.id) ? "approved" :
      (await deviceStore(env, current.id, "status", current.device)).status;
    if (route === "status" && method === "GET") return json({status, id: status === "approved" ? current.id : undefined});
    if (route === "progress" && (method === "GET" || method === "PUT")) {
      if (status !== "approved") return json({status}, 401);
      return await handleProgress(request, env, current.id);
    }
    return json({status: "not-found"}, 404);
  } catch (error) {
    console.error("site access failed", error?.name);
    return json({status: "unavailable"}, 503);
  }
}

export async function handleAccessDecision(query, env, tg) {
  const [, decision, id, device] = String(query.data || "").split(":");
  const answer = text => tg(env, "answerCallbackQuery", {callback_query_id: query.id, text});
  if (!owner(env, String(query.from?.id)) || query.message?.chat?.type !== "private" ||
      !owner(env, String(query.message.chat.id)) || !["a", "d", "r"].includes(decision) ||
      !USER_ID.test(id) || !DEVICE_ID.test(device)) return answer("Действие недоступно");
  const {status, changed} = await deviceStore(env, id, "decision", device, {decision});
  if (!changed) return answer("По этой заявке уже принято решение");
  const outcome = {approved: "Доступ одобрен", denied: "В доступе отказано", revoked: "Доступ отозван"}[status];
  await answer(outcome);
  const reply_markup = {inline_keyboard: status === "approved" ?
    [[{text: "Отозвать доступ", callback_data: `site-access:r:${id}:${device}`}]] : []};
  return tg(env, "editMessageText", {chat_id: query.message.chat.id, message_id: query.message.message_id,
    text: `${query.message.text || "Запрос доступа к сайту"}\n\n${outcome}`, reply_markup});
}
