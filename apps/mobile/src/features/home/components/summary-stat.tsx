import { Pressable, Text } from "react-native";
import { cn } from "@/shared/lib/cn";

export interface SummaryStatProps {
  value: number;
  label: string;
  /** "danger" destaca o número (ex.: atrasadas), só quando for maior que zero. */
  tone?: "default" | "danger";
  onPress: () => void;
}

/** Número grande + legenda do resumo de tarefas; leva à lista filtrada. */
export function SummaryStat({
  value,
  label,
  tone = "default",
  onPress,
}: Readonly<SummaryStatProps>) {
  const highlight = tone === "danger" && value > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}`}
      onPress={onPress}
      className="min-h-11 flex-1 items-center gap-1 rounded-lg py-2 active:opacity-60"
    >
      <Text className={cn("text-3xl font-bold", highlight ? "text-danger" : "text-foreground")}>
        {value}
      </Text>
      <Text className="text-center text-sm text-muted">{label}</Text>
    </Pressable>
  );
}
