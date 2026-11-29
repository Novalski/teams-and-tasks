import Ionicons from "@expo/vector-icons/Ionicons";
import { type ComponentProps, useCallback, useRef, useState } from "react";
import { Pressable, type ViewInstance } from "react-native";
import { useCSSVariable } from "uniwind";
import { Tooltip } from "@/shared/ui/tooltip";
import { useAppTheme } from "./theme";
import { nextThemePreference, type ThemePreference } from "./theme-preference";

type IconName = ComponentProps<typeof Ionicons>["name"];

export const THEME_TOGGLE_HINT = "Clique aqui para alternar temas Escuro/Claro/Sistema";

const OPTIONS: Record<ThemePreference, { label: string; icon: IconName }> = {
  dark: { label: "Escuro", icon: "moon" },
  light: { label: "Claro", icon: "sunny" },
  system: { label: "Sistema", icon: "phone-portrait-outline" },
};

/**
 * Botão de header que alterna o tema: escuro → claro → sistema.
 * Toque longo (celular) ou hover (web) mostra a dica.
 */
export function ThemeToggle() {
  const { preference, setPreference } = useAppTheme();
  const color = useCSSVariable("--color-foreground");
  const anchorRef = useRef<ViewInstance>(null);
  const [hintVisible, setHintVisible] = useState(false);
  const showHint = useCallback(() => setHintVisible(true), []);
  const hideHint = useCallback(() => setHintVisible(false), []);
  const current = OPTIONS[preference];

  return (
    <>
      <Pressable
        ref={anchorRef}
        accessibilityRole="button"
        accessibilityLabel={`Tema: ${current.label}`}
        accessibilityHint={THEME_TOGGLE_HINT}
        hitSlop={8}
        onPress={() => {
          hideHint();
          setPreference(nextThemePreference(preference));
        }}
        onLongPress={showHint}
        onHoverIn={showHint}
        onHoverOut={hideHint}
        className="min-h-11 min-w-11 items-center justify-center active:opacity-60"
      >
        <Ionicons
          name={current.icon}
          size={22}
          color={typeof color === "string" ? color : undefined}
        />
      </Pressable>
      <Tooltip
        text={THEME_TOGGLE_HINT}
        anchorRef={anchorRef}
        visible={hintVisible}
        onClose={hideHint}
      />
    </>
  );
}
