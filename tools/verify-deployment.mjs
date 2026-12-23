// Read-only smoke checks. No account, cookie or deployment credentials needed.
import assert from "node:assert/strict";

function origin(value) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  assert(
    url.protocol === "https:" || (local && url.protocol === "http:"),
    "Use HTTPS or local HTTP",
  );
  assert(
    !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/",
    "Use a bare origin",
  );
  return url.origin;
}

const api = origin(process.env.API_ORIGIN);
const web = origin(process.env.WEB_ORIGIN);
async function check(base, path, status, format, verify) {
  const response = await fetch(base + path, {
    redirect: "error",
    signal: AbortSignal.timeout(90000),
  });
  assert.equal(response.status, status, path);
  assert.equal(
    response.headers.get("content-type")?.split(";")[0],
    format,
    path,
  );
  verify(
    format === "text/html" ? await response.text() : await response.json(),
  );
  console.log("PASS", path, status);
}
for (const path of ["/health", "/health/ready"]) {
  await check(api, path, 200, "application/json", (body) => {
    assert.equal(body.status, "ok");
    if (path.endsWith("ready")) assert.equal(body.checks.database, "ok");
    if (process.env.EXPECTED_VERSION)
      assert.equal(body.version, process.env.EXPECTED_VERSION);
  });
}
await check(web, "/login", 200, "text/html", (html) =>
  assert.match(html, /Welcome back/),
);
for (const [base, path] of [
  [api, "/v1/users/me"],
  [web, "/api/users/me"],
]) {
  await check(base, path, 401, "application/problem+json", (body) => {
    assert.equal(body.code, "UNAUTHENTICATED");
    assert.ok(body.requestId);
  });
}
