import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { formatDayLabel, getDaysLeftInMonth, getMonthStart } from "@/features/expenses/utils/date";

describe("date helpers", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test.each([
    ["2027-01-01", "Today"],
    ["2026-12-31", "Yesterday"],
    ["2026-12-30", "30 December"],
  ])("on 1 January labels %s as %s", (dateValue, label) => {
    jest.setSystemTime(new Date(2027, 0, 1, 0, 30));

    expect(formatDayLabel(dateValue)).toBe(label);
  });

  test.each([
    [new Date(2027, 0, 19), 12],
    [new Date(2027, 1, 28), 0],
    [new Date(2028, 1, 28), 1],
  ])("counts the days left after %s", (today, daysLeft) => {
    jest.setSystemTime(today);

    expect(getDaysLeftInMonth()).toBe(daysLeft);
  });

  test.each([
    [0, "2027-01-01"],
    [1, "2026-12-01"],
    [11, "2026-02-01"],
  ])("finds the start of the month %i months ago", (monthsAgo, monthStart) => {
    jest.setSystemTime(new Date(2027, 0, 31));

    expect(getMonthStart(monthsAgo)).toBe(monthStart);
  });
});
