import { defineConfig } from "@playwright/test";
export default defineConfig({
  workers: 1,
  timeout: 60000,
  use: {
    browserName:
      process.env.ENGINE === "webkit"
        ? "webkit"
        : process.env.ENGINE === "firefox"
          ? "firefox"
          : "chromium",
    baseURL: process.env.LIVE || "http://localhost:4173/",
    launchOptions:
      process.env.ENGINE === "edge"
        ? {
            executablePath:
              process.env.EDGE_PATH ?? "/opt/microsoft/msedge/msedge",
          }
        : process.env.CI || process.env.ENGINE
          ? {}
          : { executablePath: "/usr/bin/chromium" },
  },
  webServer: process.env.LIVE
    ? undefined
    : {
        command: "npx vite preview --port 4173",
        port: 4173,
        reuseExistingServer: true,
      },
});
