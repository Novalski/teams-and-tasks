import { GetSummaryUseCase } from "../application/use-cases/summary/get-summary.use-case.js";
import { CreateTaskUseCase } from "../application/use-cases/tasks/create-task.use-case.js";
import { DeleteTaskUseCase } from "../application/use-cases/tasks/delete-task.use-case.js";
import { GetTaskUseCase } from "../application/use-cases/tasks/get-task.use-case.js";
import { ListTasksUseCase } from "../application/use-cases/tasks/list-tasks.use-case.js";
import { ResolveTaskTeamsUseCase } from "../application/use-cases/tasks/resolve-task-teams.use-case.js";
import { UpdateTaskUseCase } from "../application/use-cases/tasks/update-task.use-case.js";
import { UpdateTaskStatusUseCase } from "../application/use-cases/tasks/update-task-status.use-case.js";
import { CreateTeamUseCase } from "../application/use-cases/teams/create-team.use-case.js";
import { DeleteTeamUseCase } from "../application/use-cases/teams/delete-team.use-case.js";
import { GetTeamUseCase } from "../application/use-cases/teams/get-team.use-case.js";
import { ListTeamsUseCase } from "../application/use-cases/teams/list-teams.use-case.js";
import { UpdateTeamUseCase } from "../application/use-cases/teams/update-team.use-case.js";
import type { TasksRepository } from "../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../domain/repositories/teams-repository.js";
import { InMemoryTasksRepository } from "../infra/database/in-memory/in-memory-tasks-repository.js";
import { InMemoryTeamsRepository } from "../infra/database/in-memory/in-memory-teams-repository.js";

export interface Repositories {
  teamsRepository: TeamsRepository;
  tasksRepository: TasksRepository;
}

/**
 * Composition root: o único lugar que conhece as implementações concretas.
 * Para trocar de banco, basta passar outros repositórios (ou mudar o padrão abaixo).
 */
export function createContainer(repositories: Partial<Repositories> = {}) {
  const teamsRepository = repositories.teamsRepository ?? new InMemoryTeamsRepository();
  const tasksRepository = repositories.tasksRepository ?? new InMemoryTasksRepository();

  return {
    teams: {
      create: new CreateTeamUseCase(teamsRepository),
      list: new ListTeamsUseCase(teamsRepository),
      get: new GetTeamUseCase(teamsRepository),
      update: new UpdateTeamUseCase(teamsRepository),
      delete: new DeleteTeamUseCase(teamsRepository, tasksRepository),
    },
    tasks: {
      create: new CreateTaskUseCase(tasksRepository, teamsRepository),
      list: new ListTasksUseCase(tasksRepository, teamsRepository),
      get: new GetTaskUseCase(tasksRepository),
      update: new UpdateTaskUseCase(tasksRepository, teamsRepository),
      updateStatus: new UpdateTaskStatusUseCase(tasksRepository),
      delete: new DeleteTaskUseCase(tasksRepository),
      resolveTeams: new ResolveTaskTeamsUseCase(teamsRepository),
    },
    summary: {
      get: new GetSummaryUseCase(teamsRepository, tasksRepository),
    },
  };
}

export type Container = ReturnType<typeof createContainer>;
