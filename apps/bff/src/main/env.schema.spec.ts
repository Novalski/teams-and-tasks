import { describe, expect, it } from "vitest";
import { envSchema } from "./env.schema.js";

const base = { DATABASE_URL: "postgres://user:pass@localhost:5432/db" };

describe("envSchema", () => {
  it("should apply defaults", () => {
    expect(envSchema.parse(base)).toMatchObject({
      NODE_ENV: "development",
      PORT: 3333,
      TRUST_PROXY: false,
      CORS_ORIGINS: [],
      DOCS_ENABLED: true,
      ALLOW_SEED: false,
    });
  });

  it("should require a postgres DATABASE_URL", () => {
    expect(envSchema.safeParse({}).success).toBe(false);
    expect(envSchema.safeParse({ DATABASE_URL: "mysql://localhost/db" }).success).toBe(false);
  });

  it("should split CORS_ORIGINS by comma, trimming and ignoring empty items", () => {
    const env = envSchema.parse({
      ...base,
      CORS_ORIGINS: " https://app.example.com , http://localhost:8081,, ",
    });

    expect(env.CORS_ORIGINS).toEqual(["https://app.example.com", "http://localhost:8081"]);
  });

  it.each(["not-a-url", "ftp://example.com"])("should reject CORS_ORIGINS=%j", (origin) => {
    expect(envSchema.safeParse({ ...base, CORS_ORIGINS: origin }).success).toBe(false);
  });
});
