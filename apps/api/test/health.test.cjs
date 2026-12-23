const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const { NestFactory } = require("@nestjs/core");
const { AppModule } = require("../dist/app");

let app, origin;
before(async () => {
  // Do not start a mail worker against an inherited development database.
  delete process.env.DATABASE_URL;
  delete process.env.STORAGE_HEALTH_URL;
  app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, "127.0.0.1");
  origin = await app.getUrl();
});
after(() => app.close());

async function probe(path, code, status) {
  const res = await fetch(origin + path);
  assert.equal(res.status, code);
  const body = await res.json();
  assert.equal(body.status, status);
  assert.ok(body.version);
  return body.checks;
}

test("TC-OPS-001.1 disconnected database leaves liveness available", async () => {
  process.env.DATABASE_URL = "postgres://user:secret@127.0.0.1:1/voyage";
  for (const prefix of ["", "/v1"]) {
    assert.deepEqual(await probe(prefix + "/health/ready", 503, "down"), {
      database: "down",
    });
    assert.equal(await probe(prefix + "/health", 200, "ok"), undefined);
  }
});

test("missing configuration fails closed", async () => {
  delete process.env.DATABASE_URL;
  await probe("/health/ready", 503, "down");
});

test(
  "TC-OPS-001.2 PostgreSQL and storage outage and recovery",
  {
    skip: !process.env.TEST_DATABASE_URL,
  },
  async (t) => {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    assert.deepEqual(await probe("/health/ready", 200, "ok"), {
      database: "ok",
    });
    let code = 503;
    const storage = createServer((_, res) => res.writeHead(code).end());
    await new Promise((resolve) => storage.listen(0, "127.0.0.1", resolve));
    t.after(() => storage.close());
    process.env.STORAGE_HEALTH_URL =
      "http://127.0.0.1:" + storage.address().port;
    assert.deepEqual(await probe("/health/ready", 503, "down"), {
      database: "ok",
      storage: "down",
    });
    code = 200;
    assert.deepEqual(await probe("/health/ready", 200, "ok"), {
      database: "ok",
      storage: "ok",
    });
  },
);

test("Identity writes report a temporary database outage without leaking connection details", async () => {
  process.env.DATABASE_URL =
    "postgres://user:private_marker@127.0.0.1:1/voyage";
  const disconnected = await NestFactory.create(AppModule, { logger: false });
  try {
    await disconnected.listen(0, "127.0.0.1");
    const response = await fetch(
      (await disconnected.getUrl()) + "/v1/auth/password/forgot",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "traveler@example.test" }),
      },
    );
    assert.equal(response.status, 503);
    assert.ok(Number(response.headers.get("retry-after")) > 0);
    assert.match(
      response.headers.get("content-type"),
      /^application\/problem\+json/,
    );
    const problem = await response.json();
    assert.equal(problem.code, "SERVICE_UNAVAILABLE");
    assert.doesNotMatch(
      JSON.stringify(problem),
      /private_marker|127\.0\.0\.1|traveler/,
    );
  } finally {
    await disconnected.close();
    delete process.env.DATABASE_URL;
  }
});
