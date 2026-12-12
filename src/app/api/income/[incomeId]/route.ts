import { withAuth } from "@/lib/http/handler";
import { incomeIdParamSchema, incomePayloadSchema } from "@/lib/schemas/income-schemas";
import { incomeService } from "@/lib/services/income-service";

type Ctx = RouteContext<"/api/income/[incomeId]">;

export const PUT = withAuth<Ctx>(async (request, ctx, userId) => {
  const { incomeId } = incomeIdParamSchema.parse(await ctx.params);
  const payload = incomePayloadSchema.parse(await request.json());
  const income = await incomeService.updateIncome({
    userId,
    incomeId,
    totalIncome: payload.totalIncome,
    allocations: payload.allocations,
  });

  return Response.json({ income });
});

export const DELETE = withAuth<Ctx>(async (_request, ctx, userId) => {
  const { incomeId } = incomeIdParamSchema.parse(await ctx.params);
  await incomeService.deleteIncome(userId, incomeId);
  return new Response(null, { status: 204 });
});
