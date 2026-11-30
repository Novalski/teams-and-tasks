import { z } from "zod";

/** `today` vem do app: "atrasada" depende do dia no aparelho, não do fuso do servidor. */
export const summaryQuerySchema = z.object({
  today: z.iso
    .date({ error: "today must be a date like 2026-12-31" })
    .describe("Data de hoje no aparelho (YYYY-MM-DD): referência para as atrasadas"),
});

const counter = z.number().int().min(0);

export const summaryResponseSchema = z.object({
  teams: counter.describe("Total de times"),
  tasks: counter.describe("Total de tarefas"),
  inProgress: counter.describe("Tarefas em andamento"),
  cancelled: counter.describe("Tarefas canceladas"),
  overdue: counter.describe("Pendentes ou em andamento com prazo antes de `today`"),
});

export type SummaryQuery = z.infer<typeof summaryQuerySchema>;
export type SummaryDto = z.infer<typeof summaryResponseSchema>;
