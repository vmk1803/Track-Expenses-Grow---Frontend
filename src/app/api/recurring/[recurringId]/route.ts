import { withAuth } from "@/lib/http/handler";
import { recurringExpenseIdParamSchema } from "@/lib/schemas/recurring-schemas";
import { recurringService } from "@/lib/services/recurring-service";

type Ctx = RouteContext<"/api/recurring/[recurringId]">;

export const DELETE = withAuth<Ctx>(async (_request, ctx, userId) => {
  const { recurringId } = recurringExpenseIdParamSchema.parse(await ctx.params);
  await recurringService.deleteRecurring(userId, recurringId);
  return new Response(null, { status: 204 });
});
