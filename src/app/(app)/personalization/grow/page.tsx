import { Header } from "@/components/ui/header";
import { PageContainer } from "@/components/layout/page-container";
import { GrowScreen } from "@/features/personalization/components/grow-screen";

export default function GrowPage() {
  return (
    <>
      <Header />
      <PageContainer>
        <GrowScreen />
      </PageContainer>
    </>
  );
}
