import { withAuth } from "@/lib/http/handler";
import { recurringExpensePayloadSchema } from "@/lib/schemas/recurring-schemas";
import { recurringService } from "@/lib/services/recurring-service";

export const GET = withAuth(async (_request, _ctx, userId) => {
  const recurring = await recurringService.listRecurring(userId);
  return Response.json({ recurring });
});

export const POST = withAuth(async (request, _ctx, userId) => {
  const payload = recurringExpensePayloadSchema.parse(await request.json());
  const recurring = await recurringService.createRecurring({
    userId,
    category: payload.category,
    description: payload.description,
    amount: payload.amount,
  });

  return Response.json({ recurring }, { status: 201 });
});
