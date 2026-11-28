import { randomUUID } from "node:crypto";
import { Task, type TaskProps } from "../src/domain/entities/task.js";

/** Tarefa com datas controladas, para testar ordenação e paginação. */
export function makeTask(props: Partial<TaskProps> & { createdAt: Date }): Task {
  return Task.restore({
    id: randomUUID(),
    title: "Task",
    description: null,
    status: "pending",
    dueDate: null,
    teamIds: [],
    updatedAt: props.createdAt,
    ...props,
  });
}

/** `day(3)` → 2026-01-03T00:00:00.000Z */
export function day(n: number): Date {
  return new Date(Date.UTC(2026, 0, n));
}
