// Date helpers shared by the expenses screen and Smart Add.
// All work on local calendar dates (YYYY-MM-DD), never UTC.

const monthLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
});

const dayLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
});

export function padTwo(value: number) {
  return String(value).padStart(2, "0");
}

// Local calendar date (not toISOString, which is UTC and can be a day behind).
function toDateValue(date: Date) {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

export function getTodayDateInputValue() {
  return toDateValue(new Date());
}

/** "2026-11-10" → "2026-11" */
export function toMonthKey(dateValue: string) {
  return dateValue.slice(0, 7);
}

export function getCurrentMonthKey() {
  return toMonthKey(getTodayDateInputValue());
}

/** First day of the month that is `monthsAgo` months before the current one. */
export function getMonthStart(monthsAgo: number) {
  const now = new Date();
  return toDateValue(new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1));
}

/** "2026-11" → "November 2026" */
export function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return monthLabelFormatter.format(new Date(year, month - 1, 1));
}

/** "2026-11-10" → "Today", "Yesterday" or "10 November" */
export function formatDayLabel(dateValue: string) {
  const now = new Date();
  if (dateValue === toDateValue(now)) {
    return "Today";
  }
  if (dateValue === toDateValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) {
    return "Yesterday";
  }
  const [year, month, day] = dateValue.split("-").map(Number);
  return dayLabelFormatter.format(new Date(year, month - 1, day));
}

/** Days after today until the current month ends; 0 on its last day. */
export function getDaysLeftInMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
}
