import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";

/** Lança TeamNotFoundError com os ids que não existem. */
export async function ensureTeamsExist(
  teamsRepository: TeamsRepository,
  teamIds: string[],
): Promise<void> {
  const ids = [...new Set(teamIds)];
  if (ids.length === 0) return;

  const found = await teamsRepository.findByIds(ids);
  const foundIds = new Set(found.map((team) => team.id));
  const missing = ids.filter((id) => !foundIds.has(id));

  if (missing.length > 0) {
    throw new TeamNotFoundError(missing);
  }
}
