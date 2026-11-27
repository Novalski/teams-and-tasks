export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class TeamNotFoundError extends NotFoundError {
  constructor(readonly teamIds: string[]) {
    super(`Team(s) not found: ${teamIds.join(", ")}`);
  }
}

export class TaskNotFoundError extends NotFoundError {
  constructor(readonly taskId: string) {
    super(`Task not found: ${taskId}`);
  }
}
