import Ionicons from "@expo/vector-icons/Ionicons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { cn } from "@/shared/lib/cn";
import { formatDate, fromIsoDate, toIsoDate } from "@/shared/lib/date";
import { useAppTheme } from "@/shared/theme";
import { DUE_DATE_LABEL, type DueDateFieldProps } from "./due-date-field-props";

/** Prazo com o seletor nativo: diálogo no Android, calendário logo abaixo no iOS. */
export function DueDateField({ value, onChange, onBlur, error }: Readonly<DueDateFieldProps>) {
  const [open, setOpen] = useState(false);
  const { theme } = useAppTheme();
  const muted = useCSSVariable("--color-muted");
  const iconColor = typeof muted === "string" ? muted : undefined;

  const close = () => {
    setOpen(false);
    onBlur?.();
  };

  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-foreground">{DUE_DATE_LABEL}</Text>
      <View className="flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${DUE_DATE_LABEL}: ${value ? formatDate(value) : "sem prazo"}`}
          accessibilityHint="Abre o calendário"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((current) => !current)}
          className={cn(
            "min-h-11 flex-1 flex-row items-center gap-2 rounded-lg border bg-surface px-3 active:opacity-80",
            error ? "border-danger" : open ? "border-primary" : "border-border",
          )}
        >
          <Ionicons name="calendar-outline" size={18} color={iconColor} />
          <Text className={cn("flex-1 text-base", value ? "text-foreground" : "text-muted")}>
            {value ? formatDate(value) : "Sem prazo"}
          </Text>
        </Pressable>
        {value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remover prazo"
            hitSlop={8}
            onPress={() => {
              onChange(null);
              close();
            }}
            className="min-h-11 min-w-11 items-center justify-center active:opacity-60"
          >
            <Ionicons name="close-circle" size={22} color={iconColor} />
          </Pressable>
        ) : null}
      </View>

      {open ? (
        <DateTimePicker
          testID="due-date-picker"
          mode="date"
          value={value ? fromIsoDate(value) : new Date()}
          display={Platform.OS === "ios" ? "inline" : "default"}
          themeVariant={theme}
          onValueChange={(_event, date) => {
            onChange(toIsoDate(date));
            close();
          }}
          onDismiss={close}
        />
      ) : null}

      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
