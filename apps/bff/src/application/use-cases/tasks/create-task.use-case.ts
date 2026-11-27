import { type CreateTaskProps, Task } from "../../../domain/entities/task.js";
import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { ensureTeamsExist } from "./ensure-teams-exist.js";

export type CreateTaskInput = CreateTaskProps;

export class CreateTaskUseCase {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly teamsRepository: TeamsRepository,
  ) {}

  async execute(input: CreateTaskInput): Promise<Task> {
    await ensureTeamsExist(this.teamsRepository, input.teamIds ?? []);

    const task = Task.create(input);
    await this.tasksRepository.create(task);
    return task;
  }
}
