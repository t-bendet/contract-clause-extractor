import { expect, type Page } from "@playwright/test";

export async function expectJsonCopy(page: Page, expected: unknown) {
  const displayed = await page.getByRole("code").innerText();
  expect(JSON.parse(displayed)).toEqual(expected);
  await page.getByRole("button", { name: "Copy JSON" }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(displayed);
}
