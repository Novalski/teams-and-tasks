import {
  type InfiniteData,
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  DEFAULT_LIMIT,
  type PageEnvelope,
  type TaskBodyInput,
  type TaskDto,
  type TaskStatus,
} from "@teams-and-tasks/contracts";
import { nextOffset } from "@/shared/api/pagination";
import { QUERY_ROOTS } from "@/shared/api/query-roots";
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
  updateTaskStatus,
} from "../api/tasks-api";
import type { TaskListFilters } from "../filters";
import { taskKeys } from "../query-keys";

type TaskPages = InfiniteData<PageEnvelope<TaskDto>, number>;

/** Lista paginada (scroll infinito). Ao trocar filtros, mantém a lista anterior até a nova chegar. */
export function useTasksList(filters: TaskListFilters) {
  return useInfiniteQuery({
    queryKey: taskKeys.list(filters),
    queryFn: ({ pageParam, signal }) =>
      listTasks({ ...filters, limit: DEFAULT_LIMIT, offset: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => nextOffset(lastPage.meta),
    placeholderData: keepPreviousData,
  });
}

/** `enabled: false` para de buscar (ex.: logo após excluir, enquanto a tela sai). */
export function useTask(id: string | undefined, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: taskKeys.detail(id ?? ""),
    queryFn: ({ signal }) => getTask(id as string, signal),
    enabled: enabled && Boolean(id),
  });
}

/** Depois de qualquer escrita: listas de tarefas e o resumo da Home (conta as tarefas). */
function useInvalidateTaskData() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() }),
      queryClient.invalidateQueries({ queryKey: [QUERY_ROOTS.home] }),
    ]);
}

export function useCreateTask() {
  const invalidate = useInvalidateTaskData();
  return useMutation({
    mutationFn: (body: TaskBodyInput) => createTask(body),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTaskData();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: TaskBodyInput }) => updateTask(id, body),
    onSuccess: (task) => {
      queryClient.setQueryData(taskKeys.detail(task.id), task);
      return invalidate();
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTaskData();
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: taskKeys.detail(id) });
      return invalidate();
    },
  });
}

/** Troca o status em todas as páginas de todas as listas em cache. */
function withStatusInPages(pages: TaskPages | undefined, id: string, status: TaskStatus) {
  if (!pages) return pages;
  return {
    ...pages,
    pages: pages.pages.map((page) => ({
      ...page,
      data: page.data.map((task) => (task.id === id ? { ...task, status } : task)),
    })),
  };
}

interface StatusSnapshot {
  lists: [readonly unknown[], TaskPages | undefined][];
  detail: TaskDto | undefined;
}

/**
 * Atualização otimista: o novo status aparece na hora nas listas e no detalhe; se a API
 * recusar, volta o que estava em cache. No fim, sempre revalida: o status pode tirar a tarefa
 * de um filtro ativo e muda os números da Home.
 */
export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTaskData();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      updateTaskStatus(id, status),
    onMutate: async ({ id, status }): Promise<StatusSnapshot> => {
      // Uma busca em andamento sobrescreveria o valor otimista.
      await Promise.all([
        queryClient.cancelQueries({ queryKey: taskKeys.lists() }),
        queryClient.cancelQueries({ queryKey: taskKeys.detail(id) }),
      ]);
      const snapshot: StatusSnapshot = {
        lists: queryClient.getQueriesData<TaskPages>({ queryKey: taskKeys.lists() }),
        detail: queryClient.getQueryData<TaskDto>(taskKeys.detail(id)),
      };
      queryClient.setQueriesData<TaskPages>({ queryKey: taskKeys.lists() }, (pages) =>
        withStatusInPages(pages, id, status),
      );
      if (snapshot.detail) {
        queryClient.setQueryData<TaskDto>(taskKeys.detail(id), { ...snapshot.detail, status });
      }
      return snapshot;
    },
    onError: (_error, { id }, snapshot) => {
      if (!snapshot) return;
      for (const [key, data] of snapshot.lists) queryClient.setQueryData(key, data);
      if (snapshot.detail) queryClient.setQueryData(taskKeys.detail(id), snapshot.detail);
    },
    onSuccess: (task) => {
      queryClient.setQueryData(taskKeys.detail(task.id), task);
    },
    onSettled: () => invalidate(),
  });
}
