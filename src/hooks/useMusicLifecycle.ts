import { useEffect } from "react";
import { soundSynth } from "@/core/SoundSynth";

export function useMusicLifecycle(isPlayingScreen: boolean) {
  useEffect(() => {
    if (isPlayingScreen) {
      // The C-minor score now plays under the fight and escalates with each boss phase.
      soundSynth.startCombatMusic();
    } else {
      soundSynth.setCabinetMuffle(true);
      soundSynth.startMenuMusic();
    }
  }, [isPlayingScreen]);
}
