import { describe, expect, it } from "vitest";
import { TeamNameTakenError } from "../../../application/errors/conflict-error.js";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTeamsRepository } from "./in-memory-teams-repository.js";

/** Garante o mesmo comportamento do índice único do Postgres (Liskov). */
describe("InMemoryTeamsRepository unique name", () => {
  it("should reject creating or saving a team with a name already in use", async () => {
    const sut = new InMemoryTeamsRepository();
    const frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    const backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
    await sut.create(frontend);
    await sut.create(backend);

    await expect(
      sut.create(Team.create({ name: "frontend", colorHex: "#000000" })),
    ).rejects.toBeInstanceOf(TeamNameTakenError);

    backend.update({ name: "FRONTEND", colorHex: "#22AA55" });
    await expect(sut.save(backend)).rejects.toBeInstanceOf(TeamNameTakenError);
  });

  it("should find a team by name ignoring case", async () => {
    const sut = new InMemoryTeamsRepository();
    const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    await sut.create(team);

    await expect(sut.findByName("FRONTEND")).resolves.toBe(team);
    await expect(sut.findByName("Front")).resolves.toBeNull();
  });
});
