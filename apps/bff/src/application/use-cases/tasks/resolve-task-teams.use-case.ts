import type { Task } from "../../../domain/entities/task.js";
import type { Team } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";

/**
 * Carrega os times das tarefas informadas com uma única consulta,
 * para exibi-los junto com as tarefas (ex.: chips coloridos no app).
 */
export class ResolveTaskTeamsUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  async execute(tasks: readonly Task[]): Promise<Map<string, Team>> {
    const ids = [...new Set(tasks.flatMap((task) => task.teamIds))];
    if (ids.length === 0) return new Map();

    const teams = await this.teamsRepository.findByIds(ids);
    return new Map(teams.map((team) => [team.id, team]));
  }
}
