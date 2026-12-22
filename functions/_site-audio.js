// Озвучка из хранилища R2 (привязка SITE_AUDIO). null — хранилища или записи нет, тогда отвечает сам сайт.
export async function siteAudio(request, env) {
  const {pathname} = new URL(request.url);
  if (!env.SITE_AUDIO || !/^\/a\/[\w/-]+\.mp3$/.test(pathname) || !["GET", "HEAD"].includes(request.method)) return null;
  const key = pathname.slice(1), head = request.method === "HEAD";
  // Safari на iPhone просит запись частями, без ответа 206 она не играет.
  const partial = !head && /^bytes=(\d+-\d*|-\d+)$/.test(request.headers.get("Range") || "");
  let object;
  try {
    object = head ? await env.SITE_AUDIO.head(key) : await env.SITE_AUDIO.get(key, partial ? {range: request.headers} : {});
  } catch (error) {
    console.error("R2 audio failed", error?.name, error?.message);
    return null;
  }
  if (!object) return null;
  const headers = new Headers({"Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", ETag: object.httpEtag,
    "Cache-Control": "public, max-age=14400"});
  const {offset = 0, length = object.size - offset} = partial && object.range || {};
  headers.set("Content-Length", String(length));
  if (partial) headers.set("Content-Range", `bytes ${offset}-${offset + length - 1}/${object.size}`);
  return new Response(head ? null : object.body, {status: partial ? 206 : 200, headers});
}
