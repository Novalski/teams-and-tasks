import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text } from "react-native";
import { useCSSVariable } from "uniwind";
import { cn } from "@/shared/lib/cn";

export interface FilterButtonProps {
  /** Filtros ativos; maior que zero mostra o contador. */
  count: number;
  onPress: () => void;
}

/** Botão que abre o modal de filtros, com o número de filtros ativos. */
export function FilterButton({ count, onPress }: Readonly<FilterButtonProps>) {
  const [foreground, primaryForeground] = useCSSVariable([
    "--color-foreground",
    "--color-primary-foreground",
  ]);
  const active = count > 0;
  const iconColor = active ? primaryForeground : foreground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={active ? `Filtros, ${count} ativos` : "Filtros"}
      accessibilityHint="Abre os filtros e a ordenação"
      onPress={onPress}
      className={cn(
        "min-h-11 flex-row items-center justify-center gap-2 rounded-lg border px-3 active:opacity-80",
        active ? "border-primary bg-primary" : "border-border bg-surface",
      )}
    >
      <Ionicons
        name="filter"
        size={18}
        color={typeof iconColor === "string" ? iconColor : undefined}
      />
      <Text
        className={cn(
          "text-base font-semibold",
          active ? "text-primary-foreground" : "text-foreground",
        )}
      >
        {active ? `Filtros (${count})` : "Filtros"}
      </Text>
    </Pressable>
  );
}
