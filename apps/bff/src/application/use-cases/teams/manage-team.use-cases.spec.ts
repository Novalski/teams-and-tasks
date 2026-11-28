import { beforeEach, describe, expect, it } from "vitest";
import { Task } from "../../../domain/entities/task.js";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTasksRepository } from "../../../infra/database/in-memory/in-memory-tasks-repository.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { TeamHasTasksError, TeamNameTakenError } from "../../errors/conflict-error.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";
import { DeleteTeamUseCase } from "./delete-team.use-case.js";
import { GetTeamUseCase } from "./get-team.use-case.js";
import { UpdateTeamUseCase } from "./update-team.use-case.js";

describe("Team management use cases", () => {
  let teamsRepository: InMemoryTeamsRepository;
  let tasksRepository: InMemoryTasksRepository;
  let team: Team;

  beforeEach(async () => {
    teamsRepository = new InMemoryTeamsRepository();
    tasksRepository = new InMemoryTasksRepository();
    team = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    await teamsRepository.create(team);
  });

  describe("GetTeamUseCase", () => {
    it("should return the team", async () => {
      await expect(new GetTeamUseCase(teamsRepository).execute(team.id)).resolves.toBe(team);
    });

    it("should throw when the team does not exist", async () => {
      await expect(new GetTeamUseCase(teamsRepository).execute("missing")).rejects.toBeInstanceOf(
        TeamNotFoundError,
      );
    });
  });

  describe("UpdateTeamUseCase", () => {
    it("should replace the team data and persist it", async () => {
      const sut = new UpdateTeamUseCase(teamsRepository);

      const updated = await sut.execute({
        teamId: team.id,
        name: "Web",
        colorHex: "#000000",
        description: "Web apps",
      });

      expect(updated).toMatchObject({ name: "Web", colorHex: "#000000", description: "Web apps" });
      expect(teamsRepository.items.get(team.id)).toBe(updated);
    });

    it("should reject a name used by another team, ignoring case", async () => {
      await teamsRepository.create(Team.create({ name: "Backend", colorHex: "#22AA55" }));
      const sut = new UpdateTeamUseCase(teamsRepository);

      await expect(
        sut.execute({ teamId: team.id, name: "backend", colorHex: "#3366FF" }),
      ).rejects.toBeInstanceOf(TeamNameTakenError);
      expect(team.name).toBe("Frontend");
    });

    it("should allow keeping or re-casing the team's own name", async () => {
      const sut = new UpdateTeamUseCase(teamsRepository);

      const updated = await sut.execute({ teamId: team.id, name: "FRONTEND", colorHex: "#3366FF" });

      expect(updated.name).toBe("FRONTEND");
    });

    it("should throw when the team does not exist", async () => {
      const sut = new UpdateTeamUseCase(teamsRepository);

      await expect(
        sut.execute({ teamId: "missing", name: "X", colorHex: "#000000" }),
      ).rejects.toBeInstanceOf(TeamNotFoundError);
    });
  });

  describe("DeleteTeamUseCase", () => {
    it("should delete a team without tasks", async () => {
      const sut = new DeleteTeamUseCase(teamsRepository, tasksRepository);

      await sut.execute(team.id);

      expect(teamsRepository.items.has(team.id)).toBe(false);
    });

    it("should block deleting a team that has linked tasks", async () => {
      await tasksRepository.create(
        Task.create({ title: "T", description: "D", teamIds: [team.id] }),
      );
      const sut = new DeleteTeamUseCase(teamsRepository, tasksRepository);

      await expect(sut.execute(team.id)).rejects.toBeInstanceOf(TeamHasTasksError);
      expect(teamsRepository.items.has(team.id)).toBe(true);
    });

    it("should throw when the team does not exist", async () => {
      const sut = new DeleteTeamUseCase(teamsRepository, tasksRepository);

      await expect(sut.execute("missing")).rejects.toBeInstanceOf(TeamNotFoundError);
    });
  });
});
