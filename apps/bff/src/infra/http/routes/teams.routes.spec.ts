import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type HttpClient, httpClient } from "../../../../test/http.js";
import { type App, createApp } from "../../../app.js";

describe("teams routes", () => {
  let app: App;
  let http: HttpClient;

  beforeEach(() => {
    app = createApp();
    http = httpClient(app);
  });

  afterEach(() => app.close());

  async function createTeam(body: object) {
    const response = await http.post("/api/teams", body);
    expect(response.statusCode).toBe(201);
    return response.json().data as { id: string; name: string };
  }

  describe("POST /api/teams", () => {
    it("should create a team and return it with a Location header", async () => {
      const response = await http.post("/api/teams", {
        name: "  Frontend ",
        colorHex: "#3366ff",
        description: "Web UI",
      });

      const { data } = response.json();
      expect(response.statusCode).toBe(201);
      expect(data).toEqual({
        id: expect.any(String),
        name: "Frontend",
        colorHex: "#3366FF",
        description: "Web UI",
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      expect(response.headers.location).toBe(`/api/teams/${data.id}`);
    });

    it("should default description to null", async () => {
      const team = await createTeam({ name: "Frontend", colorHex: "#3366FF" });

      expect(team).toMatchObject({ description: null });
    });

    it("should answer 400 for an invalid body", async () => {
      const response = await http.post("/api/teams", { name: "", colorHex: "blue" });

      expect(response.statusCode).toBe(400);
      expect(response.json().error.code).toBe("VALIDATION_ERROR");
      expect(response.json().error.details.map((d: { path: string }) => d.path)).toEqual([
        "name",
        "colorHex",
      ]);
    });

    it("should answer 409 TEAM_NAME_TAKEN for a duplicated name, ignoring case", async () => {
      await createTeam({ name: "Frontend", colorHex: "#3366FF" });

      const response = await http.post("/api/teams", { name: "FRONTEND", colorHex: "#000000" });

      expect(response.statusCode).toBe(409);
      expect(response.json().error.code).toBe("TEAM_NAME_TAKEN");
    });
  });

  describe("GET /api/teams", () => {
    beforeEach(async () => {
      await createTeam({ name: "mobile", colorHex: "#111111", description: "Android" });
      await createTeam({ name: "Backend", colorHex: "#222222" });
      await createTeam({ name: "Frontend", colorHex: "#333333" });
    });

    it("should list teams sorted by name with pagination meta", async () => {
      const response = await http.get("/api/teams");

      expect(response.statusCode).toBe(200);
      expect(response.json().data.map((t: { name: string }) => t.name)).toEqual([
        "Backend",
        "Frontend",
        "mobile",
      ]);
      expect(response.json().meta).toEqual({ total: 3, limit: 20, offset: 0 });
    });

    it("should apply search, limit and offset from the query string", async () => {
      const searched = await http.get("/api/teams?search=END");
      const paged = await http.get("/api/teams?limit=1&offset=1");

      expect(searched.json().data.map((t: { name: string }) => t.name)).toEqual([
        "Backend",
        "Frontend",
      ]);
      expect(searched.json().meta.total).toBe(2);
      expect(paged.json().data.map((t: { name: string }) => t.name)).toEqual(["Frontend"]);
      expect(paged.json().meta).toEqual({ total: 3, limit: 1, offset: 1 });
    });

    it("should answer 400 for an invalid limit", async () => {
      const response = await http.get("/api/teams?limit=500");

      expect(response.statusCode).toBe(400);
    });
  });

  describe("GET /api/teams/:id", () => {
    it("should return the team", async () => {
      const team = await createTeam({ name: "Frontend", colorHex: "#3366FF" });

      const response = await http.get(`/api/teams/${team.id}`);

      expect(response.statusCode).toBe(200);
      expect(response.json().data).toMatchObject({ id: team.id, name: "Frontend" });
    });

    it("should answer 404 for an unknown id and 400 for a non-uuid id", async () => {
      expect((await http.get(`/api/teams/${randomUUID()}`)).json().error.code).toBe(
        "TEAM_NOT_FOUND",
      );
      expect((await http.get("/api/teams/123")).statusCode).toBe(400);
    });
  });

  describe("PUT /api/teams/:id", () => {
    it("should replace the team, clearing an omitted description", async () => {
      const team = await createTeam({ name: "Frontend", colorHex: "#3366FF", description: "UI" });

      const response = await http.put(`/api/teams/${team.id}`, {
        name: "Web",
        colorHex: "#000000",
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().data).toMatchObject({
        id: team.id,
        name: "Web",
        colorHex: "#000000",
        description: null,
      });
    });

    it("should answer 409 when renaming to another team's name", async () => {
      await createTeam({ name: "Backend", colorHex: "#22AA55" });
      const team = await createTeam({ name: "Frontend", colorHex: "#3366FF" });

      const response = await http.put(`/api/teams/${team.id}`, {
        name: "backend",
        colorHex: "#3366FF",
      });

      expect(response.statusCode).toBe(409);
      expect(response.json().error.code).toBe("TEAM_NAME_TAKEN");
    });

    it("should answer 404 for an unknown team", async () => {
      const response = await http.put(`/api/teams/${randomUUID()}`, {
        name: "Web",
        colorHex: "#000000",
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe("DELETE /api/teams/:id", () => {
    it("should delete the team and answer 204 without body", async () => {
      const team = await createTeam({ name: "Frontend", colorHex: "#3366FF" });

      const response = await http.delete(`/api/teams/${team.id}`);

      expect(response.statusCode).toBe(204);
      expect(response.body).toBe("");
      expect((await http.get(`/api/teams/${team.id}`)).statusCode).toBe(404);
    });

    it("should answer 409 TEAM_HAS_TASKS when the team has tasks", async () => {
      const team = await createTeam({ name: "Frontend", colorHex: "#3366FF" });
      await http.post("/api/tasks", { title: "Task", teamIds: [team.id] });

      const response = await http.delete(`/api/teams/${team.id}`);

      expect(response.statusCode).toBe(409);
      expect(response.json().error).toMatchObject({
        code: "TEAM_HAS_TASKS",
        details: { teamId: team.id },
      });
    });

    it("should answer 404 for an unknown team", async () => {
      expect((await http.delete(`/api/teams/${randomUUID()}`)).statusCode).toBe(404);
    });
  });
});
