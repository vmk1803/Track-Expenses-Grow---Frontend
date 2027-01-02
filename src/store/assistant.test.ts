import { beforeEach, describe, expect, test } from "@jest/globals";
import type { UIMessage } from "ai";
import { useAssistantStore } from "@/store/assistant";

const savedChat = (id: string) => ({ id, title: null, createdAt: "", updatedAt: "" });
const message = (id: string): UIMessage => ({
  id,
  role: "user",
  parts: [{ type: "text", text: id }],
});
const store = () => useAssistantStore.getState();
const findChat = (id: string) => store().chats.find((chat) => chat.id === id);

describe("assistant store", () => {
  beforeEach(() => {
    useAssistantStore.setState(useAssistantStore.getInitialState(), true);
    store().addSavedChats([savedChat("a"), savedChat("b")]);
  });

  test("puts loaded messages into the chat they belong to", () => {
    store().selectChat("b");
    store().setLoadedMessages("a", [message("m1")]);

    expect(findChat("a")).toMatchObject({ messages: [message("m1")], areMessagesLoaded: true });
    expect(findChat("b")).toMatchObject({ messages: [], areMessagesLoaded: false });
  });

  test("ignores a late response for a chat that is already loaded", () => {
    store().setLoadedMessages("a", [message("m1")]);
    store().updateChatMessages("a", [message("m1"), message("m2")]);
    store().setLoadedMessages("a", [message("m1")]);

    expect(findChat("a")?.messages).toEqual([message("m1"), message("m2")]);
  });

  test("goes back to the unused chat when a new one is asked for from a loading chat", () => {
    const unusedChatId = store().activeChatId;
    store().selectChat("a");
    store().createChat();

    expect(store().activeChatId).toBe(unusedChatId);
    expect(store().chats).toHaveLength(3);
  });

  test("creates a chat when every loaded chat is in use", () => {
    const usedChatId = store().activeChatId;
    store().updateChatMessages(usedChatId, [message("m1")]);
    store().selectChat("a");
    store().createChat();

    expect(store().chats).toHaveLength(4);
    expect(store().activeChatId).toBe(store().chats[0].id);
    expect([usedChatId, "a", "b"]).not.toContain(store().activeChatId);
  });

  test("keeps the open chat when another one is deleted", () => {
    store().selectChat("b");
    store().deleteChat("a");

    expect(findChat("a")).toBeUndefined();
    expect(store().activeChatId).toBe("b");
  });

  test("goes to the unused chat when the open one is deleted", () => {
    const unusedChatId = store().activeChatId;
    store().selectChat("a");
    store().deleteChat("a");

    expect(store().activeChatId).toBe(unusedChatId);
    expect(store().chats.map((chat) => chat.id)).toEqual([unusedChatId, "b"]);
  });

  test("opens a new empty chat when the open one is deleted and none is unused", () => {
    const usedChatId = store().activeChatId;
    store().updateChatMessages(usedChatId, [message("m1")]);
    store().deleteChat(usedChatId);

    expect(store().chats).toHaveLength(3);
    expect(findChat(usedChatId)).toBeUndefined();
    expect(findChat(store().activeChatId)).toMatchObject({ messages: [], areMessagesLoaded: true });
  });

  test("changes nothing when the deleted id isn't in the store", () => {
    const { chats, activeChatId } = store();
    store().deleteChat("missing");

    expect(store()).toMatchObject({ chats, activeChatId });
  });
});
