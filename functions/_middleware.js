import { loginPage } from "./_site-login.js";
import { englishPage } from "./_english-preview.js";
import { englishBookAssets } from "./_english-books.js";
import { siteAudio } from "./_site-audio.js";

const BOT_API = "https://espanol-cada-dia-bot.zhurnal.workers.dev";
const SITE_ORIGIN = "https://espanolcadadia.pages.dev";
const endpoints = {login: ["POST"], migrate: ["POST"], status: ["GET"], logout: ["POST"], progress: ["GET", "PUT"]};
const privateHeaders = {"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex"};
const json = (data, status) => Response.json(data, {status, headers: privateHeaders});
const englishPath = "/english/";
const editionCookie = "__Host-ecd-course=english";
const editionCookieOptions = "Path=/; Secure; HttpOnly; SameSite=Lax";

function editionRedirect(location, status, cookie) {
  const headers = {...privateHeaders, Location: location};
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(null, {status, headers});
}

async function selectEdition(request) {
  const form = await request.formData().catch(() => null);
  const edition = form?.get("edition");
  if (edition === "english") return editionRedirect(englishPath, 303, `${editionCookie}; ${editionCookieOptions}; Max-Age=31536000`);
  if (edition === "spanish") return editionRedirect("/", 303, `__Host-ecd-course=; ${editionCookieOptions}; Max-Age=0`);
  return json({status: "invalid-edition"}, 400);
}

async function requestAccess(request, env, route, method = request.method) {
  const headers = new Headers({Accept: "application/json"});
  const cookie = request.headers.get("Cookie");
  if (cookie) headers.set("Cookie", cookie);
  if (method === "POST" || method === "PUT") {
    headers.set("Content-Type", "application/json");
    headers.set("Origin", SITE_ORIGIN);
  }
  const response = await fetch(new URL(`/site/access/${route}`, env.SITE_ACCESS_API || BOT_API), {
    method, headers, body: method === "POST" || method === "PUT" ? request.body : undefined,
    redirect: "manual",
  });
  if (response.status >= 300 && response.status < 400) throw new Error("access server redirected");
  return response;
}

export async function onRequest(context) {
  const {request, env} = context;
  const url = new URL(request.url);
  const {pathname} = url;
  const englishPageRequest = pathname === englishPath || pathname === "/english";
  const assetPath = pathname.replace(/%([a-f\d]{2})/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
  const englishAssetRequest = assetPath.replaceAll("\\", "/").toLowerCase().startsWith(englishBookAssets);
  const english = englishPageRequest || englishAssetRequest;
  if (env.SITE_ACCESS_REQUIRED !== "1") return english ? json({status: "not-found"}, 404) : await siteAudio(request, env) || context.next();
  const home = pathname === "/" || pathname === "/index.html";
  const readPage = request.method === "GET" || request.method === "HEAD";
  const englishPreferred = home && readPage && (request.headers.get("Cookie") || "")
    .split(";").some(cookie => cookie.trim() === editionCookie);
  try {
    if (english && !readPage) {
      if (request.method !== "POST" || !englishPageRequest) return json({status: "method-not-allowed"}, 405);
      if (request.headers.get("Origin") !== url.origin) return json({status: "forbidden"}, 403);
    }
    if (pathname.startsWith("/auth/")) {
      const route = pathname.slice(6);
      if (!Object.hasOwn(endpoints, route) || !endpoints[route].includes(request.method)) return json({status: "not-found"}, 404);
      if (request.method !== "GET" && request.headers.get("Origin") !== url.origin) return json({status: "forbidden"}, 403);
      const response = await requestAccess(request, env, route);
      if (route !== "progress") return response;
      const progress = new Response(response.body, response);
      progress.headers.set("Cache-Control", privateHeaders["Cache-Control"]);
      return progress;
    }
    let access = {status: "signed-out"};
    if (request.headers.get("Cookie")?.includes("__Host-ecd-session=")) {
      const status = await requestAccess(request, env, "status", "GET");
      if (!status.ok) throw new Error("access unavailable");
      access = await status.json();
    }
    if (access.status !== "approved" || !/^[1-9]\d{0,15}$/.test(access.id)) {
      return home && readPage
        ? loginPage(access.status, request.method === "HEAD") : json({status: "sign-in-required"}, 401);
    }
    if (english || englishPreferred) {
      // Reuse the verified owner flag from the progress endpoint without sending progress to the preview.
      const progress = await requestAccess(request, env, "progress", "GET").catch(() => null);
      const accessInfo = progress?.ok ? await progress.json().catch(() => null) : null;
      const owner = accessInfo?.owner === true;
      if (english) {
        if (progress?.status === 401) return json({status: "sign-in-required"}, 401);
        if (!accessInfo) return json({status: "unavailable"}, 503);
        if (!owner) return json({status: "forbidden"}, 403);
        if (englishPageRequest) return readPage ? await englishPage(url, request.method === "HEAD") : await selectEdition(request);
      }
      if (englishPreferred && owner) return editionRedirect(englishPath, 302);
    }
    const original = await siteAudio(request, env) || await context.next();
    const response = new Response(original.body, original);
    for (const [key, value] of Object.entries(privateHeaders)) response.headers.set(key, value);
    if (response.headers.get("Content-Type")?.includes("text/html")) {
      return new HTMLRewriter().on("html", {
        element(element) { element.setAttribute("data-site-account", access.id); },
      }).transform(response);
    }
    return response;
  } catch (error) {
    console.error("Pages access check failed", error?.name, error?.message);
    return home ? loginPage("unavailable", request.method === "HEAD", 503) : json({status: "unavailable"}, 503);
  }
}
