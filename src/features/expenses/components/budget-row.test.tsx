import { describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { BudgetRow } from "@/features/expenses/components/budget-row";

describe("BudgetRow", () => {
  test.each([
    ["left to spend", 5200, "65%", "₹2,800 left"],
    ["fully used", 8000, "100%", "All used"],
    ["overspent", 9600, "120%", "₹1,600 over"],
    ["not used yet", 0, "0%", "₹8,000 left"],
  ])("describes a budget that is %s", (_case, spent, percent, label) => {
    render(
      <ul>
        <BudgetRow name="Groceries" spent={spent} limit={8000} />
      </ul>
    );

    expect(screen.queryByText("Groceries")).not.toBeNull();
    expect(screen.queryByText(percent)).not.toBeNull();
    expect(screen.queryByText(label)).not.toBeNull();
  });
});
