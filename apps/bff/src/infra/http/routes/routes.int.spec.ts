import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TEST_DATABASE_URL, truncateAll } from "../../../../test/database.js";
import { httpClient } from "../../../../test/http.js";
import { createApp } from "../../../app.js";
import { createContainer } from "../../../main/container.js";
import { createDatabase } from "../../database/drizzle/client.js";
import { DrizzleTasksRepository } from "../../database/drizzle/repositories/drizzle-tasks-repository.js";
import { DrizzleTeamsRepository } from "../../database/drizzle/repositories/drizzle-teams-repository.js";

/** Ponta a ponta: HTTP → use cases → Drizzle → Postgres (mesma montagem do server.ts). */
const database = createDatabase({ url: TEST_DATABASE_URL, maxConnections: 2 });
const app = createApp(
  {},
  {
    container: createContainer({
      teamsRepository: new DrizzleTeamsRepository(database.db),
      tasksRepository: new DrizzleTasksRepository(database.db),
    }),
    checkDatabase: database.ping,
  },
);
const http = httpClient(app);

describe("API with Postgres", () => {
  beforeAll(() => app.ready());

  beforeEach(() => truncateAll(database.db));

  afterAll(async () => {
    await app.close();
    await database.close();
  });

  it("should report the database as ready", async () => {
    expect((await http.get("/health/ready")).statusCode).toBe(200);
  });

  it("should run the main flow: teams, tasks, filters, status and deletion rules", async () => {
    const frontend = (
      await http.post("/api/teams", { name: "Frontend", colorHex: "#3366ff" })
    ).json().data;
    const backend = (await http.post("/api/teams", { name: "Backend", colorHex: "#22AA55" })).json()
      .data;

    const created = await http.post("/api/tasks", {
      title: "Setup CI",
      dueDate: "2026-12-31",
      teamIds: [frontend.id, backend.id],
    });
    expect(created.statusCode).toBe(201);
    const task = created.json().data;
    expect(task).toMatchObject({
      dueDate: "2026-12-31",
      teams: [
        { name: "Backend", colorHex: "#22AA55" },
        { name: "Frontend", colorHex: "#3366FF" },
      ],
    });

    await http.post("/api/tasks", { title: "Write docs", teamIds: [frontend.id] });

    const byBackend = await http.get(`/api/tasks?teamId=${backend.id}&search=ci`);
    expect(byBackend.json()).toMatchObject({
      data: [{ id: task.id }],
      meta: { total: 1, limit: 20, offset: 0 },
    });

    const patched = await http.patch(`/api/tasks/${task.id}/status`, { status: "completed" });
    expect(patched.json().data.status).toBe("completed");
    expect((await http.get("/api/tasks?status=completed")).json().meta.total).toBe(1);

    const blocked = await http.delete(`/api/teams/${backend.id}`);
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json().error.code).toBe("TEAM_HAS_TASKS");

    expect((await http.delete(`/api/tasks/${task.id}`)).statusCode).toBe(204);
    expect((await http.delete(`/api/teams/${backend.id}`)).statusCode).toBe(204);
  });

  it("should answer 409 TEAM_NAME_TAKEN for duplicated names, ignoring case", async () => {
    await http.post("/api/teams", { name: "Frontend", colorHex: "#3366FF" });

    const response = await http.post("/api/teams", { name: "frontend", colorHex: "#000000" });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("TEAM_NAME_TAKEN");
  });

  it("should list teams in pt-BR alphabetical order", async () => {
    for (const name of ["zebra", "Ágil", "agenda"]) {
      await http.post("/api/teams", { name, colorHex: "#000000" });
    }

    const names = (await http.get("/api/teams")).json().data.map((t: { name: string }) => t.name);

    expect(names).toEqual(["agenda", "Ágil", "zebra"]);
  });

  it("should summarize teams and tasks for the Home", async () => {
    await http.post("/api/teams", { name: "Frontend", colorHex: "#3366FF" });
    await http.post("/api/tasks", { title: "Late", dueDate: "2026-11-29" });
    await http.post("/api/tasks", { title: "Due today", dueDate: "2026-11-30" });

    const response = await http.get("/api/summary?today=2026-11-30");

    expect(response.statusCode).toBe(200);
    expect(response.json().data).toEqual({
      teams: 1,
      tasks: 2,
      inProgress: 0,
      cancelled: 0,
      overdue: 1,
    });
  });
});
