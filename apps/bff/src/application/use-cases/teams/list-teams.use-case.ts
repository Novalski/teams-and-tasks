import type { Team } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";

export class ListTeamsUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  execute(): Promise<Team[]> {
    return this.teamsRepository.findAll();
  }
}
