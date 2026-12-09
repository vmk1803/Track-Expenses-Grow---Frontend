import { apiRequest } from "@/lib/api/http-client";
import type { RuleCatalogResponse } from "@/features/personalization/types/rule-catalog";

export const personalizationService = {
  getRuleCatalog() {
    return apiRequest<RuleCatalogResponse>("/personalization/rule-catalog", {
      method: "GET",
    });
  },
};
