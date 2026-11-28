import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { TEST_DATABASE_URL, truncateAll } from "../../../../../test/database.js";
import { Team } from "../../../../domain/entities/team.js";
import { createDatabase } from "../client.js";
import { DrizzleTeamsRepository } from "./drizzle-teams-repository.js";

const database = createDatabase({ url: TEST_DATABASE_URL, maxConnections: 2 });
const sut = new DrizzleTeamsRepository(database.db);

function snapshot(team: Team | null) {
  if (!team) return null;
  const { id, name, colorHex, description, createdAt, updatedAt } = team;
  return { id, name, colorHex, description, createdAt, updatedAt };
}

describe("DrizzleTeamsRepository", () => {
  beforeEach(async () => {
    await truncateAll(database.db);
  });

  afterAll(() => database.close());

  describe("create / findById", () => {
    it("should persist and restore every field", async () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });

      await sut.create(team);
      const found = await sut.findById(team.id);

      expect(found).toBeInstanceOf(Team);
      expect(snapshot(found)).toEqual(snapshot(team));
    });

    it("should return null when the team does not exist", async () => {
      await expect(sut.findById(randomUUID())).resolves.toBeNull();
    });

    it("should reject a duplicated id", async () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      await sut.create(team);

      await expect(sut.create(team)).rejects.toThrow();
    });
  });

  describe("save", () => {
    it("should update name, color and updatedAt, keeping createdAt", async () => {
      const createdAt = new Date("2026-01-01T10:00:00.000Z");
      const team = Team.restore({
        id: randomUUID(),
        name: "Frontend",
        colorHex: "#3366FF",
        description: null,
        createdAt,
        updatedAt: createdAt,
      });
      await sut.create(team);

      team.update({ name: "Web", colorHex: "#000000" });
      await sut.save(team);
      const found = await sut.findById(team.id);

      expect(found).toMatchObject({ name: "Web", colorHex: "#000000", createdAt });
      expect(found?.updatedAt.getTime()).toBeGreaterThan(createdAt.getTime());
    });

    it("should not affect other teams", async () => {
      const frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      const backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
      await sut.create(frontend);
      await sut.create(backend);

      frontend.update({ name: "Web", colorHex: frontend.colorHex });
      await sut.save(frontend);

      expect((await sut.findById(backend.id))?.name).toBe("Backend");
    });
  });

  describe("delete", () => {
    it("should remove only the given team", async () => {
      const frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      const backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
      await sut.create(frontend);
      await sut.create(backend);

      await sut.delete(frontend.id);

      await expect(sut.findById(frontend.id)).resolves.toBeNull();
      await expect(sut.findById(backend.id)).resolves.not.toBeNull();
    });

    it("should not fail when the team does not exist", async () => {
      await expect(sut.delete(randomUUID())).resolves.toBeUndefined();
    });
  });

  describe("findByIds", () => {
    it("should return only the existing teams", async () => {
      const frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      const backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
      await sut.create(frontend);
      await sut.create(backend);

      const found = await sut.findByIds([frontend.id, randomUUID()]);

      expect(found.map((team) => team.id)).toEqual([frontend.id]);
    });

    it("should return an empty list for an empty input", async () => {
      await sut.create(Team.create({ name: "Frontend", colorHex: "#3366FF" }));

      await expect(sut.findByIds([])).resolves.toEqual([]);
    });
  });

  describe("findAll", () => {
    it("should return an empty list when there are no teams", async () => {
      await expect(sut.findAll()).resolves.toEqual([]);
    });

    it("should order teams by creation date", async () => {
      const newer = Team.restore({
        id: randomUUID(),
        name: "Newer",
        colorHex: "#111111",
        description: null,
        createdAt: new Date("2026-02-01T00:00:00.000Z"),
        updatedAt: new Date("2026-02-01T00:00:00.000Z"),
      });
      const older = Team.restore({
        id: randomUUID(),
        name: "Older",
        colorHex: "#222222",
        description: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      });
      await sut.create(newer);
      await sut.create(older);

      const teams = await sut.findAll();

      expect(teams.map((team) => team.name)).toEqual(["Older", "Newer"]);
    });
  });

  describe("invalid ids (same behavior as InMemory)", () => {
    it("should treat a non-uuid id as not found", async () => {
      await expect(sut.findById("missing")).resolves.toBeNull();
      await expect(sut.delete("missing")).resolves.toBeUndefined();
    });

    it("should ignore non-uuid ids in findByIds", async () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      await sut.create(team);

      const found = await sut.findByIds([team.id, "missing"]);

      expect(found.map((t) => t.id)).toEqual([team.id]);
      await expect(sut.findByIds(["missing"])).resolves.toEqual([]);
    });
  });

  describe("description and colorHex", () => {
    it("should persist the description and the upper-cased color", async () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366ff", description: "UI" });
      await sut.create(team);

      const found = await sut.findById(team.id);

      expect(found).toMatchObject({ colorHex: "#3366FF", description: "UI" });
    });

    it("should persist a null description", async () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      await sut.create(team);

      expect((await sut.findById(team.id))?.description).toBeNull();
    });

    it("should clear the description on a full update", async () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF", description: "UI" });
      await sut.create(team);

      team.update({ name: "Frontend", colorHex: "#3366FF" });
      await sut.save(team);

      expect((await sut.findById(team.id))?.description).toBeNull();
    });
  });

  describe("unique name (database level)", () => {
    it("should reject a team name that differs only in letter case", async () => {
      await sut.create(Team.create({ name: "Frontend", colorHex: "#3366FF" }));

      await expect(
        sut.create(Team.create({ name: "FRONTEND", colorHex: "#000000" })),
      ).rejects.toThrow();
    });
  });
});
