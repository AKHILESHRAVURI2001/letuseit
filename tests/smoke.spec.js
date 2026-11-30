// Opens every page at phone and desktop width. Fails on JS errors, horizontal scroll,
// or a missing way back to the home page.
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "registry.js"), "utf8"), ctx);
const tools = ctx.window.LETUSEIT_TOOLS || [];

const pages = [
  { name: "home", url: "./" },
  ...tools.map((t) => ({ name: t.path, url: t.path, tool: true })),
  { name: "404", url: "no-such-tool/deep/page/", missing: true }
];
const widths = [360, 1280];

for (const p of pages) {
  for (const w of widths) {
    test(`${p.name} @ ${w}px`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() !== "error" || /favicon|icons\.duckduckgo/.test(m.text())) return;
        if (p.missing && /status of 404/.test(m.text())) return; // the page itself and its root lookups
        errors.push(m.text());
      });
      await page.setViewportSize({ width: w, height: 800 });
      const res = await page.goto(p.url, { waitUntil: "networkidle" });
      expect(res.status()).toBe(p.missing ? 404 : 200);
      await expect(page.locator("h1")).toBeVisible();

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, "horizontal scroll").toBeLessThanOrEqual(0);

      if (p.tool) {
        const home = page.locator("#lui-bar a");
        // the bar is folded into a menu button
        await page.locator("#lui-bar .lui-menu").click();
        await expect(home).toBeVisible();
        expect(await home.getAttribute("href")).toMatch(/\/letuseit\/$/);
      }
      if (p.missing) {
        await expect(page.locator("#home")).toHaveAttribute("href", /\/letuseit\/$/);
      }
      expect(errors).toEqual([]);
    });
  }
}

test("home search, filters and pins", async ({ page }) => {
  test.skip(tools.length === 0, "no tools yet");
  await page.goto("./");
  const first = tools[0];
  // one typo still finds the tool
  const word = first.name.split(" ")[0].toLowerCase();
  const typo = word.length >= 4 ? word.slice(0, -2) + word.slice(-1) : word;
  await page.fill("#q", typo);
  await expect(page.locator(".card h3 a").first()).toHaveText(first.name);
  await page.fill("#q", "zzzzqqqq");
  await expect(page.locator(".empty")).toBeVisible();
  await page.fill("#q", "");
  await page.locator(".card .pin").first().click();
  await expect(page.locator(".nav-i", { hasText: "Pinned" })).toBeVisible();
});

test("Home bar can be dragged and remembers its spot", async ({ page }) => {
  test.skip(tools.length === 0, "no tools yet");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(tools[0].path);
  const bar = page.locator("#lui-bar");
  const grip = page.locator("#lui-bar .lui-grip");
  const g = await grip.boundingBox();
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(900, 200, { steps: 8 });
  await page.mouse.up();
  const before = await bar.boundingBox();
  expect(before.y).toBeLessThan(300);
  await page.reload();
  const after = await bar.boundingBox();
  expect(Math.abs(after.x - before.x)).toBeLessThan(3);
  expect(Math.abs(after.y - before.y)).toBeLessThan(3);
  await page.locator("#lui-bar .lui-grip").dblclick();
  expect((await bar.boundingBox()).y).toBeGreaterThan(700);
  // the menu button opens Home and the theme toggle; a plain click on Home still navigates
  await expect(page.locator("#lui-bar a")).toBeHidden();
  await page.locator("#lui-bar .lui-menu").click();
  await page.locator("#lui-bar a").click();
  await expect(page).toHaveURL(/\/letuseit\/$/);
});
