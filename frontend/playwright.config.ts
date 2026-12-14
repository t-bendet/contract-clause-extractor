import process from "node:process";
import { defineConfig } from "@playwright/test";

// Run the production check on its own, before starting the offline API.
const live = process.env.TEST_LIVE === "1";
const baseURL = live ? "http://127.0.0.1:5174" : "http://127.0.0.1:4183";

export default defineConfig({
  testDir: "./tests",
  testMatch: live ? "live.spec.ts" : "demo.spec.ts",
  use: { baseURL },
  webServer: live
    ? [
        {
          command: "../.venv/bin/python -m uvicorn app.main:app --app-dir ..",
          url: "http://127.0.0.1:8000/health",
          env: { STUB_MODE: "1", ANTHROPIC_API_KEY: "" },
        },
        {
          command: "vite --host 127.0.0.1 --port 5174 --strictPort",
          url: baseURL,
        },
      ]
    : {
        command: "python3 -m http.server 4183 --bind 127.0.0.1 --directory dist",
        url: baseURL,
      },
});
