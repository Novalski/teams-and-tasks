import {
  COLOR_HEX_REGEX,
  TEAM_LIMITS,
  type TeamBodyInput,
  type TeamDto,
} from "@teams-and-tasks/contracts";
import { z } from "zod";

/** Cores prontas do seletor (inclui as do seed). Hex em maiúsculas, como a API salva. */
export const TEAM_COLOR_PALETTE = [
  "#3366FF",
  "#00875F",
  "#22AA55",
  "#00ACC1",
  "#AA33CC",
  "#E53935",
  "#FF8800",
  "#F4B400",
  "#795548",
  "#607D8B",
] as const;

export const DEFAULT_TEAM_COLOR = TEAM_COLOR_PALETTE[0];

/**
 * Mesmas regras do `teamBodySchema` do contrato (limites e regex vêm de lá),
 * com mensagens em português e todos os campos como texto, como o formulário os guarda.
 */
export const teamFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(TEAM_LIMITS.NAME_MIN, `O tamanho mínimo do nome é ${TEAM_LIMITS.NAME_MIN} caracteres.`)
    .max(TEAM_LIMITS.NAME_MAX, `Use até ${TEAM_LIMITS.NAME_MAX} caracteres.`),
  description: z
    .string()
    .trim()
    .max(TEAM_LIMITS.DESCRIPTION_MAX, `Use até ${TEAM_LIMITS.DESCRIPTION_MAX} caracteres.`),
  colorHex: z.string().trim().regex(COLOR_HEX_REGEX, "Use uma cor no formato #RRGGBB."),
});

export type TeamFormValues = z.input<typeof teamFormSchema>;
export type TeamFormOutput = z.output<typeof teamFormSchema>;
export type TeamFormField = keyof TeamFormValues;
export const TEAM_FORM_FIELDS: readonly TeamFormField[] = ["name", "description", "colorHex"];

/** Valores iniciais: vazio na criação, os do time na edição. */
export function toTeamFormValues(team?: TeamDto): TeamFormValues {
  return {
    name: team?.name ?? "",
    description: team?.description ?? "",
    colorHex: team?.colorHex ?? DEFAULT_TEAM_COLOR,
  };
}

/** Corpo da API (tipado pelo contrato): descrição vazia vira `null`, hex em maiúsculas. */
export function toTeamBody(values: TeamFormOutput): TeamBodyInput {
  return {
    name: values.name,
    colorHex: values.colorHex.toUpperCase(),
    description: values.description || null,
  };
}
