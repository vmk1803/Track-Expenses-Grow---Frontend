"use client";

import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  type FileUIPart,
  isFileUIPart,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
} from "ai";
import { useScreenStore } from "@/components/providers/screen-provider";
import { Logo } from "@/components/ui/logo";
import { AssistantMarkdown } from "@/features/assistant/components/assistant-markdown";
import { ChatInputMobile } from "@/features/assistant/components/chat-input-mobile";
import { SavedChatLoader } from "@/features/assistant/components/saved-chat-loader";
import { assistantChatTransport } from "@/features/assistant/services/assistant-service";
import { readMessageText } from "@/lib/utils/chat-title";
import { toFileUIParts } from "@/features/assistant/utils/file-parts";
import {
  useSpeechRecognition,
  VOICE_ERROR_MESSAGE,
} from "@/features/expenses/smart-add/voice/use-speech-recognition";
import { useAssistantStore } from "@/store/assistant";
import { selectIsMobileScreen } from "@/store/screen";

function AssistantAvatar() {
  return <Logo className="size-9 rounded-xl shadow-[0_10px_24px_rgba(0,120,97,0.24)]" />;
}

const ACCEPTED_FILE_TYPES = "application/pdf,.pdf,image/*";

function isAcceptedFile(file: File) {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf") ||
    file.type.startsWith("image/")
  );
}

const VOICE_IDLE_TIMEOUT_MS = 3000;

/** Shows the active chat. The key remounts it on a switch, so input, files and useChat start fresh. */
export function AssistantScreen() {
  const activeChatId = useAssistantStore((state) => state.activeChatId);
  const areMessagesLoaded = useAssistantStore(
    (state) => state.chats.find((chat) => chat.id === state.activeChatId)?.areMessagesLoaded
  );

  // useChat takes its starting messages only on mount, so ChatScreen waits for them.
  return areMessagesLoaded ? (
    <ChatScreen key={activeChatId} chatId={activeChatId} />
  ) : (
    <SavedChatLoader key={activeChatId} chatId={activeChatId} />
  );
}

