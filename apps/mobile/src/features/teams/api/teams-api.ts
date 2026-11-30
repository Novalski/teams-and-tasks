import type {
  DataEnvelope,
  PageEnvelope,
  TeamBodyInput,
  TeamDto,
} from "@teams-and-tasks/contracts";
import { http } from "@/shared/api/http-client";

export interface ListTeamsParams {
  /** Busca parcial em nome e descrição (vazia = sem filtro). */
  search?: string;
  limit?: number;
  offset?: number;
}

const teamPath = (id: string) => `/teams/${encodeURIComponent(id)}`;

/** Página de times em ordem alfabética (ordem definida pelo BFF). */
export function listTeams(params: ListTeamsParams, signal?: AbortSignal) {
  return http.get<PageEnvelope<TeamDto>>("/teams", { query: { ...params }, signal });
}

export async function getTeam(id: string, signal?: AbortSignal): Promise<TeamDto> {
  const { data } = await http.get<DataEnvelope<TeamDto>>(teamPath(id), { signal });
  return data;
}

export async function createTeam(body: TeamBodyInput): Promise<TeamDto> {
  const { data } = await http.post<DataEnvelope<TeamDto>>("/teams", body);
  return data;
}

/** PUT substitui o time inteiro: `description` ausente é limpa. */
export async function updateTeam(id: string, body: TeamBodyInput): Promise<TeamDto> {
  const { data } = await http.put<DataEnvelope<TeamDto>>(teamPath(id), body);
  return data;
}

/** Recusado com 409 TEAM_HAS_TASKS enquanto houver tarefas vinculadas. */
export function deleteTeam(id: string): Promise<void> {
  return http.delete(teamPath(id));
}
