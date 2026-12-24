const { test, expect } = require("@playwright/test");
const { SMTPServer } = require("smtp-server");
const PostalMime = require("postal-mime");
const { AxeBuilder } = require("@axe-core/playwright");
const { randomUUID } = require("node:crypto");

test("Trip lifecycle and TC-AUTH-001.4, 002.3, 006.3, 007.1, 008.4 and TC-USR-001.3", async ({
  page,
}) => {
  test.setTimeout(60000);
  const messages = [];
  const smtp = new SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    onData(stream, _, done) {
      PostalMime.parse(require("node:stream").Readable.toWeb(stream)).then(
        (mail) => {
          messages.push(mail);
          done();
        },
        done,
      );
    },
  });
  await new Promise((resolve) => smtp.listen(3312, "127.0.0.1", resolve));
  const email = randomUUID() + "@example.test";
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (name, value) =>
    page.getByLabel(name, { exact: true }).fill(value);
  async function audit() {
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      report.violations.map(
        (v) => v.id + JSON.stringify(v.nodes.map((n) => n.target)),
      ),
    ).toEqual([]);
  }
  async function openMail() {
    await expect
      .poll(
        () =>
          messages.some((m) =>
            m.to.some((recipient) => recipient.address === email),
          ),
        {
          timeout: 10000,
        },
      )
      .toBeTruthy();
    const mail = messages.splice(
      messages.findIndex((m) =>
        m.to.some((recipient) => recipient.address === email),
      ),
      1,
    )[0];
    await page.goto("about:blank");
    await page.goto(mail.text.trim());
  }
  try {
    await page.clock.install();
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Email address")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "Forgot password?" }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
    await page.screenshot({ path: "test-results/login.png" });
    await audit();
    await button("Create an account");
    await fill("Display name", "Sam");
    await fill("Email address", email);
    await expect(page.locator("#password")).toHaveAttribute("minlength", "12");
    await fill("Password", "Ocean    Bay");
    await button("Create account");
    await expect(page.locator("main [role=alert]")).toContainText(
      "Repeated spaces",
    );
    await fill("Password", "Blue canoe in May");
    await audit();
    await button("Create account");
    await expect(page.getByText("My trips", { exact: true })).toBeVisible();
    await audit();
    await page.screenshot({ path: "test-results/empty.png" });
    await page.route("https://example.test/**", (route) =>
      route.request().url().endsWith("missing.jpg")
        ? route.fulfill({ status: 404 })
        : route.fulfill({
            contentType: "image/svg+xml",
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="red"/></svg>',
          }),
    );
    await button("Your profile");
    await fill("Avatar URL", "https://example.test/first.jpg");
    await button("Save changes");
    const photo = page.locator(".identity .avatar img");
    await expect(photo).toBeVisible();
    await button("← My trips");
    await expect(page.locator(".user .avatar img")).toBeVisible();
    await button("＋ New trip");
    await fill("Destination", "Kyoto, Japan");
    await fill("Start date", "2090-04-03");
    await fill("End date", "2090-04-12");
    await audit();
    await button("Continue");
    await fill("Trip title", "Cherry blossom trail");
    await page.getByLabel("Time zone").selectOption("Asia/Tokyo");
    await page.getByLabel("Base currency").selectOption("JPY");
    await audit();
    await button("Create trip");
    const heading = (name) => page.getByRole("heading", { name, exact: true });
    await expect(heading("Cherry blossom trail")).toBeVisible();
    await expect(heading("Kyoto, Japan")).toBeVisible();
    await expect(page.getByText(/3 Apr 2090/)).toBeVisible();
    await expect(heading("Members (1)")).toBeVisible();
    await expect(page.locator(".person .avatar img")).toBeVisible();
    await audit();
    await button("Edit trip");
    await fill("End date", "2090-04-09");
    await button("Save changes");
    await button("Undo date change");
    await expect(page.getByText(/12 Apr 2090/)).toBeVisible();
    await button("Archive trip");
    await expect(page.getByText("Archived trips are read-only.")).toBeVisible();
    await button("← My trips");
    await button("Archived");
    await page.getByRole("button", { name: /Cherry blossom trail/ }).click();
    await button("Restore trip");
    await expect(page.getByText("Trip restored.")).toBeVisible();
    await button("← My trips");
    await button("Upcoming");
    await page.getByLabel("Search trips").fill("Kyoto");
    await button("Grid view");
    await expect(
      page.getByRole("button", { name: /Cherry blossom trail/ }),
    ).toBeVisible();
    await audit();
    await button("All");
    await page.getByLabel("Search trips").clear();
    await button("List view");
    await expect(heading("Cherry blossom trail")).toBeVisible();
    await page.screenshot({ path: "test-results/dashboard.png" });
    await button("View trip →");
    page.once("dialog", (dialog) => dialog.accept());
    await button("Delete trip");
    await expect(page.getByText("Trip deleted.")).toBeVisible();
    await openMail();
    await audit();
    await button("Verify email");
    await expect(page.getByText("Email verified.")).toBeVisible();
    await page.clock.fastForward(10 * 60000);
    await fill("Display name", "Samuel");
    await fill("Avatar URL", "https://example.test/sam.jpg");
    await fill("Locale", "en-GB");
    await fill("Time zone", "Africa/Cairo");
    await button("Save changes");
    await expect(page.getByText("Profile saved.")).toBeVisible();
    await expect(photo).toHaveAttribute("src", "https://example.test/sam.jpg");
    await expect(photo).toBeVisible();
    // Saving a profile must not postpone renewal of the original token.
    const renewed = page.waitForResponse(
      (r) => r.url().endsWith("/api/auth/refresh"),
      { timeout: 3000 },
    );
    await page.clock.fastForward(4 * 60000 + 1000);
    expect((await renewed).status()).toBe(200);
    await page.reload();
    await expect(page.getByLabel("Avatar URL")).toHaveValue(
      "https://example.test/sam.jpg",
    );
    await expect(page.getByLabel("Locale")).toHaveValue("en-GB");
    await expect(page.getByLabel("Time zone")).toHaveValue("Africa/Cairo");
    await expect(page.getByLabel("Display name")).toHaveValue("Samuel");
    await expect(photo).toBeVisible();
    await fill("Avatar URL", "https://example.test/missing.jpg");
    await button("Save changes");
    await expect(photo).toHaveCount(0);
    await expect(page.locator(".identity .avatar")).toHaveText("S");
    await fill("Avatar URL", "https://example.test/sam.jpg");
    await button("Save changes");
    await expect(photo).toBeVisible();
    await fill("Avatar URL", "");
    await button("Save changes");
    await expect(photo).toHaveCount(0);
    await page.reload();
    await expect(page.getByLabel("Avatar URL")).toHaveValue("");
    await expect(page.locator(".identity .avatar")).toHaveText("S");
    await audit();
    await button("Sign out");
    await page.setViewportSize({ width: 375, height: 812 });
    await button("Forgot password?");
    await audit();
    await fill("Email address", email);
    await button("Send reset link");
    await expect(page.getByRole("status")).toBeVisible();
    await openMail();
    await audit();
    await expect(page.locator("#password")).toHaveAttribute("minlength", "12");
    await fill("New password", "New blue canoe 496");
    await button("Reset password");
    await expect(page.getByRole("status")).toContainText("Password updated");
    await fill("Email address", email);
    await fill("Password", "New blue canoe 496");
    await button("Sign in");
    await button("Your profile");
    await expect(page.getByLabel("Display name")).toHaveValue("Samuel");
    await expect(photo).toHaveCount(0);
    await expect(page.getByLabel("Avatar URL")).toHaveValue("");
    await expect(page.locator(".identity .avatar")).toHaveText("S");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  } finally {
    smtp.close();
  }
});

