import type { PageEnvelope, SummaryDto, TaskDto, TeamDto } from "@teams-and-tasks/contracts";
import { ApiError, type ApiErrorCode } from "@/shared/api/api-error";

let sequence = 0;

export function teamFixture(overrides: Partial<TeamDto> = {}): TeamDto {
  sequence += 1;
  return {
    id: `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
    name: `Time ${sequence}`,
    colorHex: "#3366FF",
    description: null,
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
    ...overrides,
  };
}

export function taskFixture(overrides: Partial<TaskDto> = {}): TaskDto {
  sequence += 1;
  return {
    id: `10000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
    title: `Tarefa ${sequence}`,
    description: null,
    status: "pending",
    dueDate: null,
    teams: [],
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
    ...overrides,
  };
}

export function pageOf<T>(
  items: T[],
  meta: Partial<PageEnvelope<T>["meta"]> = {},
): PageEnvelope<T> {
  return { data: items, meta: { total: items.length, limit: 20, offset: 0, ...meta } };
}

export function apiError(code: ApiErrorCode, status = 400, details?: unknown): ApiError {
  return new ApiError({ status, code, message: code, details });
}

/** Os mesmos números do antigo mock da Home (os testes de tela contam com eles). */
export function summaryFixture(overrides: Partial<SummaryDto> = {}): SummaryDto {
  return { teams: 3, tasks: 18, inProgress: 12, cancelled: 2, overdue: 4, ...overrides };
}
