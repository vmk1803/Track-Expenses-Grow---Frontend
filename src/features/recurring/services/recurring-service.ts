import { apiRequest } from "@/lib/api/http-client";
import type {
  RecurringExpensePayload,
  RecurringListResponse,
  RecurringRecordResponse,
} from "@/features/recurring/types/recurring";

export const recurringService = {
  listRecurring() {
    return apiRequest<RecurringListResponse>("/recurring", {
      method: "GET",
    });
  },
  createRecurring(payload: RecurringExpensePayload) {
    return apiRequest<RecurringRecordResponse>("/recurring", {
      method: "POST",
      body: payload,
    });
  },
  deleteRecurring(recurringId: string) {
    return apiRequest<void>(`/recurring/${recurringId}`, {
      method: "DELETE",
    });
  },
};
