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
  listExpenses() {
    return apiRequest<ExpenseListResponse>("/expenses", {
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
