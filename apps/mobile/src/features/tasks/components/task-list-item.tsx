import type { TaskDto, TaskStatus } from "@teams-and-tasks/contracts";
import { Fragment, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { formatDate } from "@/shared/lib/date";
import { TASK_STATUS_LABELS } from "../task-status";
import { StatusBadge } from "./status-badge";
import { StatusButton } from "./status-button";

const OPEN_STATUSES: ReadonlySet<TaskStatus> = new Set(["pending", "in-progress"]);

/** Quantos nomes de time aparecem no card; os demais viram "+N". */
export const MAX_VISIBLE_TEAMS = 3;

/** Atrasada: aberta (pendente ou em andamento) e com prazo antes de hoje. */
export function isTaskOverdue(task: Pick<TaskDto, "status" | "dueDate">, today: string): boolean {
  return OPEN_STATUSES.has(task.status) && task.dueDate !== null && task.dueDate < today;
}

export interface TaskListItemProps {
  task: TaskDto;
  /** Data local de hoje (YYYY-MM-DD), para marcar atrasadas. */
  today: string;
  onPress: () => void;
  /** Com ele, o selo vira o StatusButton (troca o status sem abrir a tarefa). */
  onStatusChange?: (status: TaskStatus) => void;
}

/** Nomes dos times separados por vírgula, cada um na cor do time; até 3 e "+N" para o resto. */
function TeamNames({ teams }: Readonly<Pick<TaskDto, "teams">>) {
  if (teams.length === 0) {
    return <Text className="text-xs text-muted">Sem time</Text>;
  }

  const visible = teams.slice(0, MAX_VISIBLE_TEAMS);
  const hidden = teams.length - visible.length;

  return (
    <Text className="text-xs" numberOfLines={1}>
      {visible.map((team, index) => (
        <Fragment key={team.id}>
          {index > 0 ? <Text className="text-muted">, </Text> : null}
          <Text className="font-semibold" style={{ color: team.colorHex }}>
            {team.name}
          </Text>
        </Fragment>
      ))}
      {hidden > 0 ? <Text className="text-muted">{` +${hidden}`}</Text> : null}
    </Text>
  );
}

export function TaskListItem({
  task,
  today,
  onPress,
  onStatusChange,
}: Readonly<TaskListItemProps>) {
  // Largura do selo, para o título não passar por baixo dele.
  const [statusWidth, setStatusWidth] = useState(0);
  const overdue = isTaskOverdue(task, today);
  const due = task.dueDate ? formatDate(task.dueDate) : null;
  const dueText = due && (overdue ? `Atrasada · ${due}` : `Prazo ${due}`);
  const label = [
    task.title,
    TASK_STATUS_LABELS[task.status],
    dueText,
    task.teams.length ? `Times: ${task.teams.map((team) => team.name).join(", ")}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  // O selo fica fora do Pressable do card: um botão dentro de outro não seria alcançável
  // pelo leitor de tela.
  return (
    <View className="rounded-xl bg-surface">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Abre a edição da tarefa"
        onPress={onPress}
        className="gap-3 p-4 active:opacity-80"
      >
        <View className="gap-0.5" style={{ paddingRight: statusWidth + 12 }}>
          <Text className="text-lg font-bold text-foreground" numberOfLines={2}>
            {task.title}
          </Text>
          <TeamNames teams={task.teams} />
        </View>

        {task.description ? (
          <Text className="text-base text-foreground" numberOfLines={4}>
            {task.description}
          </Text>
        ) : null}

        {dueText ? (
          <Text className={overdue ? "text-xs font-semibold text-danger" : "text-xs text-muted"}>
            {dueText}
          </Text>
        ) : null}
      </Pressable>

      <View
        className="absolute right-4 top-4"
        onLayout={(event) => setStatusWidth(event.nativeEvent.layout.width)}
      >
        {onStatusChange ? (
          <StatusButton status={task.status} onChange={onStatusChange} />
        ) : (
          <StatusBadge status={task.status} />
        )}
      </View>
    </View>
  );
}
