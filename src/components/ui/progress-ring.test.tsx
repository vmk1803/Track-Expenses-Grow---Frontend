import { describe, expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { ProgressRing } from "@/components/ui/progress-ring";

function renderRing(props: Partial<React.ComponentProps<typeof ProgressRing>> = {}) {
  const { container } = render(
    <ProgressRing percent={65} size={44} thickness={4} {...props}>
      65%
    </ProgressRing>
  );
  return container.querySelectorAll("circle")[1];
}

describe("ProgressRing", () => {
  test("shows its content in the middle", () => {
    renderRing();

    expect(screen.queryByText("65%")).not.toBeNull();
  });

  test.each([
    [0, "100"],
    [65, "35"],
    [100, "0"],
    [140, "0"],
    [-10, "100"],
  ])("at %i percent leaves the right part empty", (percent, emptyPart) => {
    expect(renderRing({ percent }).style.strokeDashoffset).toBe(emptyPart);
  });

  test("draws itself in only when asked to", () => {
    expect(renderRing().classList.contains("motion-safe:animate-ring-draw")).toBe(false);

    const ring = renderRing({ drawInDelay: 250 });
    expect(ring.classList.contains("motion-safe:animate-ring-draw")).toBe(true);
    expect(ring.style.animationDelay).toBe("250ms");
  });
});
