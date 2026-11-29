import Constants from "expo-constants";

const API_PORT = 3333;

/**
 * Ordem: EXPO_PUBLIC_API_URL; em desenvolvimento, o IP da máquina que roda o Metro
 * (emulador e aparelho na mesma rede); por fim localhost (Expo Web).
 */
function resolveApiUrl(): string {
  // Leitura com ponto: o Expo só substitui `process.env.EXPO_PUBLIC_*` escrito assim.
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");

  const metroHost = Constants.expoConfig?.hostUri?.split(":")[0];
  if (__DEV__ && metroHost) return `http://${metroHost}:${API_PORT}`;

  return `http://localhost:${API_PORT}`;
}

export const env = {
  apiUrl: resolveApiUrl(),
} as const;
