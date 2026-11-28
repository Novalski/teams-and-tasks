import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("GET /health", () => {
  const app = createApp();

  afterAll(async () => {
    await app.close();
  });

  it("should return 200 OK", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/health",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok", service: "bff" });
  });
});

describe("GET /health/ready", () => {
  it("should return 200 when the database is up", async () => {
    const app = createApp({}, { checkDatabase: async () => {} });

    const response = await app.inject({ method: "GET", url: "/health/ready" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok", checks: { database: "up" } });
    await app.close();
  });

  it("should return 503 when the database is down", async () => {
    const app = createApp(
      {},
      {
        checkDatabase: async () => {
          throw new Error("ECONNREFUSED");
        },
      },
    );

    const response = await app.inject({ method: "GET", url: "/health/ready" });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: "unavailable", checks: { database: "down" } });
    await app.close();
  });
});

describe("CORS", () => {
  const origin = "https://app.example.com";

  it("should allow only the configured origins", async () => {
    const app = createApp({}, { corsOrigin: [origin] });

    const allowed = await app.inject({ method: "GET", url: "/health", headers: { origin } });
    const denied = await app.inject({
      method: "GET",
      url: "/health",
      headers: { origin: "https://evil.example.com" },
    });

    expect(allowed.headers["access-control-allow-origin"]).toBe(origin);
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
    await app.close();
  });

  it("should answer preflight requests for API routes", async () => {
    const app = createApp({}, { corsOrigin: [origin] });

    const response = await app.inject({
      method: "OPTIONS",
      url: "/api/teams",
      headers: { origin, "access-control-request-method": "PUT" },
    });

    expect(response.statusCode).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(origin);
    for (const method of ["PUT", "PATCH", "DELETE"]) {
      expect(response.headers["access-control-allow-methods"]).toContain(method);
    }
    await app.close();
  });

  it("should send no CORS headers when disabled (default)", async () => {
    const app = createApp();

    const response = await app.inject({ method: "GET", url: "/health", headers: { origin } });

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    await app.close();
  });
});

describe("x-request-id", () => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  it("should return a generated uuid on every response, including errors", async () => {
    const app = createApp();

    const ok = await app.inject({ method: "GET", url: "/health" });
    const notFound = await app.inject({ method: "GET", url: "/api/nope" });

    expect(ok.headers["x-request-id"]).toMatch(UUID);
    expect(notFound.headers["x-request-id"]).toMatch(UUID);
    expect(ok.headers["x-request-id"]).not.toBe(notFound.headers["x-request-id"]);
    await app.close();
  });

  it("should reuse a safe incoming id and replace an unsafe one", async () => {
    const app = createApp();

    const reused = await app.inject({
      method: "GET",
      url: "/health",
      headers: { "x-request-id": "trace-123" },
    });
    const replaced = await app.inject({
      method: "GET",
      url: "/health",
      headers: { "x-request-id": "a".repeat(200) },
    });

    expect(reused.headers["x-request-id"]).toBe("trace-123");
    expect(replaced.headers["x-request-id"]).toMatch(UUID);
    await app.close();
  });

  it("should expose the header to browsers through CORS", async () => {
    const origin = "https://app.example.com";
    const app = createApp({}, { corsOrigin: [origin] });

    const response = await app.inject({ method: "GET", url: "/health", headers: { origin } });

    expect(response.headers["access-control-expose-headers"]).toContain("x-request-id");
    await app.close();
  });
});
