import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SmartAddBar } from "@/features/expenses/smart-add/components/smart-add-bar";

const mockVoice = { isSupported: true, status: "idle", start: jest.fn(), stop: jest.fn() };

jest.mock("@/features/expenses/smart-add/voice/use-speech-recognition", () => ({
  useSpeechRecognition: () => mockVoice,
}));

const renderBar = (props: Partial<React.ComponentProps<typeof SmartAddBar>> = {}) => {
  const onSubmit = jest.fn();
  render(<SmartAddBar disabled={false} busy={false} onSubmit={onSubmit} {...props} />);
  return onSubmit;
};

describe("SmartAddBar", () => {
  beforeEach(() => {
    Object.assign(mockVoice, { isSupported: true, status: "idle" });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("shows the mic while empty and swaps it for a send button once there is text", async () => {
    const onSubmit = renderBar();

    await userEvent.click(screen.getByRole("button", { name: "Start voice input" }));
    expect(mockVoice.start).toHaveBeenCalledTimes(1);

    await userEvent.type(screen.getByLabelText("Describe an expense"), " 250 for coffee ");
    expect(screen.queryByRole("button", { name: "Start voice input" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(onSubmit).toHaveBeenCalledWith({ text: "250 for coffee", source: "text" });
  });

  test("offers only typing when the browser has no voice input", () => {
    mockVoice.isSupported = false;
    renderBar();

    expect(screen.getByRole("heading").textContent).toBe("Spent something? Just type it.");
    expect(screen.queryByRole("button", { name: "Start voice input" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add expense" }).hasAttribute("disabled")).toBe(true);
  });

  test("shows a stop button while listening", async () => {
    mockVoice.status = "listening";
    const onSubmit = renderBar();

    await userEvent.click(screen.getByRole("button", { name: "Stop listening" }));

    expect(mockVoice.stop).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
