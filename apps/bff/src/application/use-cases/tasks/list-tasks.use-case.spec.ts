import { beforeEach, describe, expect, it } from "vitest";
import { day, makeTask } from "../../../../test/factories.js";
import type { Task } from "../../../domain/entities/task.js";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTasksRepository } from "../../../infra/database/in-memory/in-memory-tasks-repository.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";
import { ListTasksUseCase } from "./list-tasks.use-case.js";

const titles = (page: { items: Task[] }) => page.items.map((task) => task.title);

describe("ListTasksUseCase", () => {
  let tasksRepository: InMemoryTasksRepository;
  let teamsRepository: InMemoryTeamsRepository;
  let sut: ListTasksUseCase;
  let frontend: Team;
  let backend: Team;

  beforeEach(async () => {
    tasksRepository = new InMemoryTasksRepository();
    teamsRepository = new InMemoryTeamsRepository();
    sut = new ListTasksUseCase(tasksRepository, teamsRepository);
    frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
    await teamsRepository.create(frontend);
    await teamsRepository.create(backend);
  });

  async function seed(...tasks: Task[]) {
    for (const task of tasks) await tasksRepository.create(task);
  }

  describe("filters", () => {
    beforeEach(() =>
      seed(
        makeTask({ title: "Both", teamIds: [frontend.id, backend.id], createdAt: day(3) }),
        makeTask({ title: "Front", teamIds: [frontend.id], createdAt: day(2) }),
        makeTask({ title: "None", status: "completed", createdAt: day(1) }),
      ),
    );

    it("should list every task, newest first, when called without input", async () => {
      const page = await sut.execute();

      expect(titles(page)).toEqual(["Both", "Front", "None"]);
      expect(page.total).toBe(3);
    });

    it("should filter by team and status", async () => {
      expect(titles(await sut.execute({ teamId: backend.id }))).toEqual(["Both"]);
      expect(titles(await sut.execute({ statuses: ["completed"] }))).toEqual(["None"]);
      expect(titles(await sut.execute({ teamId: frontend.id, statuses: ["pending"] }))).toEqual([
        "Both",
        "Front",
      ]);
    });

    it("should accept several statuses at once", async () => {
      await seed(makeTask({ title: "Doing", status: "in-progress", createdAt: day(4) }));

      expect(titles(await sut.execute({ statuses: ["in-progress", "completed"] }))).toEqual([
        "Doing",
        "None",
      ]);
      expect(titles(await sut.execute({ statuses: [] }))).toHaveLength(4);
    });

    it("should keep only tasks due before a date (exclusive), leaving undated ones out", async () => {
      await seed(
        makeTask({ title: "Late", dueDate: "2026-11-28", createdAt: day(4) }),
        makeTask({ title: "Today", dueDate: "2026-11-29", createdAt: day(5) }),
        makeTask({
          title: "Late doing",
          status: "in-progress",
          dueDate: "2026-11-01",
          createdAt: day(6),
        }),
        makeTask({
          title: "Late done",
          status: "completed",
          dueDate: "2026-11-01",
          createdAt: day(7),
        }),
      );

      expect(titles(await sut.execute({ dueBefore: "2026-11-29" }))).toEqual([
        "Late done",
        "Late doing",
        "Late",
      ]);
      expect(
        titles(
          await sut.execute({ dueBefore: "2026-11-29", statuses: ["pending", "in-progress"] }),
        ),
      ).toEqual(["Late doing", "Late"]);
    });

    it("should throw when filtering by an unknown team", async () => {
      await expect(sut.execute({ teamId: "missing" })).rejects.toBeInstanceOf(TeamNotFoundError);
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
        makeTask({ title: "Fix login", createdAt: day(1) }),
      ),
    );

    it("should match title or description, ignoring case", async () => {
      const page = await sut.execute({ search: "ci" });

      expect(titles(page)).toEqual(["Setup CI", "Write docs"]);
      expect(page.total).toBe(2);
    });

    it("should combine search with other filters", async () => {
      await seed(makeTask({ title: "CI for mobile", status: "completed", createdAt: day(4) }));

      expect(titles(await sut.execute({ search: "CI", statuses: ["completed"] }))).toEqual([
        "CI for mobile",
      ]);
    });
  });

  describe("pagination", () => {
    beforeEach(() =>
      seed(...[1, 2, 3, 4, 5].map((n) => makeTask({ title: `T${n}`, createdAt: day(n) }))),
    );

    it("should return the requested page and the total of matching tasks", async () => {
      const page = await sut.execute({ limit: 2, offset: 1 });

      expect(titles(page)).toEqual(["T4", "T3"]);
      expect(page.total).toBe(5);
    });

    it("should return an empty page past the end, keeping the total", async () => {
      await expect(sut.execute({ offset: 10 })).resolves.toEqual({ items: [], total: 5 });
    });

    it("should default to 20 items per page", async () => {
      await seed(
        ...Array.from({ length: 20 }, (_, i) => makeTask({ title: `X${i}`, createdAt: day(6) })),
      );

      const page = await sut.execute();

      expect(page.items).toHaveLength(20);
      expect(page.total).toBe(25);
    });
  });

  describe("sort", () => {
    it("should sort by title ignoring case, in both directions", async () => {
      await seed(
        makeTask({ title: "banana", createdAt: day(1) }),
        makeTask({ title: "Apple", createdAt: day(2) }),
        makeTask({ title: "cherry", createdAt: day(3) }),
      );

      expect(titles(await sut.execute({ sort: { field: "title", direction: "asc" } }))).toEqual([
        "Apple",
        "banana",
        "cherry",
      ]);
      expect(titles(await sut.execute({ sort: { field: "title", direction: "desc" } }))).toEqual([
        "cherry",
        "banana",
        "Apple",
      ]);
    });

    it("should sort accented titles alphabetically (pt-BR)", async () => {
      await seed(
        makeTask({ title: "zebra", createdAt: day(1) }),
        makeTask({ title: "Ágil", createdAt: day(2) }),
        makeTask({ title: "agenda", createdAt: day(3) }),
        makeTask({ title: "Beta", createdAt: day(4) }),
      );

      expect(titles(await sut.execute({ sort: { field: "title", direction: "asc" } }))).toEqual([
        "agenda",
        "Ágil",
        "Beta",
        "zebra",
      ]);
    });

    it("should sort by status following the workflow order", async () => {
      await seed(
        makeTask({ title: "C", status: "cancelled", createdAt: day(1) }),
        makeTask({ title: "D", status: "completed", createdAt: day(2) }),
        makeTask({ title: "P", status: "pending", createdAt: day(3) }),
        makeTask({ title: "I", status: "in-progress", createdAt: day(4) }),
      );

      expect(titles(await sut.execute({ sort: { field: "status", direction: "asc" } }))).toEqual([
        "P",
        "I",
        "D",
        "C",
      ]);
    });

    it("should keep tasks without dueDate last in both directions", async () => {
      await seed(
        makeTask({ title: "None", createdAt: day(1) }),
        makeTask({ title: "Late", dueDate: "2026-12-31", createdAt: day(2) }),
        makeTask({ title: "Soon", dueDate: "2026-02-01", createdAt: day(3) }),
      );

      expect(titles(await sut.execute({ sort: { field: "dueDate", direction: "asc" } }))).toEqual([
        "Soon",
        "Late",
        "None",
      ]);
      expect(titles(await sut.execute({ sort: { field: "dueDate", direction: "desc" } }))).toEqual([
        "Late",
        "Soon",
        "None",
      ]);
    });

    it("should break ties by newest first", async () => {
      await seed(
        makeTask({ title: "Older", status: "pending", createdAt: day(1) }),
        makeTask({ title: "Newer", status: "pending", createdAt: day(2) }),
      );

      expect(titles(await sut.execute({ sort: { field: "status", direction: "asc" } }))).toEqual([
        "Newer",
        "Older",
      ]);
    });
  });
});
