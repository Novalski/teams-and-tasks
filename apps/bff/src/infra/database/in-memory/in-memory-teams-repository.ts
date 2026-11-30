import { TeamNameTakenError } from "../../../application/errors/conflict-error.js";
import type { Team } from "../../../domain/entities/team.js";
import type { Page } from "../../../domain/repositories/pagination.js";
import type {
  FindManyTeamsParams,
  TeamsRepository,
} from "../../../domain/repositories/teams-repository.js";
import { compareAlphabetical, compareText, matchesSearch } from "./compare.js";

export class InMemoryTeamsRepository implements TeamsRepository {
  readonly items = new Map<string, Team>();

  async create(team: Team): Promise<void> {
    this.ensureNameIsFree(team);
    this.items.set(team.id, team);
  }

  async save(team: Team): Promise<void> {
    this.ensureNameIsFree(team);
    this.items.set(team.id, team);
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }

  async findById(id: string): Promise<Team | null> {
    return this.items.get(id) ?? null;
  }

  async findByIds(ids: string[]): Promise<Team[]> {
    return ids.flatMap((id) => this.items.get(id) ?? []);
  }

  async findByName(name: string): Promise<Team | null> {
    const wanted = name.toLowerCase();
    return [...this.items.values()].find((team) => team.name.toLowerCase() === wanted) ?? null;
  }

  async findMany({ search, limit, offset }: FindManyTeamsParams): Promise<Page<Team>> {
    const matching = [...this.items.values()]
      .filter((team) => !search || matchesSearch(search, team.name, team.description))
      .sort((a, b) => compareAlphabetical(a.name, b.name) || compareText(a.id, b.id));

    return { items: matching.slice(offset, offset + limit), total: matching.length };
  }

  /** Imita o índice único `lower(name)` do banco. */
  private ensureNameIsFree(team: Team): void {
    const wanted = team.name.toLowerCase();
    const taken = [...this.items.values()].some(
      (other) => other.id !== team.id && other.name.toLowerCase() === wanted,
    );
    if (taken) throw new TeamNameTakenError(team.name);
  }

  async count(): Promise<number> {
    return this.items.size;
  }
}
