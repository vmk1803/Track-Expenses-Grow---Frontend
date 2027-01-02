"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export type SpeechStatus = "idle" | "listening" | "error";

type UseSpeechRecognitionOptions = {
  /** Called with each final, trimmed phrase (one per pause). Never called with empty text. */
  onResult: (phrase: string) => void;
  /** Called once listening has fully ended, after the last phrase was delivered. */
  onEnd?: () => void;
  /** Listening ends after this long with no speech. Defaults to 2 minutes. */
  silenceTimeoutMs?: number;
};

const DEFAULT_SILENCE_TIMEOUT_MS = 2 * 60 * 1000;

/** Shown while the status is "error". */
export const VOICE_ERROR_MESSAGE =
  "Couldn't listen. Allow the microphone and check your connection, or type instead.";

/** Errors that mean listening can't continue; anything else is restarted. */
const FATAL_ERRORS = new Set(["not-allowed", "service-not-allowed", "audio-capture", "network"]);

function getRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

// Support never changes while the page is open, so there's nothing to subscribe to.
const subscribe = () => () => {};
const getSupportSnapshot = () => Boolean(getRecognitionConstructor());
const getServerSupportSnapshot = () => false;

/**
 * Wraps the browser's SpeechRecognition (webkitSpeechRecognition in Chrome)
 * for dictation: keeps listening across pauses, hands back each finished
 * phrase, and stops on stop(), after `silenceTimeoutMs` of silence (2 minutes
 * by default), or on a fatal error.
 * Chrome ends sessions on its own after silence; those are restarted.
 */
export function useSpeechRecognition({
  onResult,
  onEnd,
  silenceTimeoutMs = DEFAULT_SILENCE_TIMEOUT_MS,
}: UseSpeechRecognitionOptions) {
  const isSupported = useSyncExternalStore(subscribe, getSupportSnapshot, getServerSupportSnapshot);
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const recognizerRef = useRef<SpeechRecognition | null>(null);
  const keepListeningRef = useRef(false);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onResultRef = useRef(onResult);
  const onEndRef = useRef(onEnd);

  // Always call the latest callbacks without restarting recognition.
  useEffect(() => {
    onResultRef.current = onResult;
    onEndRef.current = onEnd;
  }, [onResult, onEnd]);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  /** Ends listening for good; Chrome still delivers the last phrase afterwards. */
  const stop = useCallback(() => {
    keepListeningRef.current = false;
    clearSilenceTimer();
    recognizerRef.current?.stop();
  }, [clearSilenceTimer]);

  const resetSilenceTimer = useCallback(() => {
    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(stop, silenceTimeoutMs);
  }, [clearSilenceTimer, stop, silenceTimeoutMs]);

  // Release the microphone if the component goes away mid-recording.
  useEffect(() => {
    return () => {
      keepListeningRef.current = false;
      clearSilenceTimer();
      recognizerRef.current?.abort();
    };
  }, [clearSilenceTimer]);

  const start = useCallback(() => {
    const Recognition = getRecognitionConstructor();
    if (!Recognition || recognizerRef.current) {
      return;
    }

    const recognizer = new Recognition();
    recognizer.lang = "en-IN";
    // Interim results only reset the silence timer, so a long sentence isn't
    // cut off before Chrome finalises it; only final phrases are handed back.
    recognizer.interimResults = true;
    recognizer.continuous = true;
    recognizer.maxAlternatives = 1;

    const finish = (finalStatus: SpeechStatus) => {
      keepListeningRef.current = false;
      clearSilenceTimer();
      recognizerRef.current = null;
      setStatus(finalStatus);
      onEndRef.current?.();
    };

    recognizer.onspeechstart = resetSilenceTimer;
    recognizer.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        // Chrome still delivers the last phrase after stop(); don't re-arm then.
        if (keepListeningRef.current) {
          resetSilenceTimer();
        }
        const phrase = result.isFinal ? result[0]?.transcript.trim() : "";
        if (phrase) {
          onResultRef.current(phrase);
        }
      }
    };
    recognizer.onerror = (event) => {
      // "no-speech" and "aborted" are routine in continuous mode; onend restarts.
      if (FATAL_ERRORS.has(event.error) && recognizerRef.current === recognizer) {
        console.warn("[smart-add] Speech recognition error:", event.error);
        // Don't wait for onend: Android's web view doesn't fire it after a denied permission.
        finish("error");
      }
    };
    recognizer.onend = () => {
      if (recognizerRef.current !== recognizer) {
        return; // already finished by a fatal error
      }

      if (keepListeningRef.current) {
        try {
          recognizer.start(); // Chrome stopped by itself (silence or session limit): continue
          return;
        } catch (error) {
          console.warn("[smart-add] Could not restart speech recognition:", error);
        }
      }

      finish("idle");
    };

    recognizerRef.current = recognizer;
    keepListeningRef.current = true;
    setStatus("listening");
    resetSilenceTimer();
    recognizer.start();
  }, [clearSilenceTimer, resetSilenceTimer]);

  return { isSupported, status, start, stop };
}
