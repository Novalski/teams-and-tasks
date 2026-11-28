import { beforeEach, describe, expect, it } from "vitest";
import { Task } from "../../../domain/entities/task.js";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTasksRepository } from "../../../infra/database/in-memory/in-memory-tasks-repository.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { TaskNotFoundError, TeamNotFoundError } from "../../errors/not-found-error.js";
import { DeleteTaskUseCase } from "./delete-task.use-case.js";
import { GetTaskUseCase } from "./get-task.use-case.js";
import { ListTasksUseCase } from "./list-tasks.use-case.js";
import { UpdateTaskUseCase } from "./update-task.use-case.js";

describe("Task management use cases", () => {
  let tasksRepository: InMemoryTasksRepository;
  let teamsRepository: InMemoryTeamsRepository;
  let frontend: Team;
  let backend: Team;

  beforeEach(async () => {
    tasksRepository = new InMemoryTasksRepository();
    teamsRepository = new InMemoryTeamsRepository();
    frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
    await teamsRepository.create(frontend);
    await teamsRepository.create(backend);
  });

  describe("ListTasksUseCase", () => {
    beforeEach(async () => {
      const both = Task.create({
        title: "Both",
        description: "D",
        teamIds: [frontend.id, backend.id],
      });
      const front = Task.create({ title: "Front", description: "D", teamIds: [frontend.id] });
      const none = Task.create({ title: "None", description: "D", status: "completed" });
      for (const task of [both, front, none]) await tasksRepository.create(task);
    });

    it("should list all tasks without filters", async () => {
      const sut = new ListTasksUseCase(tasksRepository, teamsRepository);

      const tasks = await sut.execute();

      expect(tasks.map((task) => task.title)).toEqual(["Both", "Front", "None"]);
    });

    it("should filter by team and status", async () => {
      const sut = new ListTasksUseCase(tasksRepository, teamsRepository);

      const byBackend = await sut.execute({ teamId: backend.id });
      const completed = await sut.execute({ status: "completed" });
      const frontendPending = await sut.execute({ teamId: frontend.id, status: "pending" });

      expect(byBackend.map((task) => task.title)).toEqual(["Both"]);
      expect(completed.map((task) => task.title)).toEqual(["None"]);
      expect(frontendPending.map((task) => task.title)).toEqual(["Both", "Front"]);
    });

    it("should throw when filtering by an unknown team", async () => {
      const sut = new ListTasksUseCase(tasksRepository, teamsRepository);

      await expect(sut.execute({ teamId: "missing" })).rejects.toBeInstanceOf(TeamNotFoundError);
    });
  });

  describe("GetTaskUseCase", () => {
    it("should return the task or throw when missing", async () => {
      const task = Task.create({ title: "T", description: "D" });
      await tasksRepository.create(task);
      const sut = new GetTaskUseCase(tasksRepository);

      await expect(sut.execute(task.id)).resolves.toBe(task);
      await expect(sut.execute("missing")).rejects.toBeInstanceOf(TaskNotFoundError);
    });
  });

  describe("UpdateTaskUseCase", () => {
    it("should replace every field, including teams", async () => {
      const task = Task.create({ title: "Old", description: "D", teamIds: [frontend.id] });
      await tasksRepository.create(task);
      const sut = new UpdateTaskUseCase(tasksRepository, teamsRepository);

      const updated = await sut.execute({
        taskId: task.id,
        title: "New",
        description: "New description",
        dueDate: "2026-12-31",
        status: "completed",
        teamIds: [backend.id],
      });

      expect(updated).toMatchObject({
        title: "New",
        description: "New description",
        dueDate: "2026-12-31",
        status: "completed",
        teamIds: [backend.id],
      });
    });

    it("should clear omitted optional fields and keep the status", async () => {
      const task = Task.create({
        title: "Old",
        description: "D",
        dueDate: "2026-12-31",
        status: "in-progress",
        teamIds: [frontend.id],
      });
      await tasksRepository.create(task);
      const sut = new UpdateTaskUseCase(tasksRepository, teamsRepository);

      const updated = await sut.execute({ taskId: task.id, title: "New" });

      expect(updated).toMatchObject({
        title: "New",
        description: null,
        dueDate: null,
        teamIds: [],
        status: "in-progress",
      });
    });

    it("should reject unknown teams and keep the task unchanged", async () => {
      const task = Task.create({ title: "Old", teamIds: [frontend.id] });
      await tasksRepository.create(task);
      const sut = new UpdateTaskUseCase(tasksRepository, teamsRepository);

      await expect(
        sut.execute({ taskId: task.id, title: "New", teamIds: ["missing"] }),
      ).rejects.toBeInstanceOf(TeamNotFoundError);
      expect(task).toMatchObject({ title: "Old", teamIds: [frontend.id] });
    });

    it("should throw when the task does not exist", async () => {
      const sut = new UpdateTaskUseCase(tasksRepository, teamsRepository);

      await expect(sut.execute({ taskId: "missing", title: "New" })).rejects.toBeInstanceOf(
        TaskNotFoundError,
      );
    });
  });

  describe("DeleteTaskUseCase", () => {
    it("should delete the task", async () => {
      const task = Task.create({ title: "T", description: "D" });
      await tasksRepository.create(task);

      await new DeleteTaskUseCase(tasksRepository).execute(task.id);

      expect(tasksRepository.items.has(task.id)).toBe(false);
    });

    it("should throw when the task does not exist", async () => {
      await expect(
        new DeleteTaskUseCase(tasksRepository).execute("missing"),
      ).rejects.toBeInstanceOf(TaskNotFoundError);
    });
  });
});
