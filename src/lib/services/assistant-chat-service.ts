import "server-only";

import type { UIMessage } from "ai";
import { HttpError } from "@/lib/http/http-error";
import {
  assistantChatRepository,
  type AssistantChatRepository,
} from "@/lib/repository/assistant-chat-repository";
import type { AssistantChatSummary } from "@/lib/types/assistant";
import { buildChatTitle } from "@/lib/utils/chat-title";

export class AssistantChatService {
  constructor(private readonly chatStore: AssistantChatRepository) {}

  async listChats(userId: string): Promise<AssistantChatSummary[]> {
    return this.chatStore.listByUserId(userId);
  }

  async listMessages(userId: string, chatId: string): Promise<UIMessage[]> {
    await this.assertOwner(userId, chatId);
    return this.chatStore.listMessages(chatId);
  }

  async renameChat(userId: string, chatId: string, title: string): Promise<void> {
    await this.assertOwner(userId, chatId);
    await this.chatStore.updateTitle(chatId, title);
  }

  async deleteChat(userId: string, chatId: string): Promise<void> {
    await this.assertOwner(userId, chatId);
    await this.chatStore.delete(chatId);
  }

  /**
   * Call before generating a reply. Creates the chat on its first message, names an
   * untitled chat after that message, and rejects a chat that belongs to someone else. The last message is the assistant's when the
   * user answered an approval request; then there is no new user message to save.
   */
  async saveUserMessage(input: {
    userId: string;
    chatId: string;
    messages: UIMessage[];
  }): Promise<void> {
    await this.chatStore.createIfMissing(input.chatId, input.userId);
    await this.assertOwner(input.userId, input.chatId);

    const title = buildChatTitle(input.messages);
    if (title) {
      await this.chatStore.setTitleIfEmpty(input.chatId, title);
    }

    const position = input.messages.length - 1;
    const lastMessage = input.messages[position];
    if (lastMessage?.role === "user") {
      await this.chatStore.saveMessage(input.chatId, lastMessage, position);
    }
  }

  /** Relies on saveUserMessage having checked who owns the chat. */
  async saveAssistantMessage(input: {
    chatId: string;
    message: UIMessage;
    position: number;
  }): Promise<void> {
    await this.chatStore.saveMessage(input.chatId, input.message, input.position);
  }

  private async assertOwner(userId: string, chatId: string): Promise<void> {
    const ownerId = await this.chatStore.findOwnerId(chatId);
    if (ownerId !== userId) {
      throw new HttpError(404, "Chat not found.");
    }
  }
}

export const assistantChatService = new AssistantChatService(assistantChatRepository);
