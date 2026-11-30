import { fireEvent, render, screen } from "@testing-library/react-native";
import { ApiError } from "@/shared/api/api-error";
import { RefreshErrorBanner } from "./refresh-error-banner";

const networkError = new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Network error" });

describe("RefreshErrorBanner", () => {
  it("avisa que não atualizou e o motivo", async () => {
    await render(<RefreshErrorBanner error={networkError} onRetry={jest.fn()} />);

    expect(
      screen.getByRole("alert", {
        name: "Não foi possível atualizar. Sem conexão com o servidor.",
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Não foi possível atualizar.")).toBeOnTheScreen();
    expect(screen.getByText("Sem conexão com o servidor.")).toBeOnTheScreen();
  });

  it("tenta de novo ao tocar no botão", async () => {
    const onRetry = jest.fn();
    await render(<RefreshErrorBanner error={networkError} onRetry={onRetry} />);

    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("desabilita o botão enquanto tenta", async () => {
    await render(<RefreshErrorBanner error={networkError} onRetry={jest.fn()} retrying />);

    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeDisabled();
  });
});
