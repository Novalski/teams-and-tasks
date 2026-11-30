import { QUERY_ROOTS } from "@/shared/api/query-roots";

export const teamKeys = {
  all: [QUERY_ROOTS.teams] as const,
  lists: () => [...teamKeys.all, "list"] as const,
  list: (search: string) => [...teamKeys.lists(), { search }] as const,
  /** Todos os times (até MAX_LIMIT) para seletores: filtro de tarefas e formulário de tarefa. */
  options: () => [...teamKeys.lists(), "options"] as const,
  details: () => [...teamKeys.all, "detail"] as const,
  detail: (id: string) => [...teamKeys.details(), id] as const,
};
