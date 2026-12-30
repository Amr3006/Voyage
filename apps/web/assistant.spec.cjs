const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");
test("TC-AI-003.2 TC-AI-004.3 TC-AI-005.1 private streaming and selective review", async ({
  page,
  baseURL,
}) => {
  const { owner, trip } = require("../../tools/demo.cjs")();
  let authorization;
  async function call(path, data, method = "POST") {
    const r = await page.request.fetch("/api/" + path, {
      method,
      data,
      headers: {
        origin: baseURL,
        "x-voyage-csrf": "1",
        ...(authorization ? { authorization } : {}),
      },
    });
    expect(r.ok()).toBeTruthy();
    return r.json();
  }
  authorization = "Bearer " + (await call("auth/register", owner)).accessToken;
  const { id } = await call("trips", trip);
  const items = "trips/" + id + "/itinerary-items";
  const item = await call(items, { title: "Museum", dayDate: "2090-05-04" });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await page
    .getByRole("button", { name: /Ligurian coast/ })
    .first()
    .click();
  await click("Assistant");
  await expect(page.getByText(/AI is off/)).toBeVisible();
  await call("users/me/preferences", { aiEnabled: true }, "PATCH");
  await click("Refresh chat");
  const ask = async (text) => {
    await page.getByLabel("Message assistant").fill(text);
    await click("Send message");
  };
  await ask("What is on day 3?");
  await expect(page.getByText(/Source \[1\] · Museum/)).toBeVisible();
  await ask("Move Museum to day 2 morning; add Lunch on day 1");
  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(2);
  expect((await call(items + "/" + item.id, undefined, "GET")).version).toBe(1);
  await page.setViewportSize({ width: 375, height: 812 });
  await boxes.first().check();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
  await click("Approve selected");
  await expect(
    page.getByText(/Itinerary changes · partially applied/),
  ).toBeVisible();
  expect((await call(items + "/" + item.id, undefined, "GET")).dayDate).toBe(
    "2090-05-03",
  );
  await click("Overview");
  await click("Assistant");
  await click("Review proposal");
  await expect(
    page.getByText(/Itinerary changes · partially applied/),
  ).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await click("Delete chat");
  await expect(page.getByRole("button", { name: "Delete chat" })).toHaveCount(
    0,
  );
  await expect(page.getByText(/Itinerary changes ·/)).toHaveCount(0);
  await expect(page.getByRole("log").getByText("Voyage")).toHaveCount(0);
  // TC-AI-002.2 through the authenticated proxy and private worker.
  const garden = await call("trips/" + id + "/places", {
    name: "Alpine garden",
    lat: 42,
    lng: 8,
  });
  await click("Plan with AI");
  await page.getByLabel("Itinerary prompt").fill("A nature walk");
  await page.getByLabel(/Dates ·/).fill("2090-05-04");
  await page.getByLabel("Pace").selectOption("relaxed");
  await page.getByLabel("Alpine garden").check();
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(report.violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await click("Generate draft");
  await expect(page.getByText(/Itinerary changes · pending/)).toBeVisible();
  await expect(boxes).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await boxes.first().check();
  await click("Approve selected");
  await expect(page.getByText(/Itinerary changes · applied/)).toBeVisible();
  expect(
    (await call(items, undefined, "GET")).data.filter(
      (x) => x.savedPlaceId === garden.id,
    ),
  ).toHaveLength(1);
});
