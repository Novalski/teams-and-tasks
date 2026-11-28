import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.spec.ts",
        "src/server.ts",
        "src/infra/database/drizzle/{migrate,seed}.ts",
      ],
      reporter: ["text", "html"],
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.spec.ts"],
          exclude: ["src/**/*.int.spec.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["src/**/*.int.spec.ts"],
          globalSetup: ["./test/integration-setup.ts"],
          // NÃO REMOVER: todos os arquivos usam o mesmo banco de teste e chamam truncateAll()
          // no beforeEach. Em paralelo, um arquivo apagaria os dados de outro no meio do teste.
          // Se a suíte ficar lenta, migrar para um schema por worker (VITEST_POOL_ID).
          fileParallelism: false,
        },
      },
    ],
  },
});
