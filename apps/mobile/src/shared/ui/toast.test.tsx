import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Pressable, Text } from "react-native";
import { TOAST_DURATION_MS, type ToastOptions, ToastProvider, useToast } from "./toast";

function Trigger({ options }: Readonly<{ options: ToastOptions }>) {
  const toast = useToast();
  return (
    <Pressable accessibilityRole="button" onPress={() => toast(options)}>
      <Text>mostrar</Text>
    </Pressable>
  );
}

function TwoTriggers() {
  const toast = useToast();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => toast({ type: "success", message: "Primeiro." })}
      >
        <Text>um</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => toast({ type: "error", message: "Segundo." })}
      >
        <Text>dois</Text>
      </Pressable>
    </>
  );
}

async function renderWith(options: ToastOptions) {
  await render(
    <ToastProvider>
      <Trigger options={options} />
    </ToastProvider>,
  );
  await fireEvent.press(screen.getByRole("button", { name: "mostrar" }));
}

describe("Toast", () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("sucesso: mostra a mensagem e a anuncia ao leitor de tela", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    await renderWith({ type: "success", message: "Tarefa salva." });

    expect(screen.getByLabelText("Tarefa salva.")).toBeOnTheScreen();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(announce).toHaveBeenCalledWith("Tarefa salva.");
  });

  it("erro: aparece como alerta", async () => {
    await renderWith({ type: "error", message: "Sem conexão com o servidor." });

    expect(screen.getByRole("alert", { name: "Sem conexão com o servidor." })).toBeOnTheScreen();
  });

  it("some sozinho depois do tempo", async () => {
    jest.useFakeTimers();
    await renderWith({ type: "success", message: "Time criado." });

    await act(() => jest.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByLabelText("Time criado.")).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(1));
    expect(screen.queryByLabelText("Time criado.")).toBeNull();
  });

  it("tocar fecha antes do tempo", async () => {
    await renderWith({ type: "success", message: "Time criado." });

    await fireEvent.press(screen.getByLabelText("Time criado."));

    expect(screen.queryByTestId("toast")).toBeNull();
  });

  it("um aviso novo substitui o anterior", async () => {
    await render(
      <ToastProvider>
        <TwoTriggers />
      </ToastProvider>,
    );

    await fireEvent.press(screen.getByRole("button", { name: "um" }));
    await fireEvent.press(screen.getByRole("button", { name: "dois" }));

    expect(screen.getAllByTestId("toast")).toHaveLength(1);
    expect(screen.getByRole("alert", { name: "Segundo." })).toBeOnTheScreen();
  });

  it("useToast sem provider: erro explicando o motivo", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(render(<Trigger options={{ type: "success", message: "x" }} />)).rejects.toThrow(
      "useToast precisa de um ToastProvider",
    );
  });
});
