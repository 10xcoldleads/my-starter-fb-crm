// A ready-made Playwright test for your CRM.
// It proves the whole chain works: save a lead -> read it back -> see it in the popup.
//
// HOW TO RUN:
//   1. Put your live Worker URL below (the same one in content.js / popup.js).
//   2. From your project folder, run:  npx playwright test
//
// Or just tell Claude Code: "run my Playwright tests" — it does it for you.

const { test, expect } = require("@playwright/test");
const path = require("path");

// 👇 paste your deployed Worker URL here (e.g. https://my-facebook-crm.<you>.workers.dev)
const API_URL = process.env.API_URL || "https://YOUR-WORKER-URL.workers.dev";

test("API saves a lead and reads it back", async ({ request }) => {
  const lead = {
    fbId: "test-" + Date.now(),
    name: "Playwright Test Lead",
    profileUrl: "https://www.facebook.com/test.lead",
    source: "facebook",
  };

  // save
  const post = await request.post(`${API_URL}/leads`, { data: lead });
  expect(post.status()).toBe(200);
  expect((await post.json()).ok).toBe(true);

  // read back — our lead should be in the list
  const get = await request.get(`${API_URL}/leads`);
  expect(get.status()).toBe(200);
  const { leads } = await get.json();
  expect(leads.some((l) => l.fb_id === lead.fbId)).toBe(true);
});

test("API rejects a lead with no name", async ({ request }) => {
  const res = await request.post(`${API_URL}/leads`, { data: { fbId: "x" } });
  expect(res.status()).toBe(400);
});

test("popup lists saved leads", async ({ page }) => {
  // open the real popup file in the browser
  await page.goto("file://" + path.resolve(__dirname, "../extension/popup.html"));
  // the popup fetches your live API on load; wait for the count to update
  await expect(page.locator("#count")).toContainText("lead", { timeout: 10000 });
  // at least one lead row should render
  expect(await page.locator("#list li").count()).toBeGreaterThan(0);
});
