import { expect, test } from "@playwright/test";
import { openAreas, skipLoader, trackConsole } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipLoader(page);
});

test("home carrega com o conteúdo do autor e sem erros de console", async ({ page }) => {
  const errors = trackConsole(page);
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);

  await expect(page).toHaveTitle("David Sousa");
  await expect(page.locator(".agrvai-loader")).toHaveCount(0);
  await expect(page.locator("#heroTitle")).toBeVisible();
  await expect(page.locator("#characterCanvas")).toBeVisible();
  await expect(page.locator("#about")).toContainText("David Da Silva Sousa");
  await expect(page.locator("#topNavLinks a")).toHaveCount(4);
  await expect(page.locator('#topNavLinks a[href="areas-de-conhecimento.html"]')).toHaveCount(1);
  await expect(page.locator("#dock .dock__item")).toHaveCount(5);
  await expect(page.locator('#dock a[href="areas-de-conhecimento.html"]')).toHaveCount(1);
  await expect(page.locator(".speech-bubble")).toHaveCount(0);

  expect(errors).toEqual([]);
});

test("hierarquia tipográfica combina títulos editoriais, leitura e detalhes pixel", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const fontFamilies = await page.evaluate(() => ({
    heading: getComputedStyle(document.querySelector("#heroTitle")!).fontFamily,
    body: getComputedStyle(document.querySelector("#about .lead")!).fontFamily,
    pixel: getComputedStyle(document.querySelector(".kicker")!).fontFamily,
    mode: getComputedStyle(document.querySelector(".mode-btn")!).fontFamily
  }));

  expect(fontFamilies.heading).toContain("Fraunces");
  expect(fontFamilies.body).toContain("Space Grotesk");
  expect(fontFamilies.pixel).toContain("Pixelify Sans");
  expect(fontFamilies.mode).toContain("Space Grotesk");
});

test("conteúdo textual continua visível se o JavaScript não iniciar", async ({ page }) => {
  await page.route(/\/main\.js(?:\?.*)?$/, (route) => route.abort());
  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.locator("#heroTitle")).toBeVisible();
  await expect(page.locator("#aboutTitle")).toBeVisible();
  await expect
    .poll(() => page.locator("#aboutTitle").evaluate((heading) => getComputedStyle(heading).opacity))
    .toBe("1");
});

test("título aparece na primeira tela em janela pequena", async ({ page }) => {
  await page.setViewportSize({ width: 750, height: 520 });
  await page.goto("/", { waitUntil: "networkidle" });

  const title = await page.locator("#heroTitle").boundingBox();
  if (!title) throw new Error("O título não foi encontrado na tela.");
  expect(title.y).toBeGreaterThanOrEqual(0);
  expect(title.y + title.height).toBeLessThan(520);
  await expect(page.locator("#characterCanvas")).toBeVisible();
});

test("áreas de conhecimento carregam com cinco cartuchos", async ({ page }) => {
  const errors = trackConsole(page);
  await openAreas(page);

  await expect(page.locator("#consoleTop a[data-subject]")).toHaveCount(5);
  await expect(page.locator('#consoleTop a[data-subject="linguagens"]')).toHaveCount(1);
  await expect(page.locator('#consoleTop a[data-subject="senai"]')).toHaveCount(1);
  await expect(page.locator("#nivelTitle")).toBeVisible();
  await expect(page.locator(".pellet-nav a")).toHaveCount(2);

  expect(errors).toEqual([]);
});

test("sem overflow horizontal em 1920, 1440 e 390", async ({ page }) => {
  const errors = trackConsole(page);
  const sizes = [
    { width: 1920, height: 1080 },
    { width: 1440, height: 900 },
    { width: 390, height: 844 }
  ];

  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(homeOverflow, `home @ ${size.width}`).toBeLessThanOrEqual(1);

    await openAreas(page);
    const areasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(areasOverflow, `áreas @ ${size.width}`).toBeLessThanOrEqual(1);
  }

  expect(errors).toEqual([]);
});

test("loader desativado entrega a home pronta para uso", async ({ page }) => {
  const errors = trackConsole(page);
  await page.addInitScript(() => localStorage.removeItem("agrvai-loader-skip"));
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.locator(".agrvai-loader")).toHaveCount(0);
  await expect(page.locator("#heroTitle")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__agrvaiLoaderDone))
    .toBe(true);

  expect(errors).toEqual([]);
});
