import { describe, expect, it } from "vitest";
import {
  createTeamBodySchema,
  listTeamsQuerySchema,
  teamParamsSchema,
  updateTeamBodySchema,
} from "./team.schemas.js";

describe("team schemas", () => {
  it("should accept a valid team and trim its fields", () => {
    const result = createTeamBodySchema.parse({
      name: "  Frontend ",
      colorHex: "#3366ff",
      description: "  UI team ",
    });

    expect(result).toEqual({ name: "Frontend", colorHex: "#3366ff", description: "UI team" });
  });

  it("should accept a team without description", () => {
    expect(createTeamBodySchema.safeParse({ name: "Frontend", colorHex: "#3366FF" }).success).toBe(
      true,
    );
    expect(
      createTeamBodySchema.safeParse({ name: "Frontend", colorHex: "#3366FF", description: null })
        .success,
    ).toBe(true);
  });

  it.each([
    { name: "", colorHex: "#3366FF" },
    { name: "   ", colorHex: "#3366FF" },
    { name: "Frontend", colorHex: "blue" },
    { name: "Frontend", colorHex: "#36F" },
    { name: "x".repeat(81), colorHex: "#3366FF" },
    { name: "Frontend", colorHex: "#3366FF", description: "x".repeat(501) },
    { name: "Frontend" },
    { colorHex: "#3366FF" },
  ])("should reject an invalid team: %o", (body) => {
    expect(createTeamBodySchema.safeParse(body).success).toBe(false);
  });

  it("should accept values at the database column limits", () => {
    const body = { name: "x".repeat(80), colorHex: "#3366FF", description: "x".repeat(500) };

    expect(createTeamBodySchema.safeParse(body).success).toBe(true);
  });

  it("should require the full payload on update (PUT)", () => {
    expect(updateTeamBodySchema.safeParse({ colorHex: "#000000" }).success).toBe(false);
    expect(updateTeamBodySchema.safeParse({ name: "Web", colorHex: "#000000" }).success).toBe(true);
  });

  it("should require a uuid team id", () => {
    expect(teamParamsSchema.safeParse({ teamId: "123" }).success).toBe(false);
  });

  it("should parse the list query with defaults, coercion and trimmed search", () => {
    expect(listTeamsQuerySchema.parse({})).toEqual({ limit: 20, offset: 0 });
    expect(listTeamsQuerySchema.parse({ limit: "10", offset: "5", search: " web " })).toEqual({
      limit: 10,
      offset: 5,
      search: "web",
    });
    expect(listTeamsQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
  });
});
