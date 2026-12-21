import type { UIMessage } from "ai";

const MAX_TITLE_LENGTH = 40;

export const DEFAULT_CHAT_TITLE = "New chat";

export function readMessageText(message: UIMessage) {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

/** The start of the user's first message, or null before anything was sent. */
export function buildChatTitle(messages: UIMessage[]) {
  const firstUserMessage = messages.find((message) => message.role === "user");
  const text = firstUserMessage ? readMessageText(firstUserMessage).replace(/\s+/g, " ").trim() : "";
  if (!text) {
    return null;
  }
  return text.length > MAX_TITLE_LENGTH ? `${text.slice(0, MAX_TITLE_LENGTH).trimEnd()}…` : text;
}
