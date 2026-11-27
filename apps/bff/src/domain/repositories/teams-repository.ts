import type { Team } from "../entities/team.js";

export interface TeamsRepository {
  create(team: Team): Promise<void>;
  save(team: Team): Promise<void>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Team | null>;
  findByIds(ids: string[]): Promise<Team[]>;
  findAll(): Promise<Team[]>;
}
