import { describe, expect, it } from "vitest";
import { createTeamBodySchema, teamParamsSchema, updateTeamBodySchema } from "./team.schemas.js";

describe("team schemas", () => {
  it("should accept a valid team and trim its name", () => {
    const result = createTeamBodySchema.parse({ name: "  Frontend ", color: "#3366ff" });

    expect(result).toEqual({ name: "Frontend", color: "#3366ff" });
  });

  it.each([
    { name: "", color: "#3366FF" },
    { name: "   ", color: "#3366FF" },
    { name: "Frontend", color: "blue" },
    { name: "Frontend", color: "#36F" },
    { name: "Frontend" },
  ])("should reject an invalid team: %o", (body) => {
    expect(createTeamBodySchema.safeParse(body).success).toBe(false);
  });

  it("should require at least one field on update", () => {
    expect(updateTeamBodySchema.safeParse({}).success).toBe(false);
    expect(updateTeamBodySchema.safeParse({ color: "#000000" }).success).toBe(true);
  });

  it("should require a uuid team id", () => {
    expect(teamParamsSchema.safeParse({ teamId: "123" }).success).toBe(false);
  });
});
