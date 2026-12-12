import { withAuth } from "@/lib/http/handler";
import { expenseIdParamSchema, expensePayloadSchema } from "@/lib/schemas/expense-schemas";
import { expenseService } from "@/lib/services/expense-service";

type Ctx = RouteContext<"/api/expenses/[expenseId]">;

export const PUT = withAuth<Ctx>(async (request, ctx, userId) => {
  const { expenseId } = expenseIdParamSchema.parse(await ctx.params);
  const payload = expensePayloadSchema.parse(await request.json());
  const expense = await expenseService.updateExpense({
    userId,
    expenseId,
    category: payload.category,
    description: payload.description,
    amount: payload.amount,
    spentDate: payload.spentDate,
  });

  return Response.json({ expense });
});

export const DELETE = withAuth<Ctx>(async (_request, ctx, userId) => {
  const { expenseId } = expenseIdParamSchema.parse(await ctx.params);
  await expenseService.deleteExpense(userId, expenseId);
  return new Response(null, { status: 204 });
});
