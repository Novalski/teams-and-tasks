import { act, renderHook } from "@testing-library/react-native";
import * as SplashScreen from "expo-splash-screen";
import { keepSplashVisible, SPLASH_MAX_MS, useHideSplashWhenReady } from "./splash";

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
}));

const hide = jest.mocked(SplashScreen.hide);

describe("splash", () => {
  beforeEach(() => {
    hide.mockClear();
    jest.useFakeTimers();
  });

  afterEach(() => jest.useRealTimers());

  it("keepSplashVisible segura a splash e ignora falha (ex.: já escondida)", async () => {
    jest.mocked(SplashScreen.preventAutoHideAsync).mockRejectedValueOnce(new Error("hidden"));

    expect(() => keepSplashVisible()).not.toThrow();
    expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalled();
  });

  it("esconde quando a preparação termina, uma única vez", async () => {
    await renderHook(() => useHideSplashWhenReady(Promise.resolve()));
    await act(async () => {});

    expect(hide).toHaveBeenCalledTimes(1);

    await act(() => jest.advanceTimersByTime(SPLASH_MAX_MS));
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it("esconde também se a preparação falhar", async () => {
    await renderHook(() => useHideSplashWhenReady(Promise.reject(new Error("storage"))));
    await act(async () => {});

    expect(hide).toHaveBeenCalledTimes(1);
  });

  it("se a preparação travar, esconde pelo limite de tempo", async () => {
    const never = new Promise<void>(() => {});
    await renderHook(() => useHideSplashWhenReady(never));

    await act(() => jest.advanceTimersByTime(SPLASH_MAX_MS - 1));
    expect(hide).not.toHaveBeenCalled();

    await act(() => jest.advanceTimersByTime(1));
    expect(hide).toHaveBeenCalledTimes(1);
  });
});
