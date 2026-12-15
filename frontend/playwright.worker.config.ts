import { defineConfig } from "@playwright/test";

const production = process.env.TEST_PRODUCTION === "1";
const port = 8788;

export default defineConfig({
  testDir: "./tests",
  testMatch: "worker.spec.ts",
  use: {
    baseURL: production ? "https://clause-extractor.t-bendet.com" : `http://127.0.0.1:${port}`,
  },
  webServer: production ? undefined : {
    command: `../node_modules/.bin/wrangler dev --config ../wrangler.jsonc --local --port ${port}`,
    env: { CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false" },
    port,
  },
});
