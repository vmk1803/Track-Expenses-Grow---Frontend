import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UIMessage } from "ai";
import { ChatSidebar } from "@/features/assistant/components/chat-sidebar";
import { assistantService } from "@/features/assistant/services/assistant-service";
import type { ChatSummary } from "@/features/assistant/types/assistant";
import { ApiError } from "@/lib/api/http-client";
import { useAssistantStore } from "@/store/assistant";

const savedChat = (id: string, title: string | null): ChatSummary => ({
  id,
  title,
  createdAt: "2026-12-25T08:40:00.000Z",
  updatedAt: "2026-12-25T08:40:00.000Z",
});

const mockListChats = (chats: ChatSummary[]) =>
  jest.spyOn(assistantService, "listChats").mockResolvedValue({ chats });

const shownTitles = () =>
  screen.getAllByRole("listitem").map((item) => item.textContent);

describe("ChatSidebar", () => {
  beforeEach(() => {
    useAssistantStore.setState(useAssistantStore.getInitialState(), true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("loads the saved chats once and lists them after the current chat", async () => {
    const listChats = mockListChats([savedChat("b", "December budget"), savedChat("a", null)]);

    const { rerender } = render(<ChatSidebar />);
    await screen.findByText("December budget");
    rerender(<ChatSidebar />);

    expect(shownTitles()).toEqual(["New chat", "December budget", "New chat"]);
    expect(listChats).toHaveBeenCalledTimes(1);
  });

  test("keeps a chat that is already in the store, with its messages", async () => {
    const messages: UIMessage[] = [
      { id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] },
    ];
    const { activeChatId, updateChatMessages } = useAssistantStore.getState();
    updateChatMessages(activeChatId, messages);
    mockListChats([savedChat(activeChatId, null), savedChat("a", "Older chat")]);

    render(<ChatSidebar />);
    await screen.findByText("Older chat");

    expect(shownTitles()).toEqual(["Hi", "Older chat"]);
    expect(useAssistantStore.getState().chats[0].messages).toEqual(messages);
  });

  test("puts a new chat above the saved ones", async () => {
    const { activeChatId, updateChatMessages } = useAssistantStore.getState();
    updateChatMessages(activeChatId, [
      { id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] },
    ]);
    mockListChats([savedChat("a", "Older chat")]);

    render(<ChatSidebar />);
    await screen.findByText("Older chat");
    await userEvent.click(screen.getByRole("button", { name: "New chat" }));

    expect(shownTitles()).toEqual(["New chat", "Hi", "Older chat"]);
  });

  test("makes a saved chat active when it is clicked", async () => {
    mockListChats([savedChat("a", "Older chat")]);

    render(<ChatSidebar />);
    await userEvent.click(await screen.findByText("Older chat"));

    expect(useAssistantStore.getState().activeChatId).toBe("a");
  });

  test("shows an error and keeps the current chat when loading fails", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(assistantService, "listChats").mockRejectedValue(new Error("offline"));

    render(<ChatSidebar />);

    expect((await screen.findByRole("alert")).textContent).toBe("Couldn't load your saved chats.");
    expect(shownTitles()).toEqual(["New chat"]);
  });
});

