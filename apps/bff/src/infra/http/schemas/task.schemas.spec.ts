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
  it("should accept only a title and default teamIds to an empty array", () => {
    const result = createTaskBodySchema.parse({ title: "Setup CI" });

    expect(result).toEqual({ title: "Setup CI", teamIds: [] });
  });

  it("should require a title with at least 3 characters (after trim)", () => {
    expect(createTaskBodySchema.safeParse({}).success).toBe(false);
    expect(createTaskBodySchema.safeParse({ title: "ab" }).success).toBe(false);
    expect(createTaskBodySchema.safeParse({ title: "  ab  " }).success).toBe(false);
    expect(createTaskBodySchema.safeParse({ title: "abc" }).success).toBe(true);
  });

  it("should accept an optional or null description", () => {
    expect(createTaskBodySchema.safeParse({ title: "Task", description: null }).success).toBe(true);
    expect(createTaskBodySchema.parse({ title: "Task", description: "  D  " }).description).toBe(
      "D",
    );
  });

  it("should validate dueDate as an ISO date (YYYY-MM-DD)", () => {
    expect(createTaskBodySchema.safeParse({ title: "Task", dueDate: "2026-12-31" }).success).toBe(
      true,
    );
    expect(createTaskBodySchema.safeParse({ title: "Task", dueDate: null }).success).toBe(true);
    expect(createTaskBodySchema.safeParse({ title: "Task", dueDate: "2026-02-30" }).success).toBe(
      false,
    );
    expect(createTaskBodySchema.safeParse({ title: "Task", dueDate: "31/12/2026" }).success).toBe(
      false,
    );
    expect(
      createTaskBodySchema.safeParse({ title: "Task", dueDate: "2026-12-31T10:00:00Z" }).success,
    ).toBe(false);
  });

  it("should accept past due dates", () => {
    expect(createTaskBodySchema.safeParse({ title: "Task", dueDate: "2020-01-01" }).success).toBe(
      true,
    );
  });

  it("should reject team ids that are not uuids", () => {
    const body = { title: "Task", teamIds: ["abc"] };

    expect(createTaskBodySchema.safeParse(body).success).toBe(false);
    expect(assignTaskTeamsBodySchema.safeParse({ teamIds: ["abc"] }).success).toBe(false);
  });

  it("should only accept known statuses", () => {
    expect(updateTaskStatusBodySchema.safeParse({ status: "in-progress" }).success).toBe(true);
    expect(updateTaskStatusBodySchema.safeParse({ status: "cancelled" }).success).toBe(true);
    expect(updateTaskStatusBodySchema.safeParse({ status: "done" }).success).toBe(false);
  });

  it("should require the title on update (PUT)", () => {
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
