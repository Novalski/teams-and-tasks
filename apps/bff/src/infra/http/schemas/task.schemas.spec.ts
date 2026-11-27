import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  assignTaskTeamsBodySchema,
  createTaskBodySchema,
  listTasksQuerySchema,
  updateTaskBodySchema,
  updateTaskStatusBodySchema,
} from "./task.schemas.js";

describe("task schemas", () => {
  it("should default teamIds to an empty array", () => {
    const result = createTaskBodySchema.parse({ title: "Setup CI", description: "Actions" });

    expect(result).toEqual({ title: "Setup CI", description: "Actions", teamIds: [] });
  });

  it("should require a non-empty description", () => {
    expect(createTaskBodySchema.safeParse({ title: "T" }).success).toBe(false);
    expect(createTaskBodySchema.safeParse({ title: "T", description: "  " }).success).toBe(false);
  });

  it("should reject team ids that are not uuids", () => {
    const body = { title: "T", description: "D", teamIds: ["abc"] };

    expect(createTaskBodySchema.safeParse(body).success).toBe(false);
    expect(assignTaskTeamsBodySchema.safeParse({ teamIds: ["abc"] }).success).toBe(false);
  });

  it("should only accept known statuses", () => {
    expect(updateTaskStatusBodySchema.safeParse({ status: "in-progress" }).success).toBe(true);
    expect(updateTaskStatusBodySchema.safeParse({ status: "done" }).success).toBe(false);
  });

  it("should require at least one field on update", () => {
    expect(updateTaskBodySchema.safeParse({}).success).toBe(false);
    expect(updateTaskBodySchema.safeParse({ title: "New" }).success).toBe(true);
  });

  it("should validate list filters", () => {
    const teamId = randomUUID();

    expect(listTasksQuerySchema.parse({ teamId, status: "pending" })).toEqual({
      teamId,
      status: "pending",
    });
    expect(listTasksQuerySchema.safeParse({ teamId: "x" }).success).toBe(false);
  });
});
