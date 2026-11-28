import { randomUUID } from "node:crypto";
import { normalizeOptionalText } from "./normalize.js";

export const TASK_STATUSES = ["pending", "in-progress", "completed", "cancelled"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface TaskProps {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  /** Data sem horário, no formato ISO `YYYY-MM-DD`. */
  dueDate: string | null;
  teamIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskProps {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  dueDate?: string | null;
  teamIds?: string[];
}

/**
 * Edição completa (PUT): `description`, `dueDate` e `teamIds` omitidos são limpos.
 * `status` omitido mantém o valor atual, pois tem rota própria.
 */
export type UpdateTaskProps = CreateTaskProps;

export class Task {
  private constructor(private readonly props: TaskProps) {}

  static create(input: CreateTaskProps): Task {
    const now = new Date();
    return new Task({
      id: randomUUID(),
      title: input.title,
      description: normalizeOptionalText(input.description),
      status: input.status ?? "pending",
      dueDate: input.dueDate ?? null,
      teamIds: unique(input.teamIds ?? []),
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Recria a entidade a partir de dados já persistidos. */
  static restore(props: TaskProps): Task {
    return new Task({ ...props, teamIds: [...props.teamIds] });
  }

  get id(): string {
    return this.props.id;
  }

  get title(): string {
    return this.props.title;
  }

  get description(): string | null {
    return this.props.description;
  }

  get status(): TaskStatus {
    return this.props.status;
  }

  get dueDate(): string | null {
    return this.props.dueDate;
  }

  get teamIds(): readonly string[] {
    return [...this.props.teamIds];
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update(input: UpdateTaskProps): void {
    this.props.title = input.title;
    this.props.description = normalizeOptionalText(input.description);
    this.props.dueDate = input.dueDate ?? null;
    this.props.teamIds = unique(input.teamIds ?? []);
    if (input.status !== undefined) this.props.status = input.status;
    this.touch();
  }

  belongsToTeam(teamId: string): boolean {
    return this.props.teamIds.includes(teamId);
  }

  changeStatus(status: TaskStatus): void {
    this.props.status = status;
    this.touch();
  }

  assignTeams(teamIds: string[]): void {
    this.props.teamIds = unique(teamIds);
    this.touch();
  }

  private touch(): void {
    this.props.updatedAt = new Date();
  }
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
