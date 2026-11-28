import { describe, expect, it } from "vitest";
import { resolveCorsOrigin } from "./cors.js";

describe("resolveCorsOrigin", () => {
  const origins = ["https://app.example.com"];

  it("should use the configured origins in any environment", () => {
    expect(resolveCorsOrigin({ NODE_ENV: "production", CORS_ORIGINS: origins })).toEqual(origins);
    expect(resolveCorsOrigin({ NODE_ENV: "development", CORS_ORIGINS: origins })).toEqual(origins);
  });

  it("should allow any origin in development when nothing is configured", () => {
    expect(resolveCorsOrigin({ NODE_ENV: "development", CORS_ORIGINS: [] })).toBe(true);
  });

  it("should disable CORS outside development when nothing is configured", () => {
    expect(resolveCorsOrigin({ NODE_ENV: "production", CORS_ORIGINS: [] })).toBe(false);
    expect(resolveCorsOrigin({ NODE_ENV: "test", CORS_ORIGINS: [] })).toBe(false);
  });
});
