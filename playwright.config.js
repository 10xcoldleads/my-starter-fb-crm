// Minimal Playwright config so `npx playwright test` finds the tests in /tests.
// Set your live Worker URL once and every test uses it:  API_URL=https://… npx playwright test
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 30000,
  use: { headless: true },
  reporter: "list",
});
