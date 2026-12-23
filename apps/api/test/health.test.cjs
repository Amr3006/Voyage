const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/app');

let app, origin;
before(async () => {
  delete process.env.STORAGE_HEALTH_URL;
  app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, '127.0.0.1');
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

test('TC-OPS-001.1 disconnected database leaves liveness available', async () => {
  process.env.DATABASE_URL = 'postgres://user:secret@127.0.0.1:1/voyage';
  for (const prefix of ['', '/v1']) {
    assert.deepEqual(await probe(prefix + '/health/ready', 503, 'down'), { database: 'down' });
    assert.equal(await probe(prefix + '/health', 200, 'ok'), undefined);
  }
});

test('missing configuration fails closed', async () => {
  delete process.env.DATABASE_URL;
  await probe('/health/ready', 503, 'down');
});

test('TC-OPS-001.2 PostgreSQL and storage outage and recovery', {
  skip: !process.env.TEST_DATABASE_URL,
}, async (t) => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  assert.deepEqual(await probe('/health/ready', 200, 'ok'), { database: 'ok' });
  let code = 503;
  const storage = createServer((_, res) => res.writeHead(code).end());
  await new Promise(resolve => storage.listen(0, '127.0.0.1', resolve));
  t.after(() => storage.close());
  process.env.STORAGE_HEALTH_URL = 'http://127.0.0.1:' + storage.address().port;
  assert.deepEqual(await probe('/health/ready', 503, 'down'), { database: 'ok', storage: 'down' });
  code = 200;
  assert.deepEqual(await probe('/health/ready', 200, 'ok'), { database: 'ok', storage: 'ok' });
});
