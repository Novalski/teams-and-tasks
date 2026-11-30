import { apiError } from "@/test-utils/fixtures";
import { mapServerError, SERVER_FIELD_ERROR } from "./form-errors";

const fields = ["name", "description", "colorHex", "teamIds"] as const;

describe("mapServerError", () => {
  it("código de erro ligado a um campo vai para o campo, com a mensagem em português", () => {
    const result = mapServerError(apiError("TEAM_NAME_TAKEN", 409), {
      fields,
      codeToField: { TEAM_NAME_TAKEN: "name" },
    });

    expect(result).toEqual({
      fieldErrors: [{ field: "name", message: "Já existe um time com esse nome." }],
      formError: null,
    });
  });

  it("VALIDATION_ERROR do body vai para cada campo pelo details[].path", () => {
    const error = apiError("VALIDATION_ERROR", 400, [
      { location: "body", path: "colorHex", message: "colorHex must be a hex value" },
      { location: "body", path: "teamIds.0", message: "Invalid UUID" },
    ]);

    expect(mapServerError(error, { fields })).toEqual({
      fieldErrors: [
        { field: "colorHex", message: SERVER_FIELD_ERROR },
        { field: "teamIds", message: SERVER_FIELD_ERROR },
      ],
      formError: null,
    });
  });

  it("problema fora dos campos também gera o aviso geral", () => {
    const error = apiError("VALIDATION_ERROR", 400, [
      { location: "body", path: "name", message: "Too long" },
      { location: "querystring", path: "limit", message: "Too big" },
    ]);

    const result = mapServerError(error, { fields });

    expect(result.fieldErrors).toEqual([{ field: "name", message: SERVER_FIELD_ERROR }]);
    expect(result.formError).toBe("Verifique os campos destacados.");
  });

  it("outros erros viram só o aviso geral", () => {
    expect(mapServerError(apiError("NETWORK_ERROR", 0), { fields })).toEqual({
      fieldErrors: [],
      formError: "Sem conexão com o servidor.",
    });
    expect(mapServerError(new Error("boom"), { fields }).formError).toBe(
      "Algo deu errado. Tente novamente.",
    );
  });
});
