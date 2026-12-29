import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Run test files sequentially to prevent database state leakage
    fileParallelism: false,
  },
});