describe("renaming a chat", () => {
  beforeEach(() => {
    useAssistantStore.setState(useAssistantStore.getInitialState(), true);
    mockListChats([savedChat("a", "Old name")]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const openNameInput = async () => {
    render(<ChatSidebar />);
    await userEvent.click(await screen.findByRole("button", { name: "Rename Old name" }));
    return screen.getByRole<HTMLInputElement>("textbox", { name: "Chat name" });
  };
  const storedTitle = () =>
    useAssistantStore.getState().chats.find((chat) => chat.id === "a")?.customTitle;

  test("updates the store only after the server saved the trimmed name", async () => {
    let confirmSave = () => {};
    const renameChat = jest.spyOn(assistantService, "renameChat").mockReturnValue(
      new Promise<void>((resolve) => {
        confirmSave = resolve;
      })
    );

    const input = await openNameInput();
    await userEvent.clear(input);
    await userEvent.type(input, " New name {Enter}");

    expect(renameChat.mock.calls).toEqual([["a", "New name"]]);
    expect(storedTitle()).toBe("Old name");

    confirmSave();
    await screen.findByText("New name");
    expect(storedTitle()).toBe("New name");
  });

  test("marks an empty name as invalid and doesn't save it on Enter", async () => {
    const renameChat = jest.spyOn(assistantService, "renameChat").mockResolvedValue(undefined);

    const input = await openNameInput();
    expect(input.getAttribute("aria-invalid")).toBe("false");
    await userEvent.clear(input);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    await userEvent.type(input, "  {Enter}");

    screen.getByRole("textbox", { name: "Chat name" });
    expect(renameChat).not.toHaveBeenCalled();
  });

  test.each([
    ["clicking away", () => userEvent.tab()],
    ["pressing Escape", () => userEvent.keyboard("{Escape}")],
  ])("falls back to the old name when %s with an empty name", async (_case, leaveInput) => {
    const renameChat = jest.spyOn(assistantService, "renameChat").mockResolvedValue(undefined);

    await userEvent.clear(await openNameInput());
    await leaveInput();

    expect(screen.queryByRole("textbox")).toBeNull();
    screen.getByText("Old name");
    expect(renameChat).not.toHaveBeenCalled();
  });

  test("keeps the old name and shows an error when saving fails", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(assistantService, "renameChat").mockRejectedValue(new Error("offline"));

    const input = await openNameInput();
    await userEvent.type(input, "New name{Enter}");

    expect((await screen.findByRole("alert")).textContent).toBe("Couldn't rename this chat.");
    screen.getByText("Old name");
    expect(storedTitle()).toBe("Old name");
  });

  test("doesn't offer renaming for a new chat without messages", async () => {
    render(<ChatSidebar />);
    await screen.findByText("Old name");

    expect(screen.getAllByRole("button", { name: /^Rename/ })).toHaveLength(1);
    await userEvent.dblClick(screen.getAllByText("New chat")[1]);
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

describe("deleting a chat", () => {
  beforeEach(() => {
    useAssistantStore.setState(useAssistantStore.getInitialState(), true);
    mockListChats([savedChat("a", "December budget"), savedChat("b", "Older chat")]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const openDialog = async () => {
    render(<ChatSidebar />);
    await userEvent.click(await screen.findByRole("button", { name: "Delete December budget" }));
    return screen.getByRole("alertdialog", { name: "Delete this chat?" });
  };

  test("asks for confirmation, naming the chat, with Cancel focused", async () => {
    const dialog = await openDialog();

    expect(dialog.textContent).toContain("“December budget” and all its messages");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
  });

  test.each([
    ["Cancel", () => userEvent.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", () => userEvent.keyboard("{Escape}")],
  ])("closes on %s without deleting", async (_case, closeDialog) => {
    const deleteChat = jest.spyOn(assistantService, "deleteChat").mockResolvedValue(undefined);

    await openDialog();
    await closeDialog();

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(deleteChat).not.toHaveBeenCalled();
    expect(shownTitles()).toEqual(["New chat", "December budget", "Older chat"]);
  });

  test("removes the chat from the list only after the server deleted it", async () => {
    let confirmDelete = () => {};
    const deleteChat = jest.spyOn(assistantService, "deleteChat").mockReturnValue(
      new Promise<void>((resolve) => {
        confirmDelete = resolve;
      })
    );

    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "Delete chat" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(deleteChat.mock.calls).toEqual([["a"]]);
    expect(shownTitles()).toEqual(["New chat", "December budget", "Older chat"]);

    confirmDelete();
    await waitFor(() => expect(shownTitles()).toEqual(["New chat", "Older chat"]));
  });

  const failToDelete = async (error: Error) => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(assistantService, "deleteChat").mockRejectedValue(error);

    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "Delete chat" }));
    return screen.findByRole("alert");
  };

  test.each([
    ["the server's message", new ApiError(404, "Chat not found."), "Chat not found."],
    [
      "a connection hint when the server wasn't reached",
      new TypeError("Failed to fetch"),
      "Check your connection and try again.",
    ],
  ])("keeps the chat and shows a banner with %s", async (_case, error, message) => {
    const banner = await failToDelete(error);

    expect(banner.textContent).toBe(`Couldn't delete “December budget”${message}`);
    expect(shownTitles()).toEqual(["New chat", "December budget", "Older chat"]);
  });

  test("closes the banner when it is dismissed", async () => {
    await failToDelete(new ApiError(500, "Something went wrong."));
    await userEvent.click(screen.getByRole("button", { name: "Dismiss error" }));

    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("closes the banner by itself after 5 seconds", async () => {
    jest.useFakeTimers();
    try {
      jest.spyOn(console, "warn").mockImplementation(() => {});
      jest.spyOn(assistantService, "deleteChat").mockRejectedValue(new Error("offline"));
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<ChatSidebar />);
      await user.click(await screen.findByRole("button", { name: "Delete December budget" }));
      await user.click(screen.getByRole("button", { name: "Delete chat" }));
      await screen.findByRole("alert");

      act(() => jest.advanceTimersByTime(5000));
      expect(screen.queryByRole("alert")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  test("doesn't offer deleting for a new chat without messages", async () => {
    render(<ChatSidebar />);
    await screen.findByText("December budget");

    expect(screen.getAllByRole("button", { name: /^Delete/ })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Delete New chat" })).toBeNull();
  });

  test("reports when a saved or new chat is opened", async () => {
    const onChatOpen = jest.fn();
    mockListChats([savedChat("a", "December budget")]);
    render(<ChatSidebar onChatOpen={onChatOpen} />);

    await userEvent.click(await screen.findByRole("button", { name: "December budget" }));
    expect(onChatOpen).toHaveBeenCalledTimes(1);
    expect(useAssistantStore.getState().activeChatId).toBe("a");

    await userEvent.click(screen.getAllByRole("button", { name: "New chat" })[0]);
    expect(onChatOpen).toHaveBeenCalledTimes(2);
  });
});
