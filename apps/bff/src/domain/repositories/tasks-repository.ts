import type { Task, TaskStatus } from "../entities/task.js";

export interface TaskFilters {
  teamId?: string;
  status?: TaskStatus;
}

export interface TasksRepository {
  create(task: Task): Promise<void>;
  save(task: Task): Promise<void>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Task | null>;
  findMany(filters?: TaskFilters): Promise<Task[]>;
  existsByTeamId(teamId: string): Promise<boolean>;
}
