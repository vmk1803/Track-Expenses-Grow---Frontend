import { withAuth } from "@/lib/http/handler";
import { getRuleCatalog } from "@/lib/services/personalization-service";

export const GET = withAuth(async () => {
  return Response.json(getRuleCatalog());
});
