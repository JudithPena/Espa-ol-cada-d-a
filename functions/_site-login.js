const css = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 28px; min-height: 100dvh; display: grid; place-items: center;
    color: #182241; background: #f2f4fa; font: 16px/1.5 system-ui, sans-serif; }
  main { max-width: 440px; width: 100%; border-radius: 20px; border: 1px solid #dce3f1;
    background: white; padding: clamp(20px, 6vw, 36px); box-shadow: 0 12px 40px #24348a14; }
  h1 { font-size: clamp(1.55rem, 6vw, 2rem); margin: 0 0 16px; }
  p { margin: 0 0 18px; color: #4c5877; }
  button { color: #2546c6; background: white; border: 1px solid #cdd8f1; border-radius: 9px;
    min-height: 44px; padding: 8px 12px; font: inherit; font-weight: 650; cursor: pointer; }
  button + button { margin-inline-start: 8px; }
  #telegram:not(:empty) + #actions { margin-top: 12px; }
`;
const script = `
  const message = document.getElementById("message");
  const box = document.getElementById("telegram");
  const change = document.getElementById("change");
  const refresh = document.getElementById("refresh");
  const tokenKey = "espanol-cada-dia.token";
  const nameKey = "espanol-cada-dia.name";
  let timer, busy = false;
  const texts = {
    "signed-out": "Войдите через Telegram, чтобы открыть уроки и видео.",
    pending: "Заявка отправлена. Когда владелец её одобрит, сайт откроется автоматически.",
    denied: "Владелец отклонил заявку на доступ.",
    revoked: "Доступ для этого браузера отозван.",
    retry: "Не удалось отправить заявку. Попробуйте войти снова через минуту.",
    "rate-limited": "Подождите минуту и попробуйте снова.",
    invalid: "Срок входа истёк. Войдите через Telegram ещё раз.",
    unavailable: "Сейчас вход недоступен. Попробуйте ещё раз чуть позже."
  };
  function local(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch (_) {}
  }
  async function api(path, body) {
    const response = await fetch("/auth/" + path, body === undefined ? {cache: "no-store"} : {
      method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)
    });
    return response.json();
  }
  function telegramButton() {
    if (box.childNodes.length) return;
    const widget = document.createElement("script");
    widget.async = true;
    widget.src = "https://telegram.org/js/telegram-widget.js?22";
    widget.dataset.telegramLogin = "Eduardo_maestro_bot";
    widget.dataset.size = "large";
    widget.dataset.onauth = "onTelegramAuth(user)";
    widget.onerror = () => { message.textContent = texts.unavailable; refresh.hidden = false; };
    box.append(widget);
  }
  function show(status) {
    clearInterval(timer);
    document.body.dataset.state = status;
    message.textContent = texts[status] || texts.unavailable;
    const waiting = status === "pending";
    refresh.hidden = !waiting && status !== "unavailable";
    change.hidden = !waiting && status !== "denied" && status !== "revoked";
    if (waiting || status === "denied" || status === "revoked") box.replaceChildren();
    else telegramButton();
    if (waiting) timer = setInterval(() => { if (!document.hidden) check(); }, 8000);
  }
  function complete(id, migrate) {
    if (migrate && typeof id === "string") {
      const key = "espanol-cada-dia.v1";
      const scoped = key + "." + id;
      if (!local(scoped)) local(scoped, local(key) || "");
    }
    local(tokenKey, "");
    location.reload();
  }
  async function check() {
    try {
      const result = await api("status");
      if (result.status === "approved") return complete(result.id, false);
      show(result.status);
    } catch (_) { show("unavailable"); }
  }
  window.onTelegramAuth = async user => {
    if (busy) return;
    busy = true;
    try {
      const result = await api("login", user);
      if (result.status === "approved" || result.status === "pending") {
        local(nameKey, user.first_name || user.username || "");
      }
      if (result.status === "approved") return complete(result.id, false);
      show(result.status);
    } catch (_) { show("unavailable"); }
    finally { busy = false; }
  };
  refresh.addEventListener("click", () => {
    if (document.body.dataset.state === "unavailable") location.reload();
    else check();
  });
  change.addEventListener("click", async () => {
    try {
      await api("logout", {});
      show("signed-out");
    } catch (_) { show("unavailable"); }
  });
  async function start() {
    const status = document.body.dataset.state;
    const old = status === "signed-out" && local(tokenKey);
    if (old) try {
      const result = await api("migrate", {token: old});
      if (result.status === "approved") return complete(result.id, true);
      if (result.status !== "invalid") return show(result.status);
      local(tokenKey, "");
    } catch (_) { return show("unavailable"); }
    show(status);
  }
  start();
`;

export function loginPage(status, head, code = 200) {
  const state = ["signed-out", "pending", "denied", "revoked", "unavailable"].includes(status) ? status : "unavailable";
  return new Response(head ? null : `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Вход · Español cada día</title><style>${css}</style></head>
<body data-state="${state}"><main><h1>Español cada día</h1><p id="message" role="status">Открываем вход…</p>
<div id="telegram"></div><div id="actions"><button id="refresh" type="button" hidden>Проверить статус</button>
<button id="change" type="button" hidden>Войти другим аккаунтом</button></div></main><script>${script}</script></body></html>`, {
    status: code, headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex",
      // The legacy Telegram widget evaluates its fixed data-onauth callback on this login page.
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https://telegram.org; style-src 'unsafe-inline'; frame-src https://oauth.telegram.org; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"},
  });
}
