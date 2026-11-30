import type { ReactNode } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatDate, toIsoDate } from "@/shared/lib/date";
import { Button, Chip, ErrorState, Loading, RefreshErrorBanner } from "@/shared/ui";
import { StatusButton } from "../components/status-button";
import { isTaskOverdue } from "../components/task-list-item";
import { useTaskDetailScreen } from "../hooks/use-task-detail-screen";

export interface TaskDetailScreenProps {
  taskId: string;
}

function Section({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="text-sm font-semibold text-muted">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Data e hora ISO da API → data local (dd/mm/aaaa). */
const localDate = (iso: string) => formatDate(toIsoDate(new Date(iso)));

/** Só layout: estado e ações vêm do useTaskDetailScreen. */
export function TaskDetailScreen({ taskId }: Readonly<TaskDetailScreenProps>) {
  const state = useTaskDetailScreen(taskId);
  const { task, deleting } = state;
  const { bottom } = useSafeAreaInsets();

  if (state.view === "loading") return <Loading />;

  if (state.view === "error" || !task) {
    return (
      <View className="flex-1 bg-background">
        <ErrorState error={state.error} onRetry={state.refresh} retrying={state.refreshing} />
      </View>
    );
  }

  const overdue = isTaskOverdue(task, state.today);
  const due = task.dueDate ? formatDate(task.dueDate) : null;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 p-4"
        refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={state.refresh} />}
      >
        {state.refreshFailed ? (
          <RefreshErrorBanner
            error={state.error}
            onRetry={state.refresh}
            retrying={state.refreshing}
          />
        ) : null}

        <View className="gap-3">
          <Text accessibilityRole="header" className="text-2xl font-bold text-foreground">
            {task.title}
          </Text>
          <View className="flex-row items-center gap-3">
            <Text className="text-sm font-medium text-foreground">Status</Text>
            <StatusButton status={task.status} onChange={state.changeStatus} disabled={deleting} />
          </View>
        </View>

        <Section title="Times">
          {task.teams.length ? (
            <View className="flex-row flex-wrap gap-2">
              {task.teams.map((team) => (
                <Chip key={team.id} label={team.name} colorHex={team.colorHex} />
              ))}
            </View>
          ) : (
            <Text className="text-base text-muted">Sem time</Text>
          )}
        </Section>

        <Section title="Prazo">
          {due ? (
            <Text
              className={
                overdue ? "text-base font-semibold text-danger" : "text-base text-foreground"
              }
            >
              {overdue ? `Atrasada · ${due}` : due}
            </Text>
          ) : (
            <Text className="text-base text-muted">Sem prazo</Text>
          )}
        </Section>

        <Section title="Descrição">
          <Text className={task.description ? "text-base text-foreground" : "text-base text-muted"}>
            {task.description ?? "Sem descrição"}
          </Text>
        </Section>

        <Text className="text-xs text-muted">
          {`Criada em ${localDate(task.createdAt)} · Atualizada em ${localDate(task.updatedAt)}`}
        </Text>
      </ScrollView>

      {/* Ações rápidas fixas no rodapé, como nos formulários; respeita a área segura inferior. */}
      <View
        className="flex-row gap-3 border-t border-border bg-surface px-4 pt-3"
        style={{ paddingBottom: bottom + 12 }}
      >
        <Button
          label="Excluir"
          variant="danger"
          onPress={state.remove}
          loading={deleting}
          leftIcon="trash-outline"
          className="flex-1"
        />
        <Button
          label="Editar"
          onPress={state.edit}
          disabled={deleting}
          leftIcon="create-outline"
          className="flex-1"
        />
      </View>
    </View>
  );
}
