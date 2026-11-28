import { randomUUID } from "node:crypto";

export const TASK_STATUSES = ["pending", "in-progress", "completed", "cancelled"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface TaskProps {
  id: string;
  title: string;
  description: string;
  teamIds: string[];
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskProps {
  title: string;
  description: string;
  teamIds?: string[];
  status?: TaskStatus;
}

export type UpdateTaskDetailsProps = Partial<Pick<TaskProps, "title" | "description">>;

export class Task {
  private constructor(private readonly props: TaskProps) {}

  static create(input: CreateTaskProps): Task {
    const now = new Date();
    return new Task({
      id: randomUUID(),
      title: input.title,
      description: input.description,
      teamIds: unique(input.teamIds ?? []),
      status: input.status ?? "pending",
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

  get description(): string {
    return this.props.description;
  }

  get teamIds(): readonly string[] {
    return [...this.props.teamIds];
  }

  get status(): TaskStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  updateDetails({ title, description }: UpdateTaskDetailsProps): void {
    if (title !== undefined) this.props.title = title;
    if (description !== undefined) this.props.description = description;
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
