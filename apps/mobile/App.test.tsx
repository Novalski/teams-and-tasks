import { render, screen } from "@testing-library/react-native";
import App from "./App";

describe("<App />", () => {
  it("renders the app correctly", async () => {
    await render(<App />);
    const textElement = screen.getByText(/Open up App.tsx/i);
    expect(textElement).toBeTruthy();
  });
});
