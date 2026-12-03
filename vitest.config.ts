import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Only look for test files inside the tests/ folder.
    include: ["tests/**/*.test.ts"],

    // Real HTTP calls can be slow, so we allow 15 seconds per test
    // (Vitest's default is only 5 seconds).
    testTimeout: 15_000,

    // "verbose" prints every test name with a pass/fail mark,
    // which is great for reading the test report.
    reporters: ["verbose"],
  },
});
