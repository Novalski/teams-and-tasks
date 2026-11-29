import { TASK_STATUSES, type TaskStatus } from "@teams-and-tasks/contracts";
import type { Href } from "expo-router";

/**
 * Filtros da lista de tarefas, guardados nos parâmetros da rota
 * (ex.: /tasks?status=pending,in-progress&dueBefore=2026-11-29).
 */
export interface TaskListFilters {
  statuses: TaskStatus[];
  /** Prazo antes desta data (YYYY-MM-DD, data local do aparelho). */
  dueBefore?: string;
}

export type TaskListParams = {
  status?: string | string[];
  dueBefore?: string | string[];
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

/** Lê os filtros da URL, ignorando valores inválidos (a URL pode vir de um deep link). */
export function parseTaskListFilters(params: TaskListParams): TaskListFilters {
  const statuses = (first(params.status) ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(isTaskStatus);
  const dueBefore = first(params.dueBefore);

  return {
    statuses: [...new Set(statuses)],
    dueBefore: dueBefore && ISO_DATE.test(dueBefore) ? dueBefore : undefined,
  };
}

/** Link para a lista de tarefas já filtrada. */
export function taskListHref(filters: Partial<TaskListFilters> = {}): Href {
  const params: Record<string, string> = {};
  if (filters.statuses?.length) params.status = filters.statuses.join(",");
  if (filters.dueBefore) params.dueBefore = filters.dueBefore;
  return { pathname: "/tasks", params };
}
