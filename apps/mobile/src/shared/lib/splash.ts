import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

/** Limite de segurança: se a preparação travar, a splash sai mesmo assim. */
export const SPLASH_MAX_MS = 2000;

/** Chamar no escopo do módulo do layout raiz (antes do primeiro render), como pede o expo-splash-screen. */
export function keepSplashVisible(): void {
  SplashScreen.preventAutoHideAsync().catch(() => {
    // Já escondida (ex.: fast refresh); nada a fazer.
  });
}

/**
 * Esconde a splash quando o layout já montou e `ready` terminou (com sucesso ou não),
 * ou depois de `maxMs`, o que vier primeiro.
 */
export function useHideSplashWhenReady(ready: Promise<unknown>, maxMs: number = SPLASH_MAX_MS) {
  useEffect(() => {
    let hidden = false;
    const hide = () => {
      if (hidden) return;
      hidden = true;
      clearTimeout(timer);
      SplashScreen.hide();
    };
    const timer = setTimeout(hide, maxMs);
    ready.then(hide, hide);

    return () => {
      hidden = true;
      clearTimeout(timer);
    };
  }, [ready, maxMs]);
}
