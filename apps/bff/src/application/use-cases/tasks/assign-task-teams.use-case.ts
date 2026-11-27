import type { Task } from "../../../domain/entities/task.js";
import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TaskNotFoundError } from "../../errors/not-found-error.js";
import { ensureTeamsExist } from "./ensure-teams-exist.js";

export interface AssignTaskTeamsInput {
  taskId: string;
  teamIds: string[];
}

/** Substitui o conjunto de times da tarefa. */
export class AssignTaskTeamsUseCase {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly teamsRepository: TeamsRepository,
  ) {}

  async execute({ taskId, teamIds }: AssignTaskTeamsInput): Promise<Task> {
    const task = await this.tasksRepository.findById(taskId);
    if (!task) throw new TaskNotFoundError(taskId);

    await ensureTeamsExist(this.teamsRepository, teamIds);

    task.assignTeams(teamIds);
    await this.tasksRepository.save(task);
    return task;
  }
}
