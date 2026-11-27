import type { Team, UpdateTeamProps } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";

export interface UpdateTeamInput extends UpdateTeamProps {
  teamId: string;
}

export class UpdateTeamUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  async execute({ teamId, ...changes }: UpdateTeamInput): Promise<Team> {
    const team = await this.teamsRepository.findById(teamId);
    if (!team) throw new TeamNotFoundError([teamId]);

    team.update(changes);
    await this.teamsRepository.save(team);
    return team;
  }
}
