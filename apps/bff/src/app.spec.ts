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