test("Deployment checks reach both production servers and the same-site proxy", async ({
  baseURL,
}) => {
  const { execFileSync } = require("node:child_process");
  execFileSync(process.execPath, ["../../tools/verify-deployment.mjs"], {
    env: {
      ...process.env,
      WEB_ORIGIN: baseURL,
      API_ORIGIN: "http://127.0.0.1:3310",
    },
    stdio: "inherit",
  });
});

test("TC-RT-001.1 TC-RT-003.1 TC-MEM-003.1 two travellers share a trip", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(60000);
  const { owner, guest, trip } = require("../../tools/demo.cjs")();
  const messages = [];
  const smtp = new SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    onData(stream, _, done) {
      PostalMime.parse(require("node:stream").Readable.toWeb(stream)).then(
        (mail) => {
          messages.push(mail);
          done();
        },
        done,
      );
    },
  });
  await new Promise((resolve) => smtp.listen(3312, "127.0.0.1", resolve));
  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  async function mail(action) {
    const find = () =>
      messages.find(
        (m) =>
          m.to.some((t) => t.address === guest.email) &&
          m.text.includes("#" + action + "="),
      );
    await expect.poll(() => !!find(), { timeout: 16000 }).toBeTruthy();
    await other.goto("about:blank");
    await other.goto(find().text.trim());
  }
  async function post(p, path, body, access) {
    const r = await p.request.post("/api/" + path, {
      data: body,
      headers: {
        origin: baseURL,
        "x-voyage-csrf": "1",
        ...(access ? { Authorization: "Bearer " + access } : {}),
      },
    });
    expect(r.status()).toBe(201);
    return r.json();
  }
  try {
    const account = await post(page, "auth/register", owner);
    await post(page, "trips", trip, account.accessToken);
    await post(other, "auth/register", guest);
    await mail("verify");
    await click(other, "Verify email");
    await expect(other.getByText("Email verified.")).toBeVisible();
    await page.goto("/profile");
    await expect(page.getByLabel("Display name")).toHaveValue(
      owner.displayName,
    );
    for (const [width, height] of [
      [1280, 1400],
      [1920, 880],
    ]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({
        path: "test-results/profile-" + width + ".png",
        fullPage: true,
      });
      const panel = await page.locator("aside").boundingBox();
      const caption = await page.locator("aside footer").boundingBox();
      for (const label of await page.locator(".map text").all()) {
        const rect = await label.boundingBox();
        expect(rect.x).toBeGreaterThan(panel.x);
        expect(rect.x + rect.width).toBeLessThan(panel.x + panel.width);
        expect(rect.y + rect.height).toBeLessThan(caption.y);
      }
    }
    await click(page, "← My trips");
    await page
      .getByRole("button", { name: new RegExp(trip.title) })
      .first()
      .click();
    await page.getByLabel("Email address").fill(guest.email);
    await click(page, "Send invitation");
    await expect(page.getByText("Pending invitations")).toBeVisible();
    const audit = async (p) => {
      const result = await new AxeBuilder({ page: p })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      ).toEqual([]);
    };
    await audit(page);
    await mail("invite");
    await expect(other.getByText("Accept invitation")).toBeVisible();
    await audit(other);
    await click(other, "Accept invitation");
    await expect(
      other.getByRole("heading", { name: trip.title }),
    ).toBeVisible();
    await expect(page.getByText("Members (2)")).toBeVisible({ timeout: 2000 });
    await audit(page);
    await click(other, "Your profile");
    await other.getByLabel("Display name").fill("Noor Day");
    await click(other, "Save changes");
    await expect(
      page.getByRole("group", { name: "Manage Noor Day" }),
    ).toBeVisible({ timeout: 2000 });
    await click(other, "← My trips");
    await other
      .getByRole("button", { name: new RegExp(trip.title) })
      .first()
      .click();
    await expect(other.getByText("Members (2)")).toBeVisible();
    await click(page, "Make editor");
    await expect(other.getByRole("button", { name: "Edit trip" })).toBeVisible({
      timeout: 2000,
    });
    await click(page, "Edit trip");
    await page.getByLabel("Trip title").fill("Coastal paths");
    await click(page, "Save changes");
    await expect(
      other.getByRole("heading", { name: "Coastal paths" }),
    ).toBeVisible({ timeout: 2000 });
    await other.context().setOffline(true);
    await expect(other.getByText(/Offline. Reconnect/)).toBeVisible();
    await click(page, "Edit trip");
    await page.getByLabel("Trip title").fill("Cliff walks");
    await click(page, "Save changes");
    await expect(
      page.getByRole("heading", { name: "Cliff walks" }),
    ).toBeVisible();
    await other.context().setOffline(false);
    await expect(
      other.getByRole("heading", { name: "Cliff walks" }),
    ).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await click(page, "Remove");
    await expect(
      other.getByText("You no longer have access to this trip."),
    ).toBeVisible({ timeout: 1000 });
    await expect(other.getByText("Cliff walks")).toHaveCount(0);
  } finally {
    await context.close();
    smtp.close();
  }
});
