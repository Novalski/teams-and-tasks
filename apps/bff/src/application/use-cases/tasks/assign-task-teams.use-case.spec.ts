import { beforeEach, describe, expect, it } from "vitest";
import { Task } from "../../../domain/entities/task.js";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTasksRepository } from "../../../infra/database/in-memory/in-memory-tasks-repository.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { TaskNotFoundError, TeamNotFoundError } from "../../errors/not-found-error.js";
import { AssignTaskTeamsUseCase } from "./assign-task-teams.use-case.js";

describe("AssignTaskTeamsUseCase", () => {
  let tasksRepository: InMemoryTasksRepository;
  let teamsRepository: InMemoryTeamsRepository;
  let sut: AssignTaskTeamsUseCase;

  beforeEach(() => {
    tasksRepository = new InMemoryTasksRepository();
    teamsRepository = new InMemoryTeamsRepository();
    sut = new AssignTaskTeamsUseCase(tasksRepository, teamsRepository);
  });

  it("should replace the task teams", async () => {
    const team = Team.create({ name: "QA", colorHex: "#FF8800" });
    await teamsRepository.create(team);
    const task = Task.create({ title: "T", description: "D" });
    await tasksRepository.create(task);

    const updated = await sut.execute({ taskId: task.id, teamIds: [team.id] });

    expect(updated.teamIds).toEqual([team.id]);
  });

  it("should throw when the task does not exist", async () => {
    await expect(sut.execute({ taskId: "missing", teamIds: [] })).rejects.toBeInstanceOf(
      TaskNotFoundError,
    );
  });

  it("should throw when a team does not exist and keep the previous teams", async () => {
    const team = Team.create({ name: "QA", colorHex: "#FF8800" });
    await teamsRepository.create(team);
    const task = Task.create({ title: "T", description: "D", teamIds: [team.id] });
    await tasksRepository.create(task);

    await expect(
      sut.execute({ taskId: task.id, teamIds: [team.id, "missing"] }),
    ).rejects.toBeInstanceOf(TeamNotFoundError);
    expect(task.teamIds).toEqual([team.id]);
  });
});
