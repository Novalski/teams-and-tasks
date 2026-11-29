import { TASK_STATUSES } from "@teams-and-tasks/contracts";
import { renderRouter, screen } from "expo-router/testing-library";
import HomeScreen from "@/app/index";

describe("HomeScreen", () => {
  it("lista os status vindos do pacote de contratos", async () => {
    await renderRouter({ index: HomeScreen }, { initialUrl: "/" });

    for (const status of TASK_STATUSES) {
      expect(screen.getByText(status)).toBeOnTheScreen();
    }
  });
});
