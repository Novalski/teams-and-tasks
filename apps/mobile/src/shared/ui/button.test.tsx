import { fireEvent, render, screen } from "@testing-library/react-native";
import { Button } from "./button";

describe("Button", () => {
  it("dispara onPress", async () => {
    const onPress = jest.fn();
    await render(<Button label="Salvar" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Salvar" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["disabled", { disabled: true }],
    ["loading", { loading: true }],
  ])("não dispara quando %s", async (_state, props) => {
    const onPress = jest.fn();
    await render(<Button label="Salvar" onPress={onPress} {...props} />);

    const button = screen.getByRole("button", { name: "Salvar" });
    await fireEvent.press(button);

    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it("sem ícones por padrão", async () => {
    await render(<Button label="Salvar" />);

    expect(screen.queryByTestId("button-icon-left")).toBeNull();
    expect(screen.queryByTestId("button-icon-right")).toBeNull();
  });

  it("ícone à esquerda e à direita, sem mudar o nome acessível", async () => {
    await render(<Button label="Salvar" leftIcon="add" rightIcon="chevron-forward" />);

    const button = screen.getByRole("button", { name: "Salvar" });
    expect(button).toContainElement(screen.getByTestId("button-icon-left"));
    expect(button).toContainElement(screen.getByTestId("button-icon-right"));
  });

  it("carregando: troca texto e ícones pelo indicador", async () => {
    await render(<Button label="Salvar" leftIcon="add" loading />);

    expect(screen.queryByTestId("button-icon-left")).toBeNull();
    expect(screen.queryByText("Salvar")).toBeNull();
  });
});
