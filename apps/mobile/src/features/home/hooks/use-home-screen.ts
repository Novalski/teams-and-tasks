import { useRouter } from "expo-router";
import { useMemo } from "react";
import { taskListHref } from "@/features/tasks";
import { getQueryView, type QueryView } from "@/shared/api/query-view";
import { toIsoDate } from "@/shared/lib/date";
import type { HomeSummary } from "../types";
import { useHomeSummary } from "./use-home-summary";

export interface HomeScreenActions {
  openTeams: () => void;
  openTasks: () => void;
  openInProgress: () => void;
  openCancelled: () => void;
  openOverdue: () => void;
  newTask: () => void;
}

export interface HomeScreenState {
  view: QueryView;
  summary: HomeSummary | undefined;
  error: unknown;
  /** Mostrando dados em cache porque a última atualização falhou. */
  refreshFailed: boolean;
  /** Atualização em andamento (puxar para atualizar ou "Tentar novamente"). */
  refreshing: boolean;
  refresh: () => void;
  actions: HomeScreenActions;
}

/** Regras da Home: dados do resumo, estado da tela e para onde cada card ou número leva. */
export function useHomeScreen(): HomeScreenState {
  const router = useRouter();
  // Data local do aparelho; vai para o filtro de atrasadas e para a chave do resumo.
  const today = toIsoDate(new Date());
  const summary = useHomeSummary(today);
  const { view, refreshFailed } = getQueryView(summary);
  const { refetch } = summary;

  const actions = useMemo<HomeScreenActions>(
    () => ({
      openTeams: () => router.push("/teams"),
      openTasks: () => router.push("/tasks"),
      openInProgress: () => router.push(taskListHref({ statuses: ["in-progress"] })),
      openCancelled: () => router.push(taskListHref({ statuses: ["cancelled"] })),
      openOverdue: () =>
        router.push(taskListHref({ statuses: ["pending", "in-progress"], dueBefore: today })),
      newTask: () => router.push("/tasks/new"),
    }),
    [router, today],
  );

  return {
    view,
    summary: summary.data,
    error: summary.error,
    refreshFailed,
    refreshing: summary.isRefetching,
    refresh: () => void refetch(),
    actions,
  };
}
