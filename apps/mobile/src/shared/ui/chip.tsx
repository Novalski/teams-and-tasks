import { Pressable, Text, View } from "react-native";
import { cn } from "@/shared/lib/cn";
import { readableTextColor } from "@/shared/lib/color";

/** Área de toque extra: o chip tem ~24px de altura; com a folga chega aos 44px recomendados. */
export const CHIP_HIT_SLOP = 10;

export interface ChipProps {
  label: string;
  /**
   * Cor vinda da API (ex.: time): vira o fundo, e o texto fica preto ou branco, o que tiver
   * mais contraste. Classes do Tailwind não podem ser montadas em tempo de execução.
   */
  colorHex?: string;
  selected?: boolean;
  onPress?: () => void;
  className?: string;
}

function containerClassName(colored: boolean, selected?: boolean): string | undefined {
  if (colored) return undefined;
  return selected ? "border border-primary bg-primary" : "border border-border bg-surface";
}

export function Chip({ label, colorHex, selected, onPress, className }: Readonly<ChipProps>) {
  const colored = colorHex !== undefined;
  const containerClass = cn(
    "flex-row items-center rounded-full px-3 py-1",
    containerClassName(colored, selected),
    className,
  );
  const content = (
    <Text
      className={cn(
        "text-xs font-medium",
        !colored && (selected ? "text-primary-foreground" : "text-foreground"),
      )}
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
      hitSlop={CHIP_HIT_SLOP}
      onPress={onPress}
      className={cn(containerClass, "active:opacity-80")}
      style={style}
    >
      {content}
    </Pressable>
  );
}
