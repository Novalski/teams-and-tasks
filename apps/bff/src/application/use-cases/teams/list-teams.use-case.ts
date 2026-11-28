import type { Team } from "../../../domain/entities/team.js";
import { DEFAULT_LIMIT, type Page } from "../../../domain/repositories/pagination.js";
import type {
  FindManyTeamsParams,
  TeamsRepository,
} from "../../../domain/repositories/teams-repository.js";

export type ListTeamsInput = Partial<FindManyTeamsParams>;

export class ListTeamsUseCase {
  constructor(private readonly teamsRepository: TeamsRepository) {}

  execute({ search, limit = DEFAULT_LIMIT, offset = 0 }: ListTeamsInput = {}): Promise<Page<Team>> {
    return this.teamsRepository.findMany({ search, limit, offset });
  }
}
