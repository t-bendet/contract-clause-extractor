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

test("switching contracts replaces the document and its entire analysis offline", async ({ page }) => {
  const samples = [
    {
      label: "Cloud City Hosting",
      description: "Lando",
      title: "AS UNILATERALLY ALTERED",
      party: "Galactic Empire",
      metadata: "Imperial law",
      quote: "zero credits",
    },
    {
      label: "Fellowship Escort",
      description: "Boromir",
      title: "RING-BEARER ESCORT",
      party: "Boromir",
      metadata: "Gondor",
      quote: "successive Ages",
    },
    {
      label: "Headmaster Services",
      description: "Snape",
      title: "UNBREAKABLE PERFORMANCE GUARANTEE",
      party: "Severus Snape",
      metadata: "1996-08-01",
      quote: "reciprocal indemnity",
    },
    {
      label: "Specter Litt Coexistence",
      description: "senior partners",
      title: "SENIOR PARTNER COEXISTENCE",
      party: "Louis Marlowe Litt",
      metadata: "2013-06-15",
      quote: "ninety-nine",
    },
    {
      label: "Sample NDA",
      description: "Acme",
      title: "MUTUAL NON-DISCLOSURE",
      party: "Beta Ltd",
      metadata: "2026-01-15",
      quote: "liable for all damages",
    },
  ];
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/");
  await page.context().setOffline(true);
  const picker = page.getByRole("combobox", { name: "Sample contract" });
  const analysis = page.getByRole("region", { name: "Analysis" });
  await expect(picker.getByRole("option")).toHaveCount(5);

  for (const { label, description, title, party, metadata, quote } of samples) {
    await picker.selectOption({ label });
    await expect(picker).toHaveAccessibleDescription(new RegExp(description));
    await expect(page.getByRole("region", { name: label })).toContainText(title);
    await expect(analysis).toContainText(party);
    await expect(analysis.locator("dd").filter({ hasText: metadata }).first()).toBeVisible();
    await expect(analysis.locator("blockquote").filter({ hasText: quote })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
  }
  expect(requests.filter((url) => url.includes("/extract"))).toEqual([]);
});
