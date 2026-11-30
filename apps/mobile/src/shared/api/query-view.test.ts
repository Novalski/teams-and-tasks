import { getQueryView } from "./query-view";

describe("getQueryView", () => {
  it("sem dados e sem erro: carregando", () => {
    expect(getQueryView({ data: undefined, isError: false })).toEqual({
      view: "loading",
      refreshFailed: false,
    });
  });

  it("sem dados e com erro: tela de erro", () => {
    expect(getQueryView({ data: undefined, isError: true })).toEqual({
      view: "error",
      refreshFailed: false,
    });
  });

  it("com dados: conteúdo", () => {
    expect(getQueryView({ data: { total: 1 }, isError: false })).toEqual({
      view: "content",
      refreshFailed: false,
    });
  });

  it("com dados e erro (atualização falhou): mantém o conteúdo e sinaliza", () => {
    expect(getQueryView({ data: { total: 1 }, isError: true })).toEqual({
      view: "content",
      refreshFailed: true,
    });
  });
});
