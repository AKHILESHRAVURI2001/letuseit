// Smoke test config. Serves the repo as static files under /letuseit/, like GitHub Pages.
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "tests",
  timeout: 30000,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:4173/letuseit/",
    channel: process.env.PW_CHANNEL || undefined,
    serviceWorkers: "block"
  },
  webServer: {
    command: "node tests/serve.js",
    url: "http://127.0.0.1:4173/letuseit/",
    reuseExistingServer: !process.env.CI
  }
});
