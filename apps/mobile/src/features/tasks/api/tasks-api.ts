import type { PageEnvelope, TaskDto } from "@teams-and-tasks/contracts";
import { http } from "@/shared/api/http-client";
import { type TaskListFilters, toTaskListParams } from "../filters";

export interface ListTasksParams extends Partial<TaskListFilters> {
  limit: number;
  offset: number;
}

/** Página de tarefas; os filtros vão na query string no mesmo formato da URL do app. */
export function listTasks({ limit, offset, ...filters }: ListTasksParams, signal?: AbortSignal) {
  return http.get<PageEnvelope<TaskDto>>("/tasks", {
    query: { ...toTaskListParams(filters), limit, offset },
    signal,
  });
}
