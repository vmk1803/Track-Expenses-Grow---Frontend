import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SmartAddBar } from "@/features/expenses/smart-add/components/smart-add-bar";
import { useExpensesStore } from "@/store/expenses";

const mockVoice = { isSupported: true, status: "idle", start: jest.fn(), stop: jest.fn() };

jest.mock("@/features/expenses/smart-add/voice/use-speech-recognition", () => ({
  useSpeechRecognition: () => mockVoice,
  VOICE_ERROR_MESSAGE: "Couldn't listen.",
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

  test("lets the bottom bar stop it only while listening", () => {
    mockVoice.status = "listening";
    const { rerender } = render(<SmartAddBar disabled={false} busy={false} onSubmit={jest.fn()} />);
    expect(useExpensesStore.getState().stopListening).toBe(mockVoice.stop);

    mockVoice.status = "idle";
    rerender(<SmartAddBar disabled={false} busy={false} onSubmit={jest.fn()} />);
    expect(useExpensesStore.getState().stopListening).toBeNull();
  });

  test("says why nothing happens when the microphone can't be used", () => {
    mockVoice.status = "error";
    renderBar();

    expect(screen.getByRole("status").textContent).toBe("Couldn't listen.");
    expect(screen.getByRole("button", { name: "Start voice input" })).toBeTruthy();
  });

  describe("when the bottom bar asks for an entry", () => {
    const requestEntry = () => act(() => useExpensesStore.getState().requestEntry());
    const isRequested = () => useExpensesStore.getState().isEntryRequested;

    beforeEach(() => {
      // jsdom has no scrollIntoView.
      Element.prototype.scrollIntoView = jest.fn();
      useExpensesStore.setState({ isEntryRequested: false });
    });

    test("starts listening once, also when the bar appears after the request", async () => {
      requestEntry();
      render(
        <StrictMode>
          <SmartAddBar disabled={false} busy={false} onSubmit={jest.fn()} />
        </StrictMode>
      );

      await waitFor(() => expect(mockVoice.start).toHaveBeenCalledTimes(1));
      expect(isRequested()).toBe(false);
    });

    test("opens the text field when the browser has no voice input", async () => {
      mockVoice.isSupported = false;
      renderBar();
      requestEntry();

      await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByLabelText("Describe an expense"))
      );
      expect(mockVoice.start).not.toHaveBeenCalled();
    });

    test("doesn't speak over text that is already there", async () => {
      renderBar();
      await userEvent.type(screen.getByLabelText("Describe an expense"), "250 for coffee");
      requestEntry();

      await waitFor(() => expect(isRequested()).toBe(false));
      expect(mockVoice.start).not.toHaveBeenCalled();
    });

    test("waits while the bar is disabled", async () => {
      renderBar({ disabled: true });
      requestEntry();
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

      expect(isRequested()).toBe(true);
      expect(mockVoice.start).not.toHaveBeenCalled();
    });
  });
});
