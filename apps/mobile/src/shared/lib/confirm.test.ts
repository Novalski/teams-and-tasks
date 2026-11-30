import { Alert, type AlertButton, Platform } from "react-native";
import { confirmAsync, showAlert } from "./confirm";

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

describe("showAlert (celular)", () => {
  afterEach(() => jest.restoreAllMocks());

  it("mostra título e mensagem no Alert nativo", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});

    showAlert("Falhou", "Sem conexão.");

    expect(alert).toHaveBeenCalledWith("Falhou", "Sem conexão.");
  });
});

describe("no web (Alert do React Native não funciona)", () => {
  const original = { confirm: window.confirm, alert: window.alert };

  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", "web");
    window.confirm = jest.fn(() => true);
    window.alert = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    window.confirm = original.confirm;
    window.alert = original.alert;
  });

  it("confirmAsync usa window.confirm com título e mensagem", async () => {
    await expect(
      confirmAsync({ title: "Excluir?", message: "Sem volta.", confirmLabel: "Excluir" }),
    ).resolves.toBe(true);
    expect(window.confirm).toHaveBeenCalledWith("Excluir?\n\nSem volta.");

    jest.mocked(window.confirm).mockReturnValue(false);
    await expect(confirmAsync({ title: "Sair?", confirmLabel: "Sair" })).resolves.toBe(false);
    expect(window.confirm).toHaveBeenLastCalledWith("Sair?");
  });

  it("showAlert usa window.alert", () => {
    showAlert("Falhou", "Sem conexão.");
    showAlert("Pronto");

    expect(window.alert).toHaveBeenNthCalledWith(1, "Falhou\n\nSem conexão.");
    expect(window.alert).toHaveBeenNthCalledWith(2, "Pronto");
  });
});
