import { Pencil, Trash2 } from "lucide-react";
import type { ExpenseView } from "@/features/expenses/types/expense";
import { formatCurrency } from "@/features/expenses/utils/format";
import { cn } from "@/lib/utils";

const ACTION_CLASS =
  "flex h-11 items-center gap-2 rounded-full border px-5 font-medium disabled:opacity-60";

type ExpenseRowProps = {
  expense: ExpenseView;
  isOpen: boolean;
  /** True while this expense is being saved or deleted. */
  busy: boolean;
  /** Slides the row in and highlights it. */
  isNew: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function ExpenseRow({
  expense,
  isOpen,
  busy,
  isNew,
  onToggle,
  onEdit,
  onDelete,
}: ExpenseRowProps) {
  const summary = (
    <>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium text-foreground">{expense.description}</span>
          {expense.recurringId ? (
            <span className="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand-strong dark:text-emerald-400">
              Recurring
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 block truncate text-[13px] text-copy-muted">
          {expense.categoryName}
        </span>
      </span>
      <span className="shrink-0 font-semibold tabular-nums text-foreground">
        {formatCurrency(expense.amount)}
      </span>
    </>
  );
  const summaryClass = "flex min-h-15 w-full items-center gap-4 text-left";

  return (
    <li
      className={cn(
        "grid grid-rows-[1fr] border-b border-border",
        isNew && "motion-safe:animate-row-in"
      )}
    >
      <div className="min-h-0 overflow-hidden">
        {/* Recurring expenses are changed on the Income page, so they don't open. */}
        {expense.recurringId ? (
          <div className={summaryClass}>{summary}</div>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            className={cn(summaryClass, "outline-none focus-visible:bg-brand/10")}
          >
            {summary}
          </button>
        )}

        {isOpen && !expense.recurringId ? (
          <div className="flex gap-3 fade-in slide-in-from-top-2 pb-3 duration-200 motion-safe:animate-in">
            <button
              type="button"
              onClick={onEdit}
              disabled={busy}
              className={cn(ACTION_CLASS, "border-border text-foreground")}
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className={cn(
                ACTION_CLASS,
                "border-rose-300 text-rose-700 dark:border-rose-500/40 dark:text-rose-300"
              )}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}
