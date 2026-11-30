import Ionicons from "@expo/vector-icons/Ionicons";
import type { TaskStatus } from "@teams-and-tasks/contracts";
import { Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { cn } from "@/shared/lib/cn";
import { CHIP_HIT_SLOP } from "@/shared/ui";
import { TASK_STATUS_LABELS } from "../task-status";

/** Classes estáticas (o Tailwind não enxerga classes montadas em tempo de execução). */
const PILL_CLASS: Record<TaskStatus, string> = {
  pending: "bg-status-pending",
  "in-progress": "bg-status-in-progress",
  completed: "bg-status-completed",
  cancelled: "bg-status-cancelled",
};

interface StatusBadgeProps {
  status: TaskStatus;
  selected?: boolean;
  /** Seta para baixo: indica que o selo abre opções (StatusButton). */
  showChevron?: boolean;
  onPress?: () => void;
}

/** Selo com o nome do status (o texto é a informação; a cor reforça). */
export function StatusBadge({
  status,
  selected,
  showChevron,
  onPress,
}: Readonly<StatusBadgeProps>) {
  // Mesma cor do texto (token do tema), para o ícone acompanhar o contraste do selo.
  const token = useCSSVariable("--color-status-foreground");
  const iconColor = typeof token === "string" ? token : undefined;
  const defaultClasses: string[] = ["rounded-full px-2.5 py-1"];

  if (onPress || showChevron) defaultClasses.push("flex flex-row items-center gap-1");

  const badgeContent = (
    <View className={cn(defaultClasses.join(" "), PILL_CLASS[status])}>
      {selected ? <Ionicons name="checkmark" color={iconColor} size={16} /> : null}
      <Text className="text-xs font-semibold text-status-foreground">
        {TASK_STATUS_LABELS[status].toLowerCase()}
      </Text>
      {showChevron ? <Ionicons name="chevron-down" color={iconColor} size={14} /> : null}
    </View>
  );

  if (!onPress) return badgeContent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={TASK_STATUS_LABELS[status]}
      accessibilityState={{ selected: Boolean(selected) }}
      hitSlop={CHIP_HIT_SLOP}
      onPress={onPress}
    >
      {badgeContent}
    </Pressable>
  );
}
