import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { useMemo } from "react";
import type { ColorValue } from "react-native";
import { useCSSVariable } from "uniwind";
import { useAppTheme } from "./theme";

const TOKENS = [
  "--color-primary",
  "--color-background",
  "--color-surface",
  "--color-foreground",
  "--color-border",
  "--color-danger",
] as const;

/** Valor de um token como cor; cai no padrão do navigator se o token não for encontrado. */
function asColor(value: string | number | undefined, fallback: ColorValue): ColorValue {
  return typeof value === "string" ? value : fallback;
}

/**
 * Header, abas e fundo das telas do expo-router não aceitam `className`:
 * o tema do navigator é montado com os mesmos tokens do global.css.
 */
export function useNavigationTheme(): Theme {
  const { theme } = useAppTheme();
  const [primary, background, surface, foreground, border, danger] = useCSSVariable([...TOKENS]);

  return useMemo(() => {
    const base = theme === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        primary: asColor(primary, base.colors.primary),
        background: asColor(background, base.colors.background),
        card: asColor(surface, base.colors.card),
        text: asColor(foreground, base.colors.text),
        border: asColor(border, base.colors.border),
        notification: asColor(danger, base.colors.notification),
      },
    };
  }, [theme, primary, background, surface, foreground, border, danger]);
}
