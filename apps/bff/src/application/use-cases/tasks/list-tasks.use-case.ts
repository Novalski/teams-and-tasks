import type { Task } from "../../../domain/entities/task.js";
import type {
  TaskFilters,
  TasksRepository,
} from "../../../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { ensureTeamsExist } from "./ensure-teams-exist.js";

export type ListTasksInput = TaskFilters;

export class ListTasksUseCase {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly teamsRepository: TeamsRepository,
  ) {}

  async execute(filters: ListTasksInput = {}): Promise<Task[]> {
    if (filters.teamId !== undefined) {
      await ensureTeamsExist(this.teamsRepository, [filters.teamId]);
    }

    return this.tasksRepository.findMany(filters);
  }
}
