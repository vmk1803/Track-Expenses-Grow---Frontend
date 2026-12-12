import { groq } from "@ai-sdk/groq";
import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from "ai";
import { withAuth } from "@/lib/http/handler";
import { buildAssistantSystemPrompt } from "@/lib/prompts/assistant.prompt";
import { createDeleteExpenseTool } from "@/lib/tools/delete-expense.tool";
import { createGetExpensesTool } from "@/lib/tools/get-expenses.tool";
import { createGetIncomeCategoriesTool } from "@/lib/tools/get-income-categories.tool";
import { createSaveExpenseTool } from "@/lib/tools/save-expense.tool";

export const POST = withAuth(async (request) => {
  const { messages }: { messages: UIMessage[] } = await request.json();

  const result = streamText({
    model: groq(process.env.GROQ_API_MODEL || "llama-3.3-70b-versatile"),
    system: buildAssistantSystemPrompt(new Date()),
    messages: await convertToModelMessages(messages),
    tools: {
      getExpenses: createGetExpensesTool(request),
      saveExpense: createSaveExpenseTool(request),
      deleteExpense: createDeleteExpenseTool(request),
      getIncomeCategories: createGetIncomeCategoriesTool(request),
    },
    stopWhen: stepCountIs(5)
  });

  return result.toUIMessageStreamResponse();
});
