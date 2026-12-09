import "server-only";

import { randomUUID } from "node:crypto";
import { expenseRepository } from "@/lib/repository/expense-repository";
import { recurringExpenseRepository } from "@/lib/repository/recurring-expense-repository";

// Ported from the Express `recurring-expenses-job`. There is no cron here:
// ExpenseService.listExpenses runs it for the signed-in user before listing.

function firstOfMonth(year: number, month: number): string {
  const mm = String(month).padStart(2, "0");
  return `${year}-${mm}-01`;
}

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "P2002";
}

export async function generateRecurringExpensesForMonth(
  year: number,
  month: number,
  userId?: string
): Promise<{ created: number; skipped: number }> {
  const spentDate = firstOfMonth(year, month);
  const active = (await recurringExpenseRepository.listAllActive()).filter(
    (template) => !userId || template.userId === userId
  );

  let created = 0;
  let skipped = 0;

  for (const template of active) {
    const existing = await expenseRepository.findByRecurringAndDate(template.id, spentDate);
    if (existing) {
      skipped += 1;
      continue;
    }

    const now = new Date().toISOString();
    try {
      await expenseRepository.create({
        id: randomUUID(),
        userId: template.userId,
        category: template.category,
        description: template.description,
        amount: template.amount,
        spentDate,
        recurringId: template.id,
        createdAt: now,
        updatedAt: now,
      });
      created += 1;
    } catch (error) {
      // Two requests raced to create the same month's row; the other one won.
      if (isUniqueViolation(error)) {
        skipped += 1;
        continue;
      }
      throw error;
    }
  }

  return { created, skipped };
}

export function currentYearMonth(now: Date = new Date()): { year: number; month: number } {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}
