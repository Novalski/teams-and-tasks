import { and, asc, count, desc, eq, ilike, inArray, lt, or, type SQL, sql } from "drizzle-orm";
import { Task } from "../../../../domain/entities/task.js";
import type { Page } from "../../../../domain/repositories/pagination.js";
import type {
  FindManyTasksParams,
  TaskCounts,
  TaskSort,
  TasksRepository,
} from "../../../../domain/repositories/tasks-repository.js";
import type { Database } from "../client.js";
import { tasks, taskTeams } from "../schema.js";
import { alphabetical, containsPattern } from "../sql-helpers.js";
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

  async findMany({
    teamId,
    statuses,
    dueBefore,
    search,
    sort,
    limit,
    offset,
  }: FindManyTasksParams): Promise<Page<Task>> {
    // Nenhuma tarefa pertence a um time com id inválido.
    if (teamId !== undefined && !isUuid(teamId)) return { items: [], total: 0 };

    const conditions: SQL[] = [];

    if (statuses?.length) conditions.push(inArray(tasks.status, [...statuses]));

    // `lt` com NULL não é verdadeiro: tarefas sem prazo ficam de fora.
    if (dueBefore) conditions.push(lt(tasks.dueDate, dueBefore));

    if (teamId) {
      const taskIdsOfTeam = this.db
        .select({ id: taskTeams.taskId })
        .from(taskTeams)
        .where(eq(taskTeams.teamId, teamId));

      conditions.push(inArray(tasks.id, taskIdsOfTeam));
    }

    if (search) {
      const pattern = containsPattern(search);
      const matches = or(ilike(tasks.title, pattern), ilike(tasks.description, pattern));
      if (matches) conditions.push(matches);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, [counted]] = await Promise.all([
      this.db
        .select()
        .from(tasks)
        .where(where)
        .orderBy(...orderBy(sort))
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(tasks).where(where),
    ]);

    return { items: await this.hydrate(rows), total: counted?.total ?? 0 };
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

  /** Uma consulta: `count(*) filter (where ...)` para cada número. */
  async countSummary(today: string): Promise<TaskCounts> {
    const [counts] = await this.db
      .select({
        total: count(),
        inProgress: count(sql`case when ${tasks.status} = 'in-progress' then 1 end`),
        cancelled: count(sql`case when ${tasks.status} = 'cancelled' then 1 end`),
        // `<` com NULL não é verdadeiro: tarefas sem prazo não contam.
        overdue: count(
          sql`case when ${inArray(tasks.status, ["pending", "in-progress"])} and ${lt(tasks.dueDate, today)} then 1 end`,
        ),
      })
      .from(tasks);

    return counts ?? { total: 0, inProgress: 0, cancelled: 0, overdue: 0 };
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

/**
 * Ordenação descrita em `FindManyTasksParams`. O enum `task_status` do Postgres
 * já ordena na sequência em que foi declarado (`TASK_STATUSES`).
 */
function orderBy({ field, direction }: TaskSort): SQL[] {
  const dir = direction === "asc" ? asc : desc;

  const primary: Record<TaskSort["field"], SQL> = {
    createdAt: dir(tasks.createdAt),
    title: dir(alphabetical(tasks.title)),
    status: dir(tasks.status),
    dueDate: sql`${tasks.dueDate} ${sql.raw(direction)} nulls last`,
  };

  return [primary[field], desc(tasks.createdAt), asc(tasks.id)];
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
