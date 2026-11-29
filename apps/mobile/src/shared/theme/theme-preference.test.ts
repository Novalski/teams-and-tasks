import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_THEME_PREFERENCE,
  isThemePreference,
  loadThemePreference,
  nextThemePreference,
  saveThemePreference,
  THEME_STORAGE_KEY,
} from "./theme-preference";

describe("theme-preference", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it("usa o escuro como padrão", () => {
    expect(DEFAULT_THEME_PREFERENCE).toBe("dark");
  });

  it("aceita só as três opções", () => {
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("blue")).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });

  it("alterna escuro → claro → sistema → escuro", () => {
    expect(nextThemePreference("dark")).toBe("light");
    expect(nextThemePreference("light")).toBe("system");
    expect(nextThemePreference("system")).toBe("dark");
  });

  it("sem nada salvo, carrega o padrão", async () => {
    await expect(loadThemePreference()).resolves.toBe("dark");
  });

  it("salva e lê de volta a escolha", async () => {
    await saveThemePreference("light");

    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    await expect(loadThemePreference()).resolves.toBe("light");
  });

  it("valor inválido salvo volta ao padrão", async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, "sepia");

    await expect(loadThemePreference()).resolves.toBe("dark");
  });

  it("falha de leitura volta ao padrão", async () => {
    jest.spyOn(AsyncStorage, "getItem").mockRejectedValueOnce(new Error("disk"));

    await expect(loadThemePreference()).resolves.toBe("dark");
  });

  it("falha de gravação não quebra a troca de tema", async () => {
    jest.spyOn(AsyncStorage, "setItem").mockRejectedValueOnce(new Error("disk"));
    jest.spyOn(console, "warn").mockImplementation(() => {});

    await expect(saveThemePreference("light")).resolves.toBeUndefined();
  });
});
