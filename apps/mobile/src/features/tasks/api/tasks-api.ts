import type {
  DataEnvelope,
  PageEnvelope,
  TaskBodyInput,
  TaskDto,
  TaskStatus,
} from "@teams-and-tasks/contracts";
import { http } from "@/shared/api/http-client";
import { type TaskListFilters, toTaskListParams } from "../filters";

export interface ListTasksParams extends Partial<TaskListFilters> {
  limit: number;
  offset: number;
}

const taskPath = (id: string) => `/tasks/${encodeURIComponent(id)}`;

/** Página de tarefas; os filtros vão na query string no mesmo formato da URL do app. */
export function listTasks({ limit, offset, ...filters }: ListTasksParams, signal?: AbortSignal) {
  return http.get<PageEnvelope<TaskDto>>("/tasks", {
    query: { ...toTaskListParams(filters), limit, offset },
    signal,
  });
}

export async function getTask(id: string, signal?: AbortSignal): Promise<TaskDto> {
  const { data } = await http.get<DataEnvelope<TaskDto>>(taskPath(id), { signal });
  return data;
}

/** Sem `status` no corpo, a tarefa nasce pendente (padrão do BFF). */
export async function createTask(body: TaskBodyInput): Promise<TaskDto> {
  const { data } = await http.post<DataEnvelope<TaskDto>>("/tasks", body);
  return data;
}

/** PUT substitui a tarefa: `description`, `dueDate` e `teamIds` ausentes são limpos; `status` ausente é mantido. */
export async function updateTask(id: string, body: TaskBodyInput): Promise<TaskDto> {
  const { data } = await http.put<DataEnvelope<TaskDto>>(taskPath(id), body);
  return data;
}

export async function updateTaskStatus(id: string, status: TaskStatus): Promise<TaskDto> {
  const { data } = await http.patch<DataEnvelope<TaskDto>>(`${taskPath(id)}/status`, { status });
  return data;
}

export function deleteTask(id: string): Promise<void> {
  return http.delete(taskPath(id));
}
