import Ionicons from "@expo/vector-icons/Ionicons";
import type { Ref } from "react";
import { Pressable, Text, type TextInputInstance, View } from "react-native";
import { cn } from "@/shared/lib/cn";
import { readableTextColor } from "@/shared/lib/color";
import { TextField } from "@/shared/ui";
import { TEAM_COLOR_PALETTE } from "../schemas/team-form";

export interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  onBlur?: () => void;
  error?: string;
  /** Ref do campo de hex (o react-hook-form foca nele quando há erro). */
  ref?: Ref<TextInputInstance>;
}

/** Paleta pronta + campo de hex personalizado; os dois editam o mesmo valor. */
export function ColorPicker({ value, onChange, onBlur, error, ref }: Readonly<ColorPickerProps>) {
  const selected = value.toUpperCase();

  return (
    <View className="gap-3">
      <Text className="text-sm font-medium text-foreground">Cor</Text>
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-3">
        {TEAM_COLOR_PALETTE.map((color) => {
          const isSelected = color === selected;
          return (
            <Pressable
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={`Cor ${color}`}
              accessibilityState={{ checked: isSelected }}
              onPress={() => onChange(color)}
              hitSlop={4}
              className={cn(
                "h-10 w-10 items-center justify-center rounded-full border-2",
                isSelected ? "border-foreground" : "border-transparent",
              )}
              style={{ backgroundColor: color }}
            >
              {isSelected ? (
                <Ionicons name="checkmark" size={20} color={readableTextColor(color)} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <TextField
        ref={ref}
        label="Hex personalizado"
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        error={error}
        hint="Formato #RRGGBB, por exemplo #3366FF."
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={7}
      />
    </View>
  );
}
