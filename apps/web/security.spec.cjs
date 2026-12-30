const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");
const { randomUUID } = require("node:crypto");
test("TC-AUTH-008.4 isolate remote revocation and sign out everywhere", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(60000);
  const other = await browser.newPage({ baseURL });
  const email = randomUUID() + "@example.test";
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  async function sign(p, register = false) {
    await p.goto(register ? "/register" : "/login");
    if (register) await p.getByLabel("Display name").fill("Traveller");
    await p.getByLabel("Email address").fill(email);
    await p.getByLabel("Password", { exact: true }).fill("Alpine lakes in May");
    await click(p, register ? "Create account" : "Sign in");
    await expect(p.getByRole("button", { name: "Your profile" })).toBeVisible();
  }
  try {
    await sign(page, true);
    await sign(other);
    await click(page, "Your profile");
    await page.setViewportSize({ width: 320, height: 800 });
    await click(page, "View AI preferences");
    await expect(page.getByText(/saved place names/)).toBeVisible();
    await click(page, "Turn AI on");
    await click(page, "Run local check");
    await expect(page.getByText(/Check passed using/)).toBeVisible();
    await click(page, "Turn AI off");
    await expect(page.getByText("AI is off.")).toBeVisible();
    await click(page, "View active sessions");
    await expect(page.locator(".session-row")).toHaveCount(2);
    await expect(page.getByText(/This session/)).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await page.screenshot({
      path: "test-results/security-320.png",
      fullPage: true,
    });
    page.on("dialog", (d) => d.accept());
    await click(page, "Delete account");
    await expect(page.getByText(/Deletion scheduled for/)).toBeVisible();
    await page.reload();
    await click(page, "Cancel account deletion");
    await expect(
      page.getByRole("button", { name: "Delete account" }),
    ).toBeVisible();
    await click(page, "View active sessions");
    await page.getByRole("button", { name: /Revoke session/ }).click();
    await expect(page.locator(".session-row")).toHaveCount(1);
    await other.reload();
    await expect(
      other.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await page.reload();
    await click(page, "View active sessions");
    await expect(page.getByText(/This session/)).toBeVisible();
    await sign(other);
    await click(page, "Sign out everywhere");
    await expect(
      page.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await other.reload();
    await expect(
      other.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeVisible();
  } finally {
    await other.close();
  }
});

test("TC-AUTH-003.4 Google redirect, PKCE and web session with simulated exchange", async ({
  page,
  baseURL,
}) => {
  const { createHash } = require("node:crypto");
  let authorize;
  await page.route("https://accounts.google.com/**", async (route) => {
    authorize = new URL(route.request().url()).searchParams;
    expect(authorize.get("redirect_uri")).toBe(baseURL + "/");
    expect(authorize.get("code_challenge_method")).toBe("S256");
    // WebKit cannot fulfill intercepted requests with a 302.
    const callback = new URL("/", baseURL);
    callback.searchParams.set("code", "fixture");
    callback.searchParams.set("state", authorize.get("state"));
    await route.fulfill({
      contentType: "text/html",
      body: `<script>location.replace(${JSON.stringify(callback.href)})</script>`,
    });
  });
  await page.route("**/api/auth/oauth/google", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.nonce).toBe(authorize.get("nonce"));
    expect(
      createHash("sha256").update(body.codeVerifier).digest("base64url"),
    ).toBe(authorize.get("code_challenge"));
    const response = await route.fetch({
      url: baseURL + "/api/auth/register",
      data: {
        platform: "web",
        email: randomUUID() + "@example.test",
        displayName: "Traveller",
        password: "Alpine lakes in May",
      },
    });
    await route.fulfill({ response, status: 200 });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(
    page.getByRole("button", { name: "Your profile" }),
  ).toBeVisible();
  await expect(page).toHaveURL(baseURL + "/");
  expect(
    await page.evaluate(() => sessionStorage.getItem("voyage-google")),
  ).toBeNull();
});
