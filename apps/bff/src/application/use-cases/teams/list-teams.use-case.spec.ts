import { beforeEach, describe, expect, it } from "vitest";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { ListTeamsUseCase } from "./list-teams.use-case.js";

const names = (page: { items: Team[] }) => page.items.map((team) => team.name);

describe("ListTeamsUseCase", () => {
  let teamsRepository: InMemoryTeamsRepository;
  let sut: ListTeamsUseCase;

  beforeEach(async () => {
    teamsRepository = new InMemoryTeamsRepository();
    sut = new ListTeamsUseCase(teamsRepository);
    for (const team of [
      Team.create({ name: "mobile", colorHex: "#111111", description: "iOS and Android" }),
      Team.create({ name: "Backend", colorHex: "#222222", description: "APIs" }),
      Team.create({ name: "Frontend", colorHex: "#333333", description: "Web UI" }),
    ]) {
      await teamsRepository.create(team);
    }
  });

  it("should sort teams by name ignoring case", async () => {
    const page = await sut.execute();

    expect(names(page)).toEqual(["Backend", "Frontend", "mobile"]);
    expect(page.total).toBe(3);
  });

  it("should sort accented names alphabetically (pt-BR)", async () => {
    await teamsRepository.create(Team.create({ name: "Ágil", colorHex: "#444444" }));

    expect(names(await sut.execute())).toEqual(["Ágil", "Backend", "Frontend", "mobile"]);
  });

  it("should search by name or description, ignoring case", async () => {
    expect(names(await sut.execute({ search: "END" }))).toEqual(["Backend", "Frontend"]);
    expect(names(await sut.execute({ search: "android" }))).toEqual(["mobile"]);
  });

  it("should paginate and report the total", async () => {
    const page = await sut.execute({ limit: 1, offset: 1 });

    expect(names(page)).toEqual(["Frontend"]);
    expect(page.total).toBe(3);
  });

  it("should report the total of the search, not of every team", async () => {
    await expect(sut.execute({ search: "zzz" })).resolves.toEqual({ items: [], total: 0 });
  });
});
