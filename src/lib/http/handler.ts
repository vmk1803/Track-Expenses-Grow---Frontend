import "server-only";

import { ZodError } from "zod";
import { auth } from "@/lib/auth/auth";
import { HttpError } from "@/lib/http/http-error";

type AuthedHandler<Ctx> = (
  request: Request,
  ctx: Ctx,
  userId: string
) => Promise<Response>;

/** Turns any thrown error into the API's `{ code?, message, issues? }` JSON shape. */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof ZodError) {
    return Response.json(
      {
        code: "VALIDATION_FAILED",
        message: "Validation failed.",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  if (error instanceof HttpError) {
    return Response.json(
      { ...(error.code ? { code: error.code } : {}), message: error.message },
      { status: error.statusCode }
    );
  }

  console.error(error);
  return Response.json(
    { code: "INTERNAL_ERROR", message: "Something went wrong." },
    { status: 500 }
  );
}

/**
 * Replaces the Express `authenticate` middleware and error handler:
 * reads the NextAuth session, returns 401 without one, and maps errors to JSON.
 */
export function withAuth<Ctx>(handler: AuthedHandler<Ctx>) {
  return async (request: Request, ctx: Ctx): Promise<Response> => {
    try {
      const session = await auth();
      const userId = session?.user?.id;

      if (!userId) {
        return Response.json({ message: "Authentication required." }, { status: 401 });
      }

      return await handler(request, ctx, userId);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}
