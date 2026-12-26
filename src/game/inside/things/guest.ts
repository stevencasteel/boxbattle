import { FIGURE } from "../bosses/boss";
import type { PunchPose } from "../bosses/poses";

/** PUNCH, about the place, on business of his own. He is drawn from his pose here as he is anywhere else. */
export const guest = (): PunchPose => ({ ...FIGURE, jaw: 0, foot: 0, drill: 0, buck: 0, fed: 0.3 });

/** Getting back into shape, and shutting his mouth, which he does more quickly than he opens it. */
export function settle(p: PunchPose, dt: number, jaw = 0, foot = 0, lean = 0): void {
  const k = 1 - Math.exp(-12 * dt);
  p.jaw += (jaw - p.jaw) * (jaw < 0.1 ? 1 - Math.exp(-34 * dt) : k);
  p.foot += (foot - p.foot) * k;
  p.tilt += (lean * p.face - p.tilt) * k;
  p.sx += (1 - p.sx) * k;
  p.sy += (1 - p.sy) * k;
}
