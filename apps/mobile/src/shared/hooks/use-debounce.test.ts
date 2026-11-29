import { act, renderHook } from "@testing-library/react-native";
import { useDebounce } from "./use-debounce";

describe("useDebounce", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("só atualiza depois do intervalo sem mudanças", async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: string }) => useDebounce(value, 300),
      { initialProps: { value: "a" } },
    );

    await rerender({ value: "ab" });
    await act(async () => jest.advanceTimersByTime(200));
    await rerender({ value: "abc" });
    await act(async () => jest.advanceTimersByTime(200));
    expect(result.current).toBe("a");

    await act(async () => jest.advanceTimersByTime(100));
    expect(result.current).toBe("abc");
  });
});
