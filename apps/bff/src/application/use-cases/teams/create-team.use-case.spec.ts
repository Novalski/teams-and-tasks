import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { TeamNameTakenError } from "../../errors/conflict-error.js";
import { CreateTeamUseCase } from "./create-team.use-case.js";

describe("CreateTeamUseCase", () => {
  let teamsRepository: InMemoryTeamsRepository;
  let sut: CreateTeamUseCase;

  beforeEach(() => {
    teamsRepository = new InMemoryTeamsRepository();
    sut = new CreateTeamUseCase(teamsRepository);
  });

  it("should create and persist a team", async () => {
    const team = await sut.execute({ name: "Frontend", colorHex: "#3366FF" });

    expect(team).toMatchObject({ name: "Frontend", colorHex: "#3366FF" });
    expect(teamsRepository.items.get(team.id)).toBe(team);
  });

  it("should reject a name already in use, ignoring case", async () => {
    await sut.execute({ name: "Frontend", colorHex: "#3366FF" });

    await expect(sut.execute({ name: "FRONTEND", colorHex: "#000000" })).rejects.toBeInstanceOf(
      TeamNameTakenError,
    );
    expect(teamsRepository.items.size).toBe(1);
  });
});
