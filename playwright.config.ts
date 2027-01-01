import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  use: {
    baseURL: "http://127.0.0.1:3275",
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 3275 --strictPort",
    reuseExistingServer: false,
    timeout: 20000,
    url: "http://127.0.0.1:3275",
  },
});



