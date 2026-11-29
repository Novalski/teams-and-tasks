/** Definidos em @teams-and-tasks/contracts, compartilhados com o app. */
export { DEFAULT_LIMIT, MAX_LIMIT } from "@teams-and-tasks/contracts";

export interface Pagination {
  limit: number;
  offset: number;
}

/** Uma página de resultados e o total de registros que atendem aos filtros. */
export interface Page<T> {
  items: T[];
  total: number;
}
