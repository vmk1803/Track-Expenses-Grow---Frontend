import { withAuth } from "@/lib/http/handler";
import { assistantChatService } from "@/lib/services/assistant-chat-service";

export const GET = withAuth(async (_request, _ctx, userId) => {
  const chats = await assistantChatService.listChats(userId);
  return Response.json({ chats });
});
