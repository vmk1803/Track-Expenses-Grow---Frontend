import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { ScreenProvider, useScreenStore } from "@/components/providers/screen-provider";
import type { DeviceType } from "@/lib/http/device-type";
import { selectIsMobileScreen } from "@/store/screen";

const initialWidth = window.innerWidth;
const countLayoutRenders = jest.fn();

function setWindowWidth(width: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
}

function resizeTo(width: number) {
  setWindowWidth(width);
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function Layout() {
  const isMobile = useScreenStore(selectIsMobileScreen);
  countLayoutRenders();
  return <p>{isMobile ? "mobile layout" : "desktop layout"}</p>;
}

function Details() {
  const deviceType = useScreenStore((state) => state.deviceType);
  const width = useScreenStore((state) => state.width);
  return <p>{`${deviceType} ${width}`}</p>;
}

const app = (deviceType: DeviceType, children = <Layout />) => (
  <ScreenProvider deviceType={deviceType}>{children}</ScreenProvider>
);

describe("ScreenProvider", () => {
  beforeEach(() => {
    countLayoutRenders.mockClear();
  });

  afterEach(() => {
    setWindowWidth(initialWidth);
  });

  test("has the right layout in the HTML the server sends", () => {
    expect(renderToString(app("mobile"))).toContain("mobile layout");
    expect(renderToString(app("desktop"))).toContain("desktop layout");
  });

  test("replaces the server's guess with the window's width", () => {
    setWindowWidth(700);
    render(app("desktop"));

    expect(screen.queryByText("mobile layout")).not.toBeNull();
  });

  test("follows the window's width and keeps the device type", () => {
    setWindowWidth(1200);
    render(app("desktop", <Details />));
    expect(screen.queryByText("desktop 1200")).not.toBeNull();

    resizeTo(1023);
    expect(screen.queryByText("desktop 1023")).not.toBeNull();
  });

  test("re-renders a layout only when it changes", () => {
    setWindowWidth(1200);
    render(app("desktop"));
    countLayoutRenders.mockClear();

    resizeTo(1100);
    resizeTo(1024);
    expect(countLayoutRenders).not.toHaveBeenCalled();

    resizeTo(1023);
    expect(countLayoutRenders).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("mobile layout")).not.toBeNull();
  });

  test("stops listening when it is removed", () => {
    const removeListener = jest.spyOn(window, "removeEventListener");
    render(app("desktop")).unmount();

    expect(removeListener).toHaveBeenCalledWith("resize", expect.any(Function));
    removeListener.mockRestore();
  });

  test("explains what is missing when used outside the provider", () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Layout />)).toThrow("useScreenStore must be used inside ScreenProvider");
    consoleError.mockRestore();
  });
});
