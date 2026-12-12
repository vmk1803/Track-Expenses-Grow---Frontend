import { apiRequest } from "@/lib/api/http-client";
import type {
  IncomeCategoriesResponse,
  IncomeListResponse,
  IncomePayload,
  IncomeRecordResponse,
} from "@/features/income/types/income";

export const incomeService = {
  getIncomeCategories() {
    return apiRequest<IncomeCategoriesResponse>("/income/categories", {
      method: "GET",
    });
  },
  listIncome() {
    return apiRequest<IncomeListResponse>("/income", {
      method: "GET",
    });
  },
  createIncome(payload: IncomePayload) {
    return apiRequest<IncomeRecordResponse>("/income", {
      method: "POST",
      body: payload,
    });
  },
  updateIncome(incomeId: string, payload: IncomePayload) {
    return apiRequest<IncomeRecordResponse>(`/income/${incomeId}`, {
      method: "PUT",
      body: payload,
    });
  },
  deleteIncome(incomeId: string) {
    return apiRequest<void>(`/income/${incomeId}`, {
      method: "DELETE",
    });
  },
};
