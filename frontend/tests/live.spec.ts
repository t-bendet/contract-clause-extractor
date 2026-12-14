import { Buffer } from "node:buffer";
import { expect, test } from "@playwright/test";

test("local development submits pasted text and uploaded files to the offline API", async ({ page }) => {
  await page.goto("/");
  const text = page.getByRole("textbox");
  const analyze = page.getByRole("button", { name: "Analyze contract" });
  await expect(analyze).toBeDisabled();

  await page.getByRole("button", { name: "Load sample NDA" }).click();
  await expect(text).toHaveValue(/^MUTUAL NON-DISCLOSURE AGREEMENT/);

  async function analyzeContract(expectedText: string) {
    const response = page.waitForResponse("**/extract");
    await analyze.click();
    const result = await response;
    expect(result.request().postDataJSON()).toEqual({ text: expectedText });
    expect(result.ok()).toBe(true);
    await expect(page.getByText("No cap on liability.")).toBeVisible();
  }

  const pasted = "This test agreement is entered into by two fictional companies.";
  await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.evaluate((value) => navigator.clipboard.writeText(value), pasted);
  await text.selectText();
  await text.press("ControlOrMeta+v");
  await expect(text).toHaveValue(pasted);
  await analyzeContract(pasted);

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Upload file" }).click();
  const uploaded = "This uploaded contract starts on the first day of the next month.";
  await (await chooser).setFiles({
    name: "agreement.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(uploaded),
  });
  await expect(text).toHaveValue(uploaded);
  await analyzeContract(uploaded);
});
