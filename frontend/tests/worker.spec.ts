import catalog from "../../samples/index.json" with { type: "json" };
import { expectJsonCopy } from "./copyJson";
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

const assets = readdirSync("dist/assets").sort();

test("only the reviewed static build is published", async ({ request }) => {
  expect(readdirSync("dist").sort()).toEqual(["_headers", "assets", "index.html"]);
  expect(assets).toHaveLength(2);
  expect(assets).toContainEqual(expect.stringMatching(/^index-[\w-]+\.css$/));
  expect(assets).toContainEqual(expect.stringMatching(/^index-[\w-]+\.js$/));
  for (const file of ["index.html", ...assets.map(name => `assets/${name}`)]) {
    const local = readFileSync(`dist/${file}`, "utf8");
    expect(local).not.toMatch(/sk-ant-|ANTHROPIC_API_KEY|api\.anthropic\.com|\/extract|\/Users\/|sourceMappingURL/);
    const response = await request.get(file === "index.html" ? "/" : `/${file}`);
    expect(response.status()).toBe(200);
    expect((await response.text()) === local, file).toBe(true);
  }
});

test("the Worker protects the demo and exposes no backend or project files", async ({ request }) => {
  const home = await request.get("/");
  expect(home.status()).toBe(200);
  expect(home.headers()).toMatchObject({
    "cache-control": expect.stringContaining("no-transform"),
    "content-security-policy": "default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    "x-frame-options": "DENY",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  });
  expect((await request.post("/extract")).status()).toBe(404);
  for (const path of ["/extract", "/health", "/.env", "/.git/config", "/wrangler.jsonc", "/_headers", "/openapi.json"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

for (const viewport of [{ width: 1280, height: 800 }, { width: 360, height: 740 }]) {
  test(`all five contracts work without network calls after loading at ${viewport.width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize(viewport);
    await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
    const requests: string[] = [];
    page.on("request", request => requests.push(request.url()));
    const errors: string[] = [];
    page.on("console", message => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    await expect(page.getByText(/Claude generated .* in advance/)).toBeVisible();
    await page.getByText("How the demo works").press("Enter");
    await expect(page.getByText(/Pydantic/)).toBeVisible();
    await expect(page.getByRole("link", { name: /GitHub/ })).toHaveAttribute(
      "href", "https://github.com/t-bendet/contract-clause-extractor",
    );
    await page.getByText("How the demo works").press("Enter");

    const picker = page.getByRole("combobox");
    await expect(picker.getByRole("option")).toHaveCount(5);
    await page.keyboard.press("Tab");
    await expect(picker).toBeFocused();
    for (const [id, { name: label }] of Object.entries(catalog)) {
      const saved = JSON.parse(readFileSync(`src/generated/${id}.json`, "utf8"));
      await picker.pressSequentially(label.slice(0, 2));
      await expect(picker).toHaveValue(id);
      const contract = page.getByRole("region", { name: label });
      await page.getByRole("button", { name: /Show in contract/ }).first().press("Enter");
      await expect(contract.locator("mark").first()).toBeInViewport();
      await page.getByRole("button", { name: "View JSON" }).press("Enter");
      await expectJsonCopy(page, saved);
      await page.getByRole("button", { name: "View analysis" }).press("Enter");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    }
    expect(errors).toEqual([]);
    expect(requests.sort()).toEqual([`${baseURL}/`, ...assets.map(name => `${baseURL}/assets/${name}`)]);
  });
}
