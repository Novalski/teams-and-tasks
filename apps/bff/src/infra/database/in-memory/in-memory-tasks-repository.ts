import type { Task } from "../../../domain/entities/task.js";
import type {
  TaskFilters,
  TasksRepository,
} from "../../../domain/repositories/tasks-repository.js";

export class InMemoryTasksRepository implements TasksRepository {
  readonly items = new Map<string, Task>();

  async create(task: Task): Promise<void> {
    this.items.set(task.id, task);
  }

  async save(task: Task): Promise<void> {
    this.items.set(task.id, task);
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }

  async findById(id: string): Promise<Task | null> {
    return this.items.get(id) ?? null;
  }

  async findMany({ teamId, status }: TaskFilters = {}): Promise<Task[]> {
    return [...this.items.values()].filter(
      (task) =>
        (teamId === undefined || task.belongsToTeam(teamId)) &&
        (status === undefined || task.status === status),
    );
  }

  async existsByTeamId(teamId: string): Promise<boolean> {
    return [...this.items.values()].some((task) => task.belongsToTeam(teamId));
  }
}
