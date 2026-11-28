import { randomUUID } from "node:crypto";

export interface TeamProps {
  id: string;
  name: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateTeamProps = Pick<TeamProps, "name" | "color">;

export type UpdateTeamProps = Partial<CreateTeamProps>;

export class Team {
  private constructor(private readonly props: TeamProps) {}

  static create(input: CreateTeamProps): Team {
    const now = new Date();
    // Campos listados explicitamente: nada além de name/color vem do input,
    // mesmo que o objeto recebido tenha propriedades extras em tempo de execução.
    return new Team({
      id: randomUUID(),
      name: input.name,
      color: input.color,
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

  get color(): string {
    return this.props.color;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update({ name, color }: UpdateTeamProps): void {
    if (name !== undefined) this.props.name = name;
    if (color !== undefined) this.props.color = color;
    this.touch();
  }

  private touch(): void {
    this.props.updatedAt = new Date();
  }
}
