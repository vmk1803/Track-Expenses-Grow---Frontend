import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, renderHook } from "@testing-library/react";
import { useSpeechRecognition } from "@/features/expenses/smart-add/voice/use-speech-recognition";

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = jest.fn();
  stop = jest.fn();
  abort = jest.fn();

  constructor() {
    FakeRecognition.instances.push(this);
  }
}

describe("useSpeechRecognition", () => {
  beforeEach(() => {
    FakeRecognition.instances = [];
    window.SpeechRecognition = FakeRecognition as never;
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    delete window.SpeechRecognition;
    jest.restoreAllMocks();
  });

  test("can start again after a denied permission, even when the browser never reports the end", () => {
    const onEnd = jest.fn();
    const { result } = renderHook(() => useSpeechRecognition({ onResult: () => {}, onEnd }));

    act(() => result.current.start());
    const [denied] = FakeRecognition.instances;
    act(() => denied.onerror?.({ error: "not-allowed" }));
    expect(result.current.status).toBe("error");
    expect(onEnd).toHaveBeenCalledTimes(1);

    act(() => result.current.start());
    expect(FakeRecognition.instances).toHaveLength(2);
    expect(result.current.status).toBe("listening");

    // A late end of the first session must not touch the second one.
    act(() => denied.onend?.());
    expect(result.current.status).toBe("listening");
    expect(denied.start).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  test("keeps listening when the browser ends a session by itself, until stop", () => {
    const { result } = renderHook(() => useSpeechRecognition({ onResult: () => {} }));
    act(() => result.current.start());
    const [recognizer] = FakeRecognition.instances;

    act(() => recognizer.onend?.());
    expect(recognizer.start).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("listening");

    act(() => result.current.stop());
    act(() => recognizer.onend?.());
    expect(result.current.status).toBe("idle");
  });
});
