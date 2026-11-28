import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { TEST_DATABASE_URL, truncateAll } from "../../../../../test/database.js";
import { Task } from "../../../../domain/entities/task.js";
import { Team } from "../../../../domain/entities/team.js";
import { createDatabase } from "../client.js";
import { DrizzleTasksRepository } from "./drizzle-tasks-repository.js";
import { DrizzleTeamsRepository } from "./drizzle-teams-repository.js";

const database = createDatabase({ url: TEST_DATABASE_URL, maxConnections: 2 });
const teamsRepository = new DrizzleTeamsRepository(database.db);
const tasksRepository = new DrizzleTasksRepository(database.db);

describe("DrizzleTasksRepository", () => {
  let frontend: Team;
  let backend: Team;

  beforeEach(async () => {
    await truncateAll(database.db);
    frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
    await teamsRepository.create(frontend);
    await teamsRepository.create(backend);
  });

  afterAll(() => database.close());

  it("should persist a task with its teams", async () => {
    const task = Task.create({ title: "T", description: "D", teamIds: [frontend.id, backend.id] });
    await tasksRepository.create(task);

    const found = await tasksRepository.findById(task.id);

    expect(found?.teamIds).toHaveLength(2);
    expect(found?.teamIds).toEqual(expect.arrayContaining([frontend.id, backend.id]));
  });

  it("should replace team links on save", async () => {
    const task = Task.create({ title: "T", description: "D", teamIds: [frontend.id] });
    await tasksRepository.create(task);

    task.assignTeams([backend.id]);
    await tasksRepository.save(task);

    expect((await tasksRepository.findById(task.id))?.teamIds).toEqual([backend.id]);
  });

  it("should filter by team and status", async () => {
    await tasksRepository.create(
      Task.create({ title: "A", description: "D", teamIds: [frontend.id] }),
    );
    await tasksRepository.create(
      Task.create({ title: "B", description: "D", teamIds: [backend.id], status: "completed" }),
    );

    const byFrontend = await tasksRepository.findMany({ teamId: frontend.id });
    const completed = await tasksRepository.findMany({ status: "completed" });

    expect(byFrontend.map((t) => t.title)).toEqual(["A"]);
    expect(completed.map((t) => t.title)).toEqual(["B"]);
  });

  it("should block deleting a team with tasks at database level", async () => {
    await tasksRepository.create(
      Task.create({ title: "A", description: "D", teamIds: [frontend.id] }),
    );

    await expect(teamsRepository.delete(frontend.id)).rejects.toThrow();
    expect(await tasksRepository.existsByTeamId(frontend.id)).toBe(true);
  });

  it("should list all tasks when called without filters", async () => {
    await tasksRepository.create(Task.create({ title: "A", description: "D" }));

    const all = await tasksRepository.findMany();

    expect(all.map((t) => t.title)).toEqual(["A"]);
  });

  describe("invalid ids (same behavior as InMemory)", () => {
    it("should treat a non-uuid task id as not found", async () => {
      await expect(tasksRepository.findById("missing")).resolves.toBeNull();
      await expect(tasksRepository.delete("missing")).resolves.toBeUndefined();
    });

    it("should treat a non-uuid team id as having no tasks", async () => {
      await tasksRepository.create(
        Task.create({ title: "A", description: "D", teamIds: [frontend.id] }),
      );

      await expect(tasksRepository.findMany({ teamId: "missing" })).resolves.toEqual([]);
      await expect(tasksRepository.existsByTeamId("missing")).resolves.toBe(false);
    });
  });

  describe("description and dueDate", () => {
    it("should persist dueDate as a date-only string", async () => {
      const task = Task.create({ title: "Task", dueDate: "2026-12-31" });
      await tasksRepository.create(task);

      expect((await tasksRepository.findById(task.id))?.dueDate).toBe("2026-12-31");
    });

    it("should persist a task without description and dueDate", async () => {
      const task = Task.create({ title: "Task" });
      await tasksRepository.create(task);

      const found = await tasksRepository.findById(task.id);

      expect(found).toMatchObject({ description: null, dueDate: null });
    });

    it("should persist a full update, clearing omitted fields", async () => {
      const task = Task.create({
        title: "Old",
        description: "D",
        dueDate: "2026-12-31",
        status: "in-progress",
        teamIds: [frontend.id],
      });
      await tasksRepository.create(task);

      task.update({ title: "New", teamIds: [backend.id] });
      await tasksRepository.save(task);

      expect(await tasksRepository.findById(task.id)).toMatchObject({
        title: "New",
        description: null,
        dueDate: null,
        status: "in-progress",
        teamIds: [backend.id],
      });
    });
  });
});
