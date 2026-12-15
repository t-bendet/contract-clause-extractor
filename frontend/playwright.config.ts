import process from "node:process";
import { defineConfig } from "@playwright/test";

const demoPort = 4183;
const demo = {
  testMatch: ["demo.spec.ts", "findPassage.spec.ts"],
  use: { baseURL: `http://127.0.0.1:${demoPort}` },
  webServer: {
    command: `python3 -m http.server ${demoPort} --bind 127.0.0.1 --directory dist`,
    port: demoPort,
  },
};

const editorPort = 5174;
const editor = {
  testMatch: "live.spec.ts",
  use: { baseURL: `http://127.0.0.1:${editorPort}` },
  webServer: [
    {
      command: "../.venv/bin/python -m uvicorn app.main:app --app-dir ..",
      url: "http://127.0.0.1:8000/health",
      env: { STUB_MODE: "1", ANTHROPIC_API_KEY: "" },
    },
    {
      command: `vite --host 127.0.0.1 --port ${editorPort} --strictPort`,
      port: editorPort,
    },
  ],
};

// Only start the offline API when testing the development editor.
export default defineConfig({
  testDir: "./tests",
  ...(process.env.TEST_LIVE === "1" ? editor : demo),
});
