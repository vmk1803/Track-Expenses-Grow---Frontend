import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { UIMessage } from "ai";
import type { ChatSummary } from "@/features/assistant/types/assistant";

export type AssistantChat = {
  id: string;
  messages: UIMessage[];
  /** The name the user gave the chat, or its saved title; null falls back to the first message. */
  customTitle: string | null;
  /** False for a saved chat whose messages are still only on the server. */
  areMessagesLoaded: boolean;
};

type AssistantState = {
  /** Newest first: chats started since the page loaded, then the saved ones from the server. */
  chats: AssistantChat[];
  activeChatId: string;
  /** True while a reply streams; switching chats then would drop the rest of it. */
  isReplying: boolean;
  createChat: () => void;
  /** Adds chats from the server after the existing ones, skipping those already here. */
  addSavedChats: (savedChats: ChatSummary[]) => void;
  selectChat: (chatId: string) => void;
  /** Fills in a saved chat. Ignored once loaded: a late response must not undo newer messages. */
  setLoadedMessages: (chatId: string, messages: UIMessage[]) => void;
  updateChatMessages: (chatId: string, messages: UIMessage[]) => void;
  renameChat: (chatId: string, title: string) => void;
  /** Removes the chat; when it was the active one, an empty chat takes its place. */
  deleteChat: (chatId: string) => void;
  setReplying: (isReplying: boolean) => void;
};

function createEmptyChat(): AssistantChat {
  // A UUID, because the server saves the chat under this id.
  return { id: crypto.randomUUID(), messages: [], customTitle: null, areMessagesLoaded: true };
}

function openEmptyChat(chats: AssistantChat[]): Pick<AssistantState, "chats" | "activeChatId"> {
  // Don't pile up empty chats: an unused one is reused.
  const unusedChat = chats.find((chat) => chat.areMessagesLoaded && chat.messages.length === 0);
  if (unusedChat) {
    return { chats, activeChatId: unusedChat.id };
  }
  const chat = createEmptyChat();
  return { chats: [chat, ...chats], activeChatId: chat.id };
}

const firstChat = createEmptyChat();

export const useAssistantStore = create<AssistantState>()(
  devtools(
    (set) => ({
      chats: [firstChat],
      activeChatId: firstChat.id,
      isReplying: false,
      createChat: () => set((state) => openEmptyChat(state.chats), undefined, "createChat"),
      addSavedChats: (savedChats) =>
        set(
          (state) => {
            const existingIds = new Set(state.chats.map((chat) => chat.id));
            const missingChats = savedChats
              .filter((chat) => !existingIds.has(chat.id))
              .map((chat) => ({
                id: chat.id,
                messages: [],
                customTitle: chat.title,
                areMessagesLoaded: false,
              }));
            return { chats: [...state.chats, ...missingChats] };
          },
          undefined,
          "addSavedChats"
        ),
      selectChat: (chatId) => set({ activeChatId: chatId }, undefined, "selectChat"),
      setLoadedMessages: (chatId, messages) =>
        set(
          (state) => ({
            chats: state.chats.map((chat) =>
              chat.id === chatId && !chat.areMessagesLoaded
                ? { ...chat, messages, areMessagesLoaded: true }
                : chat
            ),
          }),
          undefined,
          "setLoadedMessages"
        ),
      updateChatMessages: (chatId, messages) =>
        set(
          (state) => ({
            chats: state.chats.map((chat) => (chat.id === chatId ? { ...chat, messages } : chat)),
          }),
          undefined,
          "updateChatMessages"
        ),
      renameChat: (chatId, title) =>
        set(
          (state) => ({
            chats: state.chats.map((chat) =>
              chat.id === chatId ? { ...chat, customTitle: title } : chat
            ),
          }),
          undefined,
          "renameChat"
        ),
      deleteChat: (chatId) =>
        set(
          (state) => {
            const chats = state.chats.filter((chat) => chat.id !== chatId);
            return chatId === state.activeChatId ? openEmptyChat(chats) : { chats };
          },
          undefined,
          "deleteChat"
        ),
      setReplying: (isReplying) => set({ isReplying }, undefined, "setReplying"),
    }),
    { name: "assistant", enabled: process.env.NODE_ENV !== "production" }
  )
);
