import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type App, createApp } from "../../app.js";

describe("API docs (Swagger)", () => {
  let app: App;

  beforeAll(async () => {
    app = createApp({}, { docs: true });
    await app.ready();
  });

  afterAll(() => app.close());

  it("should serve the Swagger UI at /api/docs", async () => {
    const response = await app.inject({ method: "GET", url: "/api/docs/" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
  });

  it("should document every route, generated from the Zod schemas", async () => {
    const spec = (await app.inject({ method: "GET", url: "/api/docs/json" })).json();

    expect(spec.openapi).toMatch(/^3\./);
    expect(Object.keys(spec.paths).sort()).toEqual([
      "/api/summary",
      "/api/tasks",
      "/api/tasks/{id}",
      "/api/tasks/{id}/status",
      "/api/teams",
      "/api/teams/{id}",
      "/health",
      "/health/ready",
    ]);
  });

  it("should document query params, bodies and error responses", async () => {
    const { paths } = (await app.inject({ method: "GET", url: "/api/docs/json" })).json();

    const listTasks = paths["/api/tasks"].get;
    expect(listTasks.parameters.map((p: { name: string }) => p.name).sort()).toEqual([
      "dueBefore",
      "limit",
      "offset",
      "search",
      "sort",
      "status",
      "teamId",
    ]);
    expect(Object.keys(listTasks.responses)).toEqual(["200", "400", "404"]);

    const createTask = paths["/api/tasks"].post;
    expect(createTask.requestBody.content["application/json"].schema.required).toEqual(["title"]);

    const summary = paths["/api/summary"].get;
    expect(
      summary.parameters.map((p: { name: string; required: boolean }) => [p.name, p.required]),
    ).toEqual([["today", true]]);
    expect(Object.keys(summary.responses)).toEqual(["200", "400"]);

    const deleteTeam = paths["/api/teams/{id}"].delete;
    expect(Object.keys(deleteTeam.responses)).toEqual(["204", "400", "404", "409"]);
  });

  it("should not expose the docs when disabled (default)", async () => {
    const disabled = createApp();

    expect((await disabled.inject({ method: "GET", url: "/api/docs/json" })).statusCode).toBe(404);
    await disabled.close();
  });
});
