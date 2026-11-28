import type { Task, UpdateTaskProps } from "../../../domain/entities/task.js";
import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TaskNotFoundError } from "../../errors/not-found-error.js";
import { ensureTeamsExist } from "./ensure-teams-exist.js";

export interface UpdateTaskInput extends UpdateTaskProps {
  taskId: string;
}

/** Edição completa (PUT): substitui todos os campos da tarefa, inclusive os times. */
export class UpdateTaskUseCase {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly teamsRepository: TeamsRepository,
  ) {}

  async execute({ taskId, ...data }: UpdateTaskInput): Promise<Task> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task) throw new TaskNotFoundError(taskId);

    await ensureTeamsExist(this.teamsRepository, data.teamIds ?? []);

    task.update(data);
    await this.tasksRepository.save(task);
    return task;
  }
}
