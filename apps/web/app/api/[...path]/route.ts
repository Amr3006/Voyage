import { NextRequest } from "next/server";

async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname.slice(4);
  if (
    !/^\/(auth\/[a-z0-9/-]+|users\/me|trips(?:\/[a-f0-9-]{36}(?:\/(?:summary|members|archive|unarchive))?)?)$/.test(
      path,
    )
  )
    return new Response(null, { status: 404 });
  const origin = process.env.WEB_ORIGIN || "http://localhost:3001";
  if (
    req.method !== "GET" &&
    (req.headers.get("origin") !== origin ||
      req.headers.get("x-voyage-csrf") !== "1")
  )
    return new Response(null, { status: 403 });
  const headers = new Headers({ "content-type": "application/json" });
  for (const name of [
    "origin",
    "authorization",
    "x-voyage-csrf",
    "if-match",
    "if-none-match",
    "idempotency-key",
    "x-voyage-undo-dates",
  ]) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookie = req.cookies.get("voyage");
  if (cookie && ["/auth/refresh", "/auth/logout"].includes(path))
    headers.set("cookie", "voyage=" + cookie.value);
  try {
    const response = await fetch(
      (process.env.API_ORIGIN || "http://127.0.0.1:3000") +
        "/v1" +
        path +
        req.nextUrl.search,
      {
        method: req.method,
        headers,
        body: req.body ? await req.text() : undefined,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );
    const outgoing = new Headers({ "cache-control": "no-store" });
    for (const key of [
      "etag",
      "idempotency-replayed",
      "x-voyage-moved",
      "content-type",
      "set-cookie",
      "retry-after",
      "x-request-id",
      "ratelimit-limit",
      "ratelimit-remaining",
      "ratelimit-reset",
    ]) {
      const value = response.headers.get(key);
      if (value) outgoing.set(key, value);
    }
    return new Response(response.body, {
      status: response.status,
      headers: outgoing,
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE };
