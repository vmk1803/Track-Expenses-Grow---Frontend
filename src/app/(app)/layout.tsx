import { ProtectedRoute } from "@/components/layout/protected-route";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background">{children}</div>
    </ProtectedRoute>
  );
}
