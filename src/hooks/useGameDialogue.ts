import { useState, useEffect, useCallback, useRef } from "react";
import { soundSynth } from "@/core/SoundSynth";
import { eventBroker } from "@/core/eventBroker";

export interface DialogueState {
  text: string;
  displayed: string;
  active: boolean;
  isTyping: boolean;
}

type Speaker = "player" | "boss";

const EMPTY: DialogueState = { text: "", displayed: "", active: false, isTyping: false };
const CHAR_MS: Record<Speaker, number> = { player: 45, boss: 55 };
/** How long a finished line stays on the console before it hands back to the status readout. */
const HOLD_MS = 3000;

type Timer = ReturnType<typeof setTimeout>;

/**
 * Typewriter dialogue for both speakers. Each speaker owns exactly one typing interval and one
 * hide timeout, both held in refs so a new line, a reset or an unmount always cancels the old ones
 * (a stale hide timer can never blank the next line).
 */
export function useGameDialogue() {
  const [playerDialogue, setPlayerDialogue] = useState<DialogueState>(EMPTY);
  const [bossDialogue, setBossDialogue] = useState<DialogueState>(EMPTY);

  const typingRef = useRef<Record<Speaker, ReturnType<typeof setInterval> | null>>({ player: null, boss: null });
  const hideRef = useRef<Record<Speaker, Timer | null>>({ player: null, boss: null });

  const clearTimers = useCallback((speaker: Speaker) => {
    const typing = typingRef.current[speaker];
    if (typing !== null) clearInterval(typing);
    typingRef.current[speaker] = null;
    const hide = hideRef.current[speaker];
    if (hide !== null) clearTimeout(hide);
    hideRef.current[speaker] = null;
  }, []);

  const triggerDialogue = useCallback(
    (speaker: Speaker, text: string) => {
      clearTimers(speaker);
      const set = speaker === "player" ? setPlayerDialogue : setBossDialogue;
      set({ text, displayed: "", active: true, isTyping: true });

      let idx = 0;
      typingRef.current[speaker] = setInterval(() => {
        if (idx < text.length) {
          const char = text[idx];
          idx++;
          const shown = text.substring(0, idx);
          set((prev) => (prev.text === text ? { ...prev, displayed: shown } : prev));
          soundSynth.playDialogueTick(speaker, char);
          return;
        }
        const typing = typingRef.current[speaker];
        if (typing !== null) clearInterval(typing);
        typingRef.current[speaker] = null;
        set((prev) => (prev.text === text ? { ...prev, isTyping: false } : prev));
        hideRef.current[speaker] = setTimeout(() => {
          hideRef.current[speaker] = null;
          set((prev) => (prev.text === text ? { ...prev, active: false } : prev));
        }, HOLD_MS);
      }, CHAR_MS[speaker]);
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
