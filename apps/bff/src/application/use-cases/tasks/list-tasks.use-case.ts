import type { Task } from "../../../domain/entities/task.js";
import { DEFAULT_LIMIT, type Page } from "../../../domain/repositories/pagination.js";
import {
  DEFAULT_TASK_SORT,
  type FindManyTasksParams,
  type TasksRepository,
} from "../../../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { ensureTeamsExist } from "./ensure-teams-exist.js";

export type ListTasksInput = Partial<FindManyTasksParams>;

export class ListTasksUseCase {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly teamsRepository: TeamsRepository,
  ) {}

  async execute({
    sort = DEFAULT_TASK_SORT,
    limit = DEFAULT_LIMIT,
    offset = 0,
    ...filters
  }: ListTasksInput = {}): Promise<Page<Task>> {
    if (filters.teamId !== undefined) {
      await ensureTeamsExist(this.teamsRepository, [filters.teamId]);
    }

    return this.tasksRepository.findMany({ ...filters, sort, limit, offset });
  }
}
