import { create } from "zustand";
import { devtools } from "zustand/middleware";

type ExpensesState = {
  /** True from tapping the bottom bar's mic until the Smart Add bar picks it up. */
  isEntryRequested: boolean;
  /** Stops the Smart Add bar's voice input; null while it isn't listening. */
  stopListening: (() => void) | null;
  requestEntry: () => void;
  clearEntryRequest: () => void;
  setStopListening: (stopListening: (() => void) | null) => void;
};

export const useExpensesStore = create<ExpensesState>()(
  devtools(
    (set) => ({
      isEntryRequested: false,
      stopListening: null,
      requestEntry: () => set({ isEntryRequested: true }, undefined, "requestEntry"),
      clearEntryRequest: () => set({ isEntryRequested: false }, undefined, "clearEntryRequest"),
      setStopListening: (stopListening) => set({ stopListening }, undefined, "setStopListening"),
    }),
    { name: "expenses", enabled: process.env.NODE_ENV !== "production" }
  )
);
