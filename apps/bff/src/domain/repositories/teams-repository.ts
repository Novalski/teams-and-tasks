import type { Team } from "../entities/team.js";
import type { Page, Pagination } from "./pagination.js";

export interface FindManyTeamsParams extends Pagination {
  /** Busca parcial, sem diferenciar maiúsculas, em `name` e `description`. */
  search?: string;
}

/**
 * Contrato comum a todas as implementações:
 * - `findMany` ordena por nome em ordem alfabética pt-BR (acentos e maiúsculas não separam) e desempata por `id`;
 * - `create`/`save` lançam `TeamNameTakenError` se outro time já usar o nome.
 */
export interface TeamsRepository {
  create(team: Team): Promise<void>;
  save(team: Team): Promise<void>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Team | null>;
  findByIds(ids: string[]): Promise<Team[]>;
  /** Busca exata, sem diferenciar maiúsculas. */
  findByName(name: string): Promise<Team | null>;
  findMany(params: FindManyTeamsParams): Promise<Page<Team>>;
  count(): Promise<number>;
}
