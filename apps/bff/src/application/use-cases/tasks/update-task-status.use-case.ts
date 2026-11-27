import type { Task, TaskStatus } from "../../../domain/entities/task.js";
import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import { TaskNotFoundError } from "../../errors/not-found-error.js";

export interface UpdateTaskStatusInput {
  taskId: string;
  status: TaskStatus;
}

export class UpdateTaskStatusUseCase {
  constructor(private readonly tasksRepository: TasksRepository) {}

  async execute({ taskId, status }: UpdateTaskStatusInput): Promise<Task> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task) throw new TaskNotFoundError(taskId);

    task.changeStatus(status);
    await this.tasksRepository.save(task);
    return task;
  }
}
