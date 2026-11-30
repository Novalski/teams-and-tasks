/**
 * Raiz da chave de cache de cada recurso. Ficam em `shared` para uma feature invalidar o cache
 * de outra sem importá-la (ex.: alterar um time invalida tarefas e o resumo da Home).
 */
export const QUERY_ROOTS = {
  teams: "teams",
  tasks: "tasks",
  home: "home",
} as const;
