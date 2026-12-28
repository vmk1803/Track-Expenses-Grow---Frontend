/** @jest-environment node */
import { beforeEach, describe, expect, test } from "@jest/globals";
import type { UIMessage } from "ai";
import type { AssistantChatRepository } from "@/lib/repository/assistant-chat-repository";
import { AssistantChatService } from "@/lib/services/assistant-chat-service";

jest.mock("@/lib/repository/assistant-chat-repository", () => ({ assistantChatRepository: {} }));

const chatId = "3f0e8c1a-0d55-4c39-9a55-0d6f3b1f2a11";
const question: UIMessage = { id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] };
const answer: UIMessage = { id: "a1", role: "assistant", parts: [{ type: "text", text: "Hello" }] };
const followUp: UIMessage = { id: "u2", role: "user", parts: [{ type: "text", text: "Thanks" }] };

const chatStore = {
  createIfMissing: jest.fn(),
  findOwnerId: jest.fn(),
  saveMessage: jest.fn(),
  setTitleIfEmpty: jest.fn(),
};
const service = new AssistantChatService(chatStore as unknown as AssistantChatRepository);

describe("AssistantChatService.saveUserMessage", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    chatStore.findOwnerId.mockResolvedValue("user-1");
  });

  test("creates the chat and saves only the newest message", async () => {
    await service.saveUserMessage({
      userId: "user-1",
      chatId,
      messages: [question, answer, followUp],
    });

    expect(chatStore.createIfMissing).toHaveBeenCalledWith(chatId, "user-1");
    expect(chatStore.saveMessage.mock.calls).toEqual([[chatId, followUp, 2]]);
  });

  test("names an untitled chat after its first message, not its newest", async () => {
    await service.saveUserMessage({
      userId: "user-1",
      chatId,
      messages: [question, answer, followUp],
    });

    expect(chatStore.setTitleIfEmpty.mock.calls).toEqual([[chatId, "Hi"]]);
  });

  test("rejects a chat that belongs to another user", async () => {
    chatStore.findOwnerId.mockResolvedValue("user-2");

    await expect(
      service.saveUserMessage({ userId: "user-1", chatId, messages: [question] })
    ).rejects.toMatchObject({ statusCode: 404, message: "Chat not found." });
    expect(chatStore.setTitleIfEmpty).not.toHaveBeenCalled();
    expect(chatStore.saveMessage).not.toHaveBeenCalled();
  });

  test("saves no user message when the user answered an approval request", async () => {
    await service.saveUserMessage({ userId: "user-1", chatId, messages: [question, answer] });

    expect(chatStore.findOwnerId).toHaveBeenCalledWith(chatId);
    expect(chatStore.saveMessage).not.toHaveBeenCalled();
  });
});
