const { test, expect } = require("@playwright/test");
const { createRequire } = require("node:module");
const { Client } = createRequire(require.resolve("../api/package.json"))("pg");
const record = process.env.RECORD_DEMO === "1";
if (record)
  test.use({ video: { mode: "on", size: { width: 1280, height: 720 } } });
test("Ligurian coast · collaboration, FX, confirmation and selective approval", async ({
  page,
  baseURL,
}) => {
  test.skip(
    process.env.PORTFOLIO_FIXTURE !== "1",
    "Requires tools/portfolio.sh",
  );
  const dbUrl = process.env.TEST_DATABASE_URL;
  expect(dbUrl).toMatch(
    /^postgresql:\/\/voyage@127\.0\.0\.1:56414\/portfolio_\d+_\w+$/,
  );
  const demo = require("../../tools/demo.cjs");
  const { owner, guest, trip } = demo();
  const api =
    (who) =>
    async (path, data, method = data ? "POST" : "GET") => {
      const r = await page.request.fetch("/api/" + path, {
        method,
        data,
        headers: {
          origin: baseURL,
          "x-voyage-csrf": "1",
          ...(who ? { authorization: "Bearer " + who.accessToken } : {}),
        },
      });
      expect(r.status(), path).toBeLessThan(300);
      return r.json();
    };
  const register = (data) => api()("auth/register", data);
  const editor = await register(guest),
    viewer = await register({ ...demo().guest, displayName: "Lina" }),
    amal = await register(owner);
  const call = api(amal),
    edit = api(editor);
  const { id } = await call("trips", { ...trip, baseCurrency: "USD" });
  const root = "trips/" + id,
    items = root + "/itinerary-items";
  const db = new Client({ connectionString: dbUrl });
  await db.connect();
  try {
    await db.query(
      "INSERT INTO trip_members(trip_id,user_id,display_name,role) VALUES ($1,$2,'Noor','editor'),($1,$3,'Lina','viewer')",
      [id, editor.user.id, viewer.user.id],
    );
  } finally {
    await db.end();
  }
  const members = (await call(root + "/members")).data;
  const payer = members.find((m) => m.role === "owner").id,
    from = members.find((m) => m.role === "editor").id;
  const garden = await call(root + "/places", {
    name: "Vernazza harbour",
    lat: 44.135,
    lng: 9.683,
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const frame = async (name) => {
    const target =
      name === "crew"
        ? page.locator(".overview").first()
        : name === "coast"
          ? page.getByRole("button", { name: "1. Morning ferry" })
          : ["pending", "receipt"].includes(name)
            ? page.locator(".ledger aside").first()
            : page.getByText(/Itinerary changes ·/).first();
    if (process.env.CAPTURE_DIR)
      await target.evaluate((el) =>
        window.scrollTo({
          top:
            window.scrollY +
            el.getBoundingClientRect().top -
            (el.tagName === "BUTTON" ? 135 : 80),
          behavior: "instant",
        }),
      );
    if (record) {
      test.setTimeout(150000);
      await page.evaluate(
        (text) => {
          document.getElementById("caption")?.remove();
          const bar = document.createElement("div");
          bar.id = "caption";
          bar.style.cssText =
            "position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#263D47;color:white;padding:20px 30px;font: 22px/1.4 system-ui;pointer-events:none";
          bar.textContent = text;
          document.body.appendChild(bar);
        },
        {
          crew: "01   /   Ligurian coast   ·   Amal owns the trip. Noor can edit it. Lina has read-only access.",
          coast:
            "02   /   Noor adds a ferry at Vernazza harbour. Amal sees the update without reloading.",
          pending:
            "03   /   10,000 JPY converts to 67.00 USD. Noor’s pending payment leaves balances unchanged.",
          receipt:
            "04   /   Amal confirms receipt. Noor’s balance reaches zero. Lina still owes her share.",
          draft:
            "05   /   Local simulation   ·   Amal selects two of six stops. The first uses the saved harbour.",
          decision:
            "06   /   Noor added a picnic on May 4. Voyage skips that day and adds only the May 3 harbour visit.",
        }[name],
      );
    }
    if (process.env.CAPTURE_DIR)
      await page.screenshot({
        path: process.env.CAPTURE_DIR + "/" + name + ".png",
        animations: "disabled",
      });
    if (record) {
      await page.waitForTimeout(10000);
      await page.evaluate(() => document.getElementById("caption")?.remove());
    }
  };
  await page.goto("/");
  await page
    .getByRole("button", { name: /Ligurian coast/ })
    .first()
    .click();
  await expect(page.getByText("Members (3)")).toBeVisible();
  await frame("crew");
  await click("Day planner");
  await expect(page.getByText("No stops planned for this day.")).toBeVisible();
  await edit(items, {
    title: "Morning ferry",
    dayDate: trip.startDate,
    startTime: "08:30",
    savedPlaceId: garden.id,
  });
  await expect(
    page.getByRole("button", { name: "1. Morning ferry" }),
  ).toBeVisible();
  await expect(page.getByText("Loading map…")).toHaveCount(0);
  await frame("coast");
  const bill = await call(root + "/expenses", {
    title: "Rail passes",
    category: "transport",
    expenseDate: trip.startDate,
    paidByMemberId: payer,
    amount: { currency: "JPY", amountMinor: 10000 },
    fxRate: "0.00670000",
    expectedCurrency: "USD",
    splitMethod: "equal",
    splits: members.map((m) => ({ memberId: m.id })),
  });
  expect(bill.splits.map((s) => s.shareMinor).sort()).toEqual([
    3333, 3333, 3334,
  ]);
  expect(bill.baseAmount.amountMinor).toBe(6700);
  const balances = async () => (await call(root + "/balances")).balances;
  const before = await balances();
  const amountMinor = -before.find((b) => b.memberId === from).net.amountMinor;
  await edit(root + "/settlements", {
    fromMemberId: from,
    toMemberId: payer,
    amountMinor,
    settledOn: trip.startDate,
  });
  expect(await balances()).toEqual(before);
  await click("Overview");
  await click("Expenses");
  await expect(
    page.getByRole("button", { name: "Confirm receipt" }),
  ).toBeVisible();
  await frame("pending");
  page.once("dialog", (d) => d.accept());
  await click("Confirm receipt");
  await expect(
    page.getByRole("button", { name: "Confirm receipt" }),
  ).toHaveCount(0);
  const after = await balances();
  expect(after.find((b) => b.memberId === from).net.amountMinor).toBe(0);
  expect(after.reduce((sum, b) => sum + b.net.amountMinor, 0)).toBe(0);
  await frame("receipt");
  await click("Overview");
  await click("Assistant");
  await expect(page.getByText(/AI is off/)).toBeVisible();
  await call("users/me/preferences", { aiEnabled: true }, "PATCH");
  await click("Refresh chat");
  await click("Plan with AI");
  await page.getByLabel("Itinerary prompt").fill("A nature walk");
  await page.getByLabel("Pace").selectOption("relaxed");
  await page.getByLabel("Vernazza harbour").check();
  await click("Generate draft");
  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(6);
  await boxes.first().check();
  await boxes.nth(1).check();
  await frame("draft");
  await edit(items, { title: "Picnic", dayDate: "2090-05-04" });
  await click("Approve selected");
  await expect(
    page.getByText(/Itinerary changes · partially applied/),
  ).toBeVisible();
  const saved = (await call(items)).data;
  expect(saved).toHaveLength(3);
  expect(
    saved.some(
      (i) => i.dayDate === "2090-05-03" && i.savedPlaceId === garden.id,
    ),
  ).toBeTruthy();
  await frame("decision");
  await call("users/me/preferences", { aiEnabled: false }, "PATCH");
  await call(items, { title: "Evening stroll", dayDate: "2090-05-05" });
});
