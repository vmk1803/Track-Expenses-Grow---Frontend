import { apiRequest } from "@/lib/api/http-client";
import type {
  ExpenseCategoriesResponse,
  ExpenseListResponse,
  ExpensePayload,
  ExpenseRecordResponse,
} from "@/features/expenses/types/expense";

export const expenseService = {
  getExpenseCategories() {
    return apiRequest<ExpenseCategoriesResponse>("/expenses/categories", {
      method: "GET",
    });
  },
  /** Expenses spent on or after `from` (YYYY-MM-DD). */
  listExpenses({ from }: { from: string }) {
    return apiRequest<ExpenseListResponse>(`/expenses?${new URLSearchParams({ from })}`, {
      method: "GET",
    });
  },
  createExpense(payload: ExpensePayload) {
    return apiRequest<ExpenseRecordResponse>("/expenses", {
      method: "POST",
      body: payload,
    });
  },
  updateExpense(expenseId: string, payload: ExpensePayload) {
    return apiRequest<ExpenseRecordResponse>(`/expenses/${expenseId}`, {
      method: "PUT",
      body: payload,
    });
  },
  deleteExpense(expenseId: string) {
    return apiRequest<void>(`/expenses/${expenseId}`, {
      method: "DELETE",
    });
  },
};
