import { describe, expect, jest, test } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExpenseRow } from "@/features/expenses/components/expense-row";
import type { ExpenseView } from "@/features/expenses/types/expense";

const expense: ExpenseView = {
  id: "e1",
  userId: "u1",
  category: "GROCERIES" as ExpenseView["category"],
  categoryName: "Groceries",
  description: "Vegetables",
  amount: 640,
  spentDate: "2027-01-02",
  recurringId: null,
  inputText: null,
  inputSource: null,
  createdAt: "",
  updatedAt: "",
};

function renderRow(props: Partial<React.ComponentProps<typeof ExpenseRow>> = {}) {
  const handlers = { onToggle: jest.fn(), onEdit: jest.fn(), onDelete: jest.fn() };
  render(
    <ul>
      <ExpenseRow
        expense={expense}
        isOpen={false}
        busy={false}
        isNew={false}
        {...handlers}
        {...props}
      />
    </ul>
  );
  return handlers;
}

describe("ExpenseRow", () => {
  test("hides the actions until it is tapped", async () => {
    const { onToggle } = renderRow();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Vegetables/ }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  test("edits and deletes from the open row", async () => {
    const { onEdit, onDelete } = renderRow({ isOpen: true });

    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  test("blocks the actions while the expense is being saved", () => {
    renderRow({ isOpen: true, busy: true });

    expect(screen.getByRole("button", { name: "Edit" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Delete" }).hasAttribute("disabled")).toBe(true);
  });

  test("labels a recurring expense and doesn't let it open", () => {
    renderRow({ expense: { ...expense, recurringId: "r1" }, isOpen: true });

    expect(screen.queryByText("Recurring")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
