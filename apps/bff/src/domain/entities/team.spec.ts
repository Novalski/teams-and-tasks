import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Team, type TeamProps } from "./team.js";

const NOW = new Date("2026-01-01T10:00:00.000Z");

describe("Team", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("create", () => {
    it("should create a team with the given name and color", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });

      expect(team.name).toBe("Frontend");
      expect(team.colorHex).toBe("#3366FF");
    });

    it("should generate a uuid id", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });

      expect(team.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    });

    it("should generate a different id for each team", () => {
      const first = Team.create({ name: "A", colorHex: "#000000" });
      const second = Team.create({ name: "B", colorHex: "#000000" });

      expect(first.id).not.toBe(second.id);
    });

    it("should ignore id and dates passed at runtime", () => {
      const input = { name: "X", colorHex: "#000000", id: "forged", createdAt: new Date(0) };

      const team = Team.create(input);

      expect(team.id).not.toBe("forged");
      expect(team.createdAt).toEqual(NOW);
      expect(team.updatedAt).toEqual(NOW);
    });

    it("should set createdAt and updatedAt to the current date", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });

      expect(team.createdAt).toEqual(NOW);
      expect(team.updatedAt).toEqual(NOW);
    });
  });

  describe("restore", () => {
    const props: TeamProps = {
      id: randomUUID(),
      name: "Backend",
      colorHex: "#22AA55",
      description: null,
      createdAt: new Date("2025-06-01T00:00:00.000Z"),
      updatedAt: new Date("2025-07-01T00:00:00.000Z"),
    };

    it("should keep every persisted field as is", () => {
      const team = Team.restore(props);

      expect(team).toMatchObject(props);
    });

    it("should not be affected by later changes to the input object", () => {
      const input = { ...props };
      const team = Team.restore(input);

      input.name = "Changed";

      expect(team.name).toBe("Backend");
    });
  });

  describe("normalization", () => {
    it("should store colorHex in upper case", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366ff" });

      expect(team.colorHex).toBe("#3366FF");
    });

    it("should default description to null", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });

      expect(team.description).toBeNull();
    });

    it.each(["", "   ", null])("should store an empty description (%j) as null", (description) => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF", description });

      expect(team.description).toBeNull();
    });

    it("should trim the description", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF", description: "  UI  " });

      expect(team.description).toBe("UI");
    });
  });

  describe("update (full replace)", () => {
    it("should replace every editable field", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF", description: "UI" });

      team.update({ name: "Web", colorHex: "#00aa00", description: "Web apps" });

      expect(team).toMatchObject({ name: "Web", colorHex: "#00AA00", description: "Web apps" });
    });

    it("should clear the description when it is omitted", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF", description: "UI" });

      team.update({ name: "Frontend", colorHex: "#3366FF" });

      expect(team.description).toBeNull();
    });

    it("should refresh updatedAt and keep createdAt and id", () => {
      const team = Team.create({ name: "Frontend", colorHex: "#3366FF" });
      const { id } = team;
      const later = new Date("2026-01-02T10:00:00.000Z");
      vi.setSystemTime(later);

      team.update({ name: "Web", colorHex: "#3366FF" });

      expect(team.id).toBe(id);
      expect(team.createdAt).toEqual(NOW);
      expect(team.updatedAt).toEqual(later);
    });
  });
});
