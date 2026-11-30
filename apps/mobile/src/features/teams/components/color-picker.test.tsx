import { fireEvent, render, screen } from "@testing-library/react-native";
import { TEAM_COLOR_PALETTE } from "../schemas/team-form";
import { ColorPicker } from "./color-picker";

describe("ColorPicker", () => {
  it("mostra a paleta com a cor atual marcada (sem diferenciar maiúsculas)", async () => {
    await render(<ColorPicker value="#e53935" onChange={jest.fn()} />);

    expect(screen.getAllByRole("radio")).toHaveLength(TEAM_COLOR_PALETTE.length);
    expect(screen.getByRole("radio", { name: "Cor #E53935" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Cor #3366FF" })).not.toBeChecked();
  });

  it("tocar numa cor da paleta escolhe a cor", async () => {
    const onChange = jest.fn();
    await render(<ColorPicker value="#3366FF" onChange={onChange} />);

    await fireEvent.press(screen.getByRole("radio", { name: "Cor #00875F" }));

    expect(onChange).toHaveBeenCalledWith("#00875F");
  });

  it("aceita hex personalizado e mostra o erro do campo", async () => {
    const onChange = jest.fn();
    await render(
      <ColorPicker value="#12" onChange={onChange} error="Use uma cor no formato #RRGGBB." />,
    );

    await fireEvent.changeText(screen.getByLabelText("Hex personalizado"), "#123456");

    expect(onChange).toHaveBeenCalledWith("#123456");
    expect(screen.getByText("Use uma cor no formato #RRGGBB.")).toBeOnTheScreen();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  });
});
