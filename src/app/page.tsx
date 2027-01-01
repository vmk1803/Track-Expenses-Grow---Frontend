import { redirect } from "next/navigation";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { auth } from "@/lib/auth/auth";

type HomePageProps = {
  searchParams?: Promise<{
    next?: string | string[];
  }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const nextParam = resolvedSearchParams?.next;
  const nextPath =
    typeof nextParam === "string" &&
    nextParam.startsWith("/") &&
    !nextParam.startsWith("//")
      ? nextParam
      : "/expenses";

  // Already signed in: skip the login screen.
  const session = await auth();
  if (session) {
    redirect(nextPath);
  }

  return <AuthScreen nextPath={nextPath} googleClientId={process.env.AUTH_GOOGLE_ID ?? ""} />;
}
