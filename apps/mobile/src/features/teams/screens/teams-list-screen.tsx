import { useQuery } from "@tanstack/react-query";
import { MAX_LIMIT, type PageEnvelope, type TeamDto } from "@teams-and-tasks/contracts";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { http } from "@/shared/api/http-client";
import { env } from "@/shared/config/env";
import { Chip, EmptyState, ErrorState, Loading } from "@/shared/ui";

// Esqueleto (passo 5): mantém a lista provisória de chips para conferir a API.
// A lista real (com busca, cores, editar e excluir) chega no passo 6.
export function TeamsListScreen() {
  const teams = useQuery({
    queryKey: ["provisional", "teams"],
    queryFn: ({ signal }) =>
      http.get<PageEnvelope<TeamDto>>("/teams", { query: { limit: MAX_LIMIT }, signal }),
  });

  if (teams.isPending) return <Loading />;

  const refresh = (
    <RefreshControl refreshing={teams.isRefetching} onRefresh={() => void teams.refetch()} />
  );

  if (teams.isError) {
    return (
      <ScrollView
        className="bg-background"
        contentContainerClassName="flex-1"
        refreshControl={refresh}
      >
        <ErrorState
          error={teams.error}
          onRetry={() => teams.refetch()}
          retrying={teams.isRefetching}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-4 p-4"
      refreshControl={refresh}
    >
      <Text className="text-muted">
        API: {env.apiUrl} · {teams.data.meta.total} times
      </Text>
      {teams.data.data.length === 0 ? (
        <EmptyState title="Nenhum time" description="Rode pnpm db:seed para criar dados." />
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {teams.data.data.map((team) => (
            <Chip key={team.id} label={team.name} colorHex={team.colorHex} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
