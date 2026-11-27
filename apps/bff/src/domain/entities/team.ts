import { randomUUID } from "node:crypto";

export interface TeamProps {
  id: string;
  name: string;
  color: string;
}

export type CreateTeamProps = Omit<TeamProps, "id">;

export type UpdateTeamProps = Partial<CreateTeamProps>;

export class Team {
  private constructor(private readonly props: TeamProps) {}

  static create(input: CreateTeamProps): Team {
    return new Team({ id: randomUUID(), ...input });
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

  update({ name, color }: UpdateTeamProps): void {
    if (name !== undefined) this.props.name = name;
    if (color !== undefined) this.props.color = color;
  }
}
