import { describe, expect, test } from "@jest/globals";
import { renderToString } from "react-dom/server";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

describe("ThemeToggle default theme", () => {
  test("starts in dark mode when rendered on the server", () => {
    const html = renderToString(<ThemeToggle />);

    expect(html).toContain('aria-label="Switch to light mode"');
  });

  test('toggle click switches to light mode and dark mode', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    const themeButton = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(themeButton.getAttribute("title")).toBe("Switch to dark mode");

    await user.click(themeButton);

    expect(themeButton.getAttribute("title")).toBe("Switch to light mode");

    await user.click(themeButton);

    expect(themeButton.getAttribute("title")).toBe("Switch to dark mode");
  })
});
