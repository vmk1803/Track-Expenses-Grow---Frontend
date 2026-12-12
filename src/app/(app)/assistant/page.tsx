import { Header } from "@/components/ui/header";
import { PageContainer } from "@/components/layout/page-container";
import { AssistantScreen } from "@/features/assistant/components/assistant-screen";

export default function AssistantPage() {
  return (
    <>
      <Header />
      <PageContainer>
        <AssistantScreen />
      </PageContainer>
    </>
  );
}
