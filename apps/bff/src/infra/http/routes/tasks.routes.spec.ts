import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type HttpClient, httpClient } from "../../../../test/http.js";
import { type App, createApp } from "../../../app.js";

interface TaskBody {
  id: string;
  title: string;
  status: string;
  teams: { id: string; name: string; colorHex: string }[];
}

describe("tasks routes", () => {
  let app: App;
  let http: HttpClient;
  let frontend: { id: string };
  let backend: { id: string };

  beforeEach(async () => {
    // Só o Date é falso: cada tarefa nasce 1s depois da anterior (ordem por createdAt previsível).
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01T00:00:00.000Z") });
    app = createApp();
    http = httpClient(app);
    frontend = (await http.post("/api/teams", { name: "Frontend", colorHex: "#3366FF" })).json()
      .data;
    backend = (await http.post("/api/teams", { name: "Backend", colorHex: "#22AA55" })).json().data;
  });

  afterEach(async () => {
    vi.useRealTimers();
    await app.close();
  });

  async function createTask(body: object): Promise<TaskBody> {
    vi.setSystemTime(Date.now() + 1000);
    const response = await http.post("/api/tasks", body);
    expect(response.statusCode).toBe(201);
    return response.json().data;
  }

  const titles = (response: { json: () => { data: TaskBody[] } }) =>
    response.json().data.map((task) => task.title);

  describe("POST /api/tasks", () => {
    it("should create a task with its teams embedded (sorted by name)", async () => {
      const response = await http.post("/api/tasks", {
        title: "Setup CI",
        description: "GitHub Actions",
        dueDate: "2026-12-31",
        teamIds: [frontend.id, backend.id],
      });

      const { data } = response.json();
      expect(response.statusCode).toBe(201);
      expect(response.headers.location).toBe(`/api/tasks/${data.id}`);
      expect(data).toEqual({
        id: expect.any(String),
        title: "Setup CI",
        description: "GitHub Actions",
        status: "pending",
        dueDate: "2026-12-31",
        teams: [
          { id: backend.id, name: "Backend", colorHex: "#22AA55" },
          { id: frontend.id, name: "Frontend", colorHex: "#3366FF" },
        ],
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it("should create a task with only a title", async () => {
      const task = await createTask({ title: "Task" });

      expect(task).toMatchObject({
        description: null,
        dueDate: null,
        status: "pending",
        teams: [],
      });
    });

    it.each([
      [{ title: "ab" }, "title"],
      [{ title: "Task", dueDate: "2026-02-30" }, "dueDate"],
      [{ title: "Task", status: "done" }, "status"],
      [{ title: "Task", teamIds: ["x"] }, "teamIds.0"],
    ])("should answer 400 for %o", async (body, path) => {
      const response = await http.post("/api/tasks", body);

      expect(response.statusCode).toBe(400);
      expect(response.json().error).toMatchObject({
        code: "VALIDATION_ERROR",
        details: [{ location: "body", path }],
      });
    });

    it("should answer 404 TEAM_NOT_FOUND for an unknown team", async () => {
      const unknown = randomUUID();

      const response = await http.post("/api/tasks", { title: "Task", teamIds: [unknown] });

      expect(response.statusCode).toBe(404);
      expect(response.json().error).toMatchObject({
        code: "TEAM_NOT_FOUND",
        details: { teamIds: [unknown] },
      });
    });
  });

  describe("GET /api/tasks", () => {
    beforeEach(async () => {
      await createTask({ title: "Setup CI", teamIds: [frontend.id, backend.id] });
      await createTask({ title: "Write docs", description: "CI pipeline", teamIds: [frontend.id] });
      await createTask({ title: "Fix login", status: "completed", dueDate: "2026-02-01" });
    });

    it("should list tasks newest first with teams and pagination meta", async () => {
      const response = await http.get("/api/tasks");

      expect(response.statusCode).toBe(200);
      expect(titles(response)).toEqual(["Fix login", "Write docs", "Setup CI"]);
      expect(response.json().meta).toEqual({ total: 3, limit: 20, offset: 0 });
      expect(response.json().data[2].teams.map((t: { name: string }) => t.name)).toEqual([
        "Backend",
        "Frontend",
      ]);
    });

    it("should filter by teamId and status", async () => {
      expect(titles(await http.get(`/api/tasks?teamId=${backend.id}`))).toEqual(["Setup CI"]);
      expect(titles(await http.get("/api/tasks?status=completed"))).toEqual(["Fix login"]);
      expect(titles(await http.get(`/api/tasks?teamId=${frontend.id}&status=pending`))).toEqual([
        "Write docs",
        "Setup CI",
      ]);
    });

    it("should filter by several statuses and by due date (as the app's overdue link does)", async () => {
      await createTask({ title: "Late doing", status: "in-progress", dueDate: "2026-01-15" });
      await createTask({ title: "On time", dueDate: "2026-03-01" });

      expect(titles(await http.get("/api/tasks?status=in-progress,completed"))).toEqual([
        "Late doing",
        "Fix login",
      ]);
      expect(titles(await http.get("/api/tasks?dueBefore=2026-02-15"))).toEqual([
        "Late doing",
        "Fix login",
      ]);
      expect(
        titles(await http.get("/api/tasks?status=pending,in-progress&dueBefore=2026-02-15")),
      ).toEqual(["Late doing"]);
      expect((await http.get("/api/tasks?status=pending,done")).statusCode).toBe(400);
      expect((await http.get("/api/tasks?dueBefore=15/02/2026")).statusCode).toBe(400);
    });

    it("should search, sort and paginate", async () => {
      const searched = await http.get("/api/tasks?search=ci");
      const sorted = await http.get("/api/tasks?sort=title");
      const paged = await http.get("/api/tasks?sort=title&limit=1&offset=1");

      expect(titles(searched)).toEqual(["Write docs", "Setup CI"]);
      expect(titles(sorted)).toEqual(["Fix login", "Setup CI", "Write docs"]);
      expect(titles(paged)).toEqual(["Setup CI"]);
      expect(paged.json().meta).toEqual({ total: 3, limit: 1, offset: 1 });
    });

    it("should answer 404 for an unknown teamId and 400 for an invalid sort", async () => {
      expect((await http.get(`/api/tasks?teamId=${randomUUID()}`)).statusCode).toBe(404);
      expect((await http.get("/api/tasks?sort=name")).statusCode).toBe(400);
    });
  });

  describe("GET /api/tasks/:id", () => {
    it("should return the task or 404", async () => {
      const task = await createTask({ title: "Task", teamIds: [frontend.id] });

      const found = await http.get(`/api/tasks/${task.id}`);

      expect(found.json().data).toMatchObject({ id: task.id, teams: [{ id: frontend.id }] });
      expect((await http.get(`/api/tasks/${randomUUID()}`)).json().error.code).toBe(
        "TASK_NOT_FOUND",
      );
    });
  });

  describe("PUT /api/tasks/:id", () => {
    it("should replace the task, clearing omitted fields and keeping the status", async () => {
      const task = await createTask({
        title: "Old",
        description: "D",
        dueDate: "2026-12-31",
        status: "in-progress",
        teamIds: [frontend.id],
      });

      const response = await http.put(`/api/tasks/${task.id}`, {
        title: "New",
        teamIds: [backend.id],
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().data).toMatchObject({
        title: "New",
        description: null,
        dueDate: null,
        status: "in-progress",
        teams: [{ id: backend.id, name: "Backend" }],
      });
    });

    it("should answer 404 for an unknown task", async () => {
      expect((await http.put(`/api/tasks/${randomUUID()}`, { title: "New" })).statusCode).toBe(404);
    });
  });

  describe("PATCH /api/tasks/:id/status", () => {
    it("should change only the status", async () => {
      const task = await createTask({ title: "Task", teamIds: [frontend.id] });

      const response = await http.patch(`/api/tasks/${task.id}/status`, { status: "completed" });

      expect(response.statusCode).toBe(200);
      expect(response.json().data).toMatchObject({
        title: "Task",
        status: "completed",
        teams: [{ id: frontend.id }],
      });
    });

    it("should answer 400 for an unknown status and 404 for an unknown task", async () => {
      const task = await createTask({ title: "Task" });

      expect(
        (await http.patch(`/api/tasks/${task.id}/status`, { status: "done" })).statusCode,
      ).toBe(400);
      expect(
        (await http.patch(`/api/tasks/${randomUUID()}/status`, { status: "completed" })).statusCode,
      ).toBe(404);
    });
  });

  describe("DELETE /api/tasks/:id", () => {
    it("should delete the task, answer 204 and then free the team for deletion", async () => {
      const task = await createTask({ title: "Task", teamIds: [frontend.id] });

      const response = await http.delete(`/api/tasks/${task.id}`);

      expect(response.statusCode).toBe(204);
      expect((await http.get(`/api/tasks/${task.id}`)).statusCode).toBe(404);
      expect((await http.delete(`/api/teams/${frontend.id}`)).statusCode).toBe(204);
    });

    it("should answer 404 for an unknown task", async () => {
      expect((await http.delete(`/api/tasks/${randomUUID()}`)).statusCode).toBe(404);
    });
  });
});
