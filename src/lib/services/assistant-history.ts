import "server-only";

import { convertToModelMessages, pruneMessages, type ModelMessage, type UIMessage } from "ai";

const MAX_HISTORY_MESSAGES = 10;

export async function buildModelHistory(messages: UIMessage[]): Promise<ModelMessage[]> {
  const recentMessages = messages.slice(-MAX_HISTORY_MESSAGES);
  const firstUserIndex = recentMessages.findIndex((message) => message.role === "user");
  const history = firstUserIndex > 0 ? recentMessages.slice(firstUserIndex) : recentMessages;

  return pruneMessages({
    messages: await convertToModelMessages(history),
    toolCalls: "before-last-2-messages",
    emptyMessages: "remove",
  });
}
