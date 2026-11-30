import { fireEvent, render, screen } from "@testing-library/react-native";
import { HOME_BUTTON_LABEL, HomeButton } from "./home-button";

const mockDismissTo = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ dismissTo: mockDismissTo }) }));

describe("HomeButton", () => {
  beforeEach(() => mockDismissTo.mockClear());

  it("volta para a Home com dismissTo (sem empilhar outra Home)", async () => {
    await render(<HomeButton />);

    await fireEvent.press(screen.getByRole("button", { name: HOME_BUTTON_LABEL }));

    expect(mockDismissTo).toHaveBeenCalledWith("/");
  });

  it("toque longo mostra a dica sem navegar", async () => {
    await render(<HomeButton />);

    await fireEvent(screen.getByRole("button", { name: HOME_BUTTON_LABEL }), "longPress");

    expect(mockDismissTo).not.toHaveBeenCalled();
  });
});
