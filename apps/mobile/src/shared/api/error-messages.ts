import { type ApiErrorCode, isApiError } from "./api-error";

/** Record sobre a união: um código novo no contrato quebra o typecheck até ganhar mensagem. */
const MESSAGES: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: "Verifique os campos destacados.",
  BAD_REQUEST: "Não foi possível processar a solicitação.",
  PAYLOAD_TOO_LARGE: "Os dados enviados são grandes demais.",
  UNSUPPORTED_MEDIA_TYPE: "Formato de dados não suportado.",
  TEAM_NOT_FOUND: "Time não encontrado.",
  TASK_NOT_FOUND: "Tarefa não encontrada.",
  ROUTE_NOT_FOUND: "Recurso não encontrado.",
  TEAM_HAS_TASKS: "Este time tem tarefas vinculadas e não pode ser excluído.",
  TEAM_NAME_TAKEN: "Já existe um time com esse nome.",
  INTERNAL_ERROR: "Erro no servidor. Tente novamente em instantes.",
  NETWORK_ERROR: "Sem conexão com o servidor.",
  TIMEOUT: "O servidor demorou para responder.",
  UNKNOWN: "Algo deu errado. Tente novamente.",
};

export function getErrorMessage(error: unknown): string {
  return isApiError(error) ? MESSAGES[error.code] : MESSAGES.UNKNOWN;
}
