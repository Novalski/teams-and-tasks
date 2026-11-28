export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export interface Pagination {
  limit: number;
  offset: number;
}

/** Uma página de resultados e o total de registros que atendem aos filtros. */
export interface Page<T> {
  items: T[];
  total: number;
}
