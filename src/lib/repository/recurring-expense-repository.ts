import "server-only";

import { prisma } from "@/lib/db/prisma";
import type { IncomeCategoryCode } from "@/lib/types/income";
import type {
  CreateRecurringExpenseInput,
  RecurringExpenseRecord,
} from "@/lib/types/recurring";

type RecurringRow = Awaited<ReturnType<typeof prisma.recurringExpense.findFirstOrThrow>>;

function toRecurringRecord(row: RecurringRow): RecurringExpenseRecord {
  return {
    id: row.id,
    userId: row.userId,
    category: row.category as IncomeCategoryCode,
    description: row.description,
    amount: Number(row.amount),
    active: row.active,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class RecurringExpenseRepository {
  async create(input: CreateRecurringExpenseInput): Promise<RecurringExpenseRecord> {
    const row = await prisma.recurringExpense.create({
      data: {
        id: input.id,
        userId: input.userId,
        category: input.category,
        description: input.description,
        amount: input.amount,
        active: input.active,
        createdAt: new Date(input.createdAt),
        updatedAt: new Date(input.updatedAt),
      },
    });

    return toRecurringRecord(row);
  }

  async listByUserId(userId: string): Promise<RecurringExpenseRecord[]> {
    const rows = await prisma.recurringExpense.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return rows.map(toRecurringRecord);
  }

  // Used by the monthly generation job (migrated with the expenses module).
  async listAllActive(): Promise<RecurringExpenseRecord[]> {
    const rows = await prisma.recurringExpense.findMany({ where: { active: true } });
    return rows.map(toRecurringRecord);
  }

  async findById(id: string): Promise<RecurringExpenseRecord | null> {
    const row = await prisma.recurringExpense.findUnique({ where: { id } });
    return row ? toRecurringRecord(row) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await prisma.recurringExpense.deleteMany({ where: { id } });
    return result.count > 0;
  }
}

export const recurringExpenseRepository = new RecurringExpenseRepository();
