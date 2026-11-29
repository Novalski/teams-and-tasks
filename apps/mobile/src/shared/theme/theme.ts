import { useCallback } from "react";
import { Uniwind, useUniwind } from "uniwind";
import {
  DEFAULT_THEME_PREFERENCE,
  loadThemePreference,
  saveThemePreference,
  type ThemePreference,
} from "./theme-preference";

let changedByUser = false;

/**
 * Chamado uma vez, no carregamento do layout raiz e antes do primeiro render:
 * aplica o padrão (escuro) na hora e depois a escolha salva, se houver.
 * Se a pessoa trocar o tema antes da leitura terminar, a escolha dela vale.
 */
export function bootstrapTheme(): Promise<void> {
  Uniwind.setTheme(DEFAULT_THEME_PREFERENCE);
  return loadThemePreference().then((saved) => {
    if (!changedByUser) Uniwind.setTheme(saved);
  });
}

export interface AppThemeState {
  /** Tema efetivamente aplicado. */
  theme: "light" | "dark";
  /** O que a pessoa escolheu ("system" segue o aparelho). */
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

/** O Uniwind já guarda o tema e notifica mudanças, então não precisa de contexto próprio. */
export function useAppTheme(): AppThemeState {
  const { theme, hasAdaptiveThemes } = useUniwind();

  const setPreference = useCallback((preference: ThemePreference) => {
    changedByUser = true;
    Uniwind.setTheme(preference);
    void saveThemePreference(preference);
  }, []);

  return {
    theme,
    preference: hasAdaptiveThemes ? "system" : theme,
    setPreference,
  };
}
