import { fireEvent, render, screen } from "@testing-library/react-native";
import { View, type ViewInstance } from "react-native";
import { placeStatusMenu, StatusButton } from "./status-button";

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

  it("selo perto da borda esquerda (detalhe): opções alinhadas por ele, dentro da tela", async () => {
    // No Jest não há layout: simula o selo à esquerda (x = 40) numa tela de 750px.
    const viewMock = View.prototype as Pick<ViewInstance, "measureInWindow">;
    const measure = jest
      .spyOn(viewMock, "measureInWindow")
      .mockImplementation((callback) => callback(40, 100, 120, 28));
    try {
      await render(<StatusButton status="pending" onChange={jest.fn()} />);

      await fireEvent.press(screen.getByRole("button", { name: "Status: Pendente" }));

      // Antes de medir o tamanho das opções, ficam invisíveis (sem pular de lugar).
      const menu = screen.getByTestId("status-options");
      expect(menu).toHaveStyle({ opacity: 0 });

      await fireEvent(menu, "layout", { nativeEvent: { layout: { width: 200, height: 180 } } });
      expect(menu).toHaveStyle({ top: 132, left: 40 });

      await fireEvent.press(screen.getByTestId("status-options-backdrop"));
      expect(screen.queryByRole("radio")).toBeNull();
    } finally {
      measure.mockRestore();
    }
  });
});

describe("placeStatusMenu", () => {
  const menu = { width: 200, height: 180 };
  const screenSize = { width: 400, height: 800 };

  it("selo à direita (card da lista): alinha pela direita, logo abaixo", () => {
    const anchor = { x: 280, y: 100, width: 100, height: 28 };

    expect(placeStatusMenu(anchor, menu, screenSize)).toEqual({ top: 132, left: 180 });
  });

  it("selo à esquerda (detalhe): alinhar pela direita sairia da tela; alinha pela esquerda", () => {
    const anchor = { x: 90, y: 100, width: 100, height: 28 };

    expect(placeStatusMenu(anchor, menu, screenSize)).toEqual({ top: 132, left: 90 });
  });

  it("nunca passa da borda direita nem da esquerda", () => {
    expect(placeStatusMenu({ x: 380, y: 100, width: 20, height: 28 }, menu, screenSize).left).toBe(
      192, // 400 - 200 - 8
    );
    expect(placeStatusMenu({ x: 0, y: 100, width: 20, height: 28 }, menu, screenSize).left).toBe(8);
  });

  it("sem espaço embaixo (card no fim da tela): abre acima do selo", () => {
    const anchor = { x: 280, y: 700, width: 100, height: 28 };

    expect(placeStatusMenu(anchor, menu, screenSize).top).toBe(516); // 700 - 4 - 180
  });
});
