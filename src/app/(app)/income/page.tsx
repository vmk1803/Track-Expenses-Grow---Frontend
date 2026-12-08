import { Header } from "@/components/ui/header";
import { PageContainer } from "@/components/layout/page-container";
import { IncomeScreen } from "@/features/income/components/income-screen";

export default function IncomePage() {
  return (
    <>
      <Header />
      <PageContainer>
        <IncomeScreen />
      </PageContainer>
    </>
  );
}
