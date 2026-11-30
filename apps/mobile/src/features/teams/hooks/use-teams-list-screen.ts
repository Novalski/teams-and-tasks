import type { TeamDto } from "@teams-and-tasks/contracts";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { getQueryView, type QueryView } from "@/shared/api/query-view";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { useTeamsList } from "./use-teams-queries";

export interface TeamsListScreenState {
  view: QueryView;
  teams: TeamDto[];
  /** Total de times da busca atual (de `meta.total`). */
  total: number;
  error: unknown;

  search: string;
  setSearch: (value: string) => void;
  /** Busca aplicada (após o debounce); usada na mensagem de lista vazia. */
  appliedSearch: string;
  /** Texto digitado ainda não aplicado, ou nova busca carregando. */
  searching: boolean;

  /** Mostrando dados em cache porque a atualização falhou. */
  refreshFailed: boolean;
  refreshing: boolean;
  refresh: () => void;

  hasMore: boolean;
  loadingMore: boolean;
  /** A próxima página falhou: rodapé com "Tentar novamente". */
  loadMoreFailed: boolean;
  loadMore: () => void;

  /** Toque no time: lista de tarefas filtrada por ele. */
  openTeamTasks: (id: string) => void;
  editTeam: (id: string) => void;
  newTeam: () => void;
}

export function useTeamsListScreen(): TeamsListScreenState {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const appliedSearch = useDebounce(search.trim(), 300);
  const query = useTeamsList(appliedSearch);
  const { view } = getQueryView(query);

  const teams = useMemo(() => query.data?.pages.flatMap((page) => page.data) ?? [], [query.data]);
  const total = query.data?.pages[0]?.meta.total ?? 0;
  const loadMoreFailed = query.isFetchNextPageError;
  const { fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = query;

  return {
    view,
    teams,
    total,
    error: query.error,

    search,
    setSearch,
    appliedSearch,
    searching: search.trim() !== appliedSearch || query.isPlaceholderData,

    // Falha da próxima página tem aviso próprio no rodapé.
    refreshFailed: query.isError && query.data !== undefined && !loadMoreFailed,
    refreshing: query.isRefetching && !isFetchingNextPage,
    refresh: () => void refetch(),

    hasMore: hasNextPage,
    loadingMore: isFetchingNextPage,
    loadMoreFailed,
    loadMore: () => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
    },

    // Caminho e parâmetro da rota de tarefas (sem importar a feature tasks), como em "Ver tarefas do time".
    openTeamTasks: (teamId) => router.push({ pathname: "/tasks", params: { teamId } }),
    editTeam: (id) => router.push({ pathname: "/teams/[id]", params: { id } }),
    newTeam: () => router.push("/teams/new"),
  };
}
