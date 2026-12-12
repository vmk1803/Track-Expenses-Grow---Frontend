import { withAuth } from "@/lib/http/handler";
import { incomePayloadSchema } from "@/lib/schemas/income-schemas";
import { incomeService } from "@/lib/services/income-service";

export const GET = withAuth(async (_request, _ctx, userId) => {
  const incomes = await incomeService.listIncome(userId);
  return Response.json({ incomes });
});

export const POST = withAuth(async (request, _ctx, userId) => {
  const payload = incomePayloadSchema.parse(await request.json());
  const income = await incomeService.createIncome({
    userId,
    totalIncome: payload.totalIncome,
    allocations: payload.allocations,
  });

  return Response.json({ income }, { status: 201 });
});
