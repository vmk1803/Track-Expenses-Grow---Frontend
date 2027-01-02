export type AssistantChatSummary = {
  id: string;
  /** The start of the first message, or the name the user gave the chat; null for a chat saved before titles were stored. */
  title: string | null;
  createdAt: string;
  updatedAt: string;
};
