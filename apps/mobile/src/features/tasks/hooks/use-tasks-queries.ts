import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { DEFAULT_LIMIT } from "@teams-and-tasks/contracts";
import { nextOffset } from "@/shared/api/pagination";
import { listTasks } from "../api/tasks-api";
import type { TaskListFilters } from "../filters";
import { taskKeys } from "../query-keys";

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
