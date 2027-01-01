import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: /mobile-layout\.spec\.ts/,
  use: { headless: true },
});
