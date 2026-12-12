import "server-only";

import { tool } from "ai";
import { z } from "zod";
import type { ExpenseView } from "@/lib/types/expense";

/**
 * Server-side fetch doesn't send the browser's cookies on its own, so the
 * session cookie is copied from the incoming /api/ai request.
 */
export function createGetExpensesTool(request: Request) {
  const expensesUrl = new URL("/api/expenses", request.url);
  const cookieHeader = request.headers.get("cookie") ?? "";

  return tool({
    description: "Get the signed-in user's expenses.",
    inputSchema: z.object({}),
    execute: async () => {
      const response = await fetch(expensesUrl, {
        method: "GET",
        headers: { cookie: cookieHeader },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Could not load expenses (status ${response.status}).`);
      }

      const { expenses }: { expenses: ExpenseView[] } = await response.json();
      return { expenses };
    },
  });
}
