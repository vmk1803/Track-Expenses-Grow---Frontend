import { beforeEach, describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BottomNav } from "@/components/layout/bottom-nav";
import { useExpensesStore } from "@/store/expenses";

const mockUsePathname = jest.fn(() => "/expenses");
const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({ push: mockPush }),
}));

const isRequested = () => useExpensesStore.getState().isEntryRequested;

describe("BottomNav", () => {
  beforeEach(() => {
    mockPush.mockClear();
    useExpensesStore.setState({ isEntryRequested: false, stopListening: null });
  });

  test("marks only the current page", () => {
    mockUsePathname.mockReturnValue("/income");
    render(<BottomNav />);

    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Expenses",
      "Income",
      "Assistant",
    ]);
    expect(screen.getByRole("link", { current: "page" }).textContent).toBe("Income");
  });

  test("opens Expenses to log an expense from another page", async () => {
    mockUsePathname.mockReturnValue("/income");
    render(<BottomNav />);
    await userEvent.click(screen.getByRole("button", { name: "Log an expense" }));

    expect(isRequested()).toBe(true);
    expect(mockPush).toHaveBeenCalledWith("/expenses");
  });

  test("has no mic on the Assistant page, where the chat has its own", () => {
    mockUsePathname.mockReturnValue("/assistant");
    render(<BottomNav />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  test("stops listening instead while voice input is on", async () => {
    mockUsePathname.mockReturnValue("/expenses");
    const stopListening = jest.fn();
    useExpensesStore.setState({ stopListening });
    render(<BottomNav />);
    expect(screen.queryByRole("button", { name: "Log an expense" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Stop listening" }));

    expect(stopListening).toHaveBeenCalledTimes(1);
    expect(isRequested()).toBe(false);
  });

  test("stays on Expenses, and drops an unused request when the user leaves", async () => {
    mockUsePathname.mockReturnValue("/expenses");
    const { rerender } = render(<BottomNav />);
    await userEvent.click(screen.getByRole("button", { name: "Log an expense" }));
    expect(isRequested()).toBe(true);
    expect(mockPush).not.toHaveBeenCalled();

    mockUsePathname.mockReturnValue("/income");
    rerender(<BottomNav />);
    expect(isRequested()).toBe(false);
  });
});
