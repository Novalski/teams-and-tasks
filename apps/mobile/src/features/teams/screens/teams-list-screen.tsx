import { ActivityIndicator, FlatList, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { pluralize } from "@/shared/lib/plural";
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  RefreshErrorBanner,
  TextField,
} from "@/shared/ui";
import { TeamListItem } from "../components/team-list-item";
import { type TeamsListScreenState, useTeamsListScreen } from "../hooks/use-teams-list-screen";

function renderFooter({
  loadMoreFailed,
  loadingMore,
  loadMore,
}: Pick<TeamsListScreenState, "loadMoreFailed" | "loadingMore" | "loadMore">) {
  if (loadMoreFailed) {
    return (
      <View className="items-center gap-2 py-4" accessibilityRole="alert">
        <Text className="text-sm text-muted">Não foi possível carregar mais times.</Text>
        <Button label="Tentar novamente" variant="secondary" onPress={loadMore} />
      </View>
    );
  }
  if (loadingMore) {
    return (
      <View className="py-4" accessibilityLabel="Carregando mais times">
        <ActivityIndicator colorClassName="accent-primary" />
      </View>
    );
  }
  return null;
}

/** Só layout: estado e ações vêm do useTeamsListScreen. */
export function TeamsListScreen() {
  const state = useTeamsListScreen();
  const { view, teams, total, error, appliedSearch, refreshing, refresh } = state;
  const { bottom } = useSafeAreaInsets();

  if (view === "loading") return <Loading />;

  if (view === "error") {
    return (
      <View className="flex-1 bg-background">
        <ErrorState error={error} onRetry={refresh} retrying={refreshing} />
      </View>
    );
  }

  // Elemento (não componente): o campo de busca não é recriado a cada tecla.
  const header = (
    <View className="gap-3 pb-1">
      {state.refreshFailed ? (
        <RefreshErrorBanner error={error} onRetry={refresh} retrying={refreshing} />
      ) : null}
      <TextField
        label="Buscar times"
        placeholder="Nome ou descrição"
        value={state.search}
        onChangeText={state.setSearch}
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <View className="flex-row items-center gap-2">
        <Text className="text-sm text-muted">{pluralize(total, "time", "times")}</Text>
        {state.searching ? <ActivityIndicator size="small" colorClassName="accent-muted" /> : null}
      </View>
    </View>
  );

  const footer = renderFooter(state);

  const empty = appliedSearch ? (
    <EmptyState
      title="Nenhum time encontrado"
      description={`Nada corresponde a “${appliedSearch}”.`}
    />
  ) : (
    <EmptyState title="Nenhum time" description="Toque em “Novo time” para criar o primeiro." />
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        testID="teams-list"
        className="flex-1 bg-background"
        contentContainerClassName="grow gap-3 p-4"
        data={teams}
        keyExtractor={(team) => team.id}
        renderItem={({ item }) => (
          <TeamListItem
            team={item}
            onPress={() => state.openTeamTasks(item.id)}
            onEdit={() => state.editTeam(item.id)}
          />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={footer ?? undefined}
        ListEmptyComponent={empty}
        onEndReached={state.loadMore}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      />
      {/* Fixo no rodapé: fora da lista, sempre visível; respeita a área segura inferior. */}
      <View
        className="border-t border-border bg-surface px-4 pt-3"
        style={{ paddingBottom: bottom + 12 }}
      >
        <Button label="Novo time" onPress={state.newTeam} leftIcon="add" />
      </View>
    </View>
  );
}
