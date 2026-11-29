import { fireEvent, render, screen } from "@testing-library/react-native";
import { ApiError } from "@/shared/api/api-error";
import { ErrorState } from "./error-state";

describe("ErrorState", () => {
  it("mostra a mensagem, o código da requisição e permite tentar de novo", async () => {
    const onRetry = jest.fn();
    const error = new ApiError({
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Internal",
      requestId: "req-42",
    });
    await render(<ErrorState error={error} onRetry={onRetry} />);

    expect(screen.getByText("Erro no servidor. Tente novamente em instantes.")).toBeOnTheScreen();
    expect(screen.getByText("Código do erro: req-42")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("omite o código quando o erro não veio da API", async () => {
    await render(<ErrorState error={new Error("x")} />);

    expect(screen.queryByText(/Código do erro/)).not.toBeOnTheScreen();
    expect(screen.queryByRole("button")).not.toBeOnTheScreen();
  });
});
