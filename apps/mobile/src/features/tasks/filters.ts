import { SEARCH_MAX, TASK_STATUSES, type TaskStatus } from "@teams-and-tasks/contracts";
import type { Href } from "expo-router";

/** Valores de `sort` aceitos pelo BFF que o app oferece (prefixo "-" = decrescente). */
export const TASK_SORT_OPTIONS = [
  { value: "-createdAt", label: "Mais recentes" },
  { value: "dueDate", label: "Prazo" },
  { value: "title", label: "Título" },
  { value: "status", label: "Status" },
] as const;

export type TaskSortValue = (typeof TASK_SORT_OPTIONS)[number]["value"];
export const DEFAULT_TASK_SORT: TaskSortValue = "-createdAt";

/**
 * Filtros da lista de tarefas, guardados nos parâmetros da rota
 * (ex.: /tasks?status=pending,in-progress&dueBefore=2026-11-29&sort=dueDate).
 */
export interface TaskListFilters {
  statuses: TaskStatus[];
  teamId?: string;
  /** Prazo antes desta data (YYYY-MM-DD, data local do aparelho). */
  dueBefore?: string;
  search?: string;
  /** Ausente = padrão (mais recentes). */
  sort?: TaskSortValue;
}

type Param = string | string[];

export type TaskListParams = {
  status?: Param;
  teamId?: Param;
  dueBefore?: Param;
  search?: Param;
  sort?: Param;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function first(value: Param | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

function isSortValue(value: string): value is TaskSortValue {
  return TASK_SORT_OPTIONS.some((option) => option.value === value);
}

/**
 * Lê os filtros da URL, descartando valores inválidos (a URL pode vir de um deep link):
 * assim a lista nunca pede à API algo que ela recusaria.
 */
export function parseTaskListFilters(params: TaskListParams): TaskListFilters {
  const statuses = (first(params.status) ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(isTaskStatus);
  const teamId = first(params.teamId);
  const dueBefore = first(params.dueBefore);
  const search = first(params.search)?.trim().slice(0, SEARCH_MAX);
  const sort = first(params.sort);

  return {
    statuses: [...new Set(statuses)],
    teamId: teamId && UUID.test(teamId) ? teamId : undefined,
    dueBefore: dueBefore && ISO_DATE.test(dueBefore) ? dueBefore : undefined,
    search: search || undefined,
    sort: sort && isSortValue(sort) && sort !== DEFAULT_TASK_SORT ? sort : undefined,
  };
}

/**
 * Parâmetros da rota para os filtros. Chaves ausentes vêm como `undefined`,
 * o que remove o parâmetro ao usar `router.setParams`.
 */
export function toTaskListParams(filters: Partial<TaskListFilters>) {
  return {
    status: filters.statuses?.length ? filters.statuses.join(",") : undefined,
    teamId: filters.teamId || undefined,
    dueBefore: filters.dueBefore || undefined,
    search: filters.search || undefined,
    sort: filters.sort && filters.sort !== DEFAULT_TASK_SORT ? filters.sort : undefined,
  };
}

/** Link para a lista de tarefas já filtrada (sem parâmetros vazios). */
export function taskListHref(filters: Partial<TaskListFilters> = {}): Href {
  const params = Object.fromEntries(
    Object.entries(toTaskListParams(filters)).filter(([, value]) => value !== undefined),
  ) as Record<string, string>;
  return { pathname: "/tasks", params };
}

/** Algum filtro além da ordenação (que não restringe resultados). */
export function hasActiveFilters({
  statuses,
  teamId,
  dueBefore,
  search,
}: TaskListFilters): boolean {
  return statuses.length > 0 || Boolean(teamId || dueBefore || search);
}

/** Quantos filtros do modal estão ativos (para o contador do botão; busca e ordenação não contam). */
export function countActiveFilters({ statuses, teamId, dueBefore }: TaskListFilters): number {
  return statuses.length + (teamId ? 1 : 0) + (dueBefore ? 1 : 0);
}

/** Liga ou desliga um status. */
export function withStatusToggled(filters: TaskListFilters, status: TaskStatus): TaskListFilters {
  const statuses = filters.statuses.includes(status)
    ? filters.statuses.filter((value) => value !== status)
    : [...filters.statuses, status];
  return { ...filters, statuses };
}

/** Define o time (um por vez, como a API); `undefined` = todos os times. */
export function withTeam(filters: TaskListFilters, teamId: string | undefined): TaskListFilters {
  return { ...filters, teamId };
}

/** Liga ou desliga "Prazo vencido" (prazo antes de `today`). */
export function withOverdueToggled(filters: TaskListFilters, today: string): TaskListFilters {
  return { ...filters, dueBefore: filters.dueBefore ? undefined : today };
}

/** Remove os filtros do modal mantendo busca e ordenação. */
export function withoutModalFilters(filters: TaskListFilters): TaskListFilters {
  return { ...filters, statuses: [], teamId: undefined, dueBefore: undefined };
}
