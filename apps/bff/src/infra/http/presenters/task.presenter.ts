import type { Task } from "../../../domain/entities/task.js";
import type { Team } from "../../../domain/entities/team.js";
import type { TaskResponse } from "../schemas/task.schemas.js";

const byName = new Intl.Collator("pt-BR");

/** `teamsById` vem do `ResolveTaskTeamsUseCase`; os times saem em ordem alfabética. */
export function presentTask(task: Task, teamsById: ReadonlyMap<string, Team>): TaskResponse {
  const teams = task.teamIds
    .flatMap((id) => teamsById.get(id) ?? [])
    .sort((a, b) => byName.compare(a.name, b.name))
    .map(({ id, name, colorHex }) => ({ id, name, colorHex }));

  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    dueDate: task.dueDate,
    teams,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
