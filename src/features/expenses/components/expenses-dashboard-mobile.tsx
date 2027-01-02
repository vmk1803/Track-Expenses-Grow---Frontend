import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { ProgressRing } from "@/components/ui/progress-ring";
import { BudgetRow } from "@/features/expenses/components/budget-row";
import { ExpenseRow } from "@/features/expenses/components/expense-row";
import type { ExpenseBudgetStatus, ExpenseView } from "@/features/expenses/types/expense";
import {
  formatDayLabel,
  formatMonthLabel,
  getDaysLeftInMonth,
} from "@/features/expenses/utils/date";
import { formatCurrency } from "@/features/expenses/utils/format";
import { useAnimatedNumber } from "@/features/expenses/utils/use-animated-number";
import { cn } from "@/lib/utils";

const ICON_BUTTON_CLASS =
  "flex size-11 items-center justify-center rounded-full text-foreground disabled:opacity-30";

// Outside the component, so the opening animation plays once per app load, not on every visit.
let hasPlayedIntro = false;

type ExpensesDashboardMobileProps = {
  /** Months that can be shown, newest first, as YYYY-MM. */
  months: string[];
  selectedMonth: string;
  isCurrentMonth: boolean;
  totalIncome: number;
  totalBudgeted: number;
  totalSpent: number;
  budgets: ExpenseBudgetStatus[];
  /** One page of the month's expenses, sorted by the day they were spent. */
  expenses: ExpenseView[];
  entryCount: number;
  /** The expense added last, to animate it. */
  lastAdded: ExpenseView | null;
  isRefreshing: boolean;
  /** Id of the expense being saved or deleted, or "create" while one is being added. */
  pendingAction: string | null;
  /** Page buttons, when the list needs them. */
  pagination: ReactNode;
  onMonthChange: (month: string) => void;
  onRefresh: () => void;
  onAdd: () => void;
  onEdit: (expense: ExpenseView) => void;
  onDelete: (expense: ExpenseView) => void;
};

/** Overspent budgets first and fully used ones last; the rest keep their order. */
function sortBudgets(budgets: ExpenseBudgetStatus[]) {
  const rank = ({ remaining }: ExpenseBudgetStatus) => (remaining < 0 ? 0 : remaining > 0 ? 1 : 2);
  return [...budgets].sort((left, right) => rank(left) - rank(right));
}

function groupByDay(expenses: ExpenseView[]) {
  const days: { date: string; expenses: ExpenseView[] }[] = [];
  expenses.forEach((expense) => {
    const lastDay = days.at(-1);
    if (lastDay?.date === expense.spentDate) {
      lastDay.expenses.push(expense);
    } else {
      days.push({ date: expense.spentDate, expenses: [expense] });
    }
  });
  return days;
}

