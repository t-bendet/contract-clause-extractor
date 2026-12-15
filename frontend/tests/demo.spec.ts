import { expect, test, type Page } from "@playwright/test";
import ndaResponse from "../src/generated/sample_nda.json" with { type: "json" };
import hostingResponse from "../src/generated/cloud_city_hosting_agreement.json" with { type: "json" };

const mobileViewport = { width: 360, height: 740 };

async function expectNoHorizontalOverflow(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(mobileViewport.width);
}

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

test("keyboard selection reveals the exact indemnity passage in Headmaster Services", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox").selectOption({ label: "Headmaster Services" });
  const contract = page.getByRole("region", { name: "Headmaster Services" });
  const original = await contract.locator("p").allTextContents();
  const button = page.getByRole("button", { name: /Non-mutual Indemnification/ });
  await expect(button).toBeVisible();
  await button.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(contract.locator("mark")).toHaveText("Client provides no reciprocal indemnity.");
  await expect(contract.locator("mark")).toBeInViewport();
  expect(await contract.locator("p").allTextContents()).toEqual(original);
});

test("mobile readers can follow wrapped NDA quotes and change samples", async ({ page }) => {
  await page.setViewportSize(mobileViewport);
  await page.goto("/");
  const liability = page.getByRole("button", { name: /Liability/ });
  await liability.click();
  const passage = page.locator("mark");
  await expect(passage).toBeInViewport();
  expect(await passage.textContent()).toBe(
    "each party shall be\nliable for all damages arising hereunder, whether direct, indirect,\nincidental, or consequential",
  );
  await expect(page.getByRole("listitem").filter({ has: liability })).toContainText("✓ Selected");
  const back = page.getByRole("button", { name: "Back to flag" });
  await expect(back).toBeInViewport();
  await back.click();
  await expect(liability).toBeFocused();
  await expect(liability).toBeInViewport();
  await liability.press("Enter");
  await expect(passage).toBeInViewport();
  await page.getByRole("button", { name: /Auto-renewal/ }).click();
  await expect(passage).toHaveCount(1);
  await expect(passage).toContainText("automatically renew");
  await expect(passage).toBeInViewport();
  await expect(liability).toHaveAttribute("aria-pressed", "false");
  await expectNoHorizontalOverflow(page);

  const picker = page.getByRole("combobox");
  for (const label of ["Cloud City Hosting", "Sample NDA"]) {
    await picker.selectOption({ label });
    await expect(passage).toHaveCount(0);
    await expect(page.getByRole("button", { pressed: true })).toHaveCount(0);
  }
});

for (const quote of ["This clause is absent.", "Confidential Information"]) {
  test(`unreliable quote keeps its flag readable without a highlight: ${quote}`, async ({ page }) => {
    // Saved analyses are bundled into the static demo. Alter only this browser's copy.
    await page.route("**/*.js", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        "each party shall be liable for all damages arising hereunder, whether direct, indirect, incidental, or consequential",
        quote,
      );
      await route.fulfill({ response, body });
    });
    await page.goto("/");
    await page.getByRole("button", { name: /Auto-renewal/ }).click();
    await expect(page.locator("mark")).toBeInViewport();
    await page.getByRole("button", { name: /Liability/ }).click();
    await expect(page.locator("blockquote").filter({ hasText: quote }).first()).toBeVisible();
    await expect(page.getByRole("status")).toContainText("Could not locate");
    await expect(page.locator("mark")).toHaveCount(0);
  });
}

test("mobile readers can inspect JSON and return to the selected flag", async ({ page }) => {
  await page.setViewportSize(mobileViewport);
  await page.goto("/");
  const liability = page.getByRole("button", { name: /Liability/ });
  await liability.click();
  await page.getByRole("button", { name: "View JSON" }).press("Enter");
  const json = page.getByRole("code");
  expect(JSON.parse(await json.innerText())).toEqual(ndaResponse);
  expect(await json.innerText()).toContain('\n  "');
  await expectNoHorizontalOverflow(page);
  await expect(page.locator("mark")).toContainText("liable for all damages");
  await page.getByRole("button", { name: "Back to flag" }).click();
  await expect(liability).toBeFocused();
  await expect(liability).toHaveAttribute("aria-pressed", "true");
});

test("copying JSON follows the selected sample offline, including null metadata", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.goto("/");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "View JSON" }).click();

  for (const response of [ndaResponse, hostingResponse]) {
    if (response === hostingResponse) {
      await page.getByRole("combobox").selectOption({ label: "Cloud City Hosting" });
    }
    await expect(page.getByRole("status")).toBeEmpty();
    await page.getByRole("button", { name: "Copy JSON" }).press("Enter");
    await expect(page.getByRole("status")).toContainText("Copied");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(JSON.parse(copied)).toEqual(response);
    expect(copied).toBe(await page.getByRole("code").innerText());
  }
  await page.getByRole("button", { name: "View analysis" }).click();
  await expect(page.getByText(/^Imperial law/)).toBeVisible();
  expect(requests).toEqual([]);
});

test("unavailable clipboard leaves JSON selectable for manual copying", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto("/");
  await page.getByRole("button", { name: "View JSON" }).click();
  await page.getByRole("button", { name: "Copy JSON" }).click();
  await expect(page.getByRole("status")).toContainText("copy it manually");
  await page.getByRole("code").selectText();
  expect(JSON.parse(await page.evaluate(() => window.getSelection()?.toString() ?? ""))).toEqual(ndaResponse);
});

test("mobile keyboard users can read how the demo works and return to their sample", async ({ page }) => {
  await page.setViewportSize(mobileViewport);
  await page.goto("/");
  const picker = page.getByRole("combobox");
  await picker.selectOption({ label: "Cloud City Hosting" });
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
  await expectNoHorizontalOverflow(page);

  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(repo).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(picker).toBeFocused();
  await expect(page.getByRole("region", { name: "Cloud City Hosting" })).toBeVisible();
});
