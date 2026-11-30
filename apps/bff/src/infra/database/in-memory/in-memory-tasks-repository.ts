import { TASK_STATUSES, type Task } from "../../../domain/entities/task.js";
import type { Page } from "../../../domain/repositories/pagination.js";
import type {
  FindManyTasksParams,
  TaskCounts,
  TaskSort,
  TaskSortField,
  TasksRepository,
} from "../../../domain/repositories/tasks-repository.js";
import { compareAlphabetical, compareText, matchesSearch } from "./compare.js";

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

  async findMany({
    teamId,
    statuses,
    dueBefore,
    search,
    sort,
    limit,
    offset,
  }: FindManyTasksParams): Promise<Page<Task>> {
    const matching = [...this.items.values()]
      .filter(
        (task) =>
          (teamId === undefined || task.belongsToTeam(teamId)) &&
          (!statuses?.length || statuses.includes(task.status)) &&
          // Datas YYYY-MM-DD comparam corretamente como texto.
          (!dueBefore || (task.dueDate !== null && task.dueDate < dueBefore)) &&
          (!search || matchesSearch(search, task.title, task.description)),
      )
      .sort(compareTasks(sort));

    return { items: matching.slice(offset, offset + limit), total: matching.length };
  }

  async existsByTeamId(teamId: string): Promise<boolean> {
    return [...this.items.values()].some((task) => task.belongsToTeam(teamId));
  }

  async countSummary(today: string): Promise<TaskCounts> {
    const all = [...this.items.values()];
    const withStatus = (status: Task["status"]) => all.filter((task) => task.status === status);
    return {
      total: all.length,
      inProgress: withStatus("in-progress").length,
      cancelled: withStatus("cancelled").length,
      overdue: all.filter(
        (task) =>
          (task.status === "pending" || task.status === "in-progress") &&
          task.dueDate !== null &&
          task.dueDate < today,
      ).length,
    };
  }
}

/** Mesmas regras do `ORDER BY` do repositório Drizzle (ver `FindManyTasksParams`). */
function compareTasks({ field, direction }: TaskSort): (a: Task, b: Task) => number {
  const sign = direction === "asc" ? 1 : -1;

  return (a, b) => {
    if (field === "dueDate" && (a.dueDate === null) !== (b.dueDate === null)) {
      return a.dueDate === null ? 1 : -1;
    }

    return (
      sign * compareField(field, a, b) ||
      b.createdAt.getTime() - a.createdAt.getTime() ||
      compareText(a.id, b.id)
    );
  };
}

function compareField(field: TaskSortField, a: Task, b: Task): number {
  switch (field) {
    case "createdAt":
      return a.createdAt.getTime() - b.createdAt.getTime();
    case "dueDate":
      return compareText(a.dueDate ?? "", b.dueDate ?? "");
    case "title":
      return compareAlphabetical(a.title, b.title);
    case "status":
      return TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status);
  }
}
