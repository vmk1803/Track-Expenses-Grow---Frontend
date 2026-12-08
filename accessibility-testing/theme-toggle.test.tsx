import { render, screen, fireEvent } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/ui/theme-toggle";

expect.extend(toHaveNoViolations);

declare module "vitest" {
  interface Assertion<T> {
    toHaveNoViolations(): T;
  }
}

// ThemeToggle reads the theme from the `dark` class on <html> and saves the
// choice to localStorage, so each test should start from a known state.
beforeEach(() => {
  // TODO: reset document.documentElement (add or remove the "dark" class)
  // TODO: clear localStorage
});

describe("ThemeToggle accessibility", () => {
  describe("in dark mode (the default)", () => {
    // Render with the "dark" class on <html>, run axe on the container,
    // and expect no violations.
    it.todo("has no axe violations");

    // Find it with screen.getByRole("button", { name: ... }).
    // Expected name: "Switch to light mode".
    it.todo('has the accessible name "Switch to light mode"');
  });

  describe("in light mode", () => {
    // Remove the "dark" class from <html> before rendering.
    it.todo("has no axe violations");

    // Expected name: "Switch to dark mode".
    it.todo('has the accessible name "Switch to dark mode"');
  });

  // Click the button with fireEvent.click, then check that the accessible
  // name has flipped, so screen readers hear the new action.
  it.todo("updates its accessible name after being clicked");

  // It renders a native <button type="button">, so keyboard and focus
  // support come for free. Assert the role and type rather than simulating keys.
  it.todo("is a native button that can be reached by keyboard");

  // The Sun/Moon icon is decorative. Check that the <svg> has
  // aria-hidden="true", so screen readers don't announce it alongside the label.
  it.todo("hides the decorative icon from screen readers");
});
