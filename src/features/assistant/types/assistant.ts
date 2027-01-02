import type { UIMessage } from "ai";

export type ChatSummary = {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatListResponse = {
  chats: ChatSummary[];
};

export type ChatMessagesResponse = {
  messages: UIMessage[];
};
