import { create } from "zustand";
import type { UIMessage } from "ai";

type AssistantState = {
  messages: UIMessage[];
  updateMessages: (messages: UIMessage[]) => void;
};

export const useAssistantStore = create<AssistantState>()((set) => ({
  messages: [],
  updateMessages: (messages) => set({ messages }),
}));
