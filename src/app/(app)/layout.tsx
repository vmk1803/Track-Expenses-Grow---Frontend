import { headers } from "next/headers";
import { BottomNav } from "@/components/layout/bottom-nav";
import { ProtectedRoute } from "@/components/layout/protected-route";
import { ScreenProvider } from "@/components/providers/screen-provider";
import { getDeviceType } from "@/lib/http/device-type";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const deviceType = getDeviceType(await headers());

  return (
    <ScreenProvider deviceType={deviceType}>
      <ProtectedRoute>
        <div className="min-h-screen bg-background">{children}</div>
        <BottomNav />
      </ProtectedRoute>
    </ScreenProvider>
  );
}
