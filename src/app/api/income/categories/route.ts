import { withAuth } from "@/lib/http/handler";
import { incomeService } from "@/lib/services/income-service";

export const GET = withAuth(async () => {
  return Response.json({ categories: incomeService.getCategories() });
});
