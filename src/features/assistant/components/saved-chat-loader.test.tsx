import { afterEach, beforeAll, beforeEach, describe, expect, test } from "@jest/globals";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UIMessage } from "ai";
import { ScreenProvider } from "@/components/providers/screen-provider";
import { AssistantScreen } from "@/features/assistant/components/assistant-screen";
import { assistantService } from "@/features/assistant/services/assistant-service";
import { useAssistantStore } from "@/store/assistant";

jest.mock("@ai-sdk/react", () => ({
  useChat: ({ messages }: { messages: UIMessage[] }) => ({
    messages,
    sendMessage: () => {},
    regenerate: () => {},
    addToolApprovalResponse: () => {},
    status: "ready",
    error: undefined,
  }),
}));

const messages: UIMessage[] = [
  { id: "u1", role: "user", parts: [{ type: "text", text: "How much did I spend?" }] },
  { id: "a1", role: "assistant", parts: [{ type: "text", text: "You spent ₹500." }] },
];

function Screen({ children }: { children: React.ReactNode }) {
  return <ScreenProvider deviceType="desktop">{children}</ScreenProvider>;
}

describe("opening a saved chat", () => {
  beforeAll(() => {
    // jsdom does not implement scrollIntoView, which the screen calls on mount.
    Element.prototype.scrollIntoView = () => {};
  });

  beforeEach(() => {
    useAssistantStore.setState(useAssistantStore.getInitialState(), true);
    const { addSavedChats, selectChat } = useAssistantStore.getState();
    addSavedChats([{ id: "a", title: null, createdAt: "", updatedAt: "" }]);
    selectChat("a");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("shows a loading state without an input, then the messages", async () => {
    const listMessages = jest
      .spyOn(assistantService, "listMessages")
      .mockResolvedValue({ messages });

    render(<AssistantScreen />, { wrapper: Screen });

    expect(screen.getByRole("status").textContent).toBe("Loading chat…");
    expect(screen.queryByRole("textbox")).toBeNull();

    await screen.findByText("How much did I spend?");
    screen.getByText("You spent ₹500.");
    screen.getByRole("textbox", { name: "Ask the assistant" });
    expect(listMessages.mock.calls).toEqual([["a"]]);
  });

  test("doesn't request a loaded chat again", async () => {
    const listMessages = jest
      .spyOn(assistantService, "listMessages")
      .mockResolvedValue({ messages });
    const newChatId = useAssistantStore.getState().chats[0].id;

    render(<AssistantScreen />, { wrapper: Screen });
    await screen.findByText("You spent ₹500.");
    act(() => useAssistantStore.getState().selectChat(newChatId));
    expect(screen.queryByText("You spent ₹500.")).toBeNull();
    act(() => useAssistantStore.getState().selectChat("a"));

    screen.getByText("You spent ₹500.");
    expect(listMessages).toHaveBeenCalledTimes(1);
  });

  test("shows an error and loads the chat on retry", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest
      .spyOn(assistantService, "listMessages")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ messages });

    render(<AssistantScreen />, { wrapper: Screen });
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load this chat.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    await screen.findByText("You spent ₹500.");
  });
});
