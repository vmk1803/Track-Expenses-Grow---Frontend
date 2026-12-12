import "server-only";

import { tool } from "ai";
import { z } from "zod";

const getIncomeCategoriesInputSchema = z.object({});

const incomeCategoriesResponseSchema = z.object({
  categories: z.array(
    z.object({
      code: z.string(),
      name: z.string(),
    })
  ),
});

/** Sends the session cookie from the incoming /api/ai request, like the expense tools. */
export function createGetIncomeCategoriesTool(request: Request) {
  const categoriesUrl = new URL("/api/income/categories", request.url);
  const cookieHeader = request.headers.get("cookie") ?? "";

  return tool({
    description:
      "Get the list of budget categories the app supports. Each has a code (e.g. GROCERIES) and a display name (e.g. Groceries). Use it to find the right category code before saving an expense, or to show the user which categories exist. Takes no inputs.",
    inputSchema: getIncomeCategoriesInputSchema,
    execute: async () => {
      const response = await fetch(categoriesUrl, {
        method: "GET",
        headers: { cookie: cookieHeader },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Could not load income categories (status ${response.status}).`);
      }

      const { categories } = incomeCategoriesResponseSchema.parse(await response.json());
      return { categories };
    },
  });
}
