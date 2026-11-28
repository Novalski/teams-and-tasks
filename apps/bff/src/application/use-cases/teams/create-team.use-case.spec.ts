import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { CreateTeamUseCase } from "./create-team.use-case.js";
import { ListTeamsUseCase } from "./list-teams.use-case.js";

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

  it("should list created teams", async () => {
    await sut.execute({ name: "Frontend", colorHex: "#3366FF" });
    await sut.execute({ name: "Backend", colorHex: "#22AA55" });

    const teams = await new ListTeamsUseCase(teamsRepository).execute();

    expect(teams.map((team) => team.name)).toEqual(["Frontend", "Backend"]);
  });
});
