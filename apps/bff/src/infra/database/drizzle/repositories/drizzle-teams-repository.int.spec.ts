import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { TEST_DATABASE_URL, truncateAll } from "../../../../../test/database.js";
import { TeamNameTakenError } from "../../../../application/errors/conflict-error.js";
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

  describe("findMany", () => {
    beforeEach(async () => {
      await sut.create(
        Team.create({ name: "mobile", colorHex: "#111111", description: "Android" }),
      );
      await sut.create(Team.create({ name: "Backend", colorHex: "#222222", description: "APIs" }));
      await sut.create(Team.create({ name: "Frontend", colorHex: "#333333", description: "Web" }));
    });

    const names = async (params: { search?: string; limit?: number; offset?: number } = {}) =>
      (await sut.findMany({ limit: 20, offset: 0, ...params })).items.map((team) => team.name);

    it("should sort teams by name ignoring case", async () => {
      expect(await names()).toEqual(["Backend", "Frontend", "mobile"]);
    });

    it("should sort accented names alphabetically (pt-BR)", async () => {
      await sut.create(Team.create({ name: "Ágil", colorHex: "#444444" }));

      expect(await names()).toEqual(["Ágil", "Backend", "Frontend", "mobile"]);
    });

    it("should search by name or description, ignoring case", async () => {
      expect(await names({ search: "END" })).toEqual(["Backend", "Frontend"]);
      expect(await names({ search: "android" })).toEqual(["mobile"]);
      expect(await names({ search: "%" })).toEqual([]);
    });

    it("should paginate and report the total", async () => {
      const page = await sut.findMany({ limit: 1, offset: 1 });

      expect(page.items.map((team) => team.name)).toEqual(["Frontend"]);
      expect(page.total).toBe(3);
      await expect(sut.findMany({ limit: 20, offset: 0, search: "zzz" })).resolves.toEqual({
        items: [],
        total: 0,
      });
    });
  });

  describe("findByName", () => {
    it("should find a team by exact name, ignoring case", async () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      await sut.create(team);

      expect((await sut.findByName("FRONTEND"))?.id).toBe(team.id);
      await expect(sut.findByName("Front")).resolves.toBeNull();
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
    it("should translate the unique violation on create into TeamNameTakenError", async () => {
      await sut.create(Team.create({ name: "Frontend", colorHex: "#3366FF" }));

      await expect(
        sut.create(Team.create({ name: "FRONTEND", colorHex: "#000000" })),
      ).rejects.toBeInstanceOf(TeamNameTakenError);
    });

    it("should translate the unique violation on save into TeamNameTakenError", async () => {
      await sut.create(Team.create({ name: "Frontend", colorHex: "#3366FF" }));
      const backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
      await sut.create(backend);

      backend.update({ name: "frontend", colorHex: "#22AA55" });

      await expect(sut.save(backend)).rejects.toBeInstanceOf(TeamNameTakenError);
      expect((await sut.findById(backend.id))?.name).toBe("Backend");
    });
  });

  describe("count", () => {
    it("should count every team", async () => {
      expect(await sut.count()).toBe(0);
      await sut.create(Team.create({ name: "Frontend", colorHex: "#3366FF" }));
      await sut.create(Team.create({ name: "Backend", colorHex: "#22AA55" }));

      expect(await sut.count()).toBe(2);
    });
  });
});
