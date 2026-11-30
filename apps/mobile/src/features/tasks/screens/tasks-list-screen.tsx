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
import { FilterButton } from "../components/filter-button";
import { TaskFiltersModal } from "../components/task-filters-modal";
import { TaskListItem } from "../components/task-list-item";
import { type TasksListScreenState, useTasksListScreen } from "../hooks/use-tasks-list-screen";

function renderFooter({
  loadMoreFailed,
  loadingMore,
  loadMore,
}: Pick<TasksListScreenState, "loadMoreFailed" | "loadingMore" | "loadMore">) {
  if (loadMoreFailed) {
    return (
      <View className="items-center gap-2 py-4" accessibilityRole="alert">
        <Text className="text-sm text-muted">Não foi possível carregar mais tarefas.</Text>
        <Button label="Tentar novamente" variant="secondary" onPress={loadMore} />
      </View>
    );
  }
  if (loadingMore) {
    return (
      <View className="py-4" accessibilityLabel="Carregando mais tarefas">
        <ActivityIndicator colorClassName="accent-primary" />
      </View>
    );
  }
  return undefined;
}

/** Só layout: estado e ações vêm do useTasksListScreen. */
export function TasksListScreen() {
  const state = useTasksListScreen();
  const { view, error, refreshing, refresh } = state;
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
        label="Buscar tarefas"
        placeholder="Título ou descrição"
        value={state.search}
        onChangeText={state.setSearch}
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <FilterButton count={state.activeFilterCount} onPress={state.openFilters} />
      <View className="flex-row items-center gap-2">
        <Text className="text-sm text-muted">{pluralize(state.total, "tarefa", "tarefas")}</Text>
        {state.searching ? <ActivityIndicator size="small" colorClassName="accent-muted" /> : null}
      </View>
    </View>
  );

  const empty = state.filtered ? (
    <EmptyState
      title="Nenhuma tarefa com esses filtros"
      description="Tente outra busca ou remova filtros."
      actionLabel="Limpar filtros"
      onAction={state.clearFilters}
    />
  ) : (
    <EmptyState
      title="Nenhuma tarefa"
      description="Toque em “Nova tarefa” para criar a primeira."
    />
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        testID="tasks-list"
        className="flex-1 bg-background"
        contentContainerClassName="grow gap-3 p-4"
        data={state.tasks}
        keyExtractor={(task) => task.id}
        renderItem={({ item }) => (
          <TaskListItem
            task={item}
            today={state.today}
            onPress={() => state.openTask(item.id)}
            onStatusChange={(status) => state.changeStatus(item.id, status)}
          />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={renderFooter(state)}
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
        <Button label="Nova tarefa" onPress={state.newTask} leftIcon="add" />
      </View>
      <TaskFiltersModal
        visible={state.filtersOpen}
        filters={state.filters}
        teams={state.teams}
        today={state.today}
        onApply={state.applyFilters}
        onClose={state.closeFilters}
      />
    </View>
  );
}
