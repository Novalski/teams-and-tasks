import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import { TaskNotFoundError } from "../../errors/not-found-error.js";

export class DeleteTaskUseCase {
  constructor(private readonly tasksRepository: TasksRepository) {}

  async execute(taskId: string): Promise<void> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task) throw new TaskNotFoundError(taskId);

    await this.tasksRepository.delete(taskId);
  }
}
