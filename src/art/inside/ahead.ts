import { printNext } from "@/art/scenery/prints";
import type { Game } from "@/game/game";
import { FACES, roomPlan } from "@/game/inside/faces";
import { progress } from "@/game/inside/progress";
import { INSIDE } from "@/game/palette";

/** Where you could be next, so that it is printed before you get there. */
export function lookAhead(g: Game): void {
  if (!g.inside.on) {
    // The way in is on the title, and nobody should have to wait behind the shutters for the bottom of it.
    printNext(g.inside.door.here ? [INSIDE.bottom] : []);
    return;
  }
  const { plan } = g.inside.room ?? {};
  if (plan?.id !== "bottom") {
    // On, before back; and if there is only the one place left to go, it is the bottom.
    const on = Object.values(plan?.exits ?? {}).map((to) => roomPlan(to).theme);
    printNext([...new Set([...on.reverse(), INSIDE.bottom])].filter((th) => th !== plan?.theme).slice(0, 2));
    return;
  }
  const open = FACES.filter((f) => progress.opens(f.rooms[0].id) && !progress.has(f.id));
  // The nearest of them first.
  const far = (id: string) => {
    const e = g.inside.room!.exits.find((x) => x.to === id);
    return e ? Math.hypot((e.x0 + e.x1) / 2 - g.player.x, (e.y0 + e.y1) / 2 - g.player.y) : 1e9;
  };
  printNext(
    open
      .sort((a, b) => far(a.rooms[0].id) - far(b.rooms[0].id))
      .slice(0, 2)
      .map((f) => f.rooms[0].theme)
  );
}
