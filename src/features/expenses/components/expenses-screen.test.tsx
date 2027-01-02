import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScreenProvider } from "@/components/providers/screen-provider";
import { ExpensesScreen } from "@/features/expenses/components/expenses-screen";
import { expenseService } from "@/features/expenses/services/expense-service";
import type { ExpenseView } from "@/features/expenses/types/expense";
import { incomeService } from "@/features/income/services/income-service";
import { useExpensesStore } from "@/store/expenses";

const category = (code: string) => code as ExpenseView["category"];

function buildExpense(overrides: Partial<ExpenseView>): ExpenseView {
  return {
    id: "e1",
    userId: "u1",
    category: category("GROCERIES"),
    categoryName: "Groceries",
    description: "Vegetables",
    amount: 640,
    spentDate: "2027-01-19",
    recurringId: null,
    inputText: null,
    inputSource: null,
    createdAt: "2027-01-19T10:00:00Z",
    updatedAt: "2027-01-19T10:00:00Z",
    ...overrides,
  };
}

const allocation = (code: string, categoryName: string, limit: number) => ({
  category: category(code),
  categoryName,
  limit,
});

const income = {
  id: "i1",
  userId: "u1",
  totalIncome: 60000,
  totalAllocated: 29000,
  allocations: [
    allocation("HOUSING", "Housing", 18000),
    allocation("GROCERIES", "Groceries", 8000),
    allocation("DINING", "Dining Out", 3000),
  ],
};

const expenses = [
  // Entered last, for an earlier day.
  buildExpense({ id: "e3", description: "Rent", category: category("HOUSING"), categoryName: "Housing", amount: 18000, spentDate: "2027-01-02", createdAt: "2027-01-19T12:00:00Z" }),
  buildExpense({ id: "e1" }),
  buildExpense({ id: "e2", description: "Dinner", category: category("DINING"), categoryName: "Dining Out", amount: 3600, spentDate: "2027-01-18", createdAt: "2027-01-18T10:00:00Z" }),
  buildExpense({ id: "e0", description: "Jacket", amount: 900, spentDate: "2026-12-20", createdAt: "2026-12-20T10:00:00Z" }),
];

const initialWidth = window.innerWidth;

function setWindowWidth(width: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
}

async function renderScreen(width: number) {
  setWindowWidth(width);
  render(
    <ScreenProvider deviceType="mobile">
      <ExpensesScreen />
    </ScreenProvider>
  );
  await screen.findByRole("heading", { name: "Expenses" });
}

const isMobileShown = () => screen.queryByRole("region", { name: "Budgets" }) !== null;
const isDesktopShown = () => screen.queryByText("Where your money is going") !== null;

describe("ExpensesScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2027, 0, 19, 12), doNotFake: ["setTimeout", "setInterval", "queueMicrotask", "performance"] });
    // jsdom has no matchMedia. Reduced motion, so the total doesn't count up.
    window.matchMedia = (() => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    jest.spyOn(incomeService, "listIncome").mockResolvedValue({ incomes: [income] } as never);
    jest.spyOn(expenseService, "getExpenseCategories").mockResolvedValue({
      categories: income.allocations.map(({ category: code, categoryName: name }) => ({ code, name })),
    });
    jest.spyOn(expenseService, "listExpenses").mockResolvedValue({ expenses });
  });

  afterEach(() => {
    setWindowWidth(initialWidth);
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test("shows the mobile design below 1024px and the desktop design from there", async () => {
    await renderScreen(1023);
    expect([isMobileShown(), isDesktopShown()]).toEqual([true, false]);

    setWindowWidth(1024);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect([isMobileShown(), isDesktopShown()]).toEqual([false, true]);
  });

  test("loads the last 12 months", async () => {
    await renderScreen(1200);

    expect(expenseService.listExpenses).toHaveBeenCalledWith({ from: "2026-02-01" });
  });

  test("keeps an open form when the design switches", async () => {
    await renderScreen(390);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByRole("dialog")).not.toBeNull();

    setWindowWidth(1200);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.queryByRole("dialog")).not.toBeNull();
  });

  describe("on mobile", () => {
    test("sums up the month in the big ring", async () => {
      await renderScreen(390);
      const summary = within(screen.getByRole("region", { name: "Monthly budget" }));

      act(() => {
        jest.advanceTimersByTime(50);
      });
      await waitFor(() => expect(summary.queryByText("₹37,760")).not.toBeNull());
      expect(summary.queryByText("of ₹60,000")).not.toBeNull();
      expect(summary.queryByText("₹22,240 spent · 12 days to go")).not.toBeNull();
    });

    test("lists overspent budgets first and fully used ones last", async () => {
      await renderScreen(390);
      const rows = within(screen.getByRole("region", { name: "Budgets" })).getAllByRole("listitem");

      expect(rows.map((row) => row.querySelector("p")!.textContent)).toEqual([
        "Dining Out",
        "Groceries",
        "Housing",
      ]);
    });

    test("groups expenses by the day they were spent, newest first", async () => {
      await renderScreen(390);

      const order = ["Today", "Vegetables", "Yesterday", "Dinner", "2 January", "Rent"];
      const list = screen.getByRole("region", { name: "Expenses" }).textContent!;
      const positions = order.map((text) => list.indexOf(text));
      expect(positions).not.toContain(-1);
      expect(positions).toEqual([...positions].sort((left, right) => left - right));
      expect(list).not.toContain("Jacket");
    });

    test("moves between months, and adds only in the current one", async () => {
      await renderScreen(390);
      expect(screen.getByRole("button", { name: "Next month" }).hasAttribute("disabled")).toBe(true);

      await userEvent.click(screen.getByRole("button", { name: "Previous month" }));
      expect(screen.queryByText("December 2026")).not.toBeNull();
      expect(screen.queryByText("Jacket")).not.toBeNull();
      expect(screen.queryByText("₹900 spent")).not.toBeNull();
      expect(screen.getByRole("button", { name: "Previous month" }).hasAttribute("disabled")).toBe(true);
      expect(screen.getByRole("button", { name: "Add" }).hasAttribute("disabled")).toBe(true);

      await userEvent.click(screen.getByRole("button", { name: "Next month" }));
      expect(screen.queryByText("Vegetables")).not.toBeNull();
    });

    test("returns to the current month when the bottom bar asks for an entry", async () => {
      Element.prototype.scrollIntoView = () => {};
      await renderScreen(390);
      await userEvent.click(screen.getByRole("button", { name: "Previous month" }));
      expect(screen.queryByText("Jacket")).not.toBeNull();

      act(() => useExpensesStore.getState().requestEntry());

      expect(screen.queryByText("Vegetables")).not.toBeNull();
      // jsdom has no voice input, so the text field opens instead.
      await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByLabelText("Describe an expense"))
      );
      expect(useExpensesStore.getState().isEntryRequested).toBe(false);
    });

    test("opens one expense at a time, and edits and deletes it", async () => {
      await renderScreen(390);
      await userEvent.click(screen.getByRole("button", { name: /Vegetables/ }));
      await userEvent.click(screen.getByRole("button", { name: /Dinner/ }));
      expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);

      const deleteExpense = jest.spyOn(expenseService, "deleteExpense").mockResolvedValue(undefined);
      await userEvent.click(screen.getByRole("button", { name: "Delete" }));
      const dialog = within(await screen.findByRole("dialog"));
      await userEvent.click(dialog.getByRole("button", { name: /delete/i }));

      expect(deleteExpense).toHaveBeenCalledWith("e2");
      await waitFor(() => expect(screen.queryByText("Dinner")).toBeNull());
    });
  });
});
