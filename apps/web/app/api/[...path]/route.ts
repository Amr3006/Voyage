import { NextRequest } from "next/server";

async function proxy(req: NextRequest) {
  let path = req.nextUrl.pathname.slice(4);
  if (
    !/^\/(ai\/(?:check|status|conversations\/[a-f0-9-]{36}(?:\/messages)?|proposals\/[a-f0-9-]{36}(?:\/(?:approve|reject))?)|notifications(?:\/(?:read-all|[a-f0-9-]{36}))?|fx\/rates|auth\/[a-z0-9/-]+|geo\/(?:places\/search|reverse)|users\/me(?:\/(?:invitations|deletion|preferences))?|invitation(?:\/(?:accept|decline))?|trips(?:\/[a-f0-9-]{36}(?:\/(?:ai\/(?:conversations|proposals|generate-itinerary)|notes(?:\/[a-f0-9-]{36})?|checklists(?:\/[a-f0-9-]{36}(?:\/items(?:\/[a-f0-9-]{36})?)?)?|itinerary\/days\/[0-9-]{10}\/route|summary|settlement-suggestions|settlements(?:\/[a-f0-9-]{36}\/(?:confirm|reject|cancel))?|balances|expenses(?:\/[a-f0-9-]{36}(?:\/restore)?)?|places|itinerary-items(?:\/[a-f0-9-]{36}(?:\/(?:move|restore))?)?|(?:members|invitations)(?:\/[a-f0-9-]{36})?|leave|transfer-ownership|archive|unarchive))?)?)$/.test(
      path,
    )
  )
    return new Response(null, { status: 404 });
  if (path.startsWith("/invitation")) {
    const code = req.headers.get("x-invitation") || "";
    if (!/^[A-Za-z0-9_-]{43}$/.test(code))
      return Response.json({ title: "Invalid invitation." }, { status: 404 });
    path = path.replace("/invitation", "/invitations/" + code);
  }
  const origin = process.env.WEB_ORIGIN || "http://localhost:3001";
  if (
    req.method !== "GET" &&
    (req.headers.get("origin") !== origin ||
      req.headers.get("x-voyage-csrf") !== "1")
  )
    return Response.json(
      {
        title: "Request blocked. Open Voyage at " + origin + " and try again.",
      },
      { status: 403 },
    );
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
