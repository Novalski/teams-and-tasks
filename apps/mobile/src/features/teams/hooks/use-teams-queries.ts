import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { DEFAULT_LIMIT, MAX_LIMIT, type TeamBodyInput } from "@teams-and-tasks/contracts";
import { nextOffset } from "@/shared/api/pagination";
import { QUERY_ROOTS } from "@/shared/api/query-roots";
import { createTeam, deleteTeam, getTeam, listTeams, updateTeam } from "../api/teams-api";
import { teamKeys } from "../query-keys";

/** Lista paginada (scroll infinito). Ao trocar a busca, mantém a lista anterior até a nova chegar. */
export function useTeamsList(search: string) {
  return useInfiniteQuery({
    queryKey: teamKeys.list(search),
    queryFn: ({ pageParam, signal }) =>
      listTeams({ search, limit: DEFAULT_LIMIT, offset: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => nextOffset(lastPage.meta),
    placeholderData: keepPreviousData,
  });
}

/** Times para seletores (filtro de tarefas, formulário de tarefa), em ordem alfabética. */
export function useTeamOptions() {
  return useQuery({
    queryKey: teamKeys.options(),
    queryFn: ({ signal }) => listTeams({ limit: MAX_LIMIT, offset: 0 }, signal),
    select: (page) => page.data,
  });
}

export function useTeam(id: string | undefined) {
  return useQuery({
    queryKey: teamKeys.detail(id ?? ""),
    queryFn: ({ signal }) => getTeam(id as string, signal),
    enabled: Boolean(id),
  });
}

/**
 * Depois de criar, editar ou excluir: listas de times, tarefas (mostram os chips dos times)
 * e o resumo da Home (conta os times).
 */
function useInvalidateTeamData() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() }),
      queryClient.invalidateQueries({ queryKey: [QUERY_ROOTS.tasks] }),
      queryClient.invalidateQueries({ queryKey: [QUERY_ROOTS.home] }),
    ]);
}

export function useCreateTeam() {
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: (body: TeamBodyInput) => createTeam(body),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateTeam() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: TeamBodyInput }) => updateTeam(id, body),
    onSuccess: (team) => {
      queryClient.setQueryData(teamKeys.detail(team.id), team);
      return invalidate();
    },
  });
}

export function useDeleteTeam() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTeamData();
  return useMutation({
    mutationFn: (id: string) => deleteTeam(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: teamKeys.detail(id) });
      return invalidate();
    },
  });
}
