/** @jest-environment node */
import { beforeEach, describe, expect, test } from "@jest/globals";
import { DELETE, GET, PATCH } from "@/app/api/ai/chats/[chatId]/route";
import { auth } from "@/lib/auth/auth";
import { assistantChatRepository } from "@/lib/repository/assistant-chat-repository";

jest.mock("@/lib/auth/auth", () => ({ auth: jest.fn() }));
jest.mock("@/lib/repository/assistant-chat-repository", () => ({
  assistantChatRepository: {
    findOwnerId: jest.fn(),
    listMessages: jest.fn(),
    updateTitle: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockAuth = auth as unknown as jest.Mock;
const mockFindOwnerId = assistantChatRepository.findOwnerId as unknown as jest.Mock;
const mockListMessages = assistantChatRepository.listMessages as unknown as jest.Mock;
const mockUpdateTitle = assistantChatRepository.updateTitle as unknown as jest.Mock;
const mockDelete = assistantChatRepository.delete as unknown as jest.Mock;

const savedChatId = "3f0e8c1a-0d55-4c39-9a55-0d6f3b1f2a11";
const messages = [{ id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] }];

const callGet = (chatId = savedChatId) =>
  GET(new Request(`http://localhost/api/ai/chats/${chatId}`), {
    params: Promise.resolve({ chatId }),
  });

describe("GET /api/ai/chats/:chatId", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindOwnerId.mockResolvedValue("user-1");
    mockListMessages.mockResolvedValue(messages);
  });

  test("returns the messages to the chat's owner", async () => {
    const response = await callGet();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ messages });
    expect(mockListMessages).toHaveBeenCalledWith(savedChatId);
  });

  test("rejects a request without a session", async () => {
    mockAuth.mockResolvedValue(null);

    expect((await callGet()).status).toBe(401);
    expect(mockListMessages).not.toHaveBeenCalled();
  });

  test("rejects a chat id that isn't a UUID", async () => {
    expect((await callGet("abc")).status).toBe(400);
    expect(mockListMessages).not.toHaveBeenCalled();
  });

  test.each([
    ["doesn't exist", null],
    ["belongs to another user", "user-2"],
  ])("returns 404 when the chat %s", async (_case, ownerId) => {
    mockFindOwnerId.mockResolvedValue(ownerId);

    const response = await callGet();

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "Chat not found." });
    expect(mockListMessages).not.toHaveBeenCalled();
  });
});

const callPatch = (title: string, chatId = savedChatId) =>
  PATCH(
    new Request(`http://localhost/api/ai/chats/${chatId}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),
    { params: Promise.resolve({ chatId }) }
  );

describe("PATCH /api/ai/chats/:chatId", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindOwnerId.mockResolvedValue("user-1");
  });

  test("saves the trimmed title for the chat's owner", async () => {
    const response = await callPatch("  December budget ");

    expect(response.status).toBe(204);
    expect(mockUpdateTitle.mock.calls).toEqual([[savedChatId, "December budget"]]);
  });

  test("rejects a request without a session", async () => {
    mockAuth.mockResolvedValue(null);

    expect((await callPatch("December budget")).status).toBe(401);
    expect(mockUpdateTitle).not.toHaveBeenCalled();
  });

  test.each([
    ["an empty title", "", savedChatId],
    ["a title of only spaces", "   ", savedChatId],
    ["a title over 60 characters", "a".repeat(61), savedChatId],
    ["a chat id that isn't a UUID", "December budget", "abc"],
  ])("rejects %s", async (_case, title, chatId) => {
    expect((await callPatch(title, chatId)).status).toBe(400);
    expect(mockUpdateTitle).not.toHaveBeenCalled();
  });

  test.each([
    ["doesn't exist", null],
    ["belongs to another user", "user-2"],
  ])("returns 404 when the chat %s", async (_case, ownerId) => {
    mockFindOwnerId.mockResolvedValue(ownerId);

    const response = await callPatch("December budget");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "Chat not found." });
    expect(mockUpdateTitle).not.toHaveBeenCalled();
  });
});

const callDelete = (chatId = savedChatId) =>
  DELETE(new Request(`http://localhost/api/ai/chats/${chatId}`, { method: "DELETE" }), {
    params: Promise.resolve({ chatId }),
  });

describe("DELETE /api/ai/chats/:chatId", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindOwnerId.mockResolvedValue("user-1");
  });

  test("deletes the chat for its owner", async () => {
    const response = await callDelete();

    expect(response.status).toBe(204);
    expect(mockDelete.mock.calls).toEqual([[savedChatId]]);
  });

  test("rejects a request without a session", async () => {
    mockAuth.mockResolvedValue(null);

    expect((await callDelete()).status).toBe(401);
    expect(mockDelete).not.toHaveBeenCalled();
  });

  test("rejects a chat id that isn't a UUID", async () => {
    expect((await callDelete("abc")).status).toBe(400);
    expect(mockDelete).not.toHaveBeenCalled();
  });

  test.each([
    ["doesn't exist", null],
    ["belongs to another user", "user-2"],
  ])("returns 404 when the chat %s", async (_case, ownerId) => {
    mockFindOwnerId.mockResolvedValue(ownerId);

    const response = await callDelete();

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "Chat not found." });
    expect(mockDelete).not.toHaveBeenCalled();
  });
});
