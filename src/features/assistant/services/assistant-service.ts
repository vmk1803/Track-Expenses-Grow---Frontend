import { DefaultChatTransport } from "ai";
import type {
  ChatListResponse,
  ChatMessagesResponse,
} from "@/features/assistant/types/assistant";
import { apiRequest } from "@/lib/api/http-client";

export const assistantChatTransport = new DefaultChatTransport({
  api: "/api/ai",
  credentials: "include",
});

export const assistantService = {
  listChats() {
    return apiRequest<ChatListResponse>("/ai/chats", {
      method: "GET",
    });
  },
  listMessages(chatId: string) {
    return apiRequest<ChatMessagesResponse>(`/ai/chats/${chatId}`, {
      method: "GET",
    });
  },
  renameChat(chatId: string, title: string) {
    return apiRequest<void>(`/ai/chats/${chatId}`, {
      method: "PATCH",
      body: { title },
    });
  },
  deleteChat(chatId: string) {
    return apiRequest<void>(`/ai/chats/${chatId}`, {
      method: "DELETE",
    });
  },
};
