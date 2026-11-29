import type { HomeSummary } from "../types";

export const MOCK_HOME_SUMMARY: HomeSummary = {
  teams: 3,
  tasks: 18,
  inProgress: 12,
  cancelled: 2,
  overdue: 4,
};

/**
 * Mock (passo 5). No passo 8.1 vira `http.get("/summary", { query: { today }, signal })`;
 * a assinatura já recebe `today` (data local do aparelho) para não mudar quem chama.
 */
export async function getHomeSummary(_today: string): Promise<HomeSummary> {
  return MOCK_HOME_SUMMARY;
}
