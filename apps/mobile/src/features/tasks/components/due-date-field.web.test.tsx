import { fireEvent, render, screen } from "@testing-library/react-native";
// Import explícito da versão web: o Jest roda com a plataforma do celular.
import { DueDateField } from "./due-date-field.web";

describe("DueDateField (web)", () => {
  it("campo de data do navegador com o valor em YYYY-MM-DD", async () => {
    await render(<DueDateField value="2026-12-20" onChange={jest.fn()} />);

    const input = screen.getByLabelText("Prazo (opcional)");
    expect(input.props.type).toBe("date");
    expect(input.props.value).toBe("2026-12-20");
  });

  it("escolher uma data devolve YYYY-MM-DD; apagar devolve null", async () => {
    const onChange = jest.fn();
    await render(<DueDateField value={null} onChange={onChange} error="Use uma data válida." />);

    const input = screen.getByLabelText("Prazo (opcional)");
    expect(input.props.value).toBe("");
    expect(screen.getByText("Use uma data válida.")).toBeOnTheScreen();

    await fireEvent(input, "change", { target: { value: "2026-12-01" } });
    await fireEvent(input, "change", { target: { value: "" } });

    expect(onChange).toHaveBeenNthCalledWith(1, "2026-12-01");
    expect(onChange).toHaveBeenNthCalledWith(2, null);
  });
});
