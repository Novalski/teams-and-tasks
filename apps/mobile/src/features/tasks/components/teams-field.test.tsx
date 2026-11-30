import { fireEvent, render, screen } from "@testing-library/react-native";
import { teamFixture } from "@/test-utils/fixtures";
import { TeamsField } from "./teams-field";

const backend = teamFixture({ name: "Backend", colorHex: "#22AA55" });
const qa = teamFixture({ name: "Qualidade", colorHex: "#E53935" });

describe("TeamsField", () => {
  it("marca e desmarca vários times", async () => {
    const onChange = jest.fn();
    const { rerender } = await render(
      <TeamsField teams={[backend, qa]} value={[]} onChange={onChange} />,
    );

    await fireEvent.press(screen.getByRole("checkbox", { name: "Qualidade" }));
    expect(onChange).toHaveBeenLastCalledWith([qa.id]);

    await rerender(<TeamsField teams={[backend, qa]} value={[qa.id]} onChange={onChange} />);
    expect(screen.getByRole("checkbox", { name: "Qualidade" })).toBeChecked();
    expect(screen.getByText("Times (1)")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("checkbox", { name: "Backend" }));
    expect(onChange).toHaveBeenLastCalledWith([qa.id, backend.id]);
    await fireEvent.press(screen.getByRole("checkbox", { name: "Qualidade" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("chip marcado usa a cor do time como fundo", async () => {
    await render(<TeamsField teams={[backend]} value={[backend.id]} onChange={jest.fn()} />);

    expect(screen.getByRole("checkbox", { name: "Backend" })).toHaveStyle({
      backgroundColor: "#22AA55",
    });
  });

  it("carregando, sem times e erro", async () => {
    const { rerender } = await render(
      <TeamsField teams={[]} value={[]} onChange={jest.fn()} loading />,
    );
    expect(screen.getByText("Carregando times…")).toBeOnTheScreen();

    await rerender(
      <TeamsField teams={[]} value={[]} onChange={jest.fn()} error="Valor inválido." />,
    );
    expect(screen.getByText("Nenhum time cadastrado.")).toBeOnTheScreen();
    expect(screen.getByText("Valor inválido.")).toBeOnTheScreen();
  });
});