export function ExpensesDashboardMobile({
  months,
  selectedMonth,
  isCurrentMonth,
  totalIncome,
  totalBudgeted,
  totalSpent,
  budgets,
  expenses,
  entryCount,
  lastAdded,
  isRefreshing,
  pendingAction,
  pagination,
  onMonthChange,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
}: ExpensesDashboardMobileProps) {
  const [playsIntro] = useState(() => !hasPlayedIntro);
  const [openExpenseId, setOpenExpenseId] = useState<string | null>(null);
  const [monthSlideClass, setMonthSlideClass] = useState("");

  useEffect(() => {
    hasPlayedIntro = true;
  }, []);

  const left = totalIncome - totalSpent;
  const isOverspent = left < 0;
  const shownLeft = useAnimatedNumber(left, playsIntro ? 0 : left);
  const daysLeft = getDaysLeftInMonth();

  const olderMonth = months.find((month) => month < selectedMonth);
  const newerMonth = months.filter((month) => month > selectedMonth).at(-1);
  const showMonth = (month: string | undefined, slideClass: string) => {
    if (month) {
      setMonthSlideClass(cn("fade-in duration-300 motion-safe:animate-in", slideClass));
      setOpenExpenseId(null);
      onMonthChange(month);
    }
  };

  return (
    <div className="space-y-8">
      <section aria-label="Monthly budget">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous month"
            disabled={!olderMonth}
            onClick={() => showMonth(olderMonth, "slide-in-from-left-4")}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <p
            key={selectedMonth}
            aria-live="polite"
            className={cn("text-[15px] font-medium text-foreground", monthSlideClass)}
          >
            {formatMonthLabel(selectedMonth)}
          </p>
          <button
            type="button"
            aria-label="Next month"
            disabled={!newerMonth}
            onClick={() => showMonth(newerMonth, "slide-in-from-right-4")}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative mx-auto mt-3 w-fit">
          {lastAdded ? (
            <div
              key={lastAdded.id}
              aria-hidden="true"
              className="absolute inset-0 rounded-full opacity-0 shadow-[0_0_48px_var(--brand)] motion-safe:animate-glow"
            />
          ) : null}
          <ProgressRing
            percent={totalIncome > 0 ? (totalSpent / totalIncome) * 100 : 0}
            size={216}
            thickness={14}
            tone={isOverspent ? "danger" : "brand"}
            drawInDelay={playsIntro ? 0 : undefined}
          >
            {lastAdded ? (
              <span
                key={lastAdded.id}
                aria-hidden="true"
                className="absolute top-10 font-semibold text-brand opacity-0 motion-safe:animate-float-up dark:text-emerald-300"
              >
                {formatCurrency(-lastAdded.amount)}
              </span>
            ) : null}
            <span className="text-sm text-copy-muted">{isOverspent ? "Over by" : "Left"}</span>
            <span
              className={cn(
                "my-1 font-semibold leading-tight tracking-tight tabular-nums",
                // Ten characters, such as ₹12,34,567, is the most that fits at the larger size.
                formatCurrency(Math.abs(left)).length > 10 ? "text-2xl" : "text-4xl",
                isOverspent ? "text-rose-600 dark:text-rose-300" : "text-foreground"
              )}
            >
              {formatCurrency(Math.abs(shownLeft))}
            </span>
            <span className="text-sm tabular-nums text-copy-muted">
              of {formatCurrency(totalIncome)}
            </span>
          </ProgressRing>
        </div>

        <p className="mt-5 text-center text-[15px] font-medium tabular-nums text-foreground">
          {formatCurrency(totalSpent)} spent
          {isCurrentMonth
            ? ` · ${daysLeft === 0 ? "last day" : `${daysLeft} ${daysLeft === 1 ? "day" : "days"} to go`}`
            : null}
        </p>
      </section>

      <section aria-labelledby="mobile-budgets">
        <div className="flex items-baseline justify-between">
          <h2 id="mobile-budgets" className="text-lg font-semibold text-foreground">
            Budgets
          </h2>
          <p className="text-[13px] tabular-nums text-copy-muted">
            {formatCurrency(totalBudgeted)} budgeted
          </p>
        </div>
        <ul className="mt-2">
          {sortBudgets(budgets).map((budget, index) => (
            <BudgetRow
              // Keyed by position: moving a row in the page would cut its ring's animation short.
              key={index}
              name={budget.categoryName}
              spent={budget.spent}
              limit={budget.limit}
              introDelay={playsIntro ? 250 + index * 90 : undefined}
            />
          ))}
        </ul>
      </section>

      <section aria-labelledby="mobile-expenses">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="mobile-expenses" className="text-lg font-semibold text-foreground">
              Expenses
            </h2>
            <p className="text-[13px] tabular-nums text-copy-muted">
              {entryCount} {entryCount === 1 ? "entry" : "entries"}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Refresh expenses"
              disabled={isRefreshing || pendingAction !== null}
              onClick={onRefresh}
              className={ICON_BUTTON_CLASS}
            >
              <RefreshCw className={cn("size-4.5", isRefreshing && "animate-spin")} aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!isCurrentMonth}
              onClick={onAdd}
              className="flex h-11 items-center gap-1.5 rounded-full bg-brand/10 px-4 text-brand-strong disabled:opacity-40 dark:text-emerald-400"
            >
              <Plus className="size-4.5" aria-hidden="true" />
              <span className="text-[15px] font-semibold">Add</span>
            </button>
          </div>
        </div>

        {entryCount === 0 ? (
          <p className="py-10 text-center text-copy-muted">
            No expenses in {formatMonthLabel(selectedMonth)} yet.
            {isCurrentMonth ? " Say it, type it or tap Add to log your first one." : null}
          </p>
        ) : (
          <div key={selectedMonth} className={monthSlideClass}>
            {groupByDay(expenses).map((day) => (
              <div key={day.date} className="pt-4">
                <h3 className="text-[13px] font-medium text-copy-muted">
                  {formatDayLabel(day.date)}
                </h3>
                <ul>
                  {day.expenses.map((expense) => (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                      isOpen={expense.id === openExpenseId}
                      busy={expense.id === pendingAction}
                      isNew={expense.id === lastAdded?.id}
                      onToggle={() =>
                        setOpenExpenseId((current) => (current === expense.id ? null : expense.id))
                      }
                      onEdit={() => onEdit(expense)}
                      onDelete={() => onDelete(expense)}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {pagination ? <div className="mt-6">{pagination}</div> : null}
      </section>
    </div>
  );
}
