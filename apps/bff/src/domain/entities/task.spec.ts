import { describe, expect, it } from "vitest";
import { Task } from "./task.js";

describe("Task", () => {
  it("should create a pending task with no teams by default", () => {
    const task = Task.create({ title: "Write docs", description: "README" });

    expect(task.id).toEqual(expect.any(String));
    expect(task.status).toBe("pending");
    expect(task.teamIds).toEqual([]);
  });

  it("should remove duplicated team ids", () => {
    const task = Task.create({ title: "T", description: "D", teamIds: ["a", "b", "a"] });

    expect(task.teamIds).toEqual(["a", "b"]);
  });

  it("should not expose its internal team ids array", () => {
    const task = Task.create({ title: "T", description: "D", teamIds: ["a"] });

    (task.teamIds as string[]).push("b");

    expect(task.teamIds).toEqual(["a"]);
  });

  it("should default description and dueDate to null", () => {
    const task = Task.create({ title: "Write docs" });

    expect(task.description).toBeNull();
    expect(task.dueDate).toBeNull();
  });

  it("should store an empty description as null and trim it otherwise", () => {
    expect(Task.create({ title: "T", description: "   " }).description).toBeNull();
    expect(Task.create({ title: "T", description: "  D  " }).description).toBe("D");
  });

  it("should keep the given dueDate", () => {
    const task = Task.create({ title: "T", dueDate: "2026-12-31" });

    expect(task.dueDate).toBe("2026-12-31");
  });

  describe("update (full replace)", () => {
    it("should replace every field and remove duplicated team ids", () => {
      const task = Task.create({ title: "Old", description: "D", teamIds: ["a"] });

      task.update({
        title: "New",
        description: "New D",
        dueDate: "2026-12-31",
        status: "completed",
        teamIds: ["b", "b"],
      });

      expect(task).toMatchObject({
        title: "New",
        description: "New D",
        dueDate: "2026-12-31",
        status: "completed",
        teamIds: ["b"],
      });
    });

    it("should clear omitted optional fields and keep the current status", () => {
      const task = Task.create({
        title: "Old",
        description: "D",
        dueDate: "2026-12-31",
        status: "in-progress",
        teamIds: ["a"],
      });

      task.update({ title: "New" });

      expect(task).toMatchObject({
        description: null,
        dueDate: null,
        teamIds: [],
        status: "in-progress",
      });
    });
  });
});
