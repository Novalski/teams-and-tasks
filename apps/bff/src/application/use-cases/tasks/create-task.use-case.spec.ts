import { beforeEach, describe, expect, it } from "vitest";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTasksRepository } from "../../../infra/database/in-memory/in-memory-tasks-repository.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { TeamNotFoundError } from "../../errors/not-found-error.js";
import { CreateTaskUseCase } from "./create-task.use-case.js";

describe("CreateTaskUseCase", () => {
  let tasksRepository: InMemoryTasksRepository;
  let teamsRepository: InMemoryTeamsRepository;
  let sut: CreateTaskUseCase;

  beforeEach(() => {
    tasksRepository = new InMemoryTasksRepository();
    teamsRepository = new InMemoryTeamsRepository();
    sut = new CreateTaskUseCase(tasksRepository, teamsRepository);
  });

  it("should create a task without teams", async () => {
    const task = await sut.execute({ title: "Setup CI", description: "GitHub Actions" });

    expect(task.status).toBe("pending");
    expect(tasksRepository.items.get(task.id)).toBe(task);
  });

  it("should create a task linked to many teams", async () => {
    const frontend = Team.create({ name: "Frontend", colorHex: "#3366FF" });
    const backend = Team.create({ name: "Backend", colorHex: "#22AA55" });
    await teamsRepository.create(frontend);
    await teamsRepository.create(backend);

    const task = await sut.execute({
      title: "Integrate API",
      description: "Connect app to BFF",
      teamIds: [frontend.id, backend.id],
    });

    expect(task.teamIds).toEqual([frontend.id, backend.id]);
  });

  it("should reject unknown teams and not persist the task", async () => {
    const promise = sut.execute({ title: "T", description: "D", teamIds: ["missing-id"] });

    await expect(promise).rejects.toBeInstanceOf(TeamNotFoundError);
    await expect(promise).rejects.toMatchObject({ teamIds: ["missing-id"] });
    expect(tasksRepository.items.size).toBe(0);
  });
});
