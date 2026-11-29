import AsyncStorage from "@react-native-async-storage/async-storage";
import { Uniwind } from "uniwind";
import { bootstrapTheme } from "./theme";
import { THEME_STORAGE_KEY } from "./theme-preference";

describe("bootstrapTheme", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    Uniwind.setTheme("light");
  });

  it("abre no escuro na hora, antes de ler a escolha salva", async () => {
    const restored = bootstrapTheme();

    expect(Uniwind.currentTheme).toBe("dark");
    await restored;
    expect(Uniwind.currentTheme).toBe("dark");
  });

  it("depois aplica a escolha salva", async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, "system");

    await bootstrapTheme();

    expect(Uniwind.hasAdaptiveThemes).toBe(true);
  });
});
