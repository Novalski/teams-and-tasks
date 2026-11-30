import { asc, count, eq, ilike, inArray, or, type SQL, sql } from "drizzle-orm";
import { TeamNameTakenError } from "../../../../application/errors/conflict-error.js";
import { Team } from "../../../../domain/entities/team.js";
import type { Page } from "../../../../domain/repositories/pagination.js";
import type {
  FindManyTeamsParams,
  TeamsRepository,
} from "../../../../domain/repositories/teams-repository.js";
import type { Database } from "../client.js";
import { TEAMS_NAME_UNIQUE_INDEX, teams } from "../schema.js";
import { alphabetical, containsPattern, isUniqueViolation } from "../sql-helpers.js";
import { isUuid } from "../uuid.js";

export class DrizzleTeamsRepository implements TeamsRepository {
  constructor(private readonly db: Database) {}

  async create(team: Team): Promise<void> {
    await translateNameConflict(team, () => this.db.insert(teams).values(toRow(team)));
  }

  async save(team: Team): Promise<void> {
    const { id, ...changes } = toRow(team);
    await translateNameConflict(team, () =>
      this.db.update(teams).set(changes).where(eq(teams.id, id)),
    );
  }

  async delete(id: string): Promise<void> {
    if (!isUuid(id)) return;
    await this.db.delete(teams).where(eq(teams.id, id));
  }

  async findById(id: string): Promise<Team | null> {
    if (!isUuid(id)) return null;
    const [row] = await this.db.select().from(teams).where(eq(teams.id, id));
    return row ? Team.restore(row) : null;
  }

  async findByIds(ids: string[]): Promise<Team[]> {
    const validIds = ids.filter(isUuid);
    if (validIds.length === 0) return [];
    const rows = await this.db.select().from(teams).where(inArray(teams.id, validIds));
    return rows.map((row) => Team.restore(row));
  }

  async findByName(name: string): Promise<Team | null> {
    // Mesma expressão do índice único, para que ele seja usado.
    const [row] = await this.db
      .select()
      .from(teams)
      .where(sql`lower(${teams.name}) = lower(${name})`)
      .limit(1);
    return row ? Team.restore(row) : null;
  }

  async findMany({ search, limit, offset }: FindManyTeamsParams): Promise<Page<Team>> {
    let where: SQL | undefined;
    if (search) {
      const pattern = containsPattern(search);
      where = or(ilike(teams.name, pattern), ilike(teams.description, pattern));
    }

    const [rows, [counted]] = await Promise.all([
      this.db
        .select()
        .from(teams)
        .where(where)
        .orderBy(asc(alphabetical(teams.name)), asc(teams.id))
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(teams).where(where),
    ]);

    return { items: rows.map((row) => Team.restore(row)), total: counted?.total ?? 0 };
  }

  async count(): Promise<number> {
    const [counted] = await this.db.select({ total: count() }).from(teams);
    return counted?.total ?? 0;
  }
}

/** Rede de segurança para a corrida entre a checagem do use case e a escrita. */
async function translateNameConflict(team: Team, write: () => Promise<unknown>): Promise<void> {
  try {
    await write();
  } catch (error) {
    if (isUniqueViolation(error, TEAMS_NAME_UNIQUE_INDEX)) throw new TeamNameTakenError(team.name);
    throw error;
  }
}

function toRow(team: Team): typeof teams.$inferInsert {
  return {
    id: team.id,
    name: team.name,
    colorHex: team.colorHex,
    description: team.description,
    createdAt: team.createdAt,
    updatedAt: team.updatedAt,
  };
}
