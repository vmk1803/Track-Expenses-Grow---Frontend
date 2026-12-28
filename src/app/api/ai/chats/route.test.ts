/** @jest-environment node */
import { beforeEach, describe, expect, test } from "@jest/globals";
import { GET } from "@/app/api/ai/chats/route";
import { auth } from "@/lib/auth/auth";
import { assistantChatRepository } from "@/lib/repository/assistant-chat-repository";

jest.mock("@/lib/auth/auth", () => ({ auth: jest.fn() }));
jest.mock("@/lib/repository/assistant-chat-repository", () => ({
  assistantChatRepository: { listByUserId: jest.fn() },
}));

const mockAuth = auth as unknown as jest.Mock;
const mockListByUserId = assistantChatRepository.listByUserId as unknown as jest.Mock;

const callGet = () => GET(new Request("http://localhost/api/ai/chats"), undefined);

describe("GET /api/ai/chats", () => {
  beforeEach(() => {
    mockAuth.mockReset();
    mockListByUserId.mockReset();
  });

  test("rejects a request without a session", async () => {
    mockAuth.mockResolvedValue(null);

    const response = await callGet();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: "Authentication required." });
    expect(mockListByUserId).not.toHaveBeenCalled();
  });

  test("returns the chats of the signed-in user", async () => {
    const chats = [
      {
        id: "3f0e8c1a-0d55-4c39-9a55-0d6f3b1f2a11",
        title: null,
        createdAt: "2026-12-25T08:40:00.000Z",
        updatedAt: "2026-12-25T08:52:00.000Z",
      },
    ];
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockListByUserId.mockResolvedValue(chats);

    const response = await callGet();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ chats });
    expect(mockListByUserId).toHaveBeenCalledWith("user-1");
  });
});
