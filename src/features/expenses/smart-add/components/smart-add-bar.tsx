"use client";

import { type FormEvent, useState } from "react";
import { ArrowUp, LoaderCircle, Mic, Square } from "lucide-react";
import type { SmartAddSubmission } from "@/features/expenses/smart-add/types";
import { useSpeechRecognition } from "@/features/expenses/smart-add/voice/use-speech-recognition";
import { cn } from "@/lib/utils/cn";

const ACTION_BUTTON_CLASS =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-strong disabled:cursor-not-allowed";

type SmartAddBarProps = {
  disabled: boolean;
  disabledReason?: string;
  /** True while the AI parse request is pending: Enter is ignored and the text is read-only. */
  busy: boolean;
  onSubmit: (submission: SmartAddSubmission) => void;
};

export function SmartAddBar({ disabled, disabledReason, busy, onSubmit }: SmartAddBarProps) {
  const [text, setText] = useState("");
  // True once any of the current text came from the mic; decides the submitted source.
  const [usedVoice, setUsedVoice] = useState(false);
  const { isSupported, status, start, stop } = useSpeechRecognition({
    // Each phrase (one per pause) is appended; the user submits with Enter.
    onResult: (phrase) => {
      setText((current) => (current.trim() ? `${current.trim()} ${phrase}` : phrase));
      setUsedVoice(true);
    },
  });
  const listening = status === "listening";

  const handleChange = (value: string) => {
    setText(value);
    if (!value.trim()) {
      setUsedVoice(false); // cleared by hand: start over as typed
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = text.trim();

    if (!trimmed || disabled || busy || listening) {
      return;
    }

    onSubmit({ text: trimmed, source: usedVoice ? "voice" : "text" });
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2 className="text-2xl font-semibold tracking-tight text-foreground">
        {isSupported ? "Spent something? Just say it." : "Spent something? Just type it."}
      </h2>

      <div
        className={cn(
          "mt-4 flex h-15 items-center gap-2 rounded-full border bg-background pl-5 pr-1.5 shadow-[0_8px_32px_rgba(0,120,97,0.28)] transition",
          "border-brand/50 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15",
          "dark:border-emerald-400/45 dark:focus-within:border-emerald-400 dark:focus-within:ring-emerald-400/15"
        )}
      >
        <label htmlFor="smart-add-input" className="sr-only">
          Describe an expense
        </label>
        <input
          id="smart-add-input"
          type="text"
          // Spoken phrases appear here after each pause (no word-by-word transcript).
          value={text}
          onChange={(event) => handleChange(event.target.value)}
          disabled={disabled}
          readOnly={busy || listening}
          title={disabled ? disabledReason : undefined}
          placeholder={listening ? "Listening…" : "250 for coffee yesterday"}
          autoComplete="off"
          enterKeyHint="go"
          className="h-full min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-copy-muted disabled:cursor-not-allowed"
        />

        {/* The keys keep React from turning one button into another mid-click, which could submit. */}
        {listening ? (
          <button
            key="stop"
            type="button"
            onClick={stop}
            aria-label="Stop listening"
            title="Stop listening"
            className={cn(ACTION_BUTTON_CLASS, "animate-pulse")}
          >
            <Square className="size-4 fill-current" aria-hidden="true" />
          </button>
        ) : text.trim() || !isSupported ? (
          <button
            key="submit"
            type="submit"
            disabled={disabled || busy || !text.trim()}
            aria-label="Add expense"
            title="Add expense"
            className={ACTION_BUTTON_CLASS}
          >
            {busy ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowUp className="size-5" aria-hidden="true" />
            )}
          </button>
        ) : (
          <button
            key="speak"
            type="button"
            onClick={start}
            disabled={disabled}
            aria-label="Start voice input"
            title="Start voice input"
            className={ACTION_BUTTON_CLASS}
          >
            <Mic className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Always rendered so screen readers announce the change. */}
      <div role="status" aria-live="polite">
        {busy || listening ? (
          <p className="mt-3 pl-5 text-sm text-brand-strong dark:text-emerald-400">
            {busy ? "Enhancing with AI…" : "Listening… pause anytime, tap stop when done."}
          </p>
        ) : null}
      </div>
    </form>
  );
}
