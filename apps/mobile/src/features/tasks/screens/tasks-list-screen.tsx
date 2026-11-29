import { ScrollView, Text } from "react-native";
import { formatDate } from "@/shared/lib/date";
import { EmptyState } from "@/shared/ui";
import type { TaskListFilters } from "../filters";
import { TASK_STATUS_LABELS } from "../task-status";

export interface TasksListScreenProps {
  filters: TaskListFilters;
}

function describeFilters({ statuses, dueBefore }: TaskListFilters): string | undefined {
  const parts = [
    statuses.length ? statuses.map((status) => TASK_STATUS_LABELS[status]).join(" ou ") : null,
    dueBefore ? `prazo antes de ${formatDate(dueBefore)}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

// Esqueleto (passo 5): a lista com busca, filtros e scroll infinito chega no passo 7.
export function TasksListScreen({ filters }: Readonly<TasksListScreenProps>) {
  const description = describeFilters(filters);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="flex-grow gap-2 p-4">
      <Text className="text-muted">Filtros: {description ?? "nenhum"}</Text>
      <EmptyState title="Lista de tarefas" description="Em construção." />
    </ScrollView>
  );
}
