import { chromium } from "@playwright/test";

const base = process.argv[2] || "http://127.0.0.1:5173/";
const browser = await chromium.launch();

for (const reducedMotion of ["no-preference", "reduce"]) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion
  });
  await context.addInitScript(() => localStorage.setItem("agrvai-loader-skip", "1"));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);

  await page.locator(".pacdot").last().click({ force: true });
  await page.waitForTimeout(2200);
  const world = await page.evaluate(() => ({
    y: Math.round(scrollY),
    top: Math.round(document.getElementById("world").getBoundingClientRect().top),
    bodyH: document.documentElement.scrollHeight
  }));

  await page.locator('a[href="#tetris"]').first().click({ force: true });
  await page.waitForTimeout(2200);
  const win = await page.evaluate(() => ({
    y: Math.round(scrollY),
    top: Math.round(document.getElementById("tetris").getBoundingClientRect().top)
  }));

  console.log(reducedMotion, JSON.stringify({ world, win, errors }));
  await context.close();
}

await browser.close();
