import { fireEvent, render, screen } from "@testing-library/react-native";
import { Select, type SelectOption } from "./select";

const options: SelectOption[] = [
  { value: "a", label: "Backend", colorHex: "#22AA55" },
  { value: "b", label: "Frontend", colorHex: "#3366FF" },
];

async function renderSelect(value?: string) {
  const onChange = jest.fn();
  await render(
    <Select
      label="Time"
      placeholder="Todos os times"
      value={value}
      options={options}
      onChange={onChange}
    />,
  );
  return onChange;
}

describe("Select", () => {
  it("fechado: mostra o valor atual (ou o placeholder) e esconde as opções", async () => {
    await renderSelect();

    expect(screen.getByRole("button", { name: "Time: Todos os times" })).toBeOnTheScreen();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("abre as opções com 'todos' primeiro e a atual marcada", async () => {
    await renderSelect("b");

    await fireEvent.press(screen.getByRole("button", { name: "Time: Frontend" }));

    expect(screen.getAllByRole("radio").map((node) => node.props.accessibilityLabel)).toEqual([
      "Todos os times",
      "Backend",
      "Frontend",
    ]);
    expect(screen.getByRole("radio", { name: "Frontend" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Backend" })).not.toBeChecked();
  });

  it("escolher uma opção avisa o valor e fecha a lista", async () => {
    const onChange = await renderSelect();

    await fireEvent.press(screen.getByRole("button", { name: "Time: Todos os times" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Backend" }));

    expect(onChange).toHaveBeenCalledWith("a");
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("'Todos os times' limpa a escolha", async () => {
    const onChange = await renderSelect("a");

    await fireEvent.press(screen.getByRole("button", { name: "Time: Backend" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Todos os times" }));

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it("tocar no campo aberto fecha sem escolher", async () => {
    const onChange = await renderSelect();
    const field = screen.getByRole("button", { name: "Time: Todos os times" });

    await fireEvent.press(field);
    expect(field).toBeExpanded();
    await fireEvent.press(field);

    expect(screen.queryByRole("radio")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
