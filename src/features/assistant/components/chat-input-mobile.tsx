"use client";

import type { FormEvent, KeyboardEvent } from "react";
import type { FileUIPart } from "ai";
import { ArrowUp, FileText, LoaderCircle, Mic, Plus, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ROUND_BUTTON_CLASS =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition disabled:cursor-not-allowed";
const MAIN_BUTTON_CLASS = cn(ROUND_BUTTON_CLASS, "bg-brand text-white hover:bg-brand-strong");
const QUIET_BUTTON_CLASS = cn(
  ROUND_BUTTON_CLASS,
  "text-copy-muted hover:bg-brand/10 hover:text-brand dark:hover:text-emerald-300"
);

type ChatInputMobileProps = {
  text: string;
  onTextChange: (text: string) => void;
  files: FileUIPart[];
  onAddFiles: () => void;
  onRemoveFile: (index: number) => void;
  /** True while waiting for a reply. */
  isBusy: boolean;
  isVoiceSupported: boolean;
  isListening: boolean;
  /** Starts listening, or stops it. */
  onVoiceClick: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

/** The chat input on small screens: a box that grows with the text, with the buttons below it. */
export function ChatInputMobile({
  text,
  onTextChange,
  files,
  onAddFiles,
  onRemoveFile,
  isBusy,
  isVoiceSupported,
  isListening,
  onVoiceClick,
  onSubmit,
}: ChatInputMobileProps) {
  const hasText = text.trim() !== "";

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // While composing, Enter picks the keyboard's suggestion.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }

    event.preventDefault();
    if (!isListening) {
      event.currentTarget.form?.requestSubmit();
    }
  };

  // The keys keep React from turning one button into another mid-tap, which could submit.
  const renderMainButton = () => {
    if (isListening) {
      return (
        <button
          key="stop"
          type="button"
          onClick={onVoiceClick}
          aria-label="Stop voice input"
          className={MAIN_BUTTON_CLASS}
        >
          <Square className="size-4 fill-current motion-safe:animate-pulse" aria-hidden="true" />
        </button>
      );
    }
    if (isBusy) {
      return (
        <button
          key="busy"
          type="submit"
          disabled
          aria-label="Waiting for the reply"
          className={MAIN_BUTTON_CLASS}
        >
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        </button>
      );
    }
    if (hasText || !isVoiceSupported) {
      return (
        <button
          key="send"
          type="submit"
          disabled={!hasText}
          aria-label="Send"
          className={cn(MAIN_BUTTON_CLASS, "disabled:opacity-60")}
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </button>
      );
    }
    return (
      <button
        key="speak"
        type="button"
        onClick={onVoiceClick}
        aria-label="Start voice input"
        className={MAIN_BUTTON_CLASS}
      >
        <Mic className="size-5" aria-hidden="true" />
      </button>
    );
  };

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[28px] border border-brand/40 bg-popover p-2 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15 dark:border-emerald-400/30 dark:focus-within:border-emerald-400 dark:focus-within:ring-emerald-400/15"
    >
      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-2 px-2 pt-2" aria-label="Attached files">
          {files.map((file, index) => (
            <li
              key={`${file.filename}-${index}`}
              className="flex max-w-full items-center gap-2 rounded-xl bg-brand/10 pl-3 text-xs font-medium text-foreground dark:bg-emerald-400/15"
            >
              <FileText className="size-4 shrink-0" aria-hidden="true" />
              <span className="max-w-40 truncate">{file.filename ?? "Attachment"}</span>
              <button
                type="button"
                onClick={() => onRemoveFile(index)}
                aria-label={`Remove ${file.filename ?? "attachment"}`}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-copy-muted transition hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <label htmlFor="assistant-input" className="sr-only">
        Ask the assistant
      </label>
      <textarea
        id="assistant-input"
        rows={1}
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        onKeyDown={handleKeyDown}
        readOnly={isListening}
        placeholder={isListening ? "Listening…" : "Ask about your money"}
        autoComplete="off"
        enterKeyHint="send"
        className="mt-2 block field-sizing-content max-h-30 w-full resize-none bg-transparent px-3 text-base leading-6 text-foreground outline-none placeholder:text-copy-muted"
      />

      <div className="mt-1 flex items-center gap-1">
        <button
          type="button"
          onClick={onAddFiles}
          aria-label="Upload documents"
          className={QUIET_BUTTON_CLASS}
        >
          <Plus className="size-5.5" aria-hidden="true" />
        </button>
        <span className="flex-1" />
        {hasText && isVoiceSupported && !isListening && !isBusy ? (
          <button
            type="button"
            onClick={onVoiceClick}
            aria-label="Start voice input"
            className={QUIET_BUTTON_CLASS}
          >
            <Mic className="size-5" aria-hidden="true" />
          </button>
        ) : null}
        {renderMainButton()}
      </div>
    </form>
  );
}
