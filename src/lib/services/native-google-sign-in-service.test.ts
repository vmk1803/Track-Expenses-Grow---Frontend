/** @jest-environment node */
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "@jest/globals";
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from "jose";
import { userRepository } from "@/lib/repository/user-repository";
import { signInWithGoogleIdToken } from "@/lib/services/native-google-sign-in-service";

jest.mock("@/lib/repository/user-repository", () => ({
  userRepository: {
    findByGoogleAccountId: jest.fn(),
    createWithGoogleAccount: jest.fn(),
  },
}));

const mockFind = userRepository.findByGoogleAccountId as unknown as jest.Mock;
const mockCreate = userRepository.createWithGoogleAccount as unknown as jest.Mock;

const webClientId = "web-client.apps.googleusercontent.com";
const csrfToken = "csrf-token-1";
const user = { id: "user-1", email: "asha@example.com" };
const originalClientId = process.env.AUTH_GOOGLE_ID;

let googleKey: CryptoKey;
let otherKey: CryptoKey;

type TokenOptions = {
  claims?: Record<string, unknown>;
  audience?: string;
  issuer?: string;
  expiresAt?: string;
  key?: CryptoKey;
};

const createIdToken = ({
  claims = {},
  audience = webClientId,
  issuer = "https://accounts.google.com",
  expiresAt = "1h",
  key = googleKey,
}: TokenOptions = {}) =>
  new SignJWT({
    email: "asha@example.com",
    email_verified: true,
    name: "Asha",
    picture: "https://example.com/asha.png",
    nonce: csrfToken,
    ...claims,
  })
    .setProtectedHeader({ alg: "RS256", kid: "google-key" })
    .setSubject("google-123")
    .setAudience(audience)
    .setIssuer(issuer)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(key);

describe("signInWithGoogleIdToken", () => {
  beforeAll(async () => {
    const googleKeyPair = await generateKeyPair("RS256");
    googleKey = googleKeyPair.privateKey;
    otherKey = (await generateKeyPair("RS256")).privateKey;

    const publicKey = await exportJWK(googleKeyPair.publicKey);
    jest.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ keys: [{ ...publicKey, kid: "google-key", alg: "RS256", use: "sig" }] })
    );
  });

  afterAll(() => {
    jest.restoreAllMocks();
    process.env.AUTH_GOOGLE_ID = originalClientId;
  });

  beforeEach(() => {
    process.env.AUTH_GOOGLE_ID = webClientId;
    mockFind.mockReset().mockResolvedValue(null);
    mockCreate.mockReset().mockResolvedValue(user);
  });

  test("returns the existing user for a Google account that has signed in before", async () => {
    mockFind.mockResolvedValue(user);

    const result = await signInWithGoogleIdToken({ idToken: await createIdToken(), csrfToken });

    expect(result).toBe(user);
    expect(mockFind).toHaveBeenCalledWith("google-123");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  test("creates a user from the Google profile on the first sign-in", async () => {
    const result = await signInWithGoogleIdToken({ idToken: await createIdToken(), csrfToken });

    expect(result).toBe(user);
    expect(mockCreate).toHaveBeenCalledWith({
      googleAccountId: "google-123",
      email: "asha@example.com",
      name: "Asha",
      image: "https://example.com/asha.png",
    });
  });

  test.each<[string, () => TokenOptions]>([
    ["issued for another app", () => ({ audience: "other-app.apps.googleusercontent.com" })],
    ["from another issuer", () => ({ issuer: "https://evil.example.com" })],
    ["that has expired", () => ({ expiresAt: "-1h" })],
    ["signed with another key", () => ({ key: otherKey })],
    ["from a different sign-in", () => ({ claims: { nonce: "csrf-token-2" } })],
    ["without a nonce", () => ({ claims: { nonce: undefined } })],
    ["with an unverified email", () => ({ claims: { email_verified: false } })],
  ])("rejects a token %s", async (_reason, getOptions) => {
    const idToken = await createIdToken(getOptions());

    await expect(signInWithGoogleIdToken({ idToken, csrfToken })).rejects.toThrow();
    expect(mockFind).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  test("rejects every token when AUTH_GOOGLE_ID is missing", async () => {
    delete process.env.AUTH_GOOGLE_ID;

    await expect(
      signInWithGoogleIdToken({ idToken: await createIdToken(), csrfToken })
    ).rejects.toThrow("AUTH_GOOGLE_ID is not set.");
  });
});
