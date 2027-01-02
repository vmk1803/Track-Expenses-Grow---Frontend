import { describe, expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FormEvent } from "react";
import { ChatInputMobile } from "@/features/assistant/components/chat-input-mobile";

function renderInput(props: Partial<React.ComponentProps<typeof ChatInputMobile>> = {}) {
  const handlers = {
    onTextChange: jest.fn(),
    onAddFiles: jest.fn(),
    onRemoveFile: jest.fn(),
    onVoiceClick: jest.fn(),
    onSubmit: jest.fn((event: FormEvent) => event.preventDefault()),
  };
  render(
    <ChatInputMobile
      text=""
      files={[]}
      isBusy={false}
      isVoiceSupported
      isListening={false}
      {...handlers}
      {...props}
    />
  );
  return handlers;
}

const buttonNames = () =>
  screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"));

describe("ChatInputMobile", () => {
  test.each([
    ["empty", {}, ["Upload documents", "Start voice input"]],
    ["empty, without voice input", { isVoiceSupported: false }, ["Upload documents", "Send"]],
    ["with text", { text: "Hi" }, ["Upload documents", "Start voice input", "Send"]],
    ["listening", { text: "Hi", isListening: true }, ["Upload documents", "Stop voice input"]],
    ["waiting for a reply", { text: "Hi", isBusy: true }, ["Upload documents", "Waiting for the reply"]],
  ])("shows the right buttons when %s", (_state, props, expectedNames) => {
    renderInput(props);

    expect(buttonNames()).toEqual(expectedNames);
  });

  test("can't send an empty message", () => {
    renderInput({ isVoiceSupported: false });

    expect(screen.getByRole("button", { name: "Send" }).hasAttribute("disabled")).toBe(true);
  });

  test("sends with the arrow and with Enter, but not with Shift+Enter", async () => {
    const { onSubmit } = renderInput({ text: "Hi" });
    const input = screen.getByRole("textbox", { name: "Ask the assistant" });

    await userEvent.type(input, "{Shift>}{Enter}{/Shift}");
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.type(input, "{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  test("doesn't send while a keyboard suggestion is being chosen", () => {
    const { onSubmit } = renderInput({ text: "Hi" });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("doesn't send with Enter while listening", async () => {
    const { onSubmit, onVoiceClick } = renderInput({ text: "Hi", isListening: true });
    await userEvent.type(screen.getByRole("textbox"), "{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Stop voice input" }));
    expect(onVoiceClick).toHaveBeenCalledTimes(1);
  });

  test("adds files and removes the chosen one", async () => {
    const file = (filename: string) =>
      ({ type: "file", mediaType: "application/pdf", url: "data:,", filename }) as const;
    const { onAddFiles, onRemoveFile } = renderInput({ files: [file("a.pdf"), file("b.pdf")] });

    await userEvent.click(screen.getByRole("button", { name: "Upload documents" }));
    expect(onAddFiles).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Remove b.pdf" }));
    expect(onRemoveFile).toHaveBeenCalledWith(1);
  });
});
