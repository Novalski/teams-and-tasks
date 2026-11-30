import type { TaskDto, TaskStatus, TeamDto } from "@teams-and-tasks/contracts";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTeamOptions } from "@/features/teams";
import { getQueryView, type QueryView } from "@/shared/api/query-view";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { toIsoDate } from "@/shared/lib/date";
import {
  countActiveFilters,
  hasActiveFilters,
  parseTaskListFilters,
  type TaskListFilters,
  type TaskListParams,
  toTaskListParams,
} from "../filters";
import { useChangeTaskStatus } from "./use-change-task-status";
import { useTasksList } from "./use-tasks-queries";

export interface TasksListScreenState {
  view: QueryView;
  tasks: TaskDto[];
  total: number;
  error: unknown;
  /** Data local de hoje (YYYY-MM-DD): marca atrasadas e é o valor do filtro "Prazo vencido". */
  today: string;

  filters: TaskListFilters;
  /** Algum filtro ou busca restringindo a lista. */
  filtered: boolean;
  teams: TeamDto[];
  /** Filtros do modal ativos (status, time, prazo), para o botão "Filtros". */
  activeFilterCount: number;
  filtersOpen: boolean;
  openFilters: () => void;
  closeFilters: () => void;
  /** Aplica os filtros escolhidos no modal (vão para a URL) e fecha o modal. */
  applyFilters: (next: TaskListFilters) => void;
  /** Remove filtros e busca, mantendo a ordenação. */
  clearFilters: () => void;

  search: string;
  setSearch: (value: string) => void;
  /** Texto digitado ainda não aplicado, ou nova lista carregando. */
  searching: boolean;

  refreshFailed: boolean;
  refreshing: boolean;
  refresh: () => void;

  hasMore: boolean;
  loadingMore: boolean;
  loadMoreFailed: boolean;
  loadMore: () => void;

  openTask: (id: string) => void;
  /** Troca otimista pelo StatusButton do card. */
  changeStatus: (id: string, status: TaskStatus) => void;
  /** Com a lista filtrada por time, a nova tarefa já vem com o time marcado. */
  newTask: () => void;
}

/** Regras da lista de tarefas. Os filtros vivem na URL: links da Home e deep links abrem já filtrado. */
export function useTasksListScreen(): TasksListScreenState {
  const router = useRouter();
  const params = useLocalSearchParams<TaskListParams>();
  const { status, teamId, dueBefore, search: searchParam, sort } = params;
  const filters = useMemo(
    () => parseTaskListFilters({ status, teamId, dueBefore, search: searchParam, sort }),
    [status, teamId, dueBefore, searchParam, sort],
  );
  const today = toIsoDate(new Date());

  const setFilterParams = (next: TaskListFilters) => router.setParams(toTaskListParams(next));
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Busca: o texto fica local enquanto se digita; após o debounce vai para a URL.
  const [search, setSearch] = useState(filters.search ?? "");
  const debouncedSearch = useDebounce(search.trim(), 300);
  const appliedSearch = filters.search ?? "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: só reage ao texto após o debounce.
  useEffect(() => {
    if (debouncedSearch !== appliedSearch) {
      router.setParams({ search: debouncedSearch || undefined });
    }
  }, [debouncedSearch]);

  const query = useTasksList(filters);
  const changeStatus = useChangeTaskStatus();
  const teamOptions = useTeamOptions();
  const { view } = getQueryView(query);
  const tasks = useMemo(() => query.data?.pages.flatMap((page) => page.data) ?? [], [query.data]);
  const loadMoreFailed = query.isFetchNextPageError;
  const { fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = query;

  return {
    view,
    tasks,
    total: query.data?.pages[0]?.meta.total ?? 0,
    error: query.error,
    today,

    filters,
    filtered: hasActiveFilters(filters),
    teams: teamOptions.data ?? [],
    activeFilterCount: countActiveFilters(filters),
    filtersOpen,
    openFilters: () => setFiltersOpen(true),
    closeFilters: () => setFiltersOpen(false),
    applyFilters: (next) => {
      // A busca é editada fora do modal: mantém a da URL.
      setFilterParams({ ...next, search: filters.search });
      setFiltersOpen(false);
    },
    clearFilters: () => {
      setSearch("");
      setFilterParams({ statuses: [], sort: filters.sort });
    },

    search,
    setSearch,
    searching: search.trim() !== appliedSearch || query.isPlaceholderData,

    refreshFailed: query.isError && query.data !== undefined && !loadMoreFailed,
    refreshing: query.isRefetching && !isFetchingNextPage,
    refresh: () => void refetch(),

    hasMore: hasNextPage,
    loadingMore: isFetchingNextPage,
    loadMoreFailed,
    loadMore: () => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
    },

    openTask: (id) => router.push({ pathname: "/tasks/[id]", params: { id } }),
    changeStatus,
    newTask: () =>
      router.push(
        filters.teamId
          ? { pathname: "/tasks/new", params: { teamId: filters.teamId } }
          : "/tasks/new",
      ),
  };
}
