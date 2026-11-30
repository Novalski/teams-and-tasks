import type { SummaryDto } from "@teams-and-tasks/contracts";

/**
 * Resumo da Home (contrato `GET /api/summary`): times, tarefas, em andamento, canceladas e
 * atrasadas (pendentes ou em andamento com prazo antes de hoje).
 */
export type HomeSummary = SummaryDto;
