import "server-only";

import { prisma } from "@/lib/db/prisma";
import type { CreateIncomeInput, IncomeAllocation, IncomeRecord } from "@/lib/types/income";

type IncomeRow = Awaited<ReturnType<typeof prisma.income.findFirstOrThrow>>;

function toIncomeRecord(row: IncomeRow): IncomeRecord {
  return {
    id: row.id,
    userId: row.userId,
    totalIncome: Number(row.totalIncome),
    allocations: row.allocations as unknown as IncomeAllocation[],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class IncomeRepository {
  async create(input: CreateIncomeInput): Promise<IncomeRecord> {
    const row = await prisma.income.create({
      data: {
        id: input.id,
        userId: input.userId,
        totalIncome: input.totalIncome,
        allocations: input.allocations,
        createdAt: new Date(input.createdAt),
        updatedAt: new Date(input.updatedAt),
      },
    });

    return toIncomeRecord(row);
  }

  async listByUserId(userId: string): Promise<IncomeRecord[]> {
    const rows = await prisma.income.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return rows.map(toIncomeRecord);
  }

  async findLatestByUserId(userId: string): Promise<IncomeRecord | null> {
    const row = await prisma.income.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return row ? toIncomeRecord(row) : null;
  }

  async findById(id: string): Promise<IncomeRecord | null> {
    const row = await prisma.income.findUnique({ where: { id } });
    return row ? toIncomeRecord(row) : null;
  }

  async update(
    incomeId: string,
    input: { totalIncome: number; allocations: IncomeAllocation[]; updatedAt: string }
  ): Promise<IncomeRecord | null> {
    const result = await prisma.income.updateMany({
      where: { id: incomeId },
      data: {
        totalIncome: input.totalIncome,
        allocations: input.allocations,
        updatedAt: new Date(input.updatedAt),
      },
    });

    if (result.count === 0) {
      return null;
    }

    return this.findById(incomeId);
  }

  async delete(incomeId: string): Promise<boolean> {
    const result = await prisma.income.deleteMany({ where: { id: incomeId } });
    return result.count > 0;
  }
}

export const incomeRepository = new IncomeRepository();
