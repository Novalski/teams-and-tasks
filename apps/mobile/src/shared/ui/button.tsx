import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, type PressableProps, Text } from "react-native";
import { useCSSVariable } from "uniwind";
import { cn } from "@/shared/lib/cn";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export type ButtonIconName = ComponentProps<typeof Ionicons>["name"];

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

// O ícone usa a mesma cor do texto do botão.
const ICON_COLOR: Record<ButtonVariant, string> = {
  primary: "--color-primary-foreground",
  secondary: "--color-foreground",
  danger: "--color-danger-foreground",
  ghost: "--color-foreground",
};

const ICON_SIZE = 18;

export interface ButtonProps extends Omit<PressableProps, "children"> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  /** Ícone (Ionicons) antes do texto. */
  leftIcon?: ButtonIconName;
  /** Ícone (Ionicons) depois do texto. */
  rightIcon?: ButtonIconName;
  className?: string;
}

function ButtonIcon({
  name,
  color,
  side,
}: Readonly<{ name: ButtonIconName; color: string | undefined; side: "left" | "right" }>) {
  // Decorativo: o nome do botão já vem do `label`.
  return (
    <Ionicons
      testID={`button-icon-${side}`}
      name={name}
      size={ICON_SIZE}
      color={color}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}

export function Button({
  label,
  variant = "primary",
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  className,
  ...props
}: Readonly<ButtonProps>) {
  const isDisabled = disabled || loading;
  const iconToken = useCSSVariable(ICON_COLOR[variant]);
  const iconColor = typeof iconToken === "string" ? iconToken : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={cn(
        "min-h-11 flex-row items-center justify-center gap-2 rounded-lg px-4 active:opacity-80",
        CONTAINER[variant],
        isDisabled && "opacity-50",
        className,
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator colorClassName={SPINNER[variant]} />
      ) : (
        <>
          {leftIcon ? <ButtonIcon name={leftIcon} color={iconColor} side="left" /> : null}
          <Text className={cn("text-base font-semibold", LABEL[variant])}>{label}</Text>
          {rightIcon ? <ButtonIcon name={rightIcon} color={iconColor} side="right" /> : null}
        </>
      )}
    </Pressable>
  );
}
