"use client";

import { useCallback, useEffect, useState } from "react";
import { assistantService } from "@/features/assistant/services/assistant-service";
import { useAssistantStore } from "@/store/assistant";

/** Loads a saved chat's messages into the store; AssistantScreen then shows the chat itself. */
export function SavedChatLoader({ chatId }: { chatId: string }) {
  const [hasLoadError, setHasLoadError] = useState(false);

  const loadMessages = useCallback(() => {
    assistantService
      .listMessages(chatId)
      .then(({ messages }) => useAssistantStore.getState().setLoadedMessages(chatId, messages))
      .catch((error) => {
        console.warn("[assistant] Could not load the chat:", error);
        setHasLoadError(true);
      });
  }, [chatId]);

  useEffect(loadMessages, [loadMessages]);

  const handleRetry = () => {
    setHasLoadError(false);
    loadMessages();
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      {hasLoadError ? (
        <div
          role="alert"
          className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          Couldn&apos;t load this chat.{" "}
          <button type="button" onClick={handleRetry} className="font-semibold underline">
            Try again
          </button>
        </div>
      ) : (
        <p role="status" className="text-sm text-copy-muted">
          Loading chat…
        </p>
      )}
    </div>
  );
}
