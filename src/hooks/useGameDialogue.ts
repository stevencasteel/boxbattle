import { useState, useEffect, useCallback, useRef } from "react";
import { soundSynth } from "@/core/SoundSynth";
import { eventBroker } from "@/core/eventBroker";

export interface DialogueState {
  text: string;
  displayed: string;
  active: boolean;
  /** Characters are still being revealed (a short burst: the whole line lands within REVEAL_MAX_MS). */
  isTyping: boolean;
  /** The speaker's voice is still "playing" — drives portrait mouth / voice meter for roughly reading time. */
  isSpeaking: boolean;
}

type Speaker = "player" | "boss";

const EMPTY: DialogueState = { text: "", displayed: "", active: false, isTyping: false, isSpeaking: false };

/**
 * Reveal is time-based, not per-character: ~4ms a glyph, clamped so even the longest line lands in
 * 0.32s (a stalled main thread simply reveals the backlog on the next tick, never lags behind).
 */
const REVEAL_MS_PER_CHAR = 3.6;
const REVEAL_MIN_MS = 140;
const REVEAL_MAX_MS = 320;
const REVEAL_TICK_MS = 16;
/** Voice blips are throttled so a 300ms burst still sounds like syllables, not a buzz. */
const VOICE_TICK_MS: Record<Speaker, number> = { player: 42, boss: 52 };
/** Portrait "speech" runs for about reading time after the text has landed. */
const SPEAK_MS_PER_CHAR = 34;
const SPEAK_MIN_MS = 900;
const SPEAK_MAX_MS = 2800;
/** How long a finished line stays on the console before it hands back to the status readout. */
const HOLD_MS_PER_CHAR = 34;
const HOLD_MIN_MS = 2800;
const HOLD_MAX_MS = 5000;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type Timer = ReturnType<typeof setTimeout>;

interface SpeakerTimers {
  typing: ReturnType<typeof setInterval> | null;
  speak: Timer | null;
  hide: Timer | null;
}

const noTimers = (): SpeakerTimers => ({ typing: null, speak: null, hide: null });

/**
 * Fast-burst dialogue for both speakers. Each speaker owns one reveal interval, one speech timeout and
 * one hide timeout, all held in refs so a new line, a reset or an unmount always cancels the old ones
 * (a stale hide timer can never blank the next line).
 */
export function useGameDialogue() {
  const [playerDialogue, setPlayerDialogue] = useState<DialogueState>(EMPTY);
  const [bossDialogue, setBossDialogue] = useState<DialogueState>(EMPTY);

  const timersRef = useRef<Record<Speaker, SpeakerTimers>>({ player: noTimers(), boss: noTimers() });

  const clearTimers = useCallback((speaker: Speaker) => {
    const t = timersRef.current[speaker];
    if (t.typing !== null) clearInterval(t.typing);
    if (t.speak !== null) clearTimeout(t.speak);
    if (t.hide !== null) clearTimeout(t.hide);
    timersRef.current[speaker] = noTimers();
  }, []);

  const triggerDialogue = useCallback(
    (speaker: Speaker, text: string) => {
      clearTimers(speaker);
      // Turn-taking: when one side speaks, the other console hands back to its live status readout, so a
      // frame never shows a stale line from an earlier beat next to the current one.
      const other: Speaker = speaker === "player" ? "boss" : "player";
      clearTimers(other);
      (other === "player" ? setPlayerDialogue : setBossDialogue)((prev) =>
        prev.active ? { ...prev, active: false, isTyping: false, isSpeaking: false } : prev
      );
      const set = speaker === "player" ? setPlayerDialogue : setBossDialogue;
      const timers = timersRef.current[speaker];
      set({ text, displayed: "", active: true, isTyping: true, isSpeaking: true });

      const revealMs = clamp(text.length * REVEAL_MS_PER_CHAR, REVEAL_MIN_MS, REVEAL_MAX_MS);
      const speakMs = clamp(text.length * SPEAK_MS_PER_CHAR, SPEAK_MIN_MS, SPEAK_MAX_MS);
      const holdMs = clamp(text.length * HOLD_MS_PER_CHAR, HOLD_MIN_MS, HOLD_MAX_MS);
      const start = performance.now();
      let shownCount = 0;
      let lastVoice = -Infinity;

      timers.speak = setTimeout(() => {
        timers.speak = null;
        set((prev) => (prev.text === text ? { ...prev, isSpeaking: false } : prev));
      }, speakMs);

      const step = () => {
        const now = performance.now();
        const elapsed = now - start;
        const target = Math.min(text.length, Math.ceil((elapsed / revealMs) * text.length));
        if (target > shownCount) {
          shownCount = target;
          const shown = text.substring(0, shownCount);
          set((prev) => (prev.text === text ? { ...prev, displayed: shown } : prev));
          if (now - lastVoice >= VOICE_TICK_MS[speaker]) {
            lastVoice = now;
            soundSynth.playDialogueTick(speaker, text[shownCount - 1] ?? " ");
          }
        }
        if (shownCount < text.length) return;

        if (timers.typing !== null) clearInterval(timers.typing);
        timers.typing = null;
        set((prev) => (prev.text === text ? { ...prev, displayed: text, isTyping: false } : prev));
        timers.hide = setTimeout(() => {
          timers.hide = null;
          set((prev) => (prev.text === text ? { ...prev, active: false, isSpeaking: false } : prev));
        }, holdMs);
      };

      timers.typing = setInterval(step, REVEAL_TICK_MS);
    },
    [clearTimers]
  );

  const resetDialogues = useCallback(() => {
    clearTimers("player");
    clearTimers("boss");
    setPlayerDialogue(EMPTY);
    setBossDialogue(EMPTY);
  }, [clearTimers]);

  useEffect(() => {
    const unsubs = [
      eventBroker.subscribe("DIALOGUE_TRIGGERED", ({ speaker, text }) => triggerDialogue(speaker, text)),
      eventBroker.subscribe("CLEAR_DIALOGUES", () => resetDialogues()),
    ];
    return () => {
      unsubs.forEach((u) => u());
      clearTimers("player");
      clearTimers("boss");
    };
  }, [triggerDialogue, resetDialogues, clearTimers]);

  return {
    playerDialogue,
    bossDialogue,
    triggerDialogue,
    resetDialogues,
  };
}
