import { expect, test } from "@playwright/test";
import { openAreas, skipLoader, trackConsole } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipLoader(page);
});

test("modo foco e visualização em grade persistem no reload", async ({ page }) => {
  const errors = trackConsole(page);
  await openAreas(page);

  await page.locator('.mode-switch [data-mode="focus"]').click();
  await expect(page.locator("body")).toHaveAttribute("data-mode", "focus");
  await page.locator('[data-view="roster"]').click();
  await expect(page.locator("body")).toHaveAttribute("data-view", "roster");

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("body")).toHaveAttribute("data-mode", "focus");
  await expect(page.locator("body")).toHaveAttribute("data-view", "roster");

  expect(errors).toEqual([]);
});

test("busca e filtro reduzem os cartuchos e podem ser limpos", async ({ page }) => {
  const errors = trackConsole(page);
  await openAreas(page);

  await page.locator("#subjectSearch").fill("matemática");
  await expect(page.locator("#consoleTop a[data-subject]")).toHaveCount(1);
  await expect(page.locator('#consoleTop a[data-subject="matematica"]')).toHaveCount(1);

  await page.locator("#subjectSearch").fill("");
  await expect(page.locator("#consoleTop a[data-subject]")).toHaveCount(5);

  await page.locator("#subjectFilter").selectOption("senai");
  await expect(page.locator("#consoleTop a[data-subject]")).toHaveCount(2);
  await expect(page.locator('#consoleTop a[data-subject="senai"]')).toHaveCount(1);
  await expect(page.locator('#consoleTop a[data-subject="matematica"]')).toHaveCount(1);

  await page.locator("#subjectFilter").selectOption("all");
  await page.locator("#subjectSort").selectOption("name");
  const names = await page
    .locator("#consoleTop a[data-subject]")
    .evaluateAll((cards) => cards.map((card) => card.getAttribute("data-subject")));
  expect(names).toHaveLength(5);
  expect(names[0]).toBe("humanas");

  expect(errors).toEqual([]);
});

test("grade mostra os cinco cartuchos e a prateleira volta", async ({ page }) => {
  const errors = trackConsole(page);
  await openAreas(page);

  await page.locator('[data-view="roster"]').click();
  await expect(page.locator("body")).toHaveAttribute("data-view", "roster");
  await expect(page.locator("#rosterGrid")).toBeVisible();
  await expect(page.locator("#rosterGrid a[data-subject]")).toHaveCount(5);
  await expect(page.locator("#consoleShelf")).toBeHidden();

  await page.locator('[data-view="shelf"]').click();
  await expect(page.locator("#consoleShelf")).toBeVisible();
  await expect(page.locator("#rosterGrid")).toBeHidden();

  expect(errors).toEqual([]);
});

test("som do portfólio desliga, persiste no reload e volta a ligar", async ({ page }) => {
  const errors = trackConsole(page);
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);

  const sound = page.locator('[data-dock="sound"]');
  /* default is OFF; first click turns it on, the second turns it off */
  await sound.click();
  await page.waitForTimeout(150);
  await sound.click();
  await page.waitForTimeout(150);
  await expect(sound).toHaveClass(/is-muted/);

  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await expect(sound).toHaveClass(/is-muted/);

  await sound.click();
  await page.waitForTimeout(150);
  await expect(sound).not.toHaveClass(/is-muted/);

  expect(errors).toEqual([]);
});
