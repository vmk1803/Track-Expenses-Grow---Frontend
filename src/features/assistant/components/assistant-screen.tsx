"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  isToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
} from "ai";
import { AssistantMarkdown } from "@/features/assistant/components/assistant-markdown";
import { assistantChatTransport } from "@/features/assistant/services/assistant-service";
import { useAssistantStore } from "@/store/assistant";

function AssistantAvatar() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-semibold text-white shadow-[0_10px_24px_rgba(0,120,97,0.24)]">
      TG
    </div>
  );
}

function readMessageText(message: UIMessage) {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

export function AssistantScreen() {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, regenerate, addToolApprovalResponse, status, error } = useChat({
    messages: useAssistantStore.getState().messages,
    transport: assistantChatTransport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => {
    useAssistantStore.getState().updateMessages(messages);
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedText = inputText.trim();

    if (!trimmedText || isBusy) {
      return;
    }

    void sendMessage({ text: trimmedText });
    setInputText("");
  };

  return (
    <>
      <div className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-brand-strong">
          AI Assistant
        </p>
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">
          Ask about your money
        </h1>
        <p className="max-w-3xl text-base leading-7 text-copy-muted">
          Get quick answers about your spending and income plan.
        </p>
      </div>

      <section className="rounded-[30px] border border-border bg-surface p-4 shadow-[0_24px_70px_rgba(13,20,33,0.08)] sm:p-8">
        <div className="mx-auto flex h-[60vh] w-full max-w-3xl flex-col">
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto pb-6">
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
                className="h-14 w-full rounded-2xl border border-border bg-background pl-5 pr-14 text-base text-foreground outline-none transition placeholder:text-copy-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
              <button
                type="button"
                aria-label="Start voice input"
                className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-copy-muted transition hover:bg-brand/10 hover:text-brand"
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
              className="h-14 rounded-2xl bg-brand px-6 text-sm font-semibold text-white shadow-[0_16px_36px_rgba(0,120,97,0.24)] transition hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-60"
            >
              Send
            </button>
          </form>

          <p className="mt-3 text-center text-xs text-copy-muted">
            AI can make mistakes. This is not financial advice.
          </p>
        </div>
      </section>
    </>
  );
}
