import { beforeEach, describe, expect, it } from "vitest";
import { day, makeTask } from "../../../../test/factories.js";
import { Team } from "../../../domain/entities/team.js";
import { InMemoryTasksRepository } from "../../../infra/database/in-memory/in-memory-tasks-repository.js";
import { InMemoryTeamsRepository } from "../../../infra/database/in-memory/in-memory-teams-repository.js";
import { GetSummaryUseCase } from "./get-summary.use-case.js";

const TODAY = "2026-11-30";

describe("GetSummaryUseCase", () => {
  let tasksRepository: InMemoryTasksRepository;
  let teamsRepository: InMemoryTeamsRepository;
  let sut: GetSummaryUseCase;

  beforeEach(() => {
    tasksRepository = new InMemoryTasksRepository();
    teamsRepository = new InMemoryTeamsRepository();
    sut = new GetSummaryUseCase(teamsRepository, tasksRepository);
  });

  it("should return zeros when there is nothing yet", async () => {
    await expect(sut.execute(TODAY)).resolves.toEqual({
      teams: 0,
      tasks: 0,
      inProgress: 0,
      cancelled: 0,
      overdue: 0,
    });
  });

  it("should count teams, tasks, in progress, cancelled and overdue", async () => {
    await teamsRepository.create(Team.create({ name: "Frontend", colorHex: "#3366FF" }));
    await teamsRepository.create(Team.create({ name: "Backend", colorHex: "#22AA55" }));
    for (const task of [
      makeTask({ status: "pending", dueDate: "2026-11-29", createdAt: day(1) }), // atrasada
      makeTask({ status: "in-progress", dueDate: "2026-11-01", createdAt: day(2) }), // atrasada
      makeTask({ status: "in-progress", dueDate: TODAY, createdAt: day(3) }), // vence hoje
      makeTask({ status: "in-progress", createdAt: day(4) }), // sem prazo
      makeTask({ status: "completed", dueDate: "2026-11-01", createdAt: day(5) }),
      makeTask({ status: "cancelled", dueDate: "2026-11-01", createdAt: day(6) }),
    ]) {
      await tasksRepository.create(task);
    }

    await expect(sut.execute(TODAY)).resolves.toEqual({
      teams: 2,
      tasks: 6,
      inProgress: 3,
      cancelled: 1,
      overdue: 2,
    });
  });

  it("should use the given day as the overdue reference", async () => {
    await tasksRepository.create(makeTask({ dueDate: "2026-11-30", createdAt: day(1) }));

    expect((await sut.execute("2026-11-30")).overdue).toBe(0);
    expect((await sut.execute("2026-12-01")).overdue).toBe(1);
  });
});
