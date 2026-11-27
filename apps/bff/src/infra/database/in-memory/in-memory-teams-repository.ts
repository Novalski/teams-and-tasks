import type { Team } from "../../../domain/entities/team.js";
import type { TeamsRepository } from "../../../domain/repositories/teams-repository.js";

export class InMemoryTeamsRepository implements TeamsRepository {
  readonly items = new Map<string, Team>();

  async create(team: Team): Promise<void> {
    this.items.set(team.id, team);
  }

  async save(team: Team): Promise<void> {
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

  async findAll(): Promise<Team[]> {
    return [...this.items.values()];
  }
}
