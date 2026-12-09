import { withAuth } from "@/lib/http/handler";
import { parseExpenseRequestSchema } from "@/lib/schemas/smart-add-schemas";
import { smartAddService } from "@/lib/services/smart-add-service";

export const POST = withAuth(async (request, _ctx, userId) => {
  const { text, today } = parseExpenseRequestSchema.parse(await request.json());
  const parsed = await smartAddService.parseExpense({ userId, text, today });
  return Response.json({ parsed });
});
