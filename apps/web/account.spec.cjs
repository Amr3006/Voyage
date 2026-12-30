const { test, expect } = require("@playwright/test");
const { SMTPServer } = require("smtp-server");
const PostalMime = require("postal-mime");
const { AxeBuilder } = require("@axe-core/playwright");
const { randomUUID } = require("node:crypto");

test("Trip lifecycle and TC-AUTH-001.4, 002.3, 006.3, 007.1, 008.4 and TC-USR-001.3", async ({
  page,
  browserName,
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
    // macOS WebKit uses Option-Tab to include buttons in keyboard traversal.
    await page.keyboard.press(
      browserName === "webkit" && process.platform === "darwin"
        ? "Alt+Tab"
        : "Tab",
    );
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
    await expect(
      page.getByRole("heading", { name: /Your profile/i }),
    ).toBeFocused();
    await expect(
      page.getByRole("button", { name: "Resend verification email" }),
    ).toBeVisible();
    await audit();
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
    await page.screenshot({
      path: "test-results/dashboard.png",
      animations: "disabled",
    });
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

test("TC-RT-001.1 TC-RT-003.1 TC-MEM-003.1 TC-SET-003.3 two travellers share a trip", async ({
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
      [320, 740],
      [390, 844],
      [768, 1024],
      [1280, 1400],
      [1920, 880],
    ]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({
        path: "test-results/profile-" + width + ".png",
        fullPage: true,
      });
      await expect(page.locator(".expedition")).toHaveCount(0);
      await expect(
        page.getByRole("form", { name: "Profile settings" }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Regional preferences" }),
      ).toBeVisible();
      const cover = await page.locator(".profile-cover").boundingBox();
      const avatar = await page.locator(".identity .avatar").boundingBox();
      expect(avatar.width).toBeGreaterThanOrEqual(88);
      expect(avatar.y).toBeLessThan(cover.y + cover.height);
      expect(avatar.y + avatar.height).toBeGreaterThan(cover.y + cover.height);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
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
    await click(other, "Day planner");
    await expect(
      other.getByText("No stops planned for this day."),
    ).toBeVisible();
    await expect(other.getByRole("button", { name: "Add stop" })).toHaveCount(
      0,
    );
    await click(page, "Day planner");
    await click(page, "Add stop");
    await page.getByLabel("Stop title").fill("Sunrise hike");
    await click(page, "Save stop");
    await expect(
      other.getByRole("button", { name: "1. Sunrise hike" }),
    ).toBeVisible({ timeout: 2000 });
    await click(page, "Overview");
    await click(other, "Overview");
    // A viewer can respond to their own receipt without becoming an editor.
    await click(page, "Expenses");
    await click(other, "Expenses");
    await click(page, "Record payment");
    await page.getByLabel("Payment amount").fill("1");
    await click(page, "Save payment");
    const inbox = other.getByRole("button", { name: /Notifications · [1-9]/ });
    await inbox.click();
    await expect(other.getByText(/settlement requested/)).toBeVisible();
    await click(other, "Mark all as read");
    await other
      .getByRole("button", { name: /Notifications · 0 unread/ })
      .click();
    await expect(
      other.getByRole("button", { name: "Confirm receipt" }),
    ).toBeVisible();
    for (const name of ["Cancel payment", "Add expense", "Record payment"])
      await expect(other.getByRole("button", { name })).toHaveCount(0);
    other.once("dialog", (dialog) => dialog.accept());
    await click(other, "Reject payment");
    await expect(page.getByText("Payment rejected.")).toBeVisible();
    await click(page, "Overview");
    await click(other, "Overview");
    await click(page, "Make editor");
    await expect(other.getByRole("button", { name: "Edit trip" })).toBeVisible({
      timeout: 2000,
    });
    await click(page, "Expenses");
    await click(other, "Expenses");
    await click(page, "Add expense");
    await page.getByLabel("Expense title").fill("Ferry");
    await page.getByLabel("Amount ·").fill("20");
    await click(page, "Save expense");
    await other.setViewportSize({ width: 375, height: 780 });
    await other.emulateMedia({ reducedMotion: "reduce" });
    const suggestion = other.getByRole("button", { name: "Use suggestion" });
    await suggestion.focus();
    await other.keyboard.press("Enter");
    await expect(
      other.getByRole("dialog", { name: "Record payment" }),
    ).toBeVisible();
    await other.keyboard.press("Escape");
    await expect(suggestion).toBeFocused();
    await other.keyboard.press("Enter");
    await other.screenshot({ path: "test-results/payment-mobile.png" });
    await other.getByText("Method and note (optional)").click();
    const note = other.getByLabel("Payment note (optional)");
    await note.fill("Ferry");
    const noteBox = await note.boundingBox();
    const saveBox = await other
      .getByRole("button", { name: "Save payment" })
      .boundingBox();
    expect(saveBox.y).toBeGreaterThanOrEqual(noteBox.y + noteBox.height);
    await expect(other.getByRole("dialog")).toHaveJSProperty("scrollLeft", 0);

    await expect(other.getByLabel("Payment amount")).toHaveValue(/^10(\.0+)?$/);
    await audit(other);
    await click(other, "Save payment");
    await expect(other.getByText("Awaiting confirmation")).toBeVisible();
    await expect(page.locator(".ledger aside")).toContainText("Net +10");
    await expect(
      page.getByRole("button", { name: "Confirm receipt" }),
    ).toBeVisible();
    await page.screenshot({
      path: "test-results/payment-pending.png",
      fullPage: true,
    });
    page.once("dialog", (d) => d.accept());
    await click(page, "Confirm receipt");
    await expect(other.getByText("All settled")).toBeVisible();
    await expect(other.getByText("Payment confirmed.")).toBeVisible();
    await expect(other.locator(".ledger aside")).toContainText("Settled 10");
    await page.getByText("Compare balances").click();
    await expect(
      page.getByRole("table", { name: "Amounts in EUR" }),
    ).toBeVisible();
    await audit(page);
    await other.setViewportSize({ width: 1280, height: 720 });
    await click(page, "Overview");
    await click(other, "Overview");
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

test("TC-TRP-003.3 TC-ITN-001.3 TC-ITN-002.3 TC-ITN-003.3 TC-ITN-003.4 TC-ITN-004.2 TC-ITN-006.2 TC-MAP-001.1 TC-MAP-002.3 TC-MAP-005.1 TC-PLC-001.3 plan a day", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(140000);
  // The preceding browser journeys share this API's loopback IP window.
  // Reserve room for the planner and registration without changing limits.
  const probe = await page.request.get("http://127.0.0.1:3310/v1/users/me");
  const remaining = Number(probe.headers()["ratelimit-remaining"]);
  const reset = Number(
    probe.headers()["ratelimit-reset"] ?? probe.headers()["retry-after"],
  );
  if (remaining < 170 && reset > 0)
    await new Promise((resolve) => setTimeout(resolve, (reset + 1) * 1000));

  const smtp = new SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    onData(stream, _, done) {
      stream.on("end", done);
      stream.resume();
    },
  });
  await new Promise((resolve) => smtp.listen(3312, "127.0.0.1", resolve));
  try {
    const { owner, trip } = require("../../tools/demo.cjs")();
    const post = async (path, body, access) => {
      const res = await page.request.post("/api/" + path, {
        data: body,
        headers: {
          origin: baseURL,
          "x-voyage-csrf": "1",
          ...(access ? { authorization: "Bearer " + access } : {}),
        },
      });
      expect(res.status()).toBe(201);
      return res.json();
    };
    const { accessToken } = await post("auth/register", owner);
    const { id } = await post(
      "trips",
      {
        ...trip,
        endDate: "2090-05-08",
        destinationLat: 44.12,
        destinationLng: 9.73,
      },
      accessToken,
    );
    for (const [n, title] of [
      "Harbour",
      "Terraces",
      "Lighthouse",
      "Bay",
      "Lookout",
    ].entries())
      await post(
        "trips/" + id + "/itinerary-items",
        {
          title,
          dayDate: trip.startDate,
          lat: 44.06 + n * 0.025,
          lng: 9.85 - n * 0.045,
          ...(!n ? { startTime: "08:30", durationMinutes: 90 } : {}),
        },
        accessToken,
      );
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const audit = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      ).toEqual([]);
    };
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/");
    await page
      .getByRole("button", { name: new RegExp(trip.title) })
      .first()
      .click();
    await btn("Notes & lists").click();
    await page.getByLabel("Note title").fill("Trail guide");
    await page
      .getByLabel(/Markdown/)
      .fill("**Pack** <script>window.invalid=true</script>");
    await btn("Add note").click();
    await expect(page.getByText("Pack", { exact: true })).toBeVisible();
    await expect(page.locator(".ledger script")).toHaveCount(0);
    await btn("Pin").click();
    await expect(btn("Unpin")).toBeVisible();
    await page.getByLabel("List title").fill("Kit");
    await btn("Create checklist").click();
    await page.getByLabel("New item").fill("Boots");
    await btn("Add item").click();
    await page.getByRole("checkbox", { name: "Boots" }).check();
    await expect(page.getByText("1 of 1 packed or done")).toBeVisible();
    await audit();
    await btn("Expenses").click();
    await btn("Add expense").click();
    await page.getByLabel("Expense title").fill("Taxi");
    const unit = page.getByLabel("Expense currency");
    const original = await unit.inputValue();
    await unit.fill(original === "JPY" ? "USD" : "JPY");
    await btn("Check local rate").click();
    await expect(page.getByText(/No suggestion available/)).toBeVisible();
    await page.getByLabel(/Confirm manual rate/).fill("0.00670000");
    await page.getByLabel("Amount ·").fill("12000");
    await expect(page.getByText(/Converted total/)).toBeVisible();
    await unit.fill(original);
    await page.getByLabel("Amount ·").fill("12");
    const method = page.getByLabel("Split method");
    const splitValue = page.locator(".ledger fieldset input[inputmode]");
    await expect(btn("Save expense")).toBeEnabled();
    await method.selectOption("exact");
    await splitValue.fill("11");
    await expect(btn("Save expense")).toBeDisabled();
    await splitValue.fill("12");
    await expect(btn("Save expense")).toBeEnabled();
    await method.selectOption("shares");
    await splitValue.fill("0");
    await expect(btn("Save expense")).toBeDisabled();
    await splitValue.fill("3");
    await expect(btn("Save expense")).toBeEnabled();
    await method.selectOption("percent");
    await page.locator(".ledger fieldset input[inputmode]").fill("100");
    await audit();
    await btn("Save expense").click();
    await expect(page.locator(".ledger aside")).toContainText("Paid 12");
    await btn("Edit expense").click();
    await page.getByLabel("Expense title").fill("Taxi ride");
    await btn("Save expense").click();
    await expect(page.getByText("Taxi ride", { exact: true })).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await btn("Delete expense").click();
    await btn("Restore expense").click();
    await expect(btn("Edit expense")).toBeVisible();
    await btn("Overview").click();
    // Exercise progressive disclosure without writing additional expenses.
    const expenseRoute = "**/expenses?limit=100*";
    const expenseIds = Array.from({ length: 51 }, () => randomUUID());
    await page.route(expenseRoute, async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      body.data = expenseIds.map((id, index) => ({
        ...body.data[0],
        id,
        title: "Journey " + (index + 1),
      }));
      await route.fulfill({ response, json: body });
    });
    await btn("Expenses").click();
    await expect(page.locator(".charge")).toHaveCount(25);
    await btn("Show more expenses").click();
    await expect(page.locator(".charge")).toHaveCount(50);
    await expect(page.locator(".charge").nth(25)).toBeFocused();
    await btn("Show more expenses").click();
    await expect(page.locator(".charge")).toHaveCount(51);
    await expect(page.locator(".charge").last()).toBeFocused();
    await page.unroute(expenseRoute);
    await btn("Day planner").click();
    await expect(page.locator(".rail button")).toHaveCount(8);
    await btn("Add stop").click();
    await page.getByLabel("Stop title").fill("Breakfast");
    await page.getByLabel("Start time").fill("09:00");
    await page.getByLabel("End time").fill("09:40");
    await page.getByLabel("Latitude").fill("44.18");
    await page.getByLabel("Longitude").fill("9.61");
    await btn("Save stop").click();
    await expect(page.getByText("Time overlap")).toHaveCount(2);
    await expect(btn("Fit map")).toBeVisible({ timeout: 10000 });
    await expect(page.locator(".pin")).toHaveCount(6);
    await page.getByLabel("Route mode").selectOption("cycling");
    await expect(page.getByText(/Straight-line estimate/)).toBeVisible();
    await page.screenshot({ path: "test-results/planner.png", fullPage: true });
    await btn("Stop 2 · Terraces").click();
    await expect(btn("2. Terraces")).toBeFocused();
    await btn("1. Harbour").click();
    await expect(btn("Stop 1 · Harbour")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await audit();
    await btn("Edit trip").click();
    await page.getByLabel("Start date").fill("2090-05-03");
    await btn("Save changes").click();
    await expect(btn("Undo date change")).toBeVisible();
    await btn("Day planner").click();
    await page.locator(".rail button").filter({ hasText: "Ideas" }).click();
    await expect(page.getByText("Outside dates")).toHaveCount(6);
    await btn("Undo date change").click();
    await expect(page.getByText("Dates restored.")).toBeVisible();
    await btn("Day planner").click();
    await expect(page.locator(".rail button")).toHaveCount(8);
    await page.locator(".rail button").first().click();
    await expect(btn("1. Harbour")).toBeVisible();
    await expect(btn("2. Terraces")).toBeVisible();
    await expect(page.getByText("Outside dates")).toHaveCount(0);
    await btn("Move Terraces up").press("Enter");
    await expect(btn("1. Terraces")).toBeVisible();
    await page
      .locator(".timeline")
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    const handle = await btn("Drag Terraces").boundingBox();
    const target = await btn("2. Harbour").boundingBox();
    await page.mouse.move(handle.x + 8, handle.y + 12);
    await page.mouse.down();
    await page.mouse.move(handle.x + 8, target.y + 10, { steps: 16 });
    await expect(page.locator(".drop-here")).toContainText("Harbour");
    await page.mouse.up();
    await expect(btn("1. Harbour")).toBeVisible();
    await page.getByLabel("Move Terraces to day").selectOption("");
    await expect(btn("1. Terraces")).toBeVisible();
    await btn("Delete").click();
    await btn("Undo").click();
    await expect(btn("1. Terraces")).toBeVisible();
    await btn("Edit").click();
    await page.getByLabel("Stop title").fill("Vineyard");
    await btn("Save stop").click();
    await expect(btn("1. Vineyard")).toBeVisible();
    const queries = [];
    page.on("request", (req) => {
      if (req.url().includes("/geo/places/search")) queries.push(req.url());
    });
    await page
      .getByLabel("Find a city or town")
      .pressSequentially("Genoa", { delay: 35 });
    await btn("Save Genoa").first().click();
    expect(queries).toHaveLength(1);
    await expect(page.locator(".saved-pin")).toHaveCount(1);
    await btn("Add to Ideas").click();
    await btn("Save stop").click();
    await expect(btn("2. Genoa")).toBeVisible();
    await page
      .locator(".plan-map")
      .click({ button: "right", position: { x: 120, y: 120 } });
    await expect(page.getByLabel("Latitude")).not.toHaveValue("");
    await btn("Cancel").click();
    await btn("＋ Enter place manually").click();
    await page.getByLabel("Place name").fill("Cliff");
    await page.getByLabel("Latitude").fill("44.153");
    await page.getByLabel("Longitude").fill("9.72");
    await btn("Save place").click();
    await expect(page.getByText("Saved places (2)")).toBeVisible();
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole("link", { name: "Map and places ↓" }).click();
    await expect(page.locator("#trip-map")).toBeFocused();
    await page.getByRole("link", { name: "Back to stops ↑" }).click();
    await expect(page.locator("#day-stops")).toBeFocused();
    await page.locator("#day-stops").evaluate((el) => el.blur());
    await page.screenshot({
      path: "test-results/planner-mobile.png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
    await audit();
    // TC-MAP-001.2 local rendering probe only. Avoid creating 300 real places.
    await btn("Overview").click();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.route("**/places?limit=100*", (route) => {
      const start = Number(
        new URL(route.request().url()).searchParams.get("cursor"),
      );
      return route.fulfill({
        json: {
          data: Array.from({ length: 100 }, (_, index) => {
            const n = index + start;
            return {
              name: "Pin " + n,
              id: "test-" + n,
              lat: 43 + (n % 15) * 0.1,
              lng: 9 + Math.floor(n / 15) * 0.1,
            };
          }),
          page: {
            limit: 100,
            nextCursor: start === 200 ? null : String(start + 100),
          },
        },
      });
    });
    await btn("Day planner").click();
    await expect(page.locator(".saved-pin")).toHaveCount(300);
    await expect(btn("Fit map")).toBeVisible();
    await page.locator(".plan-map").scrollIntoViewIfNeeded();
    const box = await page.locator(".plan-map").boundingBox();
    await page.mouse.move(box.x + 130, box.y + 140);
    await page.mouse.down();
    const frames = page.evaluate(
      () =>
        new Promise((resolve) => {
          const begin = performance.now();
          let count = 0;
          function tick(t) {
            count++;
            if (t - begin > 1000)
              resolve(Math.round((1000 * count) / (t - begin)));
            else requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }),
    );
    await page.mouse.move(box.x + 320, box.y + 210, { steps: 70 });
    await page.mouse.up();
    console.log(
      "300 saved pins, headless browser rAF/s during pan:",
      await frames,
    );
    expect(errors).toEqual([]);
  } finally {
    smtp.close();
  }
});

test("Registration from the advertised loopback address uses the trusted origin", async ({
  page,
  baseURL,
}) => {
  const local = baseURL.replace("localhost", "127.0.0.1");
  await page.goto(local + "/register?from=local");
  await expect(page).toHaveURL(baseURL + "/register?from=local");
  await page.getByLabel("Display name").fill("River");
  await page.getByLabel("Email address").fill(randomUUID() + "@example.test");
  await page.getByLabel("Password", { exact: true }).fill("Blue canoe in May");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "My trips" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "My trips" })).toBeVisible();
  const blocked = await page.request.post("/api/auth/register", {
    headers: { origin: local, "x-voyage-csrf": "1" },
    data: {},
  });
  expect(blocked.status()).toBe(403);
});

test("TC-A11Y-001.3 narrow account reflow and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 780 });
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    if (width === 320)
      await page.screenshot({
        path: "test-results/login-narrow.png",
        fullPage: true,
      });
    await page.addStyleTag({
      content: "body, button, label, input, p {font-size: 24px !important}",
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    const submit = page.getByRole("button", { name: "Sign in", exact: true });
    expect(
      await submit.evaluate((el) =>
        parseFloat(getComputedStyle(el).transitionDuration),
      ),
    ).toBeLessThan(0.01);
  }
});
