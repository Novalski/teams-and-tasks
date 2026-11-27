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
