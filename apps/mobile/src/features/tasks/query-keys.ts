import { QUERY_ROOTS } from "@/shared/api/query-roots";
import type { TaskListFilters } from "./filters";

export const taskKeys = {
  all: [QUERY_ROOTS.tasks] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (filters: TaskListFilters) => [...taskKeys.lists(), filters] as const,
};
