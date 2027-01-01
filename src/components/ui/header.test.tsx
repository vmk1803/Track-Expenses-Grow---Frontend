import { beforeEach, describe, expect, test } from "@jest/globals";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Header } from "@/components/ui/header";

const mockUsePathname = jest.fn(() => "/expenses");
const mockSignOut = jest.fn();
const mockForgetGoogleAccount = jest.fn();

jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

jest.mock("next-auth/react", () => ({
  useSession: () => ({ data: { user: { name: "Test User" } } }),
  signOut: () => mockSignOut(),
}));

jest.mock("@/lib/native/google-sign-in", () => ({
  forgetGoogleAccount: () => mockForgetGoogleAccount(),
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
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    const expensesLink = nav.getByRole("link", { name: "Expenses" });
    const incomeLink = nav.getByRole("link", { name: "Income" });
    const assistantLink = nav.getByRole("link", { name: "Assistant" });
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
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    const assistantLink = nav.getByRole("link", { name: "Assistant" });

    expect(assistantLink.classList).toContain("active");
  });

  test("signout button calls signOut when clicked", async () => {
    const user = userEvent.setup();
    render(<Header />);
    const signOutButton = screen.getByRole("button", { name: "Logout" });

    await user.click(signOutButton);

    expect(mockForgetGoogleAccount).toHaveBeenCalled();
    expect(mockSignOut).toHaveBeenCalledWith();
  })

  test("still signs out when the phone can't clear the Google account", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    mockSignOut.mockClear();
    mockForgetGoogleAccount.mockRejectedValueOnce(new Error("Credential Manager failed"));
    render(<Header />);

    await userEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(mockSignOut).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe("Header on small screens", () => {
  test("marks only the current page in the bottom bar", () => {
    mockUsePathname.mockReturnValue("/income");
    render(<Header />);
    const bottomBar = within(screen.getByRole("navigation", { name: "Main, bottom bar" }));

    expect(bottomBar.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Expenses",
      "Income",
      "Assistant",
    ]);
    expect(bottomBar.getByRole("link", { current: "page" }).textContent).toBe("Income");
  });

  test("opens a sidebar with Logout and the page's own content, which can close it", async () => {
    const user = userEvent.setup();
    render(
      <Header
        renderSidebarContent={(close) => (
          <button type="button" onClick={close}>
            Open a chat
          </button>
        )}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const sidebar = within(screen.getByRole("dialog", { name: "Test User" }));
    expect(sidebar.getByRole("button", { name: "Logout" })).toBeTruthy();

    await user.click(sidebar.getByRole("button", { name: "Open a chat" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
