import type { Team } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";

export class GetTeamUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  async execute(teamId: string): Promise<Team> {
    const team = await this.teamsRepository.findById(teamId);
    if (!team) throw new TeamNotFoundError([teamId]);
    return team;
  }
}
