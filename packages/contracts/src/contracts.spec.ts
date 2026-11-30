import { describe, expect, it } from "vitest";
import {
  summaryQuerySchema,
  summaryResponseSchema,
  TEAM_LIMITS,
  taskBodySchema,
  teamBodySchema,
  updateTaskStatusBodySchema,
} from "./index.js";

describe("taskBodySchema", () => {
  it("exige título com ao menos 3 caracteres após trim", () => {
    expect(taskBodySchema.safeParse({ title: "  ab  " }).success).toBe(false);
    expect(taskBodySchema.safeParse({ title: "abc" }).success).toBe(true);
  });

  it("rejeita título com mais de 120 caracteres", () => {
    expect(taskBodySchema.safeParse({ title: "a".repeat(121) }).success).toBe(false);
  });

  it("usa teamIds vazio por padrão", () => {
    expect(taskBodySchema.parse({ title: "abc" }).teamIds).toEqual([]);
  });

  it("rejeita data inexistente", () => {
    expect(taskBodySchema.safeParse({ title: "abc", dueDate: "2026-02-30" }).success).toBe(false);
  });
});

describe("updateTaskStatusBodySchema", () => {
  it("aceita só os status conhecidos", () => {
    expect(updateTaskStatusBodySchema.safeParse({ status: "completed" }).success).toBe(true);
    expect(updateTaskStatusBodySchema.safeParse({ status: "done" }).success).toBe(false);
  });
});

describe("teamBodySchema", () => {
  it("aceita só #RRGGBB", () => {
    expect(teamBodySchema.safeParse({ name: "Qualidade", colorHex: "#3366ff" }).success).toBe(true);
    expect(teamBodySchema.safeParse({ name: "Qualidade", colorHex: "azul" }).success).toBe(false);
  });

  it("rejeita nome vazio após trim", () => {
    expect(teamBodySchema.safeParse({ name: "   ", colorHex: "#3366FF" }).success).toBe(false);
  });

  it(`nome com pelo menos ${TEAM_LIMITS.NAME_MIN} caracteres (contados após o trim)`, () => {
    const parse = (name: string) => teamBodySchema.safeParse({ name, colorHex: "#3366FF" }).success;
    expect(parse("QA")).toBe(false);
    expect(parse("  QA  ")).toBe(false);
    expect(parse("Ops")).toBe(true);
  });
});

describe("summary", () => {
  it("exige today como data YYYY-MM-DD", () => {
    expect(summaryQuerySchema.safeParse({ today: "2026-11-30" }).success).toBe(true);
    expect(summaryQuerySchema.safeParse({}).success).toBe(false);
    expect(summaryQuerySchema.safeParse({ today: "30/11/2026" }).success).toBe(false);
  });

  it("contagens são inteiros não negativos", () => {
    const summary = { teams: 1, tasks: 2, inProgress: 1, cancelled: 0, overdue: 1 };
    expect(summaryResponseSchema.safeParse(summary).success).toBe(true);
    expect(summaryResponseSchema.safeParse({ ...summary, overdue: -1 }).success).toBe(false);
  });
});
