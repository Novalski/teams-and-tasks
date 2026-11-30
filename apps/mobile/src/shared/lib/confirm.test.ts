import { Alert, type AlertButton } from "react-native";
import { confirmAsync } from "./confirm";

function pressButton(text: string) {
  const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] as AlertButton[];
  buttons.find((button) => button.text === text)?.onPress?.();
}

describe("confirmAsync (celular)", () => {
  beforeEach(() => {
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  it("resolve true ao confirmar, com o botão destrutivo", async () => {
    const result = confirmAsync({ title: "Excluir?", confirmLabel: "Excluir", destructive: true });

    const buttons = jest.mocked(Alert.alert).mock.calls[0]?.[2] as AlertButton[];
    expect(buttons.map(({ text, style }) => [text, style])).toEqual([
      ["Cancelar", "cancel"],
      ["Excluir", "destructive"],
    ]);
    pressButton("Excluir");

    await expect(result).resolves.toBe(true);
  });

  it("resolve false ao cancelar", async () => {
    const result = confirmAsync({ title: "Excluir?", confirmLabel: "Excluir" });

    pressButton("Cancelar");

    await expect(result).resolves.toBe(false);
  });
});
