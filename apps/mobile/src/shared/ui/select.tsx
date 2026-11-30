import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { cn } from "@/shared/lib/cn";

export interface SelectOption {
  value: string;
  label: string;
  /** Cor da bolinha ao lado do nome (ex.: cor do time). */
  colorHex?: string;
}

export interface SelectProps {
  label: string;
  /** `undefined` = nenhuma opção escolhida. */
  value: string | undefined;
  options: readonly SelectOption[];
  onChange: (value: string | undefined) => void;
  /** Texto sem escolha; também é a primeira opção, que limpa a seleção. */
  placeholder: string;
}

function ColorDot({ colorHex }: Readonly<{ colorHex?: string }>) {
  if (!colorHex) return null;
  return <View className="h-3 w-3 rounded-full" style={{ backgroundColor: colorHex }} />;
}

/**
 * Seleção única. As opções abrem logo abaixo do campo (sem outro modal por cima),
 * o que funciona também dentro de um modal.
 */
export function Select({ label, value, options, onChange, placeholder }: Readonly<SelectProps>) {
  const [open, setOpen] = useState(false);
  const [foreground, muted, primary] = useCSSVariable([
    "--color-foreground",
    "--color-muted",
    "--color-primary",
  ]);
  const selected = options.find((option) => option.value === value);
  const color = (token: string | number | undefined) =>
    typeof token === "string" ? token : undefined;

  const choose = (next: string | undefined) => {
    onChange(next);
    setOpen(false);
  };

  const choices: { value: string | undefined; label: string; colorHex?: string }[] = [
    { value: undefined, label: placeholder },
    ...options,
  ];

  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-foreground">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityHint={open ? "Fecha as opções" : "Abre as opções"}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        className={cn(
          "min-h-11 flex-row items-center gap-2 rounded-lg border bg-surface px-3 active:opacity-80",
          open ? "border-primary" : "border-border",
        )}
      >
        <ColorDot colorHex={selected?.colorHex} />
        <Text
          className={cn("flex-1 text-base", selected ? "text-foreground" : "text-muted")}
          numberOfLines={1}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={color(muted)} />
      </Pressable>

      {open ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={label}
          className="overflow-hidden rounded-lg border border-border bg-surface"
        >
          {choices.map((choice, index) => {
            const isSelected = choice.value === value;
            return (
              <Pressable
                key={choice.value ?? "__none__"}
                accessibilityRole="radio"
                accessibilityLabel={choice.label}
                accessibilityState={{ checked: isSelected }}
                onPress={() => choose(choice.value)}
                className={cn(
                  "min-h-11 flex-row items-center gap-2 px-3 active:opacity-60",
                  index > 0 && "border-t border-border",
                )}
              >
                <ColorDot colorHex={choice.colorHex} />
                <Text
                  className={cn(
                    "flex-1 text-base",
                    choice.value === undefined ? "text-muted" : "text-foreground",
                  )}
                  numberOfLines={1}
                >
                  {choice.label}
                </Text>
                {isSelected ? (
                  <Ionicons
                    name="checkmark"
                    size={18}
                    color={color(primary) ?? color(foreground)}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
