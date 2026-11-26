const episodeKey = "extra-01.mp4";

function parseRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value || "");
  if (!match || (!match[1] && !match[2])) return;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return {offset: start, length: end - start + 1};
}

export async function onRequest({request, env}) {
  const {method, headers: requestHeaders} = request;
  if (method !== "GET" && method !== "HEAD") {
    return new Response(null, {status: 405, headers: {Allow: "GET, HEAD"}});
  }

  const bucket = env.VIDEO_MEDIA;
  if (!bucket) return new Response(null, {status: 503});

  const rangeHeader = method === "GET" && requestHeaders.get("Range");
  let range, object;
  if (rangeHeader || method === "HEAD") {
    object = await bucket.head(episodeKey);
    if (!object) return new Response(null, {status: 404});
    const ifRange = requestHeaders.get("If-Range");
    if (!ifRange || ifRange === object.httpEtag || ifRange === object.uploaded.toUTCString()) {
      range = parseRange(rangeHeader, object.size);
    }
    if (range && range.length <= 0) {
      return new Response(null, {
        status: 416,
        headers: {"Accept-Ranges": "bytes", "Content-Range": `bytes */${object.size}`},
      });
    }
  }

  if (method === "GET") object = await bucket.get(episodeKey, {range});
  if (!object) return new Response(null, {status: 404});

  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
    "Content-Type": "video/mp4",
    "Content-Length": String(range?.length ?? object.size),
    "ETag": object.httpEtag,
    "Last-Modified": object.uploaded.toUTCString(),
  });
  if (range) {
    headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
  }
  return new Response(method === "HEAD" ? null : object.body, {status: range ? 206 : 200, headers});
}
