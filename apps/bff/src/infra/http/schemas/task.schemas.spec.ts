import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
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

  describe("list query", () => {
    it("should apply defaults: page of 20, offset 0, newest first", () => {
      expect(listTasksQuerySchema.parse({})).toEqual({
        limit: 20,
        offset: 0,
        sort: { field: "createdAt", direction: "desc" },
      });
    });

    it("should validate filters", () => {
      const teamId = randomUUID();

      expect(listTasksQuerySchema.parse({ teamId, status: "pending" })).toMatchObject({
        teamId,
        status: ["pending"],
      });
      expect(listTasksQuerySchema.safeParse({ teamId: "x" }).success).toBe(false);
      expect(listTasksQuerySchema.safeParse({ status: "done" }).success).toBe(false);
    });

    it("should accept several comma-separated statuses, ignoring blanks and repeats", () => {
      expect(
        listTasksQuerySchema.parse({ status: " pending, in-progress,,pending " }).status,
      ).toEqual(["pending", "in-progress"]);
      expect(listTasksQuerySchema.safeParse({ status: "pending,done" }).success).toBe(false);
      expect(listTasksQuerySchema.safeParse({ status: "," }).success).toBe(false);
    });

    it("should accept dueBefore only as YYYY-MM-DD", () => {
      expect(listTasksQuerySchema.parse({ dueBefore: "2026-11-29" }).dueBefore).toBe("2026-11-29");
      expect(listTasksQuerySchema.parse({}).dueBefore).toBeUndefined();
      for (const dueBefore of ["29/11/2026", "2026-13-01", "2026-11-29T00:00:00Z"]) {
        expect(listTasksQuerySchema.safeParse({ dueBefore }).success).toBe(false);
      }
    });

    it("should coerce pagination from strings and enforce its limits", () => {
      expect(listTasksQuerySchema.parse({ limit: "5", offset: "10" })).toMatchObject({
        limit: 5,
        offset: 10,
      });
      expect(listTasksQuerySchema.parse({ limit: "100" }).limit).toBe(100);

      for (const query of [{ limit: "0" }, { limit: "101" }, { limit: "abc" }, { offset: "-1" }]) {
        expect(listTasksQuerySchema.safeParse(query).success).toBe(false);
      }
    });

    it("should trim the search and ignore it when empty", () => {
      expect(listTasksQuerySchema.parse({ search: "  ci  " }).search).toBe("ci");
      expect(listTasksQuerySchema.parse({ search: "   " }).search).toBeUndefined();
    });

    it.each([
      ["title", { field: "title", direction: "asc" }],
      ["-dueDate", { field: "dueDate", direction: "desc" }],
      ["status", { field: "status", direction: "asc" }],
      ["-createdAt", { field: "createdAt", direction: "desc" }],
    ])("should parse sort=%s", (sort, expected) => {
      expect(listTasksQuerySchema.parse({ sort }).sort).toEqual(expected);
    });

    it.each(["name", "--title", "title-", ""])("should reject sort=%j", (sort) => {
      expect(listTasksQuerySchema.safeParse({ sort }).success).toBe(false);
    });
  });
});
