import { describe, expect, test } from "@jest/globals";
import type { UIMessage } from "ai";
import { buildChatTitle } from "@/lib/utils/chat-title";

const userMessage = (text: string): UIMessage => ({
  id: "u1",
  role: "user",
  parts: [{ type: "text", text }],
});

describe("buildChatTitle", () => {
  test("uses a short first message as it is, on one line", () => {
    expect(buildChatTitle([userMessage("How much\n did I spend? ")])).toBe("How much did I spend?");
  });

  test("shortens a long first message to 40 characters", () => {
    expect(buildChatTitle([userMessage("a".repeat(41))])).toBe(`${"a".repeat(40)}…`);
  });

  test("doesn't cut an emoji in half", () => {
    expect(buildChatTitle([userMessage(`${"a".repeat(39)}😀bc`)])).toBe(`${"a".repeat(39)}😀…`);
  });

  test("returns null without a user message", () => {
    expect(buildChatTitle([])).toBeNull();
  });
});
