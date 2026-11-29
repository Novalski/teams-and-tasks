import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { cn } from "@/shared/lib/cn";
import { readableTextColor } from "@/shared/lib/color";

export interface ChipProps {
  label: string;
  /** Cor vinda da API (ex.: time). Classes do Tailwind não podem ser montadas em tempo de execução. */
  colorHex?: string;
  /** Alternativa a `colorHex` para cores do tema (ex.: "bg-status-pending"). */
  colorClassName?: string;
  selected?: boolean;
  onPress?: () => void;
  className?: string;
}

interface ResolveChipClassNameParams {
  isColored?: boolean;
  colorClassName?: string;
  selected?: boolean;
}

function resolveChipClassName({
  isColored,
  colorClassName,
  selected,
}: ResolveChipClassNameParams): string | undefined {
  if (isColored) {
    return colorClassName;
  }

  if (selected) {
    return "border border-primary bg-primary";
  }

  return "border border-border bg-surface";
}

// Chip colorido por classe (ex.: status) usa texto branco; o contraste é revisto com o StatusButton.
function resolveChipTextClassName({
  isColored,
  selected,
}: Pick<ResolveChipClassNameParams, "isColored" | "selected">): string {
  if (isColored) {
    return "text-white";
  }

  return selected ? "text-primary-foreground" : "text-foreground";
}

export function Chip({
  label,
  colorHex,
  colorClassName,
  selected,
  onPress,
  className,
}: Readonly<ChipProps>) {
  const isColored = colorHex !== undefined || colorClassName !== undefined;
  const containerClass = cn(
    "flex-row items-center rounded-full px-3 py-1",
    resolveChipClassName({ isColored, colorClassName, selected }),
    className,
  );
  const textClass = cn(
    "text-xs font-medium",
    !colorHex && resolveChipTextClassName({ isColored, selected }),
  );
  const content = (
    <Text
      className={textClass}
      style={colorHex ? { color: readableTextColor(colorHex) } : undefined}
      numberOfLines={1}
    >
      {label}
    </Text>
  );
  const style = colorHex ? { backgroundColor: colorHex } : undefined;

  if (!onPress) {
    return (
      <View className={containerClass} style={style}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      className={cn(containerClass, "active:opacity-80")}
      style={style}
    >
      {content}
    </Pressable>
  );
}
