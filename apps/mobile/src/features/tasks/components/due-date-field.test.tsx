import { fireEvent, render, screen } from "@testing-library/react-native";
import { DueDateField } from "./due-date-field";

// O seletor nativo não existe no Jest: um botão que "escolhe" 20/12/2026 e outro que cancela.
jest.mock("@react-native-community/datetimepicker", () => {
  const { Pressable, Text, View } = require("react-native");
  return function MockDateTimePicker(props: {
    onValueChange: (event: unknown, date: Date) => void;
    onDismiss: () => void;
  }) {
    return (
      <View>
        <Pressable onPress={() => props.onValueChange({}, new Date(2026, 11, 20))}>
          <Text>escolher data</Text>
        </Pressable>
        <Pressable onPress={props.onDismiss}>
          <Text>cancelar data</Text>
        </Pressable>
      </View>
    );
  };
});

describe("DueDateField", () => {
  it("sem prazo: abre o calendário e devolve a data escolhida em YYYY-MM-DD", async () => {
    const onChange = jest.fn();
    const onBlur = jest.fn();
    await render(<DueDateField value={null} onChange={onChange} onBlur={onBlur} />);

    const field = screen.getByRole("button", { name: "Prazo (opcional): sem prazo" });
    expect(screen.queryByRole("button", { name: "Remover prazo" })).toBeNull();
    await fireEvent.press(field);
    await fireEvent.press(screen.getByText("escolher data"));

    expect(onChange).toHaveBeenCalledWith("2026-12-20");
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("escolher data")).toBeNull();
  });

  it("cancelar fecha sem mudar o valor", async () => {
    const onChange = jest.fn();
    await render(<DueDateField value="2026-12-01" onChange={onChange} />);

    await fireEvent.press(screen.getByRole("button", { name: "Prazo (opcional): 01/12/2026" }));
    await fireEvent.press(screen.getByText("cancelar data"));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByText("cancelar data")).toBeNull();
  });

  it("com prazo: mostra a data e permite remover", async () => {
    const onChange = jest.fn();
    await render(
      <DueDateField value="2026-12-01" onChange={onChange} error="Use uma data válida." />,
    );

    expect(screen.getByText("01/12/2026")).toBeOnTheScreen();
    expect(screen.getByText("Use uma data válida.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Remover prazo" }));

    expect(onChange).toHaveBeenCalledWith(null);
  });
});
