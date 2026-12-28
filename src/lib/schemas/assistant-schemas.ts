import type { UIMessage } from "ai";
import { z } from "zod";

type MessagePart = UIMessage["parts"][number];

// Only checks that it is a part, and returns it untouched: the AI SDK owns the shape of parts.
const messagePartSchema = z.custom<MessagePart>(
  (part) => typeof part === "object" && part !== null && "type" in part && typeof part.type === "string",
  "Invalid message part."
);

const assistantMessageSchema = z.looseObject({
  // The length limit of assistant_messages.id.
  id: z.string().min(1).max(64),
  role: z.enum(["system", "user", "assistant"]),
  parts: z.array(messagePartSchema)
});

/** The body useChat sends: the chat's id and its whole conversation. */
export const assistantRequestSchema = z.object({
  id: z.uuid(),
  messages: z.array(assistantMessageSchema).min(1)
});

export const chatIdParamSchema = z.object({
  chatId: z.uuid()
});

export const chatUpdateSchema = z.object({
  // The length limit of assistant_chats.title.
  title: z.string().trim().min(1).max(60)
});
