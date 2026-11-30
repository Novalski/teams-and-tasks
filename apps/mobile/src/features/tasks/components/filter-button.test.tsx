import { fireEvent, render, screen } from "@testing-library/react-native";
import { FilterButton } from "./filter-button";

describe("FilterButton", () => {
  it("sem filtros ativos: só o rótulo", async () => {
    await render(<FilterButton count={0} onPress={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Filtros" })).toBeOnTheScreen();
    expect(screen.getByText("Filtros")).toBeOnTheScreen();
  });

  it("com filtros ativos: mostra e anuncia a quantidade", async () => {
    const onPress = jest.fn();
    await render(<FilterButton count={2} onPress={onPress} />);

    expect(screen.getByText("Filtros (2)")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Filtros, 2 ativos" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
