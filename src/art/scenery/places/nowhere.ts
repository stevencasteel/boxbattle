/** And the same again with nothing left in it: only him, and him, and him, all the way in. */

import { silhouette } from "@/art/king/silhouette";
import { box, cut } from "@/art/paper/edges";
import { card, inside, gougeMarks } from "@/art/scenery/cutouts/card";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { falling } from "@/art/scenery/hanging/flying";
import { type Place, MIDDLE, blank, type Paint } from "@/art/scenery/place";
import { css, mix } from "@/game/palette";

/** How far round he is turned, so that as little as can be of the edge of him is level. */
const TURNED = 0.13;

/** How big he is in each of them, from the way out to where you are, and how much of the dark there is by then. */
const HOLES = [
  [112, 0.06],
  [182, 0.24],
  [270, 0.42],
  [380, 0.6],
  [520, 0.77],
  [700, 0.92],
] as const;

/**
 * Sheets with a hole in them the shape of him: `from` to `to` of those above, the farthest first. Each is the next step from the
 * light to the dark, with the edge of the card showing where the knife went, and he is always the same way up.
 *
 * There is next to nothing to stand on in here, so none of it may look as though you could: the thickness only shows at the
 * sides, and not along anything that is level, and the nearer it is to you the less light there is on it.
 */
const holed =
  (from: number, to: number): Paint =>
  (q, c, r) => {
    const { x, y } = MIDDLE;
    const light = mix(c.th.haze, c.sun, 0.8);
    if (!from) {
      q.fillStyle = css(mix(light, c.sun, 0.7));
      q.fillRect(-60, -60, 1120, 1160);
    }
    for (let i = from; i <= to; i++) {
      const [R, dark] = HOLES[i];
      const body = mix(light, mix(c.th.wall, c.th.field, 0.7), dark);
      const trace = (d: number) => () => {
        cut(q, box(-60, -60, 1120, 1160), 0, 1);
        const m = q.getTransform();
        q.translate(x, y);
        q.scale(1 + d / R, 1);
        silhouette(q, 0, 0, R, 5, TURNED, undefined, 0.7 + R * 0.0014);
        q.setTransform(m);
      };
      // The thickness of it first, which has the light on it, and more of it on the one side than the other.
      const face = trace(7 + i * 2.4);
      card(q, trace(0), mix(body, c.sun, i < 3 ? 0.5 : 0.2), 22, 0.1);
      card(q, face, body, 0, 0.5);
      inside(q, face, () =>
        gougeMarks(q, r, [0, 0, 1000, 1030], 50, mix(body, light, 0.3), 0.3, (px, py) => Math.atan2(py - y, px - x), 50, 2.4)
      );
    }
  };

export const nowhere: Place = {
  dial: { corners: 11, on: "mid", broken: true },
  facing: "tin",
  air: 1.6,
  wrap: null,
  // Whatever there is at the far end.
  light: { at: [MIDDLE.x, MIDDLE.y], shafts: [], strength: 0 },
  mist: { deep: 0, far: 0, mid: 0 },
  rock: { deep: 0.03, far: -0.026, mid: 0.018 },
  deep: holed(0, 1),
  far: holed(2, 3),
  mid: holed(4, 4),
  near: holed(5, 5),
  front: blank,
  close(q, c) {
    darkCorner(q, c, 0, 0, 170, 190);
    darkCorner(q, c, 1000, 0, -170, 190);
  },
  hanging: () => [falling("far", 8, 4, [4], 16, 3)],
};
