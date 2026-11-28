import { asc, eq, inArray } from "drizzle-orm";
import { Team } from "../../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../../domain/repositories/teams-repository.js";
import type { Database } from "../client.js";
import { teams } from "../schema.js";
import { isUuid } from "../uuid.js";

export class DrizzleTeamsRepository implements TeamsRepository {
  constructor(private readonly db: Database) {}

  async create(team: Team): Promise<void> {
    await this.db.insert(teams).values(toRow(team));
  }

  async save(team: Team): Promise<void> {
    const { id, ...changes } = toRow(team);
    await this.db.update(teams).set(changes).where(eq(teams.id, id));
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

  async findAll(): Promise<Team[]> {
    const rows = await this.db.select().from(teams).orderBy(asc(teams.createdAt));
    return rows.map((row) => Team.restore(row));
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
