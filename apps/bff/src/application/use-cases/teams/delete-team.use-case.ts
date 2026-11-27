import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TeamHasTasksError } from "../../errors/conflict-error.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";

/** Bloqueia a exclusão de times que ainda possuem tarefas vinculadas. */
export class DeleteTeamUseCase {
  constructor(
    private readonly teamsRepository: TeamsRepository,
    private readonly tasksRepository: TasksRepository,
  ) {}

  async execute(teamId: string): Promise<void> {
    const team = await this.teamsRepository.findById(teamId);
    if (!team) throw new TeamNotFoundError([teamId]);

    if (await this.tasksRepository.existsByTeamId(teamId)) {
      throw new TeamHasTasksError(teamId);
    }

    await this.teamsRepository.delete(teamId);
  }
}
