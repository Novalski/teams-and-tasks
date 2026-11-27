import type { Task } from "../../../domain/entities/task.js";
import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import { TaskNotFoundError } from "../../errors/not-found-error.js";

export class GetTaskUseCase {
  constructor(private readonly tasksRepository: TasksRepository) {}

  async execute(taskId: string): Promise<Task> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task) throw new TaskNotFoundError(taskId);
    return task;
  }
}
