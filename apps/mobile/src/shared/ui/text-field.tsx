import type { Ref } from "react";
import { Text, TextInput, type TextInputInstance, type TextInputProps, View } from "react-native";
import { cn } from "@/shared/lib/cn";

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  /** React 19: `ref` é prop comum (usado pelo react-hook-form para focar o campo com erro). */
  ref?: Ref<TextInputInstance>;
}

export function TextField({
  label,
  error,
  hint,
  multiline,
  className,
  ref,
  ...props
}: TextFieldProps) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-foreground">{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        placeholderTextColorClassName="accent-muted"
        className={cn(
          "rounded-lg border bg-surface px-3 py-2.5 text-base text-foreground",
          error ? "border-danger" : "border-border",
          multiline && "min-h-24",
          className,
        )}
        {...props}
      />
      {error ? (
        <Text className="text-sm text-danger">{error}</Text>
      ) : hint ? (
        <Text className="text-xs text-muted">{hint}</Text>
      ) : null}
    </View>
  );
}
