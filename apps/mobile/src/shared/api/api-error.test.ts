import { ApiError, validationIssues } from "./api-error";
import { getErrorMessage } from "./error-messages";
import { shouldRetry } from "./query-client";

const apiError = (status: number, code: ApiError["code"], details?: unknown) =>
  new ApiError({ status, code, message: code, details });

describe("validationIssues", () => {
  it("devolve os erros por campo de um VALIDATION_ERROR", () => {
    const details = [{ location: "body", path: "title", message: "Too small" }, { invalid: true }];
    expect(validationIssues(apiError(400, "VALIDATION_ERROR", details))).toEqual([details[0]]);
  });

  it("devolve vazio para outros erros", () => {
    expect(validationIssues(apiError(409, "TEAM_NAME_TAKEN", { name: "QA" }))).toEqual([]);
    expect(validationIssues(new Error("x"))).toEqual([]);
  });
});

describe("getErrorMessage", () => {
  it("traduz o código da API", () => {
    expect(getErrorMessage(apiError(409, "TEAM_NAME_TAKEN"))).toBe(
      "Já existe um time com esse nome.",
    );
    expect(getErrorMessage(apiError(0, "NETWORK_ERROR"))).toBe("Sem conexão com o servidor.");
  });

  it("usa mensagem genérica para erros desconhecidos", () => {
    expect(getErrorMessage(new Error("boom"))).toBe("Algo deu errado. Tente novamente.");
  });
});

describe("shouldRetry", () => {
  it("não repete erros 4xx", () => {
    expect(shouldRetry(0, apiError(404, "TASK_NOT_FOUND"))).toBe(false);
  });

  it("repete uma vez erros de rede e 5xx", () => {
    expect(shouldRetry(0, apiError(0, "NETWORK_ERROR"))).toBe(true);
    expect(shouldRetry(0, apiError(500, "INTERNAL_ERROR"))).toBe(true);
    expect(shouldRetry(1, apiError(500, "INTERNAL_ERROR"))).toBe(false);
  });
});
