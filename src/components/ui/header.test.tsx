import { beforeEach, describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Header } from "@/components/ui/header";

const mockUsePathname = jest.fn(() => "/expenses");

jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

const mockSignOut = jest.fn();
jest.mock("next-auth/react", () => ({
  useSession: () => ({ data: { user: { name: "Test User" } } }),
  signOut: mockSignOut,
}));

describe("Header theme toggle", () => {
  beforeEach(() => {
    document.documentElement.classList.remove("dark");
  });

  test("switches the toggle title from dark mode to light mode after a click", async () => {
    const user = userEvent.setup();
    render(<Header />);
    const themeToggle = screen.getByRole("button", { name: "Switch to dark mode" });

    expect(themeToggle.getAttribute("title")).toBe("Switch to dark mode");

    await user.click(themeToggle);

    expect(themeToggle.getAttribute("title")).toBe("Switch to light mode");
  });
});

describe("Header nav links", () => {
  test("records a click on each nav link", async () => {
    const user = userEvent.setup();
    render(<Header />);
    const expensesLink = screen.getByRole("link", { name: "Expenses" });
    const incomeLink = screen.getByRole("link", { name: "Income" });
    const assistantLink = screen.getByRole("link", { name: "Assistant" });
    // preventDefault stops jsdom from trying to load the linked page.
    const handleExpensesClick = jest.fn((event: Event) => event.preventDefault());
    const handleIncomeClick = jest.fn((event: Event) => event.preventDefault());
    const handleAssistantClick = jest.fn((event: Event) => event.preventDefault());
    expensesLink.addEventListener("click", handleExpensesClick);
    incomeLink.addEventListener("click", handleIncomeClick);
    assistantLink.addEventListener("click", handleAssistantClick);

    await user.click(expensesLink);
    await user.click(incomeLink);
    await user.click(assistantLink);

    expect(handleExpensesClick).toHaveBeenCalled();
    expect(handleIncomeClick).toHaveBeenCalled();
    expect(handleAssistantClick).toHaveBeenCalled();
  });

  test("gives the active class to the Assistant link on the assistant page", () => {
    mockUsePathname.mockReturnValue("/assistant");
    render(<Header />);
    const assistantLink = screen.getByRole("link", { name: "Assistant" });

    expect(assistantLink.classList).toContain("active");
  });

  test("signout button calls signOut when clicked", async () => {
    const user = userEvent.setup();
    render(<Header />);
    const signOutButton = screen.getByRole("button", { name: "Logout" });

    await user.click(signOutButton);

    expect(mockSignOut).toHaveBeenCalledWith({ redirectTo: "/" });
  })
});
