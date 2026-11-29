/** Formato do resumo da Home; vira contrato em packages/contracts no passo 8.1. */
export interface HomeSummary {
  teams: number;
  tasks: number;
  /** Status in-progress. */
  inProgress: number;
  /** Status cancelled. */
  cancelled: number;
  /** Status pending ou in-progress, com prazo antes de hoje. */
  overdue: number;
}
