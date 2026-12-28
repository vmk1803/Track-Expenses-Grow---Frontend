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
  // Array.from splits by character, so an emoji at the limit isn't cut in half.
  const characters = Array.from(text);
  return characters.length > MAX_TITLE_LENGTH
    ? `${characters.slice(0, MAX_TITLE_LENGTH).join("").trimEnd()}…`
    : text;
}
