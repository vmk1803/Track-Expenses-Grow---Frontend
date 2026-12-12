import { beforeAll, describe, expect, jest, test } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssistantScreen } from "@/features/assistant/components/assistant-screen";

describe("AssistantScreen input and Send button", () => {
  beforeAll(() => {
    // jsdom does not implement scrollIntoView, which the screen calls on mount.
    Element.prototype.scrollIntoView = jest.fn();
  });

  test("shows the message input with its label", () => {
    render(<AssistantScreen />);

    screen.getByLabelText("Ask the assistant");
  });

  test("shows the Send button", () => {
    render(<AssistantScreen />);

    screen.getByRole("button", { name: "Send" });
  });

  test("does not record a click on the Send button when the input is empty", async () => {
    const user = userEvent.setup();
    render(<AssistantScreen />);
    const handleClick = jest.fn();
    const sendButton = screen.getByRole("button", { name: "Send" });
    sendButton.addEventListener("click", handleClick);

    await user.click(sendButton);

    expect(handleClick).not.toHaveBeenCalled();
  });

  test("records a click on the Send button after typing a message", async () => {
    const user = userEvent.setup();
    render(<AssistantScreen />);
    const handleClick = jest.fn();
    const messageInput = screen.getByRole("textbox", { name: "Ask the assistant" });
    const sendButton = screen.getByRole("button", { name: "Send" });
    sendButton.addEventListener("click", handleClick);

    await user.type(messageInput, "How much did I spend?");
    await user.click(sendButton);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
