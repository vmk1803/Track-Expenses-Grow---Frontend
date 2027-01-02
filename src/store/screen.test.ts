import { describe, expect, test } from "@jest/globals";
import type { DeviceType } from "@/lib/http/device-type";
import { createScreenStore, selectIsMobileScreen } from "@/store/screen";

describe("screen store", () => {
  test.each<[DeviceType, boolean]>([
    ["mobile", true],
    ["tablet", true],
    ["desktop", false],
  ])("goes by the device type before the width is known: %s", (deviceType, isMobile) => {
    const store = createScreenStore(deviceType);

    expect(selectIsMobileScreen(store.getState())).toBe(isMobile);
  });

  test.each<[DeviceType, number, boolean]>([
    ["desktop", 1023, true],
    ["desktop", 1024, false],
    ["tablet", 1023, true],
    ["tablet", 1024, false],
  ])("goes by the width once it is known: %s at %i", (deviceType, width, isMobile) => {
    const store = createScreenStore(deviceType);
    store.getState().setWidth(width);

    expect(selectIsMobileScreen(store.getState())).toBe(isMobile);
  });

  test("keeps the device type when the width is set", () => {
    const store = createScreenStore("mobile");
    store.getState().setWidth(390);

    expect(store.getState()).toMatchObject({ deviceType: "mobile", width: 390 });
  });

  test("gives every request its own store", () => {
    const phone = createScreenStore("mobile");
    const computer = createScreenStore("desktop");
    phone.getState().setWidth(390);

    expect(computer.getState()).toMatchObject({ deviceType: "desktop", width: null });
  });
});
