import { getCsrfToken, signIn } from "next-auth/react";
import { NATIVE_GOOGLE_PROVIDER_ID } from "@/lib/auth/provider-ids";
import { pickGoogleAccount } from "@/lib/native/google-sign-in";

/** Signs in with the phone's Google account picker. Returns false if the user closes it. */
export async function signInWithNativeGoogle(webClientId: string): Promise<boolean> {
  const csrfToken = await getCsrfToken();
  const account = await pickGoogleAccount({ webClientId, nonce: csrfToken });
  if (!account) {
    return false;
  }

  const result = await signIn(NATIVE_GOOGLE_PROVIDER_ID, {
    idToken: account.idToken,
    redirect: false,
  });
  if (!result?.ok || result.error) {
    throw new Error(`The server rejected the Google sign-in (${result?.error ?? "no response"}).`);
  }

  return true;
}
