import { ProgressRing, type ProgressRingTone } from "@/components/ui/progress-ring";
import { formatCurrency } from "@/features/expenses/utils/format";
import { cn } from "@/lib/utils";

type BudgetRowProps = {
  name: string;
  spent: number;
  limit: number;
  /** Plays the opening animation, after this many milliseconds. */
  introDelay?: number;
};

function describeBudget(
  spent: number,
  limit: number
): { label: string; labelClass: string; tone: ProgressRingTone } {
  if (spent > limit) {
    return {
      label: `${formatCurrency(spent - limit)} over`,
      labelClass: "text-rose-600 dark:text-rose-300",
      tone: "danger",
    };
  }
  if (spent === limit) {
    return { label: "All used", labelClass: "text-copy-muted", tone: "muted" };
  }
  return {
    label: `${formatCurrency(limit - spent)} left`,
    labelClass: "text-foreground",
    tone: "brand",
  };
}

export function BudgetRow({ name, spent, limit, introDelay }: BudgetRowProps) {
  const { label, labelClass, tone } = describeBudget(spent, limit);
  const percent = (spent / limit) * 100;
  const playsIntro = introDelay !== undefined;

  return (
    <li
      className={cn(
        "flex min-h-17 items-center gap-3.5 border-b border-border",
        playsIntro &&
          "fill-mode-backwards fade-in slide-in-from-bottom-4 duration-500 motion-safe:animate-in"
      )}
      style={playsIntro ? { animationDelay: `${introDelay}ms` } : undefined}
    >
      <ProgressRing
        percent={percent}
        size={44}
        thickness={4.5}
        tone={tone}
        drawInDelay={playsIntro ? introDelay + 100 : undefined}
        className={cn(playsIntro && tone === "danger" && "motion-safe:animate-alert-pulse")}
      >
        <span className="text-[11px] font-semibold tabular-nums text-foreground">
          {Math.round(percent)}%
        </span>
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{name}</p>
        <p className="mt-0.5 text-[13px] tabular-nums text-copy-muted">
          {formatCurrency(spent)} of {formatCurrency(limit)}
        </p>
      </div>
      <p className={cn("shrink-0 text-[15px] font-semibold tabular-nums", labelClass)}>{label}</p>
    </li>
  );
}
