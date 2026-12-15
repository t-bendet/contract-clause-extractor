import { expect, type Page } from "@playwright/test";

export async function checkDemoGuide(page: Page) {
  const picker = page.getByRole("combobox");
  await picker.press("Shift+Tab");
  const summary = page.getByText("How the demo works", { exact: true });
  await expect(summary).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Pydantic/)).toBeVisible();
  await page.keyboard.press("Tab");
  const repo = page.getByRole("link", { name: /GitHub/ });
  await expect(repo).toBeFocused();
  await expect(repo).toBeInViewport();
  await expect(repo).toHaveAttribute("href", "https://github.com/t-bendet/contract-clause-extractor");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(repo).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(picker).toBeFocused();
}
