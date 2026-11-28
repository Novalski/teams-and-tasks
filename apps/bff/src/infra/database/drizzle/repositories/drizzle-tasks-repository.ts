import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { Task } from "../../../../domain/entities/task.js";
import type {
  TaskFilters,
  TasksRepository,
} from "../../../../domain/repositories/tasks-repository.js";
import type { Database } from "../client.js";
import { tasks, taskTeams } from "../schema.js";
import { isUuid } from "../uuid.js";

type TaskRow = typeof tasks.$inferSelect;

export class DrizzleTasksRepository implements TasksRepository {
  constructor(private readonly db: Database) {}

  async create(task: Task): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.insert(tasks).values(toRow(task));

      if (task.teamIds.length > 0) {
        await tx.insert(taskTeams).values(toLinks(task));
      }
    });
  }

  async save(task: Task): Promise<void> {
    const { id, ...changes } = toRow(task);
    await this.db.transaction(async (tx) => {
      await tx.update(tasks).set(changes).where(eq(tasks.id, id));
      await tx.delete(taskTeams).where(eq(taskTeams.taskId, id));

      if (task.teamIds.length > 0) {
        await tx.insert(taskTeams).values(toLinks(task));
      }
    });
  }

  async delete(id: string): Promise<void> {
    if (!isUuid(id)) return;
    await this.db.delete(tasks).where(eq(tasks.id, id));
  }

  async findById(id: string): Promise<Task | null> {
    if (!isUuid(id)) return null;
    const [row] = await this.db.select().from(tasks).where(eq(tasks.id, id));
    if (!row) return null;

    const [task] = await this.hydrate([row]);
    return task ?? null;
  }

  async findMany({ teamId, status }: TaskFilters = {}): Promise<Task[]> {
    // Nenhuma tarefa pertence a um time com id inválido.
    if (teamId !== undefined && !isUuid(teamId)) return [];

    const conditions: SQL[] = [];

    if (status) conditions.push(eq(tasks.status, status));

    if (teamId) {
      const taskIdsOfTeam = this.db
        .select({ id: taskTeams.taskId })
        .from(taskTeams)
        .where(eq(taskTeams.teamId, teamId));

      conditions.push(inArray(tasks.id, taskIdsOfTeam));
    }

    const rows = await this.db
      .select()
      .from(tasks)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(tasks.createdAt));

    return this.hydrate(rows);
  }

  async existsByTeamId(teamId: string): Promise<boolean> {
    if (!isUuid(teamId)) return false;
    const [link] = await this.db
      .select({ taskId: taskTeams.taskId })
      .from(taskTeams)
      .where(eq(taskTeams.teamId, teamId))
      .limit(1);

    return !!link;
  }

  private async hydrate(rows: TaskRow[]): Promise<Task[]> {
    if (rows.length === 0) return [];

    const links = await this.db
      .select()
      .from(taskTeams)
      .where(
        inArray(
          taskTeams.taskId,
          rows.map((row) => row.id),
        ),
      );

    const teamIdsByTask = new Map<string, string[]>();

    for (const { taskId, teamId } of links) {
      teamIdsByTask.set(taskId, [...(teamIdsByTask.get(taskId) ?? []), teamId]);
    }

    return rows.map((row) => Task.restore({ ...row, teamIds: teamIdsByTask.get(row.id) ?? [] }));
  }
}

function toRow(task: Task): typeof tasks.$inferInsert {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    dueDate: task.dueDate,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

function toLinks(task: Task): (typeof taskTeams.$inferInsert)[] {
  return task.teamIds.map((teamId) => ({
    taskId: task.id,
    teamId,
  }));
}
