import { render, screen, within } from "@testing-library/react-native";
import { HeaderLogo } from "./header-logo";

describe("HeaderLogo", () => {
  it("é lido como um único cabeçalho com o nome do app", async () => {
    await render(<HeaderLogo title="Teams & Tasks" />);

    expect(screen.getByRole("header", { name: "Teams & Tasks" })).toBeOnTheScreen();
  });

  it("mostra o logo ao lado do título", async () => {
    await render(<HeaderLogo title="Teams & Tasks" />);

    const header = within(screen.getByRole("header"));
    expect(header.getByTestId("header-logo-image")).toBeOnTheScreen();
    expect(header.getByText("Teams & Tasks")).toBeOnTheScreen();
  });
});
