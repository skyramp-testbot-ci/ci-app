// Skyramp Testbot test package: Testbot owns and maintains everything in this folder.
// Run it with ./run.sh; CI calls that same entrypoint.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  // Not *.spec.ts: the repository's own unit runner would collect those.
  testMatch: "**/*.e2e.ts",
  // One at a time: the app keeps one list for everyone, and the page tests compare its total before and after an add.
  workers: 1,
  // Room for a failing page test to report every check, each of which waits 5 s.
  timeout: 60_000,
  reporter: process.env.CI ? [["list"], ["junit", { outputFile: "test-results/junit.xml" }]] : "list",
  use: { baseURL: process.env.SKYRAMP_TEST_SERVICE_URL_UI || process.env.SKYRAMP_TEST_BASE_URL || process.env.BASE_URL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
