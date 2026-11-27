import { type CreateTeamProps, Team } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";

export type CreateTeamInput = CreateTeamProps;

export class CreateTeamUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  async execute(input: CreateTeamInput): Promise<Team> {
    const team = Team.create(input);
    await this.teamsRepository.create(team);
    return team;
  }
}
