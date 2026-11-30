import { Text, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { useAppTheme } from "@/shared/theme";
import { DUE_DATE_LABEL, type DueDateFieldProps } from "./due-date-field-props";

/**
 * Web: o datetimepicker não funciona no navegador, então usa o campo de data dele
 * (`<input type="date">`), que já trabalha com `YYYY-MM-DD`.
 */
export function DueDateField({ value, onChange, onBlur, error }: Readonly<DueDateFieldProps>) {
  const { theme } = useAppTheme();
  const [surface, foreground, border, danger] = useCSSVariable([
    "--color-surface",
    "--color-foreground",
    "--color-border",
    "--color-danger",
  ]);

  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-foreground">{DUE_DATE_LABEL}</Text>
      <input
        type="date"
        aria-label={DUE_DATE_LABEL}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
        onBlur={onBlur}
        style={{
          minHeight: 44,
          padding: "0 12px",
          borderRadius: 8,
          borderWidth: 1,
          borderStyle: "solid",
          borderColor: String(error ? danger : border),
          backgroundColor: String(surface),
          color: String(foreground),
          fontSize: 16,
          colorScheme: theme,
        }}
      />
      <Text className="text-xs text-muted">Apague a data para ficar sem prazo.</Text>
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
