"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";

import { signInWithNativeGoogle } from "@/features/auth/services/native-sign-in-service";
import { signInWithGoogle } from "@/lib/auth/actions";
import { isNativeApp } from "@/lib/native/google-sign-in";

// Google's "G" mark. Its brand colours are fixed, so they stay as hex values.
function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function SubmitButton({ isSigningInNatively }: { isSigningInNatively: boolean }) {
  const { pending: isRedirecting } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={isRedirecting || isSigningInNatively}
      className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-border bg-background text-sm font-semibold text-foreground transition hover:border-brand/40 disabled:cursor-not-allowed disabled:opacity-70"
    >
      <GoogleIcon />
      {isRedirecting
        ? "Redirecting to Google..."
        : isSigningInNatively
          ? "Signing in..."
          : "Continue with Google"}
    </button>
  );
}

type GoogleSignInButtonProps = {
  nextPath: string;
  googleClientId: string;
};

export function GoogleSignInButton({ nextPath, googleClientId }: GoogleSignInButtonProps) {
  const router = useRouter();
  const [isSigningInNatively, setIsSigningInNatively] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // In a browser the form's server action redirects to Google. The Android app can't use that page.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    if (!isNativeApp()) {
      return;
    }

    event.preventDefault();
    setErrorMessage(null);
    setIsSigningInNatively(true);

    try {
      const isSignedIn = await signInWithNativeGoogle(googleClientId);
      if (isSignedIn) {
        router.replace(nextPath);
        return;
      }
    } catch (error) {
      console.error("[auth] Native Google sign-in failed:", error);
      setErrorMessage("Could not sign in with Google. Please try again.");
    }
    setIsSigningInNatively(false);
  };

  return (
    <form action={signInWithGoogle.bind(null, nextPath)} onSubmit={handleSubmit}>
      <SubmitButton isSigningInNatively={isSigningInNatively} />
      {errorMessage ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
