import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { TEST_DATABASE_URL, truncateAll } from "../../../../../test/database.js";
import { day, makeTask } from "../../../../../test/factories.js";
import { Task } from "../../../../domain/entities/task.js";
import { Team } from "../../../../domain/entities/team.js";
import {
  DEFAULT_TASK_SORT,
  type FindManyTasksParams,
  type TaskSort,
} from "../../../../domain/repositories/tasks-repository.js";
import { createDatabase } from "../client.js";
import { DrizzleTasksRepository } from "./drizzle-tasks-repository.js";
import { DrizzleTeamsRepository } from "./drizzle-teams-repository.js";

const database = createDatabase({ url: TEST_DATABASE_URL, maxConnections: 2 });
const teamsRepository = new DrizzleTeamsRepository(database.db);
const tasksRepository = new DrizzleTasksRepository(database.db);

function list(params: Partial<FindManyTasksParams> = {}) {
  return tasksRepository.findMany({ sort: DEFAULT_TASK_SORT, limit: 20, offset: 0, ...params });
}

async function titles(params: Partial<FindManyTasksParams> = {}) {
  return (await list(params)).items.map((task) => task.title);
}

async function seed(...tasks: Task[]) {
  for (const task of tasks) await tasksRepository.create(task);
}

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

    task.update({ title: "T", teamIds: [backend.id] });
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

    expect(await titles({ teamId: frontend.id })).toEqual(["A"]);
    expect(await titles({ statuses: ["completed"] })).toEqual(["B"]);
  });

  it("should filter by several statuses and by due date (exclusive, undated left out)", async () => {
    await seed(
      makeTask({ title: "Late", dueDate: "2026-11-28", createdAt: day(1) }),
      makeTask({ title: "Today", dueDate: "2026-11-29", createdAt: day(2) }),
      makeTask({ title: "No date", createdAt: day(3) }),
      makeTask({
        title: "Late doing",
        status: "in-progress",
        dueDate: "2026-11-01",
        createdAt: day(4),
      }),
      makeTask({
        title: "Late done",
        status: "completed",
        dueDate: "2026-11-01",
        createdAt: day(5),
      }),
    );

    expect(await titles({ statuses: ["in-progress", "completed"] })).toEqual([
      "Late done",
      "Late doing",
    ]);
    expect(await titles({ dueBefore: "2026-11-29" })).toEqual(["Late done", "Late doing", "Late"]);
    expect(await titles({ dueBefore: "2026-11-29", statuses: ["pending", "in-progress"] })).toEqual(
      ["Late doing", "Late"],
    );
    expect(
      (await list({ dueBefore: "2026-11-29", statuses: ["pending", "in-progress"] })).total,
    ).toBe(2);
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

    await expect(list()).resolves.toMatchObject({ total: 1, items: [{ title: "A" }] });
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

      await expect(list({ teamId: "missing" })).resolves.toEqual({ items: [], total: 0 });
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

  describe("search", () => {
    beforeEach(() =>
      seed(
        makeTask({ title: "Setup CI", createdAt: day(3) }),
        makeTask({
          title: "Write docs",
          description: "Explain the CI pipeline",
          createdAt: day(2),
        }),
        makeTask({ title: "100% coverage", description: "use_case tests", createdAt: day(1) }),
      ),
    );

    it("should match title or description, ignoring case", async () => {
      await expect(list({ search: "ci" })).resolves.toMatchObject({ total: 2 });
      expect(await titles({ search: "ci" })).toEqual(["Setup CI", "Write docs"]);
    });

    it("should treat % and _ as literal characters", async () => {
      expect(await titles({ search: "%" })).toEqual(["100% coverage"]);
      expect(await titles({ search: "e_c" })).toEqual(["100% coverage"]);
      expect(await titles({ search: "s_t" })).toEqual([]);
    });

    it("should combine search with team and status filters", async () => {
      await seed(
        makeTask({
          title: "CI mobile",
          status: "completed",
          teamIds: [frontend.id],
          createdAt: day(4),
        }),
      );

      expect(await titles({ search: "CI", statuses: ["completed"], teamId: frontend.id })).toEqual([
        "CI mobile",
      ]);
    });
  });

  describe("pagination", () => {
    beforeEach(() =>
      seed(...[1, 2, 3, 4, 5].map((n) => makeTask({ title: `T${n}`, createdAt: day(n) }))),
    );

    it("should return the requested page and the total of matching tasks", async () => {
      const page = await list({ limit: 2, offset: 1 });

      expect(page.items.map((task) => task.title)).toEqual(["T4", "T3"]);
      expect(page.total).toBe(5);
    });

    it("should keep the total when the offset is past the end", async () => {
      await expect(list({ offset: 10 })).resolves.toEqual({ items: [], total: 5 });
    });

    it("should hydrate the teams of the paginated tasks", async () => {
      await seed(makeTask({ title: "Team task", teamIds: [frontend.id], createdAt: day(9) }));

      const [first] = (await list({ limit: 1 })).items;

      expect(first?.teamIds).toEqual([frontend.id]);
    });
  });

  describe("sort (same rules as InMemory)", () => {
    const by = (field: TaskSort["field"], direction: TaskSort["direction"]) => ({
      sort: { field, direction },
    });

    it("should sort by createdAt, newest first by default", async () => {
      await seed(
        makeTask({ title: "Old", createdAt: day(1) }),
        makeTask({ title: "New", createdAt: day(2) }),
      );

      expect(await titles()).toEqual(["New", "Old"]);
      expect(await titles(by("createdAt", "asc"))).toEqual(["Old", "New"]);
    });

    it("should sort by title ignoring case", async () => {
      await seed(
        makeTask({ title: "banana", createdAt: day(1) }),
        makeTask({ title: "Apple", createdAt: day(2) }),
        makeTask({ title: "cherry", createdAt: day(3) }),
      );

      expect(await titles(by("title", "asc"))).toEqual(["Apple", "banana", "cherry"]);
      expect(await titles(by("title", "desc"))).toEqual(["cherry", "banana", "Apple"]);
    });

    it("should sort accented titles alphabetically (pt-BR)", async () => {
      await seed(
        makeTask({ title: "zebra", createdAt: day(1) }),
        makeTask({ title: "Ágil", createdAt: day(2) }),
        makeTask({ title: "agenda", createdAt: day(3) }),
        makeTask({ title: "Beta", createdAt: day(4) }),
      );

      expect(await titles(by("title", "asc"))).toEqual(["agenda", "Ágil", "Beta", "zebra"]);
    });

    it("should sort by status following the workflow order", async () => {
      await seed(
        makeTask({ title: "C", status: "cancelled", createdAt: day(1) }),
        makeTask({ title: "D", status: "completed", createdAt: day(2) }),
        makeTask({ title: "P", status: "pending", createdAt: day(3) }),
        makeTask({ title: "I", status: "in-progress", createdAt: day(4) }),
      );

      expect(await titles(by("status", "asc"))).toEqual(["P", "I", "D", "C"]);
    });

    it("should keep tasks without dueDate last in both directions", async () => {
      await seed(
        makeTask({ title: "None", createdAt: day(1) }),
        makeTask({ title: "Late", dueDate: "2026-12-31", createdAt: day(2) }),
        makeTask({ title: "Soon", dueDate: "2026-02-01", createdAt: day(3) }),
      );

      expect(await titles(by("dueDate", "asc"))).toEqual(["Soon", "Late", "None"]);
      expect(await titles(by("dueDate", "desc"))).toEqual(["Late", "Soon", "None"]);
    });

    it("should break ties by newest first", async () => {
      await seed(
        makeTask({ title: "Older", createdAt: day(1) }),
        makeTask({ title: "Newer", createdAt: day(2) }),
      );

      expect(await titles(by("status", "asc"))).toEqual(["Newer", "Older"]);
    });
  });

  describe("countSummary", () => {
    it("should return zeros for an empty table", async () => {
      await expect(tasksRepository.countSummary("2026-11-30")).resolves.toEqual({
        total: 0,
        inProgress: 0,
        cancelled: 0,
        overdue: 0,
      });
    });

    it("should count per status and overdue (open, due before today, exclusive)", async () => {
      await seed(
        makeTask({ status: "pending", dueDate: "2026-11-29", createdAt: day(1) }),
        makeTask({ status: "in-progress", dueDate: "2026-11-01", createdAt: day(2) }),
        makeTask({ status: "in-progress", dueDate: "2026-11-30", createdAt: day(3) }),
        makeTask({ status: "in-progress", createdAt: day(4) }),
        makeTask({ status: "completed", dueDate: "2026-11-01", createdAt: day(5) }),
        makeTask({ status: "cancelled", dueDate: "2026-11-01", createdAt: day(6) }),
      );

      await expect(tasksRepository.countSummary("2026-11-30")).resolves.toEqual({
        total: 6,
        inProgress: 3,
        cancelled: 1,
        overdue: 2,
      });
    });
  });
});
