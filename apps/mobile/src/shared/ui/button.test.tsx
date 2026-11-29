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
});
