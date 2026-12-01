import { chromium } from "@playwright/test";

const browser = await chromium.launch();

for (const mode of ["reduce", "no-preference"]) {
  const context = await browser.newContext({ reducedMotion: mode, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const logs = [];
  page.on("console", (message) => logs.push(`${message.type()}: ${message.text()}`));
  await page.addInitScript(() => {
    localStorage.removeItem("agrvai-loader-skip");
    sessionStorage.removeItem("agrvai-booted");
  });
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  const started = Date.now();
  let sawOverlay = false;
  let sawStart = false;
  let goneAt = 0;
  for (let i = 0; i < 60; i += 1) {
    const state = await page.evaluate(() => ({
      overlay: Boolean(document.querySelector(".agrvai-loader")),
      start: Boolean(document.querySelector("[data-loader-start]:not([hidden])")),
      done: Boolean(window.__agrvaiLoaderDone)
    }));
    if (state.overlay) sawOverlay = true;
    if (state.start) sawStart = true;
    if (sawOverlay && !state.overlay && !goneAt) goneAt = Date.now() - started;
    if (state.done && !state.overlay) break;
    await page.waitForTimeout(100);
  }
  console.log(mode, JSON.stringify({ sawOverlay, sawStart, goneAt, logs: logs.filter((l) => l.startsWith("error")) }));
  await context.close();
}

await browser.close();
