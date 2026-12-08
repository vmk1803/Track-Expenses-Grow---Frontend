import { render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { Plus } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

expect.extend(toHaveNoViolations);

declare module "vitest" {
  interface Assertion<T> {
    toHaveNoViolations(): T;
  }
}

const variants = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const;

const textSizes = ["default", "xs", "sm", "lg"] as const;
const iconSizes = ["icon", "icon-xs", "icon-sm", "icon-lg"] as const;

// Note: jsdom doesn't apply CSS, so colour contrast between variants isn't
// checked here. That belongs in the full-page (real browser) tests.
describe("Button accessibility", () => {
  it.each(variants)("%s variant with text has no violations", async (variant) => {
    const { container } = render(<Button variant={variant}>Save</Button>);

    expect(await axe(container)).toHaveNoViolations();
  });

  it.each(textSizes)("%s size with text has no violations", async (size) => {
    const { container } = render(<Button size={size}>Save</Button>);

    expect(await axe(container)).toHaveNoViolations();
  });

  it.each(iconSizes)(
    "%s size icon-only button with aria-label has no violations",
    async (size) => {
      const { container } = render(
        <Button size={size} aria-label="Add expense">
          <Plus />
        </Button>
      );

      expect(await axe(container)).toHaveNoViolations();
    }
  );

  it("flags an icon-only button without an accessible name", async () => {
    const { container } = render(
      <Button size="icon">
        <Plus />
      </Button>
    );

    const results = await axe(container);

    expect(results.violations.map((violation) => violation.id)).toContain(
      "button-name"
    );
  });

  it("disabled button has no violations", async () => {
    const { container } = render(<Button disabled>Save</Button>);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("asChild rendered as a link has no violations", async () => {
    const { container } = render(
      <Button asChild variant="link">
        <a href="/income">Go to income</a>
      </Button>
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
