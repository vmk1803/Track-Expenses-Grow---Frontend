import "server-only";

import { tool } from "ai";
import { z } from "zod";
import type { ExpenseView } from "@/lib/types/expense";

// Mirrors expenseListQuerySchema; the endpoint does the full validation (such as from <= to).
const getExpensesInputSchema = z.object({
  from: z.iso
    .date()
    .optional()
    .describe("Optional. Earliest spent date to include (inclusive), in YYYY-MM-DD format."),
  to: z.iso
    .date()
    .optional()
    .describe("Optional. Latest spent date to include (inclusive), in YYYY-MM-DD format."),
});

type ApiErrorBody = {
  message?: string;
  issues?: Array<{ path: string; message: string }>;
};

/**
 * Server-side fetch doesn't send the browser's cookies on its own, so the
 * session cookie is copied from the incoming /api/ai request.
 */
export function createGetExpensesTool(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";

  return tool({
    description:
      "Get the signed-in user's expenses. Every input is an optional filter that narrows the results; with no filters it returns the current month.",
    inputSchema: getExpensesInputSchema,
    execute: async (filters) => {
      const expensesUrl = new URL("/api/expenses", request.url);
      for (const [name, value] of Object.entries(filters)) {
        if (value !== undefined) {
          expensesUrl.searchParams.set(name, String(value));
        }
      }

      const response = await fetch(expensesUrl, {
        method: "GET",
        headers: { cookie: cookieHeader },
        cache: "no-store",
      });

      if (!response.ok) {
        const errorBody: ApiErrorBody = await response.json().catch(() => ({}));
        const issueDetails = (errorBody.issues ?? [])
          .map((issue) => `${issue.path}: ${issue.message}`)
          .join("; ");

        throw new Error(
          `Could not load expenses (status ${response.status}). ${errorBody.message ?? ""} ${issueDetails}`.trim()
        );
      }

      const { expenses }: { expenses: ExpenseView[] } = await response.json();
      return { expenses };
    },
  });
}
