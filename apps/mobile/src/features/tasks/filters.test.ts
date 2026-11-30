import {
  countActiveFilters,
  hasActiveFilters,
  parseTaskListFilters,
  type TaskListFilters,
  taskListHref,
  toTaskListParams,
  withOverdueToggled,
  withoutModalFilters,
  withStatusToggled,
  withTeam,
} from "./filters";

const TEAM_ID = "9661f8c4-bb0b-40ec-9c6f-8fc0167b7961";
const none: TaskListFilters = {
  statuses: [],
  teamId: undefined,
  dueBefore: undefined,
  search: undefined,
  sort: undefined,
};

describe("parseTaskListFilters", () => {
  it("sem parâmetros, sem filtros", () => {
    expect(parseTaskListFilters({})).toEqual(none);
  });

  it("lê todos os filtros da URL", () => {
    expect(
      parseTaskListFilters({
        status: "pending,in-progress",
        teamId: TEAM_ID,
        dueBefore: "2026-11-29",
        search: "  login ",
        sort: "dueDate",
      }),
    ).toEqual({
      statuses: ["pending", "in-progress"],
      teamId: TEAM_ID,
      dueBefore: "2026-11-29",
      search: "login",
      sort: "dueDate",
    });
  });

  it("descarta valores inválidos de um deep link (a API os recusaria)", () => {
    expect(
      parseTaskListFilters({
        status: "pending, done,pending",
        teamId: "abc",
        dueBefore: "29/11/2026",
        search: "   ",
        sort: "name",
      }),
    ).toEqual({ ...none, statuses: ["pending"] });
  });

  it("ordenação padrão não vira filtro", () => {
    expect(parseTaskListFilters({ sort: "-createdAt" }).sort).toBeUndefined();
  });

  it("parâmetro repetido na URL usa o primeiro valor", () => {
    expect(parseTaskListFilters({ status: ["cancelled", "pending"] }).statuses).toEqual([
      "cancelled",
    ]);
  });
});

describe("toTaskListParams e taskListHref", () => {
  it("parâmetros ausentes vêm como undefined (setParams remove da URL)", () => {
    expect(toTaskListParams({ statuses: [], search: "", sort: "-createdAt" })).toEqual({
      status: undefined,
      teamId: undefined,
      dueBefore: undefined,
      search: undefined,
      sort: undefined,
    });
  });

  it("o link leva só os parâmetros preenchidos, no formato que a lista lê de volta", () => {
    const filters = {
      statuses: ["pending", "in-progress"] as TaskListFilters["statuses"],
      dueBefore: "2026-11-29",
      teamId: TEAM_ID,
    };

    const href = taskListHref(filters);

    expect(href).toEqual({
      pathname: "/tasks",
      params: { status: "pending,in-progress", dueBefore: "2026-11-29", teamId: TEAM_ID },
    });
    expect(parseTaskListFilters((href as { params: Record<string, string> }).params)).toEqual({
      ...none,
      ...filters,
    });
  });

  it("sem filtros, só o caminho", () => {
    expect(taskListHref()).toEqual({ pathname: "/tasks", params: {} });
  });
});

describe("hasActiveFilters", () => {
  it("ordenação sozinha não conta como filtro", () => {
    expect(hasActiveFilters({ ...none, sort: "title" })).toBe(false);
    expect(hasActiveFilters({ ...none, search: "x" })).toBe(true);
    expect(hasActiveFilters({ ...none, statuses: ["completed"] })).toBe(true);
    expect(hasActiveFilters({ ...none, teamId: TEAM_ID })).toBe(true);
    expect(hasActiveFilters({ ...none, dueBefore: "2026-11-29" })).toBe(true);
  });
});

describe("rascunho do modal", () => {
  it("status liga e desliga, mantendo a ordem de escolha", () => {
    const one = withStatusToggled(none, "completed");
    const two = withStatusToggled(one, "pending");
    expect(two.statuses).toEqual(["completed", "pending"]);
    expect(withStatusToggled(two, "completed").statuses).toEqual(["pending"]);
  });

  it("um time por vez; undefined volta para todos", () => {
    const selected = withTeam(none, TEAM_ID);
    expect(selected.teamId).toBe(TEAM_ID);
    expect(withTeam(selected, "outro").teamId).toBe("outro");
    expect(withTeam(selected, undefined).teamId).toBeUndefined();
  });

  it("prazo vencido usa a data de hoje", () => {
    const on = withOverdueToggled(none, "2026-11-29");
    expect(on.dueBefore).toBe("2026-11-29");
    expect(withOverdueToggled(on, "2026-11-29").dueBefore).toBeUndefined();
  });

  it("limpar o modal mantém busca e ordenação", () => {
    const full: TaskListFilters = {
      statuses: ["pending"],
      teamId: TEAM_ID,
      dueBefore: "2026-11-29",
      search: "login",
      sort: "title",
    };
    expect(withoutModalFilters(full)).toEqual({ ...none, search: "login", sort: "title" });
    expect(countActiveFilters(full)).toBe(3);
    expect(countActiveFilters(withoutModalFilters(full))).toBe(0);
  });
});
