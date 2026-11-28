import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { type App, createApp } from "../../../app.js";
import {
  TeamHasTasksError,
  TeamNameTakenError,
} from "../../../application/errors/conflict-error.js";
import {
  TaskNotFoundError,
  TeamNotFoundError,
} from "../../../application/errors/not-found-error.js";

const teamId = randomUUID();

/** Rotas criadas só para o teste, cada uma provocando um tipo de erro. */
function buildApp(): App {
  const app = createApp();

  app.post(
    "/test/validation/:id",
    {
      schema: {
        params: z.object({ id: z.uuid() }),
        querystring: z.object({ limit: z.coerce.number().int().max(100).optional() }),
        body: z.object({ title: z.string().min(3), teamIds: z.array(z.uuid()).default([]) }),
      },
    },
    async () => ({ ok: true }),
  );

  const throwing: Record<string, () => Error> = {
    "team-not-found": () => new TeamNotFoundError([teamId]),
    "task-not-found": () => new TaskNotFoundError(teamId),
    "team-has-tasks": () => new TeamHasTasksError(teamId),
    "team-name-taken": () => new TeamNameTakenError("Frontend"),
    unexpected: () => new Error("connection string with password=secret"),
  };

  for (const [name, makeError] of Object.entries(throwing)) {
    app.get(`/test/${name}`, async () => {
      throw makeError();
    });
  }

  app.get(
    "/test/bad-response",
    { schema: { response: { 200: z.object({ id: z.uuid() }) } } },
    async () => ({ id: "not-a-uuid" }) as never,
  );

  return app;
}

describe("error handling", () => {
  let app: App;

  beforeAll(async () => {
    app = buildApp();
    await app.ready();
  });

  afterAll(() => app.close());

  const validUrl = `/test/validation/${teamId}`;

  describe("400 VALIDATION_ERROR", () => {
    it("should report body issues with location and path", async () => {
      const response = await app.inject({
        method: "POST",
        url: validUrl,
        payload: { title: "ab", teamIds: ["x"] },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid body",
          details: [
            { location: "body", path: "title", message: expect.any(String) },
            { location: "body", path: "teamIds.0", message: expect.any(String) },
          ],
        },
      });
    });

    it("should report params and querystring issues", async () => {
      const params = await app.inject({
        method: "POST",
        url: "/test/validation/123",
        payload: { title: "Task" },
      });
      const query = await app.inject({
        method: "POST",
        url: `${validUrl}?limit=500`,
        payload: { title: "Task" },
      });

      expect(params.json().error).toMatchObject({
        code: "VALIDATION_ERROR",
        details: [{ location: "params", path: "id" }],
      });
      expect(query.json().error).toMatchObject({
        code: "VALIDATION_ERROR",
        details: [{ location: "querystring", path: "limit" }],
      });
    });

    it("should pass when the request is valid", async () => {
      const response = await app.inject({
        method: "POST",
        url: validUrl,
        payload: { title: "Task" },
      });

      expect(response.statusCode).toBe(200);
    });
  });

  describe("Fastify client errors", () => {
    it("should answer malformed JSON with 400 BAD_REQUEST", async () => {
      const response = await app.inject({
        method: "POST",
        url: validUrl,
        headers: { "content-type": "application/json" },
        payload: "{ invalid",
      });

      expect(response.statusCode).toBe(400);
      expect(response.json().error.code).toBe("BAD_REQUEST");
    });

    it("should answer an unsupported content type with 415", async () => {
      const response = await app.inject({
        method: "POST",
        url: validUrl,
        headers: { "content-type": "application/xml" },
        payload: "<task/>",
      });

      expect(response.statusCode).toBe(415);
      expect(response.json().error.code).toBe("UNSUPPORTED_MEDIA_TYPE");
    });
  });

  describe("application errors", () => {
    it.each([
      ["team-not-found", 404, "TEAM_NOT_FOUND", { teamIds: [teamId] }],
      ["task-not-found", 404, "TASK_NOT_FOUND", { taskId: teamId }],
      ["team-has-tasks", 409, "TEAM_HAS_TASKS", { teamId }],
      ["team-name-taken", 409, "TEAM_NAME_TAKEN", { name: "Frontend" }],
    ])("should map %s to %i %s", async (name, status, code, details) => {
      const response = await app.inject({ method: "GET", url: `/test/${name}` });

      expect(response.statusCode).toBe(status);
      expect(response.json()).toEqual({
        error: { code, message: expect.any(String), details },
      });
    });
  });

  describe("500 INTERNAL_ERROR", () => {
    it("should hide the original message of unexpected errors", async () => {
      const response = await app.inject({ method: "GET", url: "/test/unexpected" });

      expect(response.statusCode).toBe(500);
      expect(response.json()).toEqual({
        error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
      });
      expect(response.body).not.toContain("secret");
    });

    it("should treat a response that breaks its schema as an internal error", async () => {
      const response = await app.inject({ method: "GET", url: "/test/bad-response" });

      expect(response.statusCode).toBe(500);
      expect(response.json().error.code).toBe("INTERNAL_ERROR");
    });
  });

  describe("404 ROUTE_NOT_FOUND", () => {
    it("should use the error envelope for unknown routes, inside and outside the API", async () => {
      for (const url of ["/nope", "/api/nope"]) {
        const response = await app.inject({ method: "GET", url });

        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({
          error: { code: "ROUTE_NOT_FOUND", message: `Route GET ${url} not found` },
        });
      }
    });
  });
});
