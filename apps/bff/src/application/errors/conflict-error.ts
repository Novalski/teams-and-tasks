export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class TeamHasTasksError extends ConflictError {
  constructor(readonly teamId: string) {
    super(`Team ${teamId} cannot be deleted because it has linked tasks`);
  }
}
