import { randomUUID } from "node:crypto";
import { normalizeOptionalText } from "./normalize.js";

export interface TeamProps {
  id: string;
  name: string;
  colorHex: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTeamProps {
  name: string;
  colorHex: string;
  description?: string | null;
}

/** Edição completa (PUT): campos opcionais omitidos são limpos. */
export type UpdateTeamProps = CreateTeamProps;

export class Team {
  private constructor(private readonly props: TeamProps) {}

  static create(input: CreateTeamProps): Team {
    const now = new Date();
    // Campos listados explicitamente: nada além do esperado vem do input,
    // mesmo que o objeto recebido tenha propriedades extras em tempo de execução.
    return new Team({
      id: randomUUID(),
      name: input.name,
      colorHex: normalizeColorHex(input.colorHex),
      description: normalizeOptionalText(input.description),
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Recria a entidade a partir de dados já persistidos. */
  static restore(props: TeamProps): Team {
    return new Team({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get colorHex(): string {
    return this.props.colorHex;
  }

  get description(): string | null {
    return this.props.description;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update(input: UpdateTeamProps): void {
    this.props.name = input.name;
    this.props.colorHex = normalizeColorHex(input.colorHex);
    this.props.description = normalizeOptionalText(input.description);
    this.touch();
  }

  private touch(): void {
    this.props.updatedAt = new Date();
  }
}

/** Guarda sempre em maiúsculas para "#3366ff" e "#3366FF" não virarem valores diferentes. */
function normalizeColorHex(colorHex: string): string {
  return colorHex.toUpperCase();
}
