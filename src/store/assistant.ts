import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { generateId, type UIMessage } from "ai";

export type AssistantChat = {
  id: string;
  messages: UIMessage[];
  /** The name the user gave the chat; null falls back to the first message. */
  customTitle: string | null;
};

type AssistantState = {
  /** Newest first. Kept in memory only, so a reload starts over. */
  chats: AssistantChat[];
  activeChatId: string;
  /** True while a reply streams; switching chats then would drop the rest of it. */
  isReplying: boolean;
  createChat: () => void;
  selectChat: (chatId: string) => void;
  updateChatMessages: (chatId: string, messages: UIMessage[]) => void;
  renameChat: (chatId: string, title: string) => void;
  setReplying: (isReplying: boolean) => void;
};

function createEmptyChat(): AssistantChat {
  return { id: generateId(), messages: [], customTitle: null };
}

const firstChat = createEmptyChat();

export const useAssistantStore = create<AssistantState>()(
  devtools(
    (set) => ({
      chats: [firstChat],
      activeChatId: firstChat.id,
      isReplying: false,
      createChat: () =>
        set(
          (state) => {
            const activeChat = state.chats.find((chat) => chat.id === state.activeChatId);
            // Don't pile up empty chats: an unused one is reused.
            if (activeChat && activeChat.messages.length === 0) {
              return state;
            }
            const chat = createEmptyChat();
            return { chats: [chat, ...state.chats], activeChatId: chat.id };
          },
          undefined,
          "createChat"
        ),
      selectChat: (chatId) => set({ activeChatId: chatId }, undefined, "selectChat"),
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
              chat.id === chatId ? { ...chat, customTitle: title.trim() || null } : chat
            ),
          }),
          undefined,
          "renameChat"
        ),
      setReplying: (isReplying) => set({ isReplying }, undefined, "setReplying"),
    }),
    { name: "assistant", enabled: process.env.NODE_ENV !== "production" }
  )
);
