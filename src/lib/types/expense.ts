import type { IncomeCategoryCode } from "@/lib/types/income";

/** How an expense was entered via Smart Add; null for form/recurring entries. */
export type ExpenseInputSource = "voice" | "text";

export type ExpenseRecord = {
  id: string;
  userId: string;
  category: IncomeCategoryCode;
  description: string;
  amount: number;
  spentDate: string;
  recurringId: string | null;
  inputText: string | null;
  inputSource: ExpenseInputSource | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateExpenseInput = {
  id: string;
  userId: string;
  category: IncomeCategoryCode;
  description: string;
  amount: number;
  spentDate: string;
  recurringId?: string | null;
  inputText?: string | null;
  inputSource?: ExpenseInputSource | null;
  createdAt: string;
  updatedAt: string;
};

/** Filters for listing expenses. Dates are YYYY-MM-DD and inclusive. */
export type ExpenseListFilters = {
  from?: string;
  to?: string;
};

export type ExpenseView = ExpenseRecord & {
  categoryName: string;
};
