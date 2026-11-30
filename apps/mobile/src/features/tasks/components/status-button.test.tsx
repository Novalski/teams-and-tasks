import { fireEvent, render, screen } from "@testing-library/react-native";
import { StatusButton } from "./status-button";

describe("StatusButton", () => {
  it("mostra o status atual e abre as 4 opções com a atual marcada", async () => {
    await render(<StatusButton status="pending" onChange={jest.fn()} />);

    const button = screen.getByRole("button", { name: "Status: Pendente" });
    expect(button).not.toBeExpanded();
    expect(screen.queryByRole("radio")).toBeNull();

    await fireEvent.press(button);

    expect(button).toBeExpanded();
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "Pendente" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Concluída" })).not.toBeChecked();
  });

  it("escolher outro status chama onChange e fecha", async () => {
    const onChange = jest.fn();
    await render(<StatusButton status="pending" onChange={onChange} />);

    await fireEvent.press(screen.getByRole("button", { name: "Status: Pendente" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Em andamento" }));

    expect(onChange).toHaveBeenCalledWith("in-progress");
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("escolher o mesmo status só fecha", async () => {
    const onChange = jest.fn();
    await render(<StatusButton status="completed" onChange={onChange} />);

    await fireEvent.press(screen.getByRole("button", { name: "Status: Concluída" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Concluída" }));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("desabilitado não abre", async () => {
    await render(<StatusButton status="pending" onChange={jest.fn()} disabled />);

    const button = screen.getByRole("button", { name: "Status: Pendente" });
    await fireEvent.press(button);

    expect(button).toBeDisabled();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});
