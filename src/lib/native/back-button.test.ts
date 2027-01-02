import { beforeEach, describe, expect, test } from "@jest/globals";
import { handleBackButton } from "@/lib/native/back-button";

const mockCapacitor = { isNativePlatform: () => true, isPluginAvailable: () => true };
const mockApp = { addListener: jest.fn(), minimizeApp: jest.fn() };
const mockRemove = jest.fn();

jest.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => mockCapacitor.isNativePlatform(),
    isPluginAvailable: () => mockCapacitor.isPluginAvailable(),
  },
}));
jest.mock("@capacitor/app", () => ({
  App: {
    addListener: (...args: unknown[]) => mockApp.addListener(...args),
    minimizeApp: () => mockApp.minimizeApp(),
  },
}));

function pressBack(canGoBack: boolean) {
  const [, listener] = mockApp.addListener.mock.calls[0] as [string, (event: object) => void];
  listener({ canGoBack });
}

describe("handleBackButton", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(mockCapacitor, { isNativePlatform: () => true, isPluginAvailable: () => true });
    mockApp.addListener.mockReturnValue(Promise.resolve({ remove: mockRemove }));
  });

  test("goes to the previous page, and leaves the app from the first one", () => {
    const goBack = jest.spyOn(window.history, "back").mockImplementation(() => {});
    handleBackButton();

    pressBack(true);
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(mockApp.minimizeApp).not.toHaveBeenCalled();

    pressBack(false);
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(mockApp.minimizeApp).toHaveBeenCalledTimes(1);
  });

  test("stops listening", async () => {
    handleBackButton()();
    await Promise.resolve();

    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  test("does nothing in a browser or in an app without the plugin", () => {
    mockCapacitor.isPluginAvailable = () => false;
    handleBackButton();
    mockCapacitor.isNativePlatform = () => false;
    handleBackButton();

    expect(mockApp.addListener).not.toHaveBeenCalled();
  });
});
