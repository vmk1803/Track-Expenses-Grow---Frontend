import "server-only";

import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

const googleClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.literal(true),
  nonce: z.string().min(1),
  name: z.string().optional(),
  picture: z.string().optional(),
});

export type GoogleProfile = {
  googleAccountId: string;
  email: string;
  name: string | null;
  image: string | null;
};

/** Throws unless Google issued the token for this app, for this nonce, and it hasn't expired. */
export async function verifyGoogleIdToken(idToken: string, nonce: string): Promise<GoogleProfile> {
  const audience = process.env.AUTH_GOOGLE_ID;
  // jwtVerify skips the audience check when it is undefined, which would accept other apps' tokens.
  if (!audience) {
    throw new Error("AUTH_GOOGLE_ID is not set.");
  }

  const { payload } = await jwtVerify(idToken, googleKeys, {
    audience,
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    algorithms: ["RS256"],
    requiredClaims: ["exp"],
  });
  const claims = googleClaimsSchema.parse(payload);

  if (claims.nonce !== nonce) {
    throw new Error("The Google ID token was issued for a different sign-in.");
  }

  return {
    googleAccountId: claims.sub,
    email: claims.email,
    name: claims.name ?? null,
    image: claims.picture ?? null,
  };
}
