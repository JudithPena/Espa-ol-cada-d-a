import { loginPage } from "./_site-login.js";

const BOT_API = "https://espanol-cada-dia-bot.zhurnal.workers.dev";
const SITE_ORIGIN = "https://espanolcadadia.pages.dev";
const endpoints = {login: ["POST"], migrate: ["POST"], status: ["GET"], logout: ["POST"], progress: ["GET", "PUT"]};
const privateHeaders = {"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex"};
const json = (data, status) => Response.json(data, {status, headers: privateHeaders});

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
  if (env.SITE_ACCESS_REQUIRED !== "1") return context.next();
  const url = new URL(request.url);
  const {pathname} = url;
  const home = pathname === "/" || pathname === "/index.html";
  try {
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
      return home && (request.method === "GET" || request.method === "HEAD")
        ? loginPage(access.status, request.method === "HEAD") : json({status: "sign-in-required"}, 401);
    }
    const original = await context.next();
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
