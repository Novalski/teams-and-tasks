import type { Task, UpdateTaskDetailsProps } from "../../../domain/entities/task.js";
import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import { TaskNotFoundError } from "../../errors/not-found-error.js";

export interface UpdateTaskInput extends UpdateTaskDetailsProps {
  taskId: string;
}

/** Edita título e descrição. Status e times têm use cases próprios. */
export class UpdateTaskUseCase {
  constructor(private readonly tasksRepository: TasksRepository) {}

  async execute({ taskId, ...changes }: UpdateTaskInput): Promise<Task> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task) throw new TaskNotFoundError(taskId);

    task.updateDetails(changes);
    await this.tasksRepository.save(task);
    return task;
  }
}
