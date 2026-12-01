import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export function trackConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

export async function skipLoader(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem("agrvai-loader-skip", "1");
    /* Clear once per tab so reload-persistence tests stay meaningful. */
    if (!sessionStorage.getItem("__agrvai-test-cleared")) {
      sessionStorage.setItem("__agrvai-test-cleared", "1");
      localStorage.removeItem("agrvai-knowledge-v1");
      localStorage.removeItem("agrvai-arcade-v1");
      localStorage.removeItem("agrvai-sound-enabled");
      localStorage.removeItem("agrvai-ppe-game-v1");
      localStorage.removeItem("ppe-materias-v1");
    }
  });
}

export async function openAreas(page: Page): Promise<void> {
  await page.goto("/areas-de-conhecimento.html", { waitUntil: "networkidle" });
  await expect(page.locator("#consoleTop a[data-subject]")).toHaveCount(5);
}
