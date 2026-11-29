import { useQuery } from "@tanstack/react-query";
import { MAX_LIMIT, type PageEnvelope, type TeamDto } from "@teams-and-tasks/contracts";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { http } from "@/shared/api/http-client";
import { env } from "@/shared/config/env";
import { Chip, EmptyState, ErrorState, Loading } from "@/shared/ui";

// Provisória (passo 4): valida env, cliente HTTP, TanStack Query e os componentes de shared/ui.
// Será substituída pelas abas de Tarefas e Times.
export default function HomeScreen() {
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
      <ScrollView contentContainerClassName="flex-1" refreshControl={refresh}>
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
      contentContainerClassName="gap-4 p-6"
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
