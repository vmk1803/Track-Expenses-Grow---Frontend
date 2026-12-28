import "server-only";

import type { UIMessage } from "ai";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { AssistantChatSummary } from "@/lib/types/assistant";

export class AssistantChatRepository {
  async listByUserId(userId: string): Promise<AssistantChatSummary[]> {
    const rows = await prisma.assistantChat.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  /** Does nothing when the chat exists, even if it belongs to another user. */
  async createIfMissing(chatId: string, userId: string): Promise<void> {
    await prisma.assistantChat.createMany({
      data: [{ id: chatId, userId }],
      skipDuplicates: true,
    });
  }

  async findOwnerId(chatId: string): Promise<string | null> {
    const row = await prisma.assistantChat.findUnique({
      where: { id: chatId },
      select: { userId: true },
    });

    return row?.userId ?? null;
  }

  async updateTitle(chatId: string, title: string): Promise<void> {
    await prisma.assistantChat.update({
      where: { id: chatId },
      data: { title },
      select: { id: true },
    });
  }

  /** The database deletes the chat's messages with it (onDelete: Cascade). */
  async delete(chatId: string): Promise<void> {
    // deleteMany, because delete throws when a simultaneous request already removed the chat.
    await prisma.assistantChat.deleteMany({ where: { id: chatId } });
  }

  async setTitleIfEmpty(chatId: string, title: string): Promise<void> {
    await prisma.assistantChat.updateMany({
      where: { id: chatId, title: null },
      data: { title },
    });
  }

  async listMessages(chatId: string): Promise<UIMessage[]> {
    const rows = await prisma.assistantMessage.findMany({
      where: { chatId },
      orderBy: { position: "asc" },
      select: { id: true, role: true, parts: true, metadata: true },
    });

    return rows.map((row) => ({
      id: row.id,
      role: row.role,
      parts: row.parts as unknown as UIMessage["parts"],
      ...(row.metadata === null ? {} : { metadata: row.metadata }),
    }));
  }

  /**
   * Saves a new message, or updates it when its id is already in the chat. An update
   * keeps the original position: a continued reply is passed in with the next free one.
   */
  async saveMessage(chatId: string, message: UIMessage, position: number): Promise<void> {
    const content = {
      parts: message.parts as unknown as Prisma.InputJsonValue,
      metadata: message.metadata as Prisma.InputJsonValue | undefined,
    };

    await prisma.assistantChat.update({
      where: { id: chatId },
      data: {
        updatedAt: new Date(),
        messages: {
          upsert: {
            where: { chatId_id: { chatId, id: message.id } },
            create: { id: message.id, role: message.role, position, ...content },
            update: content,
          },
        },
      },
      select: { id: true },
    });
  }
}

export const assistantChatRepository = new AssistantChatRepository();
