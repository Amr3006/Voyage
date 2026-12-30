const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Delivery } = require("../dist/modules/identity/mail");
test("shutdown drains delayed SMTP acknowledgement before database closure", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const previous = process.env.DATABASE_URL;
  t.after(() => {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  });
  process.env.DATABASE_URL = "synthetic";
  const delivery = new Delivery({}, {});
  const pending = Promise.withResolvers();
  let attempts = 0;
  delivery.deliver = () => {
    attempts++;
    return pending.promise;
  };
  delivery.onModuleInit();
  t.mock.timers.tick(2000);
  let closed = false;
  const shutdown = Promise.resolve(delivery.onModuleDestroy()).then(() => {
    closed = true;
  });
  await Promise.resolve();
  assert.equal(closed, false);
  pending.resolve();
  await shutdown;
  t.mock.timers.tick(5000);
  assert.equal(attempts, 1);
});
