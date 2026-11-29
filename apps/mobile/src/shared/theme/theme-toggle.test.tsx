import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { View, type ViewInstance } from "react-native";
import { Uniwind } from "uniwind";
import { TOOLTIP_DURATION_MS } from "@/shared/ui/tooltip";
import { THEME_STORAGE_KEY } from "./theme-preference";
import { THEME_TOGGLE_HINT, ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    Uniwind.setTheme("dark");
  });

  it("alterna escuro → claro → sistema → escuro e salva cada escolha", async () => {
    await render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: "Tema: Escuro" })).toBeTruthy();

    await fireEvent.press(screen.getByRole("button"));
    expect(screen.getByRole("button", { name: "Tema: Claro" })).toBeTruthy();
    expect(Uniwind.currentTheme).toBe("light");
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe("light");

    await fireEvent.press(screen.getByRole("button"));
    expect(screen.getByRole("button", { name: "Tema: Sistema" })).toBeTruthy();
    expect(Uniwind.hasAdaptiveThemes).toBe(true);
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe("system");

    await fireEvent.press(screen.getByRole("button"));
    expect(screen.getByRole("button", { name: "Tema: Escuro" })).toBeTruthy();
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });
});

describe("ThemeToggle — dica", () => {
  beforeEach(() => {
    Uniwind.setTheme("dark");
  });

  it("expõe a dica para leitores de tela", async () => {
    await render(<ThemeToggle />);

    expect(screen.getByRole("button").props.accessibilityHint).toBe(THEME_TOGGLE_HINT);
  });

  it("mostra a dica no toque longo e fecha sozinha", async () => {
    // No Jest não há layout: o mock de View tem measureInWindow vazio; simula a posição no header.
    const viewMock = View.prototype as Pick<ViewInstance, "measureInWindow">;
    const measure = jest
      .spyOn(viewMock, "measureInWindow")
      .mockImplementation((callback) => callback(340, 40, 44, 44));
    jest.useFakeTimers();
    try {
      await render(<ThemeToggle />);
      expect(screen.queryByText(THEME_TOGGLE_HINT)).toBeNull();

      await fireEvent(screen.getByRole("button"), "longPress");
      expect(screen.getByText(THEME_TOGGLE_HINT)).toBeTruthy();
      expect(Uniwind.currentTheme).toBe("dark"); // toque longo não troca o tema

      await act(() => jest.advanceTimersByTime(TOOLTIP_DURATION_MS));
      expect(screen.queryByText(THEME_TOGGLE_HINT)).toBeNull();
    } finally {
      jest.useRealTimers();
      measure.mockRestore();
    }
  });
});
