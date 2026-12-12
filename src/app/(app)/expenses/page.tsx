import { Header } from "@/components/ui/header";
import { PageContainer } from "@/components/layout/page-container";
import { ExpensesScreen } from "@/features/expenses/components/expenses-screen";

export default function ExpensesPage() {
  return (
    <>
      <Header />
      <PageContainer>
        <ExpensesScreen />
      </PageContainer>
    </>
  );
}
