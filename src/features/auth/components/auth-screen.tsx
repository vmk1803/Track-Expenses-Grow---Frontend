import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

type AuthScreenProps = {
  nextPath: string;
  googleClientId: string;
};

export function AuthScreen({ nextPath, googleClientId }: AuthScreenProps) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(0,120,97,0.18),_transparent_34%),linear-gradient(180deg,#f6f1e8_0%,#f1ece1_100%)] text-foreground dark:bg-[radial-gradient(circle_at_top,_rgba(0,120,97,0.22),_transparent_34%),linear-gradient(180deg,var(--card)_0%,var(--background)_100%)]">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-sm font-semibold text-white shadow-[0_16px_34px_rgba(0,120,97,0.32)]">
            TG
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[0.08em] text-brand-strong dark:text-emerald-400">
              FINANCIAL GROWTH SUPPORT
            </p>
            <h1 className="text-lg font-semibold text-foreground">
              Track Expenses &amp; Grow
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <p className="hidden text-sm text-copy-muted md:block">
            Budget with clarity. Grow with confidence.
          </p>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-92px)] w-full max-w-7xl items-center justify-center px-4 pb-10 sm:px-6 lg:px-8">
        <section className="w-full max-w-md rounded-[32px] border border-white/65 bg-white/82 p-6 dark:border-border dark:bg-card/90 shadow-[0_28px_120px_rgba(13,20,33,0.14)] backdrop-blur sm:p-8">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-brand-strong dark:text-emerald-400">
              Welcome
            </p>
            <h2 className="text-3xl font-semibold text-foreground">
              Sign in to continue
            </h2>
            <p className="text-sm leading-6 text-copy-muted">
              Use your Google account. A new account is created the first
              time you sign in.
            </p>
          </div>

          <div className="mt-6">
            <GoogleSignInButton nextPath={nextPath} googleClientId={googleClientId} />
          </div>
        </section>
      </main>
    </div>
  );
}
