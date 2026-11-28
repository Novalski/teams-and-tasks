import { type CreateTeamProps, Team } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TeamNameTakenError } from "../../errors/conflict-error.js";

export type CreateTeamInput = CreateTeamProps;

/** O nome do time é único, sem diferenciar maiúsculas. */
export class CreateTeamUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  async execute(input: CreateTeamInput): Promise<Team> {
    const team = Team.create(input);

    if (await this.teamsRepository.findByName(team.name)) {
      throw new TeamNameTakenError(team.name);
    }

    await this.teamsRepository.create(team);
    return team;
  }
}
