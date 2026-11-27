import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.{spec,test}.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.{spec,test}.ts", "src/server.ts"],
      reporter: ["text", "html"],
    },
  },
});