function ChatScreen({ chatId }: { chatId: string }) {
  const isMobile = useScreenStore(selectIsMobileScreen);
  const [inputText, setInputText] = useState("");
  const [pendingFiles, setPendingFiles] = useState<FileUIPart[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, regenerate, addToolApprovalResponse, status, error } = useChat({
    id: chatId,
    messages: useAssistantStore.getState().chats.find((chat) => chat.id === chatId)?.messages ?? [],
    transport: assistantChatTransport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  const isBusy = status === "submitted" || status === "streaming";

  const dictatedPhrasesRef = useRef<string[]>([]);
  const handleVoicePhrase = (phrase: string) => {
    dictatedPhrasesRef.current.push(phrase);
  };
  const handleVoiceEnd = () => {
    const dictatedText = dictatedPhrasesRef.current.join(" ").trim();
    dictatedPhrasesRef.current = [];
    if (!dictatedText) {
      return;
    }
    setInputText((current) => (current.trim() ? `${current.trim()} ${dictatedText}` : dictatedText));
  };
  const voice = useSpeechRecognition({
    onResult: handleVoicePhrase,
    onEnd: handleVoiceEnd,
    silenceTimeoutMs: VOICE_IDLE_TIMEOUT_MS,
  });
  const isListening = voice.status === "listening";

  const handleVoiceClick = () => {
    if (isListening) {
      voice.stop();
      return;
    }
    dictatedPhrasesRef.current = [];
    voice.start();
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);

    event.target.value = "";

    const files = selectedFiles.filter(isAcceptedFile);
    const rejectedFiles = selectedFiles.filter((file) => !isAcceptedFile(file));
    if (rejectedFiles.length > 0) {
      console.warn("[assistant] Ignored files that aren't PDFs or images:", rejectedFiles);
    }
    if (files.length === 0) {
      return;
    }

    let fileParts: FileUIPart[];
    try {
      fileParts = await toFileUIParts(files);
    } catch (readError) {
      console.warn("[assistant] Could not read the selected files:", readError);
      return;
    }

    // Functional update: a second pick may finish reading before this one does.
    setPendingFiles((current) => [...current, ...fileParts]);
  };

  const openFilePicker = () => fileInputRef.current?.click();
  const removePendingFile = (index: number) => {
    setPendingFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  };

  useEffect(() => {
    useAssistantStore.getState().updateChatMessages(chatId, messages);
  }, [chatId, messages]);

  useEffect(() => {
    const { setReplying } = useAssistantStore.getState();
    setReplying(isBusy);
    return () => setReplying(false);
  }, [isBusy]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedText = inputText.trim();

    if (!trimmedText || isBusy) {
      return;
    }

    void sendMessage(
      pendingFiles.length > 0 ? { text: trimmedText, files: pendingFiles } : { text: trimmedText }
    );
    setInputText("");
    setPendingFiles([]);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6">
          <div className="flex items-start gap-3">
            <AssistantAvatar />
            <div className="rounded-2xl rounded-tl-md border border-border bg-background px-4 py-3 text-sm leading-6 text-foreground">
              Hi there, what would you like to know?
            </div>
          </div>

          {messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-brand px-4 py-3 text-sm leading-6 text-white">
                  {readMessageText(message)}
                  {message.parts.filter(isFileUIPart).map((part, index) => (
                    <p key={index} className="text-xs text-white/80">
                      📎 {part.filename ?? "Attachment"}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div key={message.id} className="flex items-start gap-3">
                <AssistantAvatar />
                <div className="flex max-w-[80%] flex-col gap-3">
                  {readMessageText(message) ? (
                    <div className="rounded-2xl rounded-tl-md border border-border bg-background px-4 py-3 text-sm leading-6 text-foreground">
                      <AssistantMarkdown text={readMessageText(message)} />
                    </div>
                  ) : null}

                  {message.parts.map((part) =>
                    isToolUIPart(part) && part.state === "approval-requested" ? (
                      <div
                        key={part.approval.id}
                        className="rounded-[22px] border border-rose-200 bg-background px-4 py-3 text-sm text-foreground dark:border-rose-500/30"
                      >
                        <p>Delete this expense? This can&apos;t be undone.</p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => addToolApprovalResponse({ id: part.approval.id, approved: true })}
                            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => addToolApprovalResponse({ id: part.approval.id, approved: false })}
                            className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition hover:border-brand/40 hover:text-brand"
                          >
                            Keep it
                          </button>
                        </div>
                      </div>
                    ) : null
                  )}
                </div>
              </div>
            )
          )}

          {status === "submitted" ? (
            <div className="flex items-center gap-3">
              <AssistantAvatar />
              <p role="status" className="text-sm text-brand-strong">
                Thinking…
              </p>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              The assistant couldn&apos;t reply.{" "}
              <button
                type="button"
                onClick={() => void regenerate()}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          ) : null}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_FILE_TYPES}
          onChange={(event) => void handleFilesSelected(event)}
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
        />
        {isMobile ? (
          <ChatInputMobile
            text={inputText}
            onTextChange={setInputText}
            files={pendingFiles}
            onAddFiles={openFilePicker}
            onRemoveFile={removePendingFile}
            isBusy={isBusy}
            isVoiceSupported={voice.isSupported}
            isListening={isListening}
            onVoiceClick={handleVoiceClick}
            onSubmit={handleSubmit}
          />
        ) : (
          <>
            {pendingFiles.length > 0 ? (
              <ul className="mb-2 flex flex-wrap gap-2" aria-label="Attached files">
                {pendingFiles.map((file, index) => (
                  <li
                    key={`${file.filename}-${index}`}
                    className="flex items-center gap-1 rounded-lg border border-border bg-background py-1 pl-3 pr-1 text-xs text-foreground"
                  >
                    <span className="max-w-48 truncate">{file.filename ?? "Attachment"}</span>
                    <button
                      type="button"
                      onClick={() => removePendingFile(index)}
                      aria-label={`Remove ${file.filename ?? "attachment"}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-copy-muted transition hover:bg-brand/10 hover:text-brand"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <form onSubmit={handleSubmit} className="flex items-center gap-3">
              <div className="relative flex-1">
                <label htmlFor="assistant-input" className="sr-only">
                  Ask the assistant
                </label>
                <input
                  id="assistant-input"
                  type="text"
                  value={inputText}
                  onChange={(event) => setInputText(event.target.value)}
                  placeholder="Ask anything about your money…"
                  autoComplete="off"
                  className="h-14 w-full rounded-2xl border border-border bg-background pl-5 pr-24 text-base text-foreground outline-none transition placeholder:text-copy-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <button
                  type="button"
                  onClick={openFilePicker}
                  aria-label="Upload documents"
                  className="absolute right-12 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-copy-muted transition hover:bg-brand/10 hover:text-brand"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      d="M10 13V3.75M6.25 7.5 10 3.75l3.75 3.75M3.75 12.5v1.75a2 2 0 0 0 2 2h8.5a2 2 0 0 0 2-2V12.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleVoiceClick}
                  disabled={!voice.isSupported}
                  aria-pressed={isListening}
                  aria-label={isListening ? "Stop voice input" : "Start voice input"}
                  title={voice.isSupported ? undefined : "Voice input isn't supported in this browser"}
                  className={`absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    isListening
                      ? "animate-pulse bg-brand/15 text-brand"
                      : "text-copy-muted hover:bg-brand/10 hover:text-brand"
                  }`}
                >
                  <svg
                    viewBox="0 0 20 20"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <rect x="7.25" y="2.75" width="5.5" height="9.5" rx="2.75" />
                    <path d="M4.75 9.5a5.25 5.25 0 0 0 10.5 0M10 14.75v2.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <button
                type="submit"
                disabled={isBusy || !inputText.trim()}
                aria-busy={isBusy}
                aria-label={isBusy ? "Waiting for the reply" : undefined}
                className="inline-flex h-14 min-w-24 items-center justify-center rounded-2xl bg-brand px-6 text-sm font-semibold text-white shadow-[0_16px_36px_rgba(0,120,97,0.24)] transition hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-60 aria-busy:disabled:opacity-100"
              >
                {isBusy ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5 animate-spin" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
                    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                ) : (
                  "Send"
                )}
              </button>
            </form>
          </>
        )}

        <div role="status">
          {voice.status === "error" ? (
            <p className="mt-3 text-center text-sm text-rose-600 dark:text-rose-300">
              {VOICE_ERROR_MESSAGE}
            </p>
          ) : null}
        </div>

        <p className="mt-3 text-center text-xs text-copy-muted">
          AI can make mistakes. This is not financial advice.
        </p>
      </div>
    </div>
  );
}
