import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env")) process.loadEnvFile(".env");

const url = process.env.DATABASE_URL;

if (!url) throw new Error("DATABASE_URL is not defined in the environment variables.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/infra/database/drizzle/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
});
