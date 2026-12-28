import { groq } from "@ai-sdk/groq";
import { consumeStream, generateId, stepCountIs, streamText } from "ai";
import { withAuth } from "@/lib/http/handler";
import { buildAssistantSystemPrompt } from "@/lib/prompts/assistant.prompt";
import { assistantRequestSchema } from "@/lib/schemas/assistant-schemas";
import { assistantChatService } from "@/lib/services/assistant-chat-service";
import { buildModelHistory } from "@/lib/services/assistant-history";
import { createDeleteExpenseTool } from "@/lib/tools/delete-expense.tool";
import { createGetExpensesTool } from "@/lib/tools/get-expenses.tool";
import { createGetIncomeCategoriesTool } from "@/lib/tools/get-income-categories.tool";
import { createSaveExpenseTool } from "@/lib/tools/save-expense.tool";

export const POST = withAuth(async (request, _ctx, userId) => {
  const { id: chatId, messages } = assistantRequestSchema.parse(await request.json());

  await assistantChatService.saveUserMessage({ userId, chatId, messages });

  const result = streamText({
    model: groq(process.env.GROQ_API_MODEL || "llama-3.3-70b-versatile"),
    instructions: buildAssistantSystemPrompt(new Date()),
    messages: await buildModelHistory(messages),
    tools: {
      getExpenses: createGetExpensesTool(request),
      saveExpense: createSaveExpenseTool(request),
      deleteExpense: createDeleteExpenseTool(request),
      getIncomeCategories: createGetIncomeCategoriesTool(request),
    },
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    generateMessageId: generateId,
    // Keeps reading after the browser disconnects, so the reply still finishes and is saved.
    consumeSseStream: consumeStream,
    onEnd: async ({ responseMessage, outcome, finishReason }) => {
      // A reply that breaks off midway is still "completed", with finishReason "error".
      if (outcome.status !== "completed" || finishReason === "error") {
        return;
      }

      try {
        await assistantChatService.saveAssistantMessage({
          chatId,
          message: responseMessage,
          position: messages.length,
        });
      } catch (error) {
        console.error("[assistant] Could not save the reply:", error);
        // Throwing breaks the stream, which is what makes the browser show an error.
        throw error;
      }
    },
  });
});
