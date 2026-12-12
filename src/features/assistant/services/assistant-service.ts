import { DefaultChatTransport } from "ai";

export const assistantChatTransport = new DefaultChatTransport({
  api: "/api/ai",
  credentials: "include",
});
