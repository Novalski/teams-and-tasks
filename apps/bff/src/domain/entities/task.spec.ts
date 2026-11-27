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
});
