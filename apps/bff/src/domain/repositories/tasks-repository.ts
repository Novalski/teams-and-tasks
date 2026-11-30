import type { TaskSortField } from "@teams-and-tasks/contracts";
import type { Task, TaskStatus } from "../entities/task.js";
import type { Page, Pagination } from "./pagination.js";

/** Definidos em @teams-and-tasks/contracts, compartilhados com o app. */
export { TASK_SORT_FIELDS, type TaskSortField } from "@teams-and-tasks/contracts";

export interface TaskSort {
  field: TaskSortField;
  direction: "asc" | "desc";
}

export const DEFAULT_TASK_SORT: TaskSort = { field: "createdAt", direction: "desc" };

export interface TaskFilters {
  teamId?: string;
  /** Qualquer um destes status (vazio ou ausente = todos). */
  statuses?: readonly TaskStatus[];
  /** Prazo antes desta data (`YYYY-MM-DD`, exclusiva); tarefas sem prazo ficam de fora. */
  dueBefore?: string;
  /** Busca parcial, sem diferenciar maiúsculas, em `title` e `description`. */
  search?: string;
}

/**
 * Regras de ordenação comuns a todas as implementações:
 * - `title` em ordem alfabética pt-BR (acentos e maiúsculas não separam); `status` na ordem de `TASK_STATUSES`;
 * - `dueDate` nulo fica sempre por último, em qualquer direção;
 * - desempate por `createdAt` desc e depois `id`, para paginação estável.
 */
export interface FindManyTasksParams extends TaskFilters, Pagination {
  sort: TaskSort;
}

/** Contagens do resumo da Home. */
export interface TaskCounts {
  total: number;
  inProgress: number;
  cancelled: number;
  /** Pendentes ou em andamento com prazo antes de `today` (exclusiva). */
  overdue: number;
}

export interface TasksRepository {
  create(task: Task): Promise<void>;
  save(task: Task): Promise<void>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Task | null>;
  findMany(params: FindManyTasksParams): Promise<Page<Task>>;
  existsByTeamId(teamId: string): Promise<boolean>;
  /** `today`: `YYYY-MM-DD` de referência para as atrasadas. */
  countSummary(today: string): Promise<TaskCounts>;
}
