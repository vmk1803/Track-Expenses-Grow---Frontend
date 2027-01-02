/** @jest-environment node */
import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { groq } from "@ai-sdk/groq";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { POST } from "@/app/api/ai/route";
import { auth } from "@/lib/auth/auth";
import { assistantChatRepository } from "@/lib/repository/assistant-chat-repository";

jest.mock("@ai-sdk/groq", () => ({ groq: jest.fn() }));
jest.mock("@/lib/auth/auth", () => ({ auth: jest.fn() }));
jest.mock("@/lib/repository/assistant-chat-repository", () => ({
  assistantChatRepository: {
    createIfMissing: jest.fn(),
    findOwnerId: jest.fn(),
    saveMessage: jest.fn(),
    setTitleIfEmpty: jest.fn(),
  },
}));

const mockAuth = auth as unknown as jest.Mock;
const mockGroq = groq as unknown as jest.Mock;
const mockFindOwnerId = assistantChatRepository.findOwnerId as unknown as jest.Mock;
const mockSaveMessage = assistantChatRepository.saveMessage as unknown as jest.Mock;

const chatId = "3f0e8c1a-0d55-4c39-9a55-0d6f3b1f2a11";
const question = { id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] };

type DoStream = Extract<
  NonNullable<ConstructorParameters<typeof MockLanguageModelV4>[0]>["doStream"],
  (...args: never[]) => unknown
>;
type StreamPart =
  Awaited<ReturnType<DoStream>>["stream"] extends ReadableStream<infer Part> ? Part : never;

const replyStart: StreamPart[] = [
  { type: "stream-start", warnings: [] },
  { type: "text-start", id: "t1" },
  { type: "text-delta", id: "t1", delta: "Hello" },
];
const completeReply: StreamPart[] = [
  ...replyStart,
  { type: "text-end", id: "t1" },
  {
    type: "finish",
    finishReason: { unified: "stop", raw: "stop" },
    usage: {
      inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
      outputTokens: { total: 1, text: 1, reasoning: 0 },
    },
  },
];

const doStream = jest.fn();
const replyWith = (chunks: StreamPart[]) =>
  doStream.mockImplementation(async () => ({ stream: simulateReadableStream({ chunks }) }));

const callPost = (body: unknown = { id: chatId, messages: [question] }) =>
  POST(
    new Request("http://localhost/api/ai", { method: "POST", body: JSON.stringify(body) }),
    undefined
  );

describe("POST /api/ai", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    // Failing requests are logged on purpose; keep them out of the test output.
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindOwnerId.mockResolvedValue("user-1");
    mockGroq.mockReturnValue(new MockLanguageModelV4({ doStream: doStream as unknown as DoStream }));
    replyWith(completeReply);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("saves the user's message before calling the model and the reply after it", async () => {
    let savedBeforeModelCall = 0;
    doStream.mockImplementation(async () => {
      savedBeforeModelCall = mockSaveMessage.mock.calls.length;
      return { stream: simulateReadableStream({ chunks: completeReply }) };
    });

    const response = await callPost();
    const events = await response.text();

    expect(savedBeforeModelCall).toBe(1);
    expect(mockSaveMessage).toHaveBeenCalledTimes(2);
    expect(mockSaveMessage.mock.calls[0]).toEqual([chatId, question, 0]);

    const [, reply, position] = mockSaveMessage.mock.calls[1];
    expect(position).toBe(1);
    expect(reply).toMatchObject({
      role: "assistant",
      parts: [{ type: "step-start" }, { type: "text", text: "Hello", state: "done" }],
    });
    expect(events).toContain(`"messageId":"${reply.id}"`);
  });

  test("saves the reply to an answered approval under the original message id", async () => {
    const waitingReply = {
      id: "a1",
      role: "assistant",
      parts: [
        { type: "step-start" },
        {
          type: "tool-deleteExpense",
          toolCallId: "call-1",
          state: "approval-responded",
          input: { expenseId: "7b0c4c52-6f0e-4b0e-9a55-0d6f3b1f2a11" },
          approval: { id: "approval-1", approved: false },
        },
      ],
    };

    await (await callPost({ id: chatId, messages: [question, waitingReply] })).text();

    expect(mockSaveMessage).toHaveBeenCalledTimes(1);
    const [, reply] = mockSaveMessage.mock.calls[0];
    expect(reply.id).toBe("a1");
    expect(reply.parts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "tool-deleteExpense", state: "output-denied" }),
        expect.objectContaining({ type: "text", text: "Hello" }),
      ])
    );
  });

  test("still saves the reply when the browser disconnects", async () => {
    const response = await callPost();
    const reader = response.body!.getReader();
    await reader.read();
    await reader.cancel();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(mockSaveMessage).toHaveBeenCalledTimes(2);
    expect(mockSaveMessage.mock.calls[1][1].parts).toContainEqual(
      expect.objectContaining({ type: "text", text: "Hello", state: "done" })
    );
  });

  test("doesn't call the model when the user's message can't be saved", async () => {
    mockSaveMessage.mockRejectedValue(new Error("database down"));

    const response = await callPost();

    expect(response.status).toBe(500);
    expect(doStream).not.toHaveBeenCalled();
  });

  test("breaks the stream when the reply can't be saved", async () => {
    mockSaveMessage.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("database down"));

    const response = await callPost();

    await expect(response.text()).rejects.toThrow("database down");
  });

  test("doesn't save a reply that fails midway", async () => {
    replyWith([...replyStart, { type: "error", error: new Error("groq down") }]);

    await (await callPost()).text();

    expect(mockSaveMessage.mock.calls).toEqual([[chatId, question, 0]]);
  });

  test("doesn't save a reply when the model call fails", async () => {
    doStream.mockRejectedValue(new Error("rate limited"));

    await (await callPost()).text();

    expect(mockSaveMessage.mock.calls).toEqual([[chatId, question, 0]]);
  });

  test("rejects a chat that belongs to another user", async () => {
    mockFindOwnerId.mockResolvedValue("user-2");

    const response = await callPost();

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "Chat not found." });
    expect(mockSaveMessage).not.toHaveBeenCalled();
    expect(doStream).not.toHaveBeenCalled();
  });

  test("rejects a chat id that isn't a UUID", async () => {
    const response = await callPost({ id: "abc", messages: [question] });

    expect(response.status).toBe(400);
    expect(mockSaveMessage).not.toHaveBeenCalled();
  });
});
