import "server-only";

import { tool } from "ai";
import { z } from "zod";
import type { ExpenseView } from "@/lib/types/expense";
import { incomeCategories } from "@/lib/types/income";

const categoryCodes = incomeCategories.map((category) => category.code);

const saveExpenseInputSchema = z.object({
  category: z
    .enum(categoryCodes)
    .describe("Required. The expense category code, e.g. GROCERIES or DINING_OUT."),
  description: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .describe("Required. A short note about what the money was spent on, e.g. 'Weekly vegetables'."),
  amount: z
    .number()
    .positive()
    .describe("Required. The amount spent in Indian rupees, as a plain number, e.g. 850."),
  spentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .describe("Required. The date the money was spent, in YYYY-MM-DD format."),
});

type ApiErrorBody = {
  message?: string;
  issues?: Array<{ path: string; message: string }>;
};

/** Sends the session cookie from the incoming /api/ai request, like the get expenses tool. */
export function createSaveExpenseTool(request: Request) {
  const expensesUrl = new URL("/api/expenses", request.url);
  const cookieHeader = request.headers.get("cookie") ?? "";

  return tool({
    description:
      "Save a new expense for the signed-in user. Only call this when the user has given every field: category, description, amount and spent date. Never guess or infer a missing value. If any field is missing or unclear, ask the user for it first.",
    inputSchema: saveExpenseInputSchema,
    execute: async (expenseInput) => {
      const response = await fetch(expensesUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieHeader },
        body: JSON.stringify(expenseInput),
        cache: "no-store",
      });

      if (!response.ok) {
        const errorBody: ApiErrorBody = await response.json().catch(() => ({}));
        const issueDetails = (errorBody.issues ?? [])
          .map((issue) => `${issue.path}: ${issue.message}`)
          .join("; ");

        throw new Error(
          `Could not save the expense (status ${response.status}). ${errorBody.message ?? ""} ${issueDetails}`.trim()
        );
      }

      const { expense }: { expense: ExpenseView } = await response.json();
      return { expense };
    },
  });
}
