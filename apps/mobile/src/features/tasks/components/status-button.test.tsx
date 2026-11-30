import { fireEvent, render, screen } from "@testing-library/react-native";
import { View, type ViewInstance } from "react-native";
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

  it("posiciona as opções logo abaixo do selo e fecha ao tocar fora", async () => {
    // No Jest não há layout: simula o selo no canto direito de uma tela de 750px.
    const viewMock = View.prototype as Pick<ViewInstance, "measureInWindow">;
    const measure = jest
      .spyOn(viewMock, "measureInWindow")
      .mockImplementation((callback) => callback(600, 100, 120, 28));
    try {
      await render(<StatusButton status="pending" onChange={jest.fn()} />);

      await fireEvent.press(screen.getByRole("button", { name: "Status: Pendente" }));

      const menu = screen.getByTestId("status-options");
      expect(menu).toHaveStyle({ top: 132, right: 30 });

      await fireEvent.press(screen.getByTestId("status-options-backdrop"));
      expect(screen.queryByRole("radio")).toBeNull();
    } finally {
      measure.mockRestore();
    }
  });
});
