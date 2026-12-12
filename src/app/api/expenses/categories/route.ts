import { withAuth } from "@/lib/http/handler";
import { expenseService } from "@/lib/services/expense-service";

export const GET = withAuth(async () => {
  return Response.json({ categories: expenseService.getCategories() });
});
