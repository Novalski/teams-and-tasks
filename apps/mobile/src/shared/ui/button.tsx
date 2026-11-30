import { ActivityIndicator, Pressable, type PressableProps, Text } from "react-native";
import { cn } from "@/shared/lib/cn";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const CONTAINER: Record<ButtonVariant, string> = {
  primary: "bg-primary",
  secondary: "border border-border bg-surface",
  danger: "bg-danger",
  ghost: "bg-transparent",
};

const LABEL: Record<ButtonVariant, string> = {
  primary: "text-primary-foreground",
  secondary: "text-foreground",
  danger: "text-danger-foreground",
  ghost: "text-foreground",
};

// Cor de componentes nativos via `colorClassName` do Uniwind (prefixo accent-).
const SPINNER: Record<ButtonVariant, string> = {
  primary: "accent-primary-foreground",
  secondary: "accent-foreground",
  danger: "accent-danger-foreground",
  ghost: "accent-foreground",
};

export interface ButtonProps extends Omit<PressableProps, "children"> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  className?: string;
}

export function Button({
  label,
  variant = "primary",
  loading = false,
  disabled = false,
  className,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={cn(
        "min-h-11 flex-row items-center justify-center rounded-lg px-4 active:opacity-80",
        CONTAINER[variant],
        isDisabled && "opacity-50",
        className,
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator colorClassName={SPINNER[variant]} />
      ) : (
        <Text className={cn("text-base font-semibold", LABEL[variant])}>{label}</Text>
      )}
    </Pressable>
  );
}
