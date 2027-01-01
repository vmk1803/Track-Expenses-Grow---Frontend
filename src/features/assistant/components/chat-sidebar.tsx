"use client";

import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { assistantService } from "@/features/assistant/services/assistant-service";
import { ApiError } from "@/lib/api/http-client";
import { buildChatTitle, DEFAULT_CHAT_TITLE } from "@/lib/utils/chat-title";
import { cn } from "@/lib/utils";
import { type AssistantChat, useAssistantStore } from "@/store/assistant";

const MAX_CUSTOM_TITLE_LENGTH = 60;
const DELETE_ERROR_TIMEOUT_MS = 5000;

type DeleteError = { chatTitle: string; message: string };

type ChatSidebarProps = React.ComponentProps<"aside"> & {
  /** Called when the user opens a chat or starts a new one. */
  onChatOpen?: () => void;
};

export function ChatSidebar({ className, onChatOpen, ...props }: ChatSidebarProps) {
  const headingId = useId();
  const chats = useAssistantStore((state) => state.chats);
  const activeChatId = useAssistantStore((state) => state.activeChatId);
  const isReplying = useAssistantStore((state) => state.isReplying);
  const createChat = useAssistantStore((state) => state.createChat);
  const addSavedChats = useAssistantStore((state) => state.addSavedChats);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [deleteError, setDeleteError] = useState<DeleteError | null>(null);

  useEffect(() => {
    if (!deleteError) {
      return;
    }
    const timeoutId = window.setTimeout(() => setDeleteError(null), DELETE_ERROR_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [deleteError]);

  useEffect(() => {
    assistantService
      .listChats()
      .then(({ chats: savedChats }) => {
        addSavedChats(savedChats);
        setHasLoadError(false);
      })
      .catch((error) => {
        console.warn("[assistant] Could not load the saved chats:", error);
        setHasLoadError(true);
      });
  }, [addSavedChats]);

  return (
    <aside
      className={cn("h-full min-h-0 flex-col gap-4 border-r border-border bg-surface p-4", className)}
      {...props}
    >
      <button
        type="button"
        onClick={() => {
          createChat();
          onChatOpen?.();
        }}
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

      <nav aria-labelledby={headingId} className="flex min-h-0 flex-1 flex-col gap-2">
        <h2
          id={headingId}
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
              onOpen={onChatOpen}
              onDeleteError={setDeleteError}
            />
          ))}
        </ul>
        {hasLoadError ? (
          <p role="alert" className="px-3 text-sm text-rose-700 dark:text-rose-300">
            Couldn&apos;t load your saved chats.
          </p>
        ) : null}
      </nav>

      {deleteError ? (
        <div className="fixed right-4 top-20 z-50 w-[calc(100%-2rem)] max-w-sm">
          <Alert
            variant="destructive"
            className="border-destructive/40 py-3 pl-4 shadow-lg has-data-[slot=alert-action]:pr-12"
          >
            <AlertTitle className="break-words">
              Couldn&apos;t delete &ldquo;{deleteError.chatTitle}&rdquo;
            </AlertTitle>
            <AlertDescription>{deleteError.message}</AlertDescription>
            <AlertAction>
              <button
                type="button"
                onClick={() => setDeleteError(null)}
                aria-label="Dismiss error"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-destructive/10"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </AlertAction>
          </Alert>
        </div>
      ) : null}
    </aside>
  );
}

function ChatListItem({
  chat,
  isActive,
  isSwitchDisabled,
  onOpen,
  onDeleteError,
}: {
  chat: AssistantChat;
  isActive: boolean;
  isSwitchDisabled: boolean;
  onOpen?: () => void;
  onDeleteError: (error: DeleteError) => void;
}) {
  const selectChat = useAssistantStore((state) => state.selectChat);
  const renameChat = useAssistantStore((state) => state.renameChat);
  const title = chat.customTitle ?? buildChatTitle(chat.messages) ?? DEFAULT_CHAT_TITLE;

  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [hasRenameError, setHasRenameError] = useState(false);
  const newTitle = draftTitle.trim();
  // A new chat isn't on the server until its first message, so it can't be renamed or deleted yet.
  const isSaved = !chat.areMessagesLoaded || chat.messages.length > 0;
  // Removing the focused input can fire blur after Enter or Escape already finished editing.
  const isEditingRef = useRef(false);

  const startEditing = () => {
    if (!isSaved) {
      return;
    }
    isEditingRef.current = true;
    setHasRenameError(false);
    setDraftTitle(title);
    setIsEditing(true);
  };

  const finishEditing = (save: boolean) => {
    if (!isEditingRef.current) {
      return;
    }
    isEditingRef.current = false;
    setIsEditing(false);
    if (save && newTitle && newTitle !== title) {
      assistantService
        .renameChat(chat.id, newTitle)
        .then(() => renameChat(chat.id, newTitle))
        .catch((error) => {
          console.warn("[assistant] Could not rename the chat:", error);
          setHasRenameError(true);
        });
    }
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (newTitle) {
        finishEditing(true);
      }
    } else if (event.key === "Escape") {
      finishEditing(false);
    }
  };

  return (
    <li
      className={cn(
        "group flex flex-wrap items-center gap-1 rounded-xl pr-1 transition",
        isActive ? "bg-brand/10" : "hover:bg-brand/10"
      )}
    >
      {isEditing ? (
        <input
          type="text"
          aria-label="Chat name"
          aria-invalid={!newTitle}
          value={draftTitle}
          maxLength={MAX_CUSTOM_TITLE_LENGTH}
          autoFocus
          onFocus={(event) => event.target.select()}
          onChange={(event) => setDraftTitle(event.target.value)}
          onKeyDown={handleTitleKeyDown}
          onBlur={() => finishEditing(true)}
          className={cn(
            "m-1 min-w-0 flex-1 rounded-lg border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:ring-2",
            newTitle
              ? "border-brand focus:ring-brand/20"
              : "border-destructive focus:ring-destructive/20"
          )}
        />
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              selectChat(chat.id);
              onOpen?.();
            }}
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
          {isSaved ? (
            <div className="flex shrink-0">
              <button
                type="button"
                onClick={startEditing}
                aria-label={`Rename ${title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-copy-muted transition hover:bg-brand/10 hover:text-brand"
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
              <DeleteChatButton chatId={chat.id} chatTitle={title} onError={onDeleteError} />
            </div>
          ) : null}
        </>
      )}
      {hasRenameError ? (
        <p role="alert" className="w-full px-3 pb-2 text-xs text-destructive">
          Couldn&apos;t rename this chat.
        </p>
      ) : null}
    </li>
  );
}

function DeleteChatButton({
  chatId,
  chatTitle,
  onError,
}: {
  chatId: string;
  chatTitle: string;
  onError: (error: DeleteError) => void;
}) {
  const deleteChat = useAssistantStore((state) => state.deleteChat);

  const handleDelete = () => {
    assistantService
      .deleteChat(chatId)
      .then(() => deleteChat(chatId))
      .catch((error) => {
        console.warn("[assistant] Could not delete the chat:", error);
        onError({
          chatTitle,
          message:
            error instanceof ApiError ? error.message : "Check your connection and try again.",
        });
      });
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger
        aria-label={`Delete ${chatTitle}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-copy-muted transition hover:bg-destructive/10 hover:text-destructive"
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
            d="M3.5 5.5h13M8 5.5v-2h4v2M5 5.5l.75 11h8.5L15 5.5M8.5 8.5v5M11.5 8.5v5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{chatTitle}&rdquo; and all its messages will be permanently deleted. This
            can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete}>
            Delete chat
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
