import { useEffect } from "react";
import { eventBroker } from "@/core/eventBroker";
import { useGameplayStore } from "@/store/useGameStore";
import { HazardSystem } from "@/core/systems/HazardSystem";

/**
 * App-level engine bridges that feed gameplay stores. Dialogue is subscribed by the dialogue
 * console itself (useGameDialogue) so typewriter ticks never re-render the whole cabinet.
 */
export function useEngineSubscriptions() {
  useEffect(() => {
    const unsubs = [
      eventBroker.subscribe("PLAYER_LANDED", () => {
        useGameplayStore.getState().resetCombo();
      }),
      // Only hits the player causes extend the chain; spike-pit damage does not.
      eventBroker.subscribe("BOSS_HURT", () => {
        if (!HazardSystem.resolvingContact) useGameplayStore.getState().incrementCombo();
      }),
      eventBroker.subscribe("MINION_HURT", () => {
        if (!HazardSystem.resolvingContact) useGameplayStore.getState().incrementCombo();
      }),
    ];

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, []);
}
