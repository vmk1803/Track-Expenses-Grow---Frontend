import { Header } from "@/components/ui/header";
import { PageContainer } from "@/components/layout/page-container";
import { PersonalizationLanding } from "@/features/personalization/components/personalization-landing";

export default function PersonalizationPage() {
  return (
    <>
      <Header />
      <PageContainer>
        <PersonalizationLanding />
      </PageContainer>
    </>
  );
}
