import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Capacitor } from "@capacitor/core";
import { GoogleSignIn } from "@capawesome/capacitor-google-sign-in";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";

const mockReplace = jest.fn();
const mockSignIn = jest.fn();
const mockSignInWithGoogle = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock("next-auth/react", () => ({
  getCsrfToken: async () => "csrf-token-1",
  signIn: (...args: unknown[]) => mockSignIn(...args),
}));
jest.mock("@/lib/auth/actions", () => ({
  signInWithGoogle: (...args: unknown[]) => mockSignInWithGoogle(...args),
}));
jest.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: jest.fn() } }));
jest.mock("@capawesome/capacitor-google-sign-in", () => ({
  ErrorCode: { SignInCanceled: "SIGN_IN_CANCELED" },
  GoogleSignIn: { initialize: jest.fn(), signIn: jest.fn() },
}));

const mockIsNativePlatform = Capacitor.isNativePlatform as unknown as jest.Mock;
const mockInitialize = GoogleSignIn.initialize as unknown as jest.Mock;
const mockPickAccount = GoogleSignIn.signIn as unknown as jest.Mock;

const clickSignIn = async () => {
  render(<GoogleSignInButton nextPath="/income" googleClientId="web-client" />);
  await userEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
};

describe("GoogleSignInButton", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    // Failed sign-ins are logged on purpose; keep them out of the test output.
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockIsNativePlatform.mockReturnValue(true);
    mockPickAccount.mockResolvedValue({ idToken: "google-id-token" });
    mockSignIn.mockResolvedValue({ ok: true, error: undefined });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("uses Google's web page in a browser", async () => {
    mockIsNativePlatform.mockReturnValue(false);

    await clickSignIn();

    await waitFor(() => expect(mockSignInWithGoogle).toHaveBeenCalled());
    expect(mockSignInWithGoogle.mock.calls[0][0]).toBe("/income");
    expect(mockPickAccount).not.toHaveBeenCalled();
  });

  test("signs in with the account picker in the app, then opens the next page", async () => {
    await clickSignIn();

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/income"));
    expect(mockInitialize).toHaveBeenCalledWith({ clientId: "web-client" });
    expect(mockPickAccount).toHaveBeenCalledWith({ nonce: "csrf-token-1" });
    expect(mockSignIn).toHaveBeenCalledWith("google-native", {
      idToken: "google-id-token",
      redirect: false,
    });
    expect(mockSignInWithGoogle).not.toHaveBeenCalled();
  });

  test("goes back to the button without an error when the picker is closed", async () => {
    mockPickAccount.mockRejectedValue({ code: "SIGN_IN_CANCELED" });

    await clickSignIn();

    const button = await screen.findByRole("button", { name: "Continue with Google" });
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  test("shows an error when the server rejects the sign-in", async () => {
    mockSignIn.mockResolvedValue({ ok: true, error: "Configuration" });

    await clickSignIn();

    expect((await screen.findByRole("alert")).textContent).toContain("Could not sign in");
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
