/** @jest-environment node */
import { describe, expect, test } from "@jest/globals";
import { getDeviceType } from "@/lib/http/device-type";

const WEBKIT = "AppleWebKit/537.36 (KHTML, like Gecko)";

describe("getDeviceType", () => {
  test.each([
    ["the Android app", `Mozilla/5.0 (Linux; Android 15; SM-S911B; wv) ${WEBKIT} Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36`, "mobile"],
    ["Chrome on an Android phone", `Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} Chrome/140.0.0.0 Mobile Safari/537.36`, "mobile"],
    ["an iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", "mobile"],
    ["an Android tablet", `Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} Chrome/140.0.0.0 Safari/537.36`, "tablet"],
    ["a Mac", `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${WEBKIT} Chrome/140.0.0.0 Safari/537.36`, "desktop"],
  ])("recognises %s", (_device, userAgent, deviceType) => {
    expect(getDeviceType(new Headers({ "user-agent": userAgent }))).toBe(deviceType);
  });

  test("treats a request without a user agent as desktop", () => {
    expect(getDeviceType(new Headers())).toBe("desktop");
  });
});
