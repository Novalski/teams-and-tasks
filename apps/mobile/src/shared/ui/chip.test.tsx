import { fireEvent, render, screen } from "@testing-library/react-native";
import { CHIP_HIT_SLOP, Chip } from "./chip";

describe("Chip", () => {
  it("só texto quando não é pressionável", async () => {
    await render(<Chip label="Backend" />);

    expect(screen.getByText("Backend")).toBeOnTheScreen();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("cor do time no fundo, com o texto de maior contraste", async () => {
    const { rerender } = await render(<Chip label="Escuro" colorHex="#1A237E" />);
    expect(screen.getByText("Escuro")).toHaveStyle({ color: "#FFFFFF" });

    await rerender(<Chip label="Claro" colorHex="#F4B400" />);
    expect(screen.getByText("Claro")).toHaveStyle({ color: "#000000" });
  });

  it("pressionável: botão com estado de seleção e área de toque ampliada", async () => {
    const onPress = jest.fn();
    await render(<Chip label="Prazo vencido" selected onPress={onPress} />);

    const chip = screen.getByRole("button", { name: "Prazo vencido" });
    expect(chip).toBeSelected();
    expect(chip.props.hitSlop).toBe(CHIP_HIT_SLOP);
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
