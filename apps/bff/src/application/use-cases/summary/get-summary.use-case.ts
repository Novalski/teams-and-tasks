import type { TasksRepository } from "../../../domain/repositories/tasks-repository.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";

export interface Summary {
  teams: number;
  tasks: number;
  inProgress: number;
  cancelled: number;
  overdue: number;
}

/** Números da Home. `today` (`YYYY-MM-DD`) vem do app: define o que está atrasado. */
export class GetSummaryUseCase {
  constructor(
    private readonly teamsRepository: TeamsRepository,
    private readonly tasksRepository: TasksRepository,
  ) {}

  async execute(today: string): Promise<Summary> {
    const [teams, { total, inProgress, cancelled, overdue }] = await Promise.all([
      this.teamsRepository.count(),
      this.tasksRepository.countSummary(today),
    ]);
    return { teams, tasks: total, inProgress, cancelled, overdue };
  }
}
