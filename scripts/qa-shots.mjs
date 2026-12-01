/* Temporary QA captures for the about + PPE redesign. */
import { chromium } from "@playwright/test";
import { join } from "node:path";

const base = "http://127.0.0.1:5173";
const root = process.cwd();
const browser = await chromium.launch();

async function capture({ name, section, width, height, mobile = false, states = false }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    isMobile: mobile,
    hasTouch: mobile
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("agrvai-mode", "creative");
      sessionStorage.setItem("agrvai-loader-skip", "1");
    } catch {
      /* ignore */
    }
  });

  const page = await context.newPage();
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));

  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForSelector("#" + section);
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(900);

  await page.addStyleTag({
    content: `
      main > *:not(#${section}) { display: none !important; }
      body > *:not(main) { display: none !important; }
      [data-reveal] { opacity: 1 !important; transform: none !important; }
      html, body { scroll-behavior: auto !important; }
    `
  });

  if (states) {
    await page.evaluate(() => {
      const table = document.querySelector("#ppeScheduleTable");
      const rows = table.querySelectorAll("tbody tr");
      const cells = rows[1].querySelectorAll("td");
      cells[0].classList.add("is-selected");
      rows[1].classList.add("is-current-slot");
      rows[1].querySelector(".ppe-now-badge").hidden = false;
      rows[2].querySelectorAll("td")[2].classList.add("is-complete");
      rows[2].querySelectorAll("td")[2].querySelector(".ppe-cell-status").textContent = "OK";
      const today = table.querySelectorAll("thead th")[3];
      today.classList.add("is-today");
      today.querySelector(".ppe-today-tag").hidden = false;
    });
  }

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(root, name), fullPage: true });

  const metrics = await page.evaluate((target) => {
    const doc = document.documentElement;
    const data = {
      pageOverflow: doc.scrollWidth > doc.clientWidth,
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth
    };
    if (target === "about") {
      const card = document.querySelector(".player-card").getBoundingClientRect();
      const file = document.querySelector(".player-file").getBoundingClientRect();
      data.card = { left: card.left, right: card.right, width: card.width, height: card.height };
      data.file = { left: file.left, right: file.right, width: file.width, height: file.height };
    }
    if (target === "ideas") {
      const scroller = document.querySelector(".ppe-schedule__scroll");
      const table = document.querySelector(".ppe-schedule__table");
      const hud = document.querySelector(".ppe-hud").getBoundingClientRect();
      data.scroller = { clientWidth: scroller.clientWidth, scrollWidth: scroller.scrollWidth };
      data.table = {
        width: table.getBoundingClientRect().width,
        rowHeights: [...table.querySelectorAll("tbody tr")].map(
          (row) => row.getBoundingClientRect().height
        )
      };
      data.hud = { height: hud.height };
    }
    return data;
  }, section);

  console.log(name, JSON.stringify({ errors, metrics }));

  if (section === "ideas") {
    await page.locator(".ppe-hud").screenshot({ path: join(root, name.replace(".png", "-hud.png")) });
    await page
      .locator(".ppe-schedule")
      .screenshot({ path: join(root, name.replace(".png", "-schedule.png")) });
  } else {
    await page
      .locator(".player-card")
      .screenshot({ path: join(root, name.replace(".png", "-card.png")) });
  }

  await context.close();
}

await capture({
  name: "qa-about-after.png",
  section: "about",
  width: 1440,
  height: 980
});
await capture({
  name: "qa-ideas-after.png",
  section: "ideas",
  width: 1440,
  height: 1020
});
await capture({
  name: "qa-ideas-after-states.png",
  section: "ideas",
  width: 1440,
  height: 1020,
  states: true
});
await capture({
  name: "qa-about-after-mobile.png",
  section: "about",
  width: 390,
  height: 900,
  mobile: true
});
await capture({
  name: "qa-ideas-after-mobile.png",
  section: "ideas",
  width: 390,
  height: 900,
  mobile: true
});

await browser.close();
