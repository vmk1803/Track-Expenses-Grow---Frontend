"use server";

import { signIn } from "@/lib/auth/auth";

const DEFAULT_REDIRECT = "/expenses";

function toSafeRedirect(path: string): string {
  return path.startsWith("/") && !path.startsWith("//") ? path : DEFAULT_REDIRECT;
}

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  await signIn("google", { redirectTo: toSafeRedirect(redirectTo) });
}
