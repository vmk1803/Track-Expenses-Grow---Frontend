import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { CreateExpenseInput, ExpenseListFilters, ExpenseRecord } from "@/lib/types/expense";
import type { IncomeCategoryCode } from "@/lib/types/income";

type ExpenseRow = Awaited<ReturnType<typeof prisma.expense.findFirstOrThrow>>;

// spent_date is a Postgres DATE. Prisma reads and writes it as a Date at UTC
// midnight, so "YYYY-MM-DD" maps to and from that instant.
function toDateColumn(spentDate: string): Date {
  return new Date(`${spentDate}T00:00:00.000Z`);
}

function fromDateColumn(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toExpenseRecord(row: ExpenseRow): ExpenseRecord {
  return {
    id: row.id,
    userId: row.userId,
    category: row.category as IncomeCategoryCode,
    description: row.description,
    amount: Number(row.amount),
    spentDate: fromDateColumn(row.spentDate),
    recurringId: row.recurringId ?? null,
    inputText: row.inputText ?? null,
    inputSource: row.inputSource ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Add new list filters here; each applies only when it is set. */
function buildExpenseWhere(userId: string, filters: ExpenseListFilters): Prisma.ExpenseWhereInput {
  const where: Prisma.ExpenseWhereInput = { userId };

  if (filters.from || filters.to) {
    where.spentDate = {
      ...(filters.from ? { gte: toDateColumn(filters.from) } : {}),
      ...(filters.to ? { lte: toDateColumn(filters.to) } : {}),
    };
  }

  return where;
}

export class ExpenseRepository {
  async create(input: CreateExpenseInput): Promise<ExpenseRecord> {
    const row = await prisma.expense.create({
      data: {
        id: input.id,
        userId: input.userId,
        category: input.category,
        description: input.description,
        amount: input.amount,
        spentDate: toDateColumn(input.spentDate),
        recurringId: input.recurringId ?? null,
        inputText: input.inputText ?? null,
        inputSource: input.inputSource ?? null,
        createdAt: new Date(input.createdAt),
        updatedAt: new Date(input.updatedAt),
      },
    });

    return toExpenseRecord(row);
  }

  async listByUserId(userId: string, filters: ExpenseListFilters = {}): Promise<ExpenseRecord[]> {
    const rows = await prisma.expense.findMany({
      where: buildExpenseWhere(userId, filters),
      orderBy: { createdAt: "desc" },
    });

    return rows.map(toExpenseRecord);
  }

  async findById(id: string): Promise<ExpenseRecord | null> {
    const row = await prisma.expense.findUnique({ where: { id } });
    return row ? toExpenseRecord(row) : null;
  }

  async findByRecurringAndDate(
    recurringId: string,
    spentDate: string
  ): Promise<ExpenseRecord | null> {
    const row = await prisma.expense.findFirst({
      where: { recurringId, spentDate: toDateColumn(spentDate) },
    });

    return row ? toExpenseRecord(row) : null;
  }

  async update(
    expenseId: string,
    input: {
      category: CreateExpenseInput["category"];
      description: string;
      amount: number;
      spentDate: string;
      updatedAt: string;
    }
  ): Promise<ExpenseRecord | null> {
    const result = await prisma.expense.updateMany({
      where: { id: expenseId },
      data: {
        category: input.category,
        description: input.description,
        amount: input.amount,
        spentDate: toDateColumn(input.spentDate),
        updatedAt: new Date(input.updatedAt),
      },
    });

    if (result.count === 0) {
      return null;
    }

    return this.findById(expenseId);
  }

  async delete(expenseId: string): Promise<boolean> {
    const result = await prisma.expense.deleteMany({ where: { id: expenseId } });
    return result.count > 0;
  }
}

export const expenseRepository = new ExpenseRepository();
