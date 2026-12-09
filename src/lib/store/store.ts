import { configureStore } from "@reduxjs/toolkit";
import { personalizationReducer } from "@/features/personalization/state/personalization-slice";

export function makeStore() {
  return configureStore({
    reducer: {
      personalization: personalizationReducer,
    },
  });
}

export const store = makeStore();

export type AppStore = typeof store;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
