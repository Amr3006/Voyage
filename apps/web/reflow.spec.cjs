const { test, expect } = require("@playwright/test");
const { randomUUID } = require("node:crypto");

test("TC-A11Y-001.3 long names, trip reflow and offline controls", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const fill = (name, value) =>
    page.getByLabel(name, { exact: true }).fill(value);
  await page.goto("/register");
  await fill("Display name", "Alexandra".repeat(8));
  await fill("Email address", randomUUID() + "@example.test");
  await fill("Password", "Blue canoe in May");
  await button("Create account").click();
  await expect(button("Your profile")).toBeVisible();
  async function checkScreen(screen) {
    for (const width of [320, 375, 721, 781, 981, 1280]) {
      await page.setViewportSize({ width, height: 760 });
      await page.evaluate(() => document.fonts.ready);
      const faults = await page.evaluate(() => {
        const problems = [];
        const header = document.querySelector(".bar").getBoundingClientRect();
        const profile = document.querySelector(".user").getBoundingClientRect();
        if (profile.top < header.top - 1 || profile.bottom > header.bottom + 1)
          problems.push("profile outside header");
        if (document.documentElement.scrollWidth > innerWidth)
          problems.push("horizontal overflow");
        for (const el of document.querySelectorAll(
          "dialog[open], .user, .brand, .caption, .heading, .fields, .entry, .trip-tabs, .overview article, .paybook, .ledger-fields",
        )) {
          if (el.scrollWidth > el.clientWidth + 1)
            problems.push(
              el.className +
                " overflows " +
                el.clientWidth +
                " by " +
                (el.scrollWidth - el.clientWidth),
            );
        }
        return problems;
      });
      expect.soft(faults, screen + " " + width).toEqual([]);
      if (width === 320)
        await page.screenshot({
          path: "test-results/" + screen + "-320.png",
          animations: "disabled",
          fullPage: true,
        });
    }
  }
  await button("Your profile").click();
  await expect(
    page.getByRole("heading", { name: /Your profile/i }),
  ).toContainText("Alexandra".repeat(8));
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(page.getByLabel("Display name")).toHaveValue(
    "Alexandra".repeat(8),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await button("← My trips").click();
  await checkScreen("trips");
  const current = button("All");
  const background = await current.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await current.hover();
  await expect(current).toHaveCSS("background-color", background);
  const search = page.getByLabel("Search trips");
  await search.fill("No matches");
  await button("Clear search and filters").click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await button("＋ New trip").click();
  await checkScreen("wizard");
  await fill("Destination", "Saint-Jean-Pied-de-Port, France");
  await fill("Start date", "2090-04-03");
  await fill("End date", "2090-04-12");
  await button("Continue").click();
  await fill(
    "Trip title",
    "An extraordinarily long journey across the mountains",
  );
  await button("Create trip").click();
  await expect(button("Day planner")).toBeVisible();
  await checkScreen("overview");
  await button("Day planner").click();
  await expect(button("Fit map")).toBeVisible({ timeout: 15000 });
  await checkScreen("day");
  await expect(page.getByText("Trip created.", { exact: true })).toBeVisible();
  await button("Expenses").click();
  await expect(button("Add expense")).toBeEnabled();
  await button("Add expense").click();
  await checkScreen("expense");
  await button("Cancel").click();
  await context.setOffline(true);
  await expect(button("Edit trip")).toBeDisabled();
  await expect(button("Add expense")).toBeDisabled();
  await context.setOffline(false);
  await expect(button("Add expense")).toBeEnabled();
});

test("TC-A11Y-001.3 doubled text and keyboard navigation on sign-in", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/login");
  await page.getByLabel("Email address").waitFor();
  await page.evaluate(() => {
    const sizes = [...document.querySelectorAll("main *")].map((el) => [
      el,
      parseFloat(getComputedStyle(el).fontSize),
    ]);
    for (const [el, size] of sizes) el.style.fontSize = 2 * size + "px";
  });
  const email = page.getByLabel("Email address");
  await email.focus();
  await page.keyboard.press("Tab");
  // WebKit on macOS can tab between form fields without stopping on buttons.
  const forgot = page.getByRole("button", { name: "Forgot password?" });
  if (await forgot.evaluate((el) => document.activeElement === el))
    await page.keyboard.press("Tab");
  await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await forgot.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/forgot/);
});
