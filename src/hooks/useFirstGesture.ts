import { useEffect } from "react";
import { soundSynth } from "@/core/SoundSynth";

export function useFirstGesture(reloadSaveSlots: () => void) {
  useEffect(() => {
    const triggerOnFirstGesture = () => {
      soundSynth.startMusic();
      window.removeEventListener("click", triggerOnFirstGesture);
      window.removeEventListener("touchend", triggerOnFirstGesture);
      window.removeEventListener("keydown", triggerOnFirstGesture);
    };

    window.addEventListener("click", triggerOnFirstGesture);
    window.addEventListener("touchend", triggerOnFirstGesture);
    window.addEventListener("keydown", triggerOnFirstGesture);

    reloadSaveSlots();

    return () => {
      window.removeEventListener("click", triggerOnFirstGesture);
      window.removeEventListener("touchend", triggerOnFirstGesture);
      window.removeEventListener("keydown", triggerOnFirstGesture);
      soundSynth.stopMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
