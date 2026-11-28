import type { Team } from "../../../domain/entities/team.js";
import type { TeamResponse } from "../schemas/team.schemas.js";

export function presentTeam(team: Team): TeamResponse {
  return {
    id: team.id,
    name: team.name,
    colorHex: team.colorHex,
    description: team.description,
    createdAt: team.createdAt.toISOString(),
    updatedAt: team.updatedAt.toISOString(),
  };
}
