import { describe, expect, it, vi } from "vitest";
import { Task } from "../../../domain/entities/task.js";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { ResolveTaskTeamsUseCase } from "./resolve-task-teams.use-case.js";

describe("ResolveTaskTeamsUseCase", () => {
  it("should load the teams of every task with a single query", async () => {
    const teamsRepository = new InMemoryTeamsRepository();
    const frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    const backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
    await teamsRepository.create(frontend);
    await teamsRepository.create(backend);
    const findByIds = vi.spyOn(teamsRepository, "findByIds");
    const sut = new ResolveTaskTeamsUseCase(teamsRepository);

    const teams = await sut.execute([
      Task.create({ title: "A", teamIds: [frontend.id, backend.id] }),
      Task.create({ title: "B", teamIds: [frontend.id] }),
    ]);

    expect([...teams.keys()].sort()).toEqual([frontend.id, backend.id].sort());
    expect(findByIds).toHaveBeenCalledOnce();
    expect(findByIds).toHaveBeenCalledWith([frontend.id, backend.id]);
  });

  it("should not query when no task has teams", async () => {
    const teamsRepository = new InMemoryTeamsRepository();
    const findByIds = vi.spyOn(teamsRepository, "findByIds");

    const teams = await new ResolveTaskTeamsUseCase(teamsRepository).execute([
      Task.create({ title: "A" }),
    ]);

    expect(teams.size).toBe(0);
    expect(findByIds).not.toHaveBeenCalled();
  });
});
