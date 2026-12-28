import { withAuth } from "@/lib/http/handler";
import { chatIdParamSchema, chatUpdateSchema } from "@/lib/schemas/assistant-schemas";
import { assistantChatService } from "@/lib/services/assistant-chat-service";

type Ctx = RouteContext<"/api/ai/chats/[chatId]">;

export const GET = withAuth<Ctx>(async (_request, ctx, userId) => {
  const { chatId } = chatIdParamSchema.parse(await ctx.params);
  const messages = await assistantChatService.listMessages(userId, chatId);
  return Response.json({ messages });
});

export const PATCH = withAuth<Ctx>(async (request, ctx, userId) => {
  const { chatId } = chatIdParamSchema.parse(await ctx.params);
  const { title } = chatUpdateSchema.parse(await request.json());
  await assistantChatService.renameChat(userId, chatId, title);
  return new Response(null, { status: 204 });
});

export const DELETE = withAuth<Ctx>(async (_request, ctx, userId) => {
  const { chatId } = chatIdParamSchema.parse(await ctx.params);
  await assistantChatService.deleteChat(userId, chatId);
  return new Response(null, { status: 204 });
});
