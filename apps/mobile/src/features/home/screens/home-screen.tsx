import { useRouter } from "expo-router";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { taskListHref } from "@/features/tasks";
import { toIsoDate } from "@/shared/lib/date";
import { pluralize } from "@/shared/lib/plural";
import { Button, ErrorState, Loading } from "@/shared/ui";
import { OverviewCard } from "../components/overview-card";
import { SummaryStat } from "../components/summary-stat";
import { useHomeSummary } from "../hooks/use-home-summary";

export function HomeScreen() {
  const router = useRouter();
  const today = toIsoDate(new Date());
  const summary = useHomeSummary(today);

  if (summary.isPending) return <Loading />;

  const refresh = (
    <RefreshControl refreshing={summary.isRefetching} onRefresh={() => void summary.refetch()} />
  );

  if (summary.isError) {
    return (
      <ScrollView
        className="bg-background"
        contentContainerClassName="flex-1"
        refreshControl={refresh}
      >
        <ErrorState
          error={summary.error}
          onRetry={() => summary.refetch()}
          retrying={summary.isRefetching}
        />
      </ScrollView>
    );
  }

  const { teams, tasks, inProgress, cancelled, overdue } = summary.data;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-4 p-4"
      refreshControl={refresh}
    >
      <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">
        Visão geral de equipes e tarefas
      </Text>

      <View className="flex-row gap-4">
        <OverviewCard
          icon="people"
          title="Teams"
          description={pluralize(teams, "equipe", "equipes")}
          onPress={() => router.push("/teams")}
        />
        <OverviewCard
          icon="checkmark-done"
          title="Tasks"
          description={pluralize(tasks, "tarefa", "tarefas")}
          onPress={() => router.push("/tasks")}
        />
      </View>

      <View className="gap-2 rounded-xl border border-border bg-surface p-4">
        <Text accessibilityRole="header" className="text-base font-semibold text-foreground">
          Resumo de tarefas
        </Text>
        <View className="flex-row">
          <SummaryStat
            value={inProgress}
            label="Em andamento"
            onPress={() => router.push(taskListHref({ statuses: ["in-progress"] }))}
          />
          <SummaryStat
            value={cancelled}
            label="Canceladas"
            onPress={() => router.push(taskListHref({ statuses: ["cancelled"] }))}
          />
          <SummaryStat
            value={overdue}
            label="Atrasadas"
            tone="danger"
            onPress={() =>
              router.push(taskListHref({ statuses: ["pending", "in-progress"], dueBefore: today }))
            }
          />
        </View>
      </View>

      <Button label="+ Nova tarefa" onPress={() => router.push("/tasks/new")} />
    </ScrollView>
  );
}
