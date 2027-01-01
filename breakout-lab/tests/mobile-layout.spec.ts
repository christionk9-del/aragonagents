import { test, expect } from "@playwright/test";

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";

async function assertNoOverflow(page: import("@playwright/test").Page, path: string) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(overflow, `${path} overflow`).toBeLessThanOrEqual(1);
  await expect(page.getByText("SIMULATION ONLY — NO BROKER CONNECTION").first()).toBeVisible();
}

test("mobile landing, auth, and workspace pages have no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/login", "/register"]) {
    await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
    await assertNoOverflow(page, path);
  }

  const email = `mobile-${Date.now()}@example.com`;
  await page.goto(`${base}/register`, { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password (8+ characters)").fill("password12");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/checkout");
  await page.getByRole("button", { name: "Complete sandbox test checkout" }).click();
  await page.waitForURL("**/app**");
  await assertNoOverflow(page, "/app");

  for (const path of ["/app/datasets", "/app/runs", "/app/compare", "/app/docs"]) {
    await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
    await assertNoOverflow(page, path);
  }
});
