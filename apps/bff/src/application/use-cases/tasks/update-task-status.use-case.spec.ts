import { beforeEach, describe, expect, it } from "vitest";
import { Task } from "../../../domain/entities/task.js";
import { InMemoryTasksRepository } from "../../../infra/database/in-memory/in-memory-tasks-repository.js";
import { TaskNotFoundError } from "../../errors/not-found-error.js";
import { UpdateTaskStatusUseCase } from "./update-task-status.use-case.js";

describe("UpdateTaskStatusUseCase", () => {
  let tasksRepository: InMemoryTasksRepository;
  let sut: UpdateTaskStatusUseCase;

  beforeEach(() => {
    tasksRepository = new InMemoryTasksRepository();
    sut = new UpdateTaskStatusUseCase(tasksRepository);
  });

  it("should change the task status", async () => {
    const task = Task.create({ title: "T", description: "D" });
    await tasksRepository.create(task);

    const updated = await sut.execute({ taskId: task.id, status: "in-progress" });

    expect(updated.status).toBe("in-progress");
    expect(tasksRepository.items.get(task.id)?.status).toBe("in-progress");
  });

  it("should throw when the task does not exist", async () => {
    await expect(sut.execute({ taskId: "missing", status: "completed" })).rejects.toBeInstanceOf(
      TaskNotFoundError,
    );
  });
});
