import { type ApiErrorCode, isApiError, validationIssues } from "./api-error";
import { getErrorMessage } from "./error-messages";

/** Mensagem genérica para um campo recusado pelo servidor (as mensagens da API vêm em inglês). */
export const SERVER_FIELD_ERROR = "Valor inválido.";

export interface ServerErrorMapping<TField extends string> {
  /** Campos do formulário que podem receber erro (o `path` do VALIDATION_ERROR do body). */
  fields: readonly TField[];
  /** Códigos de erro que pertencem a um campo (ex.: TEAM_NAME_TAKEN → name). */
  codeToField?: Partial<Record<ApiErrorCode, TField>>;
}

export interface FieldError<TField extends string> {
  field: TField;
  message: string;
}

export interface ServerErrorResult<TField extends string> {
  fieldErrors: FieldError<TField>[];
  /** Mensagem para o aviso geral do formulário; `null` quando tudo foi para os campos. */
  formError: string | null;
}

/**
 * Distribui um erro da API entre os campos do formulário e um aviso geral.
 * Não depende do react-hook-form: quem chama aplica `fieldErrors` com `setError`.
 */
export function mapServerError<TField extends string>(
  error: unknown,
  { fields, codeToField = {} }: ServerErrorMapping<TField>,
): ServerErrorResult<TField> {
  const codeField = isApiError(error) ? codeToField[error.code] : undefined;
  if (codeField) {
    return {
      fieldErrors: [{ field: codeField, message: getErrorMessage(error) }],
      formError: null,
    };
  }

  const issues = validationIssues(error);
  if (issues.length === 0) return { fieldErrors: [], formError: getErrorMessage(error) };

  const fieldErrors: FieldError<TField>[] = [];
  let unmapped = false;
  for (const issue of issues) {
    // `path` é o caminho com pontos (ex.: `teamIds.0`); o campo é o primeiro segmento.
    const field = fields.find((name) => name === issue.path.split(".")[0]);
    const fromBody = issue.location === undefined || issue.location === "body";
    if (field && fromBody && !fieldErrors.some((item) => item.field === field)) {
      fieldErrors.push({ field, message: SERVER_FIELD_ERROR });
    } else if (!field || !fromBody) {
      unmapped = true;
    }
  }

  return {
    fieldErrors,
    formError: fieldErrors.length === 0 || unmapped ? getErrorMessage(error) : null,
  };
}
