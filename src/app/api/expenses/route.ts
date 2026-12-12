import { withAuth } from "@/lib/http/handler";
import { createExpensePayloadSchema } from "@/lib/schemas/expense-schemas";
import { expenseService } from "@/lib/services/expense-service";

export const GET = withAuth(async (_request, _ctx, userId) => {
  const expenses = await expenseService.listExpenses(userId);
  return Response.json({ expenses });
});

export const POST = withAuth(async (request, _ctx, userId) => {
  const payload = createExpensePayloadSchema.parse(await request.json());
  const expense = await expenseService.createExpense({
    userId,
    category: payload.category,
    description: payload.description,
    amount: payload.amount,
    spentDate: payload.spentDate,
    inputText: payload.inputText,
    inputSource: payload.inputSource,
  });

  return Response.json({ expense }, { status: 201 });
});
