import "server-only";

import { tool } from "ai";
import { z } from "zod";

const deleteExpenseInputSchema = z.object({
  expenseId: z
    .uuid()
    .describe("Required. The id of the expense to delete, taken from the getExpenses tool result."),
});

type ApiErrorBody = {
  message?: string;
};

/** Sends the session cookie from the incoming /api/ai request, like the other expense tools. */
export function createDeleteExpenseTool(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";

  return tool({
    description:
      "Delete one of the signed-in user's expenses by its id. Use getExpenses first to find the right expense and its id. Never guess an id. Confirm with the user which expense to delete before calling this.",
    inputSchema: deleteExpenseInputSchema,
    needsApproval: true,
    execute: async ({ expenseId }) => {
      const expenseUrl = new URL(`/api/expenses/${expenseId}`, request.url);
      const response = await fetch(expenseUrl, {
        method: "DELETE",
        headers: { cookie: cookieHeader },
        cache: "no-store",
      });

      if (!response.ok) {
        const errorBody: ApiErrorBody = await response.json().catch(() => ({}));
        throw new Error(
          `Could not delete the expense (status ${response.status}). ${errorBody.message ?? ""}`.trim()
        );
      }

      return { deleted: true, expenseId };
    },
  });
}
