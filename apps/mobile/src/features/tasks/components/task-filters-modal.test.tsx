import { fireEvent, render, screen } from "@testing-library/react-native";
import { teamFixture } from "@/test-utils/fixtures";
import type { TaskListFilters } from "../filters";
import { TaskFiltersModal } from "./task-filters-modal";

const TODAY = "2026-11-29";
const backend = teamFixture({ name: "Backend" });
const applied: TaskListFilters = { statuses: ["completed"], sort: "title" };

async function renderModal(visible = true) {
  const props = {
    filters: applied,
    teams: [backend],
    today: TODAY,
    onApply: jest.fn(),
    onClose: jest.fn(),
  };
  const view = await render(<TaskFiltersModal visible={visible} {...props} />);
  return {
    ...props,
    rerender: (next: boolean) => view.rerender(<TaskFiltersModal visible={next} {...props} />),
  };
}

describe("TaskFiltersModal", () => {
  it("começa com os filtros aplicados marcados", async () => {
    await renderModal();

    expect(screen.getByRole("header", { name: "Filtros" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Concluída" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Pendente" })).not.toBeSelected();
    expect(screen.getByRole("button", { name: "Título" })).toBeSelected();
  });

  it("os toques mudam só o rascunho; Aplicar envia tudo de uma vez", async () => {
    const { onApply } = await renderModal();

    await fireEvent.press(screen.getByRole("button", { name: "Pendente" }));
    await fireEvent.press(screen.getByRole("button", { name: "Concluída" }));
    await fireEvent.press(screen.getByRole("button", { name: "Prazo vencido" }));
    await fireEvent.press(screen.getByRole("button", { name: "Time: Todos os times" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Backend" }));
    await fireEvent.press(screen.getByRole("button", { name: "Prazo" }));
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Pendente" })).toBeSelected();

    await fireEvent.press(screen.getByRole("button", { name: "Aplicar filtros" }));

    expect(onApply).toHaveBeenCalledWith({
      statuses: ["pending"],
      dueBefore: TODAY,
      teamId: backend.id,
      sort: "dueDate",
    });
  });

  it("Limpar desmarca os filtros e mantém a ordenação", async () => {
    const { onApply } = await renderModal();

    await fireEvent.press(screen.getByRole("button", { name: "Limpar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Aplicar filtros" }));

    expect(onApply).toHaveBeenCalledWith({
      statuses: [],
      teamId: undefined,
      dueBefore: undefined,
      sort: "title",
    });
  });

  it("fechar descarta o rascunho: ao reabrir, volta aos filtros aplicados", async () => {
    const { onClose, rerender } = await renderModal();

    await fireEvent.press(screen.getByRole("button", { name: "Pendente" }));
    await fireEvent.press(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await rerender(false);
    await rerender(true);

    expect(screen.getByRole("button", { name: "Pendente" })).not.toBeSelected();
    expect(screen.getByRole("button", { name: "Concluída" })).toBeSelected();
  });

  it("sem times carregados, a seção Time não aparece", async () => {
    await render(
      <TaskFiltersModal
        visible
        filters={applied}
        teams={[]}
        today={TODAY}
        onApply={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole("header", { name: "Time" })).toBeNull();
    expect(screen.getByRole("header", { name: "Status" })).toBeOnTheScreen();
  });
});
