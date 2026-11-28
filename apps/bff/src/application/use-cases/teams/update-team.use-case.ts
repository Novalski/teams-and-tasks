import type { Team, UpdateTeamProps } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TeamNameTakenError } from "../../errors/conflict-error.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";

export interface UpdateTeamInput extends UpdateTeamProps {
  teamId: string;
}

/**
 * Edição completa (PUT): substitui nome, cor e descrição.
 * O nome continua único; o próprio time não conta como conflito.
 */
export class UpdateTeamUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  async execute({ teamId, ...data }: UpdateTeamInput): Promise<Team> {
    const team = await this.teamsRepository.findById(teamId);
    if (!team) throw new TeamNotFoundError([teamId]);

    const sameName = await this.teamsRepository.findByName(data.name);
    if (sameName && sameName.id !== team.id) throw new TeamNameTakenError(data.name);

    team.update(data);
    await this.teamsRepository.save(team);
    return team;
  }
}
