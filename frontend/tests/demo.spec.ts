import { expect, test } from "@playwright/test";

test("the static demo shows the saved NDA analysis without live extraction", async ({ page }) => {
  const extractionRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/extract") {
      extractionRequests.push(request.url());
    }
  });

  await page.goto("/");
  await expect(page.getByText(/Claude generated .* in advance/)).toBeVisible();
  const nda = page.getByRole("region", { name: "Sample NDA" });
  await expect(nda).toContainText("MUTUAL NON-DISCLOSURE AGREEMENT");
  await expect(nda).toContainText("David Cohen, CEO");
  await expect(page.getByText("Acme Corp", { exact: true })).toBeVisible();
  await expect(page.getByText("Beta Ltd", { exact: true })).toBeVisible();
  await expect(page.getByText("2026-01-15")).toBeVisible();
  await expect(page.getByText("Liability", { exact: true })).toBeVisible();
  await expect(
    page.locator("blockquote").filter({ hasText: "liable for all damages" }),
  ).toBeVisible();
  await expect(page.locator("textarea, input[type=file], [contenteditable]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /upload|analyze/i })).toHaveCount(0);
  expect(extractionRequests).toEqual([]);
});
