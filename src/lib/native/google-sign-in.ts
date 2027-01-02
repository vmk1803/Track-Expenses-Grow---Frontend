import { Capacitor } from "@capacitor/core";
import { ErrorCode, GoogleSignIn } from "@capawesome/capacitor-google-sign-in";

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

/** Opens the phone's Google account picker. Returns null if the user closes it. */
export async function pickGoogleAccount(options: {
  webClientId: string;
  nonce: string;
}): Promise<{ idToken: string } | null> {
  await GoogleSignIn.initialize({ clientId: options.webClientId });

  try {
    const { idToken } = await GoogleSignIn.signIn({ nonce: options.nonce });
    return { idToken };
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code === ErrorCode.SignInCanceled) {
      return null;
    }
    throw error;
  }
}

/** Makes the phone forget the chosen Google account. Does nothing in a browser. */
export async function forgetGoogleAccount(): Promise<void> {
  if (isNativeApp()) {
    await GoogleSignIn.signOut();
  }
}
