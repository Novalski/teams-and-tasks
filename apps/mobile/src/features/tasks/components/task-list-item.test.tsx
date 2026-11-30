import type { TaskTeamDto } from "@teams-and-tasks/contracts";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { taskFixture } from "@/test-utils/fixtures";
import { isTaskOverdue, TaskListItem } from "./task-list-item";

const TODAY = "2026-11-29";
const team = (name: string, colorHex: string): TaskTeamDto => ({ id: name, name, colorHex });

describe("isTaskOverdue", () => {
  it("só pendentes e em andamento com prazo antes de hoje", () => {
    expect(isTaskOverdue({ status: "pending", dueDate: "2026-11-28" }, TODAY)).toBe(true);
    expect(isTaskOverdue({ status: "in-progress", dueDate: "2026-11-01" }, TODAY)).toBe(true);
    expect(isTaskOverdue({ status: "pending", dueDate: TODAY }, TODAY)).toBe(false);
    expect(isTaskOverdue({ status: "completed", dueDate: "2026-11-01" }, TODAY)).toBe(false);
    expect(isTaskOverdue({ status: "cancelled", dueDate: "2026-11-01" }, TODAY)).toBe(false);
    expect(isTaskOverdue({ status: "pending", dueDate: null }, TODAY)).toBe(false);
  });
});

describe("TaskListItem", () => {
  it("título, selo de status, times e descrição; rótulo acessível completo", async () => {
    const task = taskFixture({
      title: "Tela de login",
      description: "Fluxo com e-mail e senha",
      status: "in-progress",
      dueDate: "2026-12-20",
      teams: [team("Frontend", "#3366FF"), team("Qualidade", "#E53935")],
    });
    await render(<TaskListItem task={task} today={TODAY} onPress={jest.fn()} />);

    expect(
      screen.getByRole("button", {
        name: "Tela de login, Em andamento, Prazo 20/12/2026, Times: Frontend, Qualidade",
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText("em andamento")).toBeOnTheScreen();
    expect(screen.getByText("Fluxo com e-mail e senha")).toBeOnTheScreen();
    expect(screen.getByText("Prazo 20/12/2026")).toBeOnTheScreen();
  });

  it("nomes dos times separados por vírgula, cada um na sua cor", async () => {
    const task = taskFixture({
      teams: [team("Frontend", "#3366FF"), team("Backend", "#22AA55")],
    });
    await render(<TaskListItem task={task} today={TODAY} onPress={jest.fn()} />);

    expect(screen.getByText("Frontend")).toHaveStyle({ color: "#3366FF" });
    expect(screen.getByText("Backend")).toHaveStyle({ color: "#22AA55" });
    expect(screen.getByText(", ")).toBeOnTheScreen();
  });

  it("mostra até 3 times e resume o resto como +N", async () => {
    const task = taskFixture({
      teams: [
        team("Frontend", "#3366FF"),
        team("Backend", "#22AA55"),
        team("DevOps", "#FF8800"),
        team("Dados", "#00ACC1"),
        team("Qualidade", "#E53935"),
      ],
    });
    await render(<TaskListItem task={task} today={TODAY} onPress={jest.fn()} />);

    expect(screen.getByText("DevOps")).toBeOnTheScreen();
    expect(screen.queryByText("Dados")).toBeNull();
    expect(screen.getByText(" +2")).toBeOnTheScreen();
    // O leitor de tela continua ouvindo todos.
    expect(screen.getByRole("button", { name: /Times: .*Dados, Qualidade$/ })).toBeOnTheScreen();
  });

  it("atrasada: destaca o prazo", async () => {
    const task = taskFixture({ title: "Deploy", dueDate: "2026-11-20" });
    await render(<TaskListItem task={task} today={TODAY} onPress={jest.fn()} />);

    expect(screen.getByText("Atrasada · 20/11/2026")).toBeOnTheScreen();
  });

  it("sem prazo, sem times e sem descrição: título, selo e 'Sem time'", async () => {
    const onPress = jest.fn();
    await render(
      <TaskListItem task={taskFixture({ title: "Ideia" })} today={TODAY} onPress={onPress} />,
    );

    expect(screen.getByText("pendente")).toBeOnTheScreen();
    expect(screen.getByText("Sem time")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Ideia, Pendente" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("com onStatusChange, o selo vira StatusButton fora do botão do card", async () => {
    const onPress = jest.fn();
    const onStatusChange = jest.fn();
    await render(
      <TaskListItem
        task={taskFixture({ title: "Ideia" })}
        today={TODAY}
        onPress={onPress}
        onStatusChange={onStatusChange}
      />,
    );

    const card = screen.getByRole("button", { name: "Ideia, Pendente" });
    const status = screen.getByRole("button", { name: "Status: Pendente" });
    expect(card).not.toContainElement(status);

    await fireEvent.press(status);
    await fireEvent.press(screen.getByRole("radio", { name: "Concluída" }));

    expect(onStatusChange).toHaveBeenCalledWith("completed");
    expect(onPress).not.toHaveBeenCalled();
  });
});
