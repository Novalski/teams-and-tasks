import type { UseQueryResult } from "@tanstack/react-query";

export type QueryView = "loading" | "error" | "content";

export interface QueryViewState {
  view: QueryView;
  /** Há dados em cache, mas a última atualização falhou: mostrar os dados com um aviso. */
  refreshFailed: boolean;
}

type QueryLike = Pick<UseQueryResult<unknown, unknown>, "data" | "isError">;

/**
 * Decide o que a tela mostra a partir de uma query.
 * Quando uma atualização falha, o TanStack Query mantém os dados anteriores e marca a query
 * como erro; por isso os dados vêm primeiro: a tela de erro só aparece se não há nada a mostrar.
 */
export function getQueryView(query: QueryLike): QueryViewState {
  if (query.data !== undefined) return { view: "content", refreshFailed: query.isError };
  if (query.isError) return { view: "error", refreshFailed: false };
  return { view: "loading", refreshFailed: false };
}
