import { RefreshControl, ScrollView, Text, View } from "react-native";
import { pluralize } from "@/shared/lib/plural";
import { Button, ErrorState, Loading, RefreshErrorBanner } from "@/shared/ui";
import { OverviewCard } from "../components/overview-card";
import { SummaryStat } from "../components/summary-stat";
import { useHomeScreen } from "../hooks/use-home-screen";

/** Só layout: estado e ações vêm do useHomeScreen. */
export function HomeScreen() {
  const { view, summary, error, refreshFailed, refreshing, refresh, actions } = useHomeScreen();

  if (view === "loading") return <Loading />;

  const refreshControl = <RefreshControl refreshing={refreshing} onRefresh={refresh} />;

  if (view === "error" || !summary) {
    return (
      <ScrollView
        className="bg-background"
        contentContainerClassName="flex-1"
        refreshControl={refreshControl}
      >
        <ErrorState error={error} onRetry={refresh} retrying={refreshing} />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-4 p-4"
      refreshControl={refreshControl}
    >
      {refreshFailed ? (
        <RefreshErrorBanner error={error} onRetry={refresh} retrying={refreshing} />
      ) : null}
      <View className="flex flex-col gap-5 h-full justify-between">
        <View className="flex-1 gap-4">
          <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">
            Visão geral de equipes e tarefas
          </Text>

          <View className="flex-row gap-4">
            <OverviewCard
              icon="people"
              title="Times"
              description={pluralize(summary.teams, "equipe", "equipes")}
              onPress={actions.openTeams}
            />
            <OverviewCard
              icon="checkmark-done"
              title="Tarefas"
              description={pluralize(summary.tasks, "tarefa", "tarefas")}
              onPress={actions.openTasks}
            />
          </View>

          <View className="gap-2 rounded-xl border border-border bg-surface p-4">
            <Text accessibilityRole="header" className="text-base font-semibold text-foreground">
              Resumo de tarefas
            </Text>
            <View className="flex-row">
              <SummaryStat
                value={summary.inProgress}
                label="Em andamento"
                onPress={actions.openInProgress}
              />
              <SummaryStat
                value={summary.cancelled}
                label="Canceladas"
                onPress={actions.openCancelled}
              />
              <SummaryStat
                value={summary.overdue}
                label="Atrasadas"
                tone="danger"
                onPress={actions.openOverdue}
              />
            </View>
          </View>
        </View>
        <Button label="Nova tarefa" onPress={actions.newTask} leftIcon="add" />
      </View>
    </ScrollView>
  );
}
