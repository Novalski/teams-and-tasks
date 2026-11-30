import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { DEFAULT_LIMIT, type PageMeta, type TeamBodyInput } from "@teams-and-tasks/contracts";
import { homeQueryKeys } from "@/features/home";
import { taskKeys } from "@/features/tasks";
import { createTeam, deleteTeam, getTeam, listTeams, updateTeam } from "../api/teams-api";
import { teamKeys } from "../query-keys";

/** Próximo offset, ou `undefined` quando a última página já chegou. */
export function nextOffset({ offset, limit, total }: PageMeta): number | undefined {
  const next = offset + limit;
  return next < total ? next : undefined;
}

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
      queryClient.invalidateQueries({ queryKey: taskKeys.all }),
      queryClient.invalidateQueries({ queryKey: homeQueryKeys.all }),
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
