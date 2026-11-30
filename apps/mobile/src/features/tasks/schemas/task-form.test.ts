import { TASK_LIMITS } from "@teams-and-tasks/contracts";
import { taskFixture } from "@/test-utils/fixtures";
import { taskFormSchema, toTaskBody, toTaskFormValues } from "./task-form";

const valid = { title: "Deploy", description: "", dueDate: null, teamIds: [] };

describe("taskFormSchema", () => {
  it("aceita o mínimo e apara os textos", () => {
    expect(taskFormSchema.parse({ ...valid, title: "  Deploy  ", description: " x " })).toEqual({
      ...valid,
      description: "x",
    });
  });

  it("título curto ou longo demais", () => {
    expect(taskFormSchema.safeParse({ ...valid, title: "ab" }).error?.issues[0]?.message).toBe(
      "O tamanho mínimo do título é 3 caracteres.",
    );
    const long = "a".repeat(TASK_LIMITS.TITLE_MAX + 1);
    expect(taskFormSchema.safeParse({ ...valid, title: long }).success).toBe(false);
  });

  it("descrição acima do limite", () => {
    const long = "a".repeat(TASK_LIMITS.DESCRIPTION_MAX + 1);
    expect(taskFormSchema.safeParse({ ...valid, description: long }).success).toBe(false);
  });

  it("prazo: data ISO, nulo ou data passada; recusa formato inválido", () => {
    expect(taskFormSchema.safeParse({ ...valid, dueDate: "2026-12-20" }).success).toBe(true);
    expect(taskFormSchema.safeParse({ ...valid, dueDate: "2020-01-01" }).success).toBe(true);
    expect(
      taskFormSchema.safeParse({ ...valid, dueDate: "20/12/2026" }).error?.issues[0]?.message,
    ).toBe("Use uma data válida.");
  });

  it("limite de times", () => {
    const teamIds = Array.from({ length: TASK_LIMITS.TEAMS_MAX + 1 }, (_, i) => String(i));
    expect(taskFormSchema.safeParse({ ...valid, teamIds }).success).toBe(false);
  });
});

describe("toTaskFormValues / toTaskBody", () => {
  it("criação vazia, com o time pré-marcado quando vier da lista filtrada", () => {
    expect(toTaskFormValues()).toEqual({ ...valid, title: "" });
    expect(toTaskFormValues(undefined, "t1").teamIds).toEqual(["t1"]);
  });

  it("edição usa os valores da tarefa (ignora o time pré-marcado)", () => {
    const task = taskFixture({
      title: "Login",
      description: null,
      dueDate: "2026-12-20",
      teams: [{ id: "a", name: "A", colorHex: "#3366FF" }],
    });

    expect(toTaskFormValues(task, "t1")).toEqual({
      title: "Login",
      description: "",
      dueDate: "2026-12-20",
      teamIds: ["a"],
    });
  });

  it("corpo da API: descrição vazia vira null e não envia status", () => {
    expect(toTaskBody({ ...valid, dueDate: "2026-12-20", teamIds: ["a"] })).toEqual({
      title: "Deploy",
      description: null,
      dueDate: "2026-12-20",
      teamIds: ["a"],
    });
  });
});
