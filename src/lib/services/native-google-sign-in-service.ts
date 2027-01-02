import "server-only";

import { z } from "zod";
import { verifyGoogleIdToken } from "@/lib/auth/google-id-token";
import { userRepository } from "@/lib/repository/user-repository";

const credentialsSchema = z.object({
  idToken: z.string().min(1),
  // The app passes this token to Google as the nonce. NextAuth has already matched it to the
  // caller's HttpOnly cookie, so a stolen ID token is useless without that cookie.
  csrfToken: z.string().min(1),
});

/** Returns the user behind a Google ID token, creating them on their first sign-in. */
export async function signInWithGoogleIdToken(credentials: unknown) {
  const { idToken, csrfToken } = credentialsSchema.parse(credentials);
  const profile = await verifyGoogleIdToken(idToken, csrfToken);

  return (
    (await userRepository.findByGoogleAccountId(profile.googleAccountId)) ??
    (await userRepository.createWithGoogleAccount(profile))
  );
}
