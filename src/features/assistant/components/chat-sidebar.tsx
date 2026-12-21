"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { buildChatTitle, DEFAULT_CHAT_TITLE } from "@/features/assistant/utils/chat-title";
import { cn } from "@/lib/utils";
import { type AssistantChat, useAssistantStore } from "@/store/assistant";

const MAX_CUSTOM_TITLE_LENGTH = 60;

export function ChatSidebar({ className, ...props }: React.ComponentProps<"aside">) {
  const chats = useAssistantStore((state) => state.chats);
  const activeChatId = useAssistantStore((state) => state.activeChatId);
  const isReplying = useAssistantStore((state) => state.isReplying);
  const createChat = useAssistantStore((state) => state.createChat);

  return (
    <aside
      className={cn("h-full min-h-0 flex-col gap-4 border-r border-border bg-surface p-4", className)}
      {...props}
    >
      <button
        type="button"
        onClick={createChat}
        disabled={isReplying}
        title={isReplying ? "Wait for the reply to finish" : undefined}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M10 4.5v11M4.5 10h11" strokeLinecap="round" />
        </svg>
        New chat
      </button>

      <nav aria-labelledby="chat-list-heading" className="flex min-h-0 flex-1 flex-col gap-2">
        <h2
          id="chat-list-heading"
          className="px-3 text-xs font-semibold uppercase tracking-[0.08em] text-copy-muted"
        >
          Chats
        </h2>
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {chats.map((chat) => (
            <ChatListItem
              key={chat.id}
              chat={chat}
              isActive={chat.id === activeChatId}
              isSwitchDisabled={isReplying}
            />
          ))}
        </ul>
      </nav>
    </aside>
  );
}

function ChatListItem({
  chat,
  isActive,
  isSwitchDisabled,
}: {
  chat: AssistantChat;
  isActive: boolean;
  isSwitchDisabled: boolean;
}) {
  const selectChat = useAssistantStore((state) => state.selectChat);
  const renameChat = useAssistantStore((state) => state.renameChat);
  const title = chat.customTitle ?? buildChatTitle(chat.messages) ?? DEFAULT_CHAT_TITLE;

  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  // Removing the focused input can fire blur after Enter or Escape already finished editing.
  const isEditingRef = useRef(false);

  const startEditing = () => {
    isEditingRef.current = true;
    setDraftTitle(title);
    setIsEditing(true);
  };

  const finishEditing = (save: boolean) => {
    if (!isEditingRef.current) {
      return;
    }
    isEditingRef.current = false;
    setIsEditing(false);
    // An emptied name goes back to the first-message title.
    if (save && draftTitle.trim() !== title) {
      renameChat(chat.id, draftTitle);
    }
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finishEditing(true);
    } else if (event.key === "Escape") {
      finishEditing(false);
    }
  };

  return (
    <li
      className={cn(
        "group flex items-center gap-1 rounded-xl pr-1 transition",
        isActive ? "bg-brand/10" : "hover:bg-brand/10"
      )}
    >
      {isEditing ? (
        <input
          type="text"
          aria-label="Chat name"
          value={draftTitle}
          maxLength={MAX_CUSTOM_TITLE_LENGTH}
          autoFocus
          onFocus={(event) => event.target.select()}
          onChange={(event) => setDraftTitle(event.target.value)}
          onKeyDown={handleTitleKeyDown}
          onBlur={() => finishEditing(true)}
          className="m-1 min-w-0 flex-1 rounded-lg border border-brand bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-brand/20"
        />
      ) : (
        <>
          <button
            type="button"
            onClick={() => selectChat(chat.id)}
            onDoubleClick={startEditing}
            disabled={isSwitchDisabled && !isActive}
            aria-current={isActive ? "page" : undefined}
            title={title}
            className={cn(
              "min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60",
              isActive ? "font-medium text-brand" : "text-copy-muted group-hover:text-brand"
            )}
          >
            {title}
          </button>
          <button
            type="button"
            onClick={startEditing}
            aria-label={`Rename ${title}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-copy-muted transition hover:bg-brand/10 hover:text-brand"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                d="M12.5 4.5l3 3M4 16l1-4 8.5-8.5 3 3L8 15l-4 1z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </>
      )}
    </li>
  );
}
