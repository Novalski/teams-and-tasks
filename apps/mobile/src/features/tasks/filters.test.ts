import { parseTaskListFilters, taskListHref } from "./filters";

describe("parseTaskListFilters", () => {
  it("sem parâmetros, sem filtros", () => {
    expect(parseTaskListFilters({})).toEqual({ statuses: [], dueBefore: undefined });
  });

  it("lê vários status separados por vírgula e a data", () => {
    expect(
      parseTaskListFilters({ status: "pending,in-progress", dueBefore: "2026-11-29" }),
    ).toEqual({ statuses: ["pending", "in-progress"], dueBefore: "2026-11-29" });
  });

  it("ignora status desconhecidos, repetidos e data inválida (deep link)", () => {
    expect(
      parseTaskListFilters({ status: "pending, done,pending", dueBefore: "29/11/2026" }),
    ).toEqual({ statuses: ["pending"], dueBefore: undefined });
  });

  it("aceita parâmetro repetido na URL usando o primeiro valor", () => {
    expect(parseTaskListFilters({ status: ["cancelled", "pending"] }).statuses).toEqual([
      "cancelled",
    ]);
  });
});

describe("taskListHref", () => {
  it("sem filtros, só o caminho", () => {
    expect(taskListHref()).toEqual({ pathname: "/tasks", params: {} });
  });

  it("monta os parâmetros que a lista lê de volta", () => {
    const href = taskListHref({ statuses: ["pending", "in-progress"], dueBefore: "2026-11-29" });

    expect(href).toEqual({
      pathname: "/tasks",
      params: { status: "pending,in-progress", dueBefore: "2026-11-29" },
    });
  });
});
