import { pluralize } from "./plural";

describe("pluralize", () => {
  it("usa o singular só para 1", () => {
    expect(pluralize(1, "equipe", "equipes")).toBe("1 equipe");
    expect(pluralize(0, "equipe", "equipes")).toBe("0 equipes");
    expect(pluralize(18, "tarefa", "tarefas")).toBe("18 tarefas");
  });
});
