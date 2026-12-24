/** How many pixels the game is given to fill, by how well this machine is keeping up. For `loop`. */

interface PictureSize {
  /** Of the full size, 1 or less. */
  size: number;
  /** Told how long each frame took. True if the size has just changed. */
  frame(ms: number): boolean;
}

/** So many frames, or milliseconds of them, whichever comes first: a machine that is slow enough to need help shouldn't have to wait for it. */
const SETTLE = { frames: 90, ms: 1500 };
const JUDGE = { frames: 100, ms: 2500 };

/**
 * Watches how long frames are taking. If the machine can't keep up it is given a smaller picture to fill,
 * and if that turns out not to help (some screens only go that fast) it gets the big one back.
 */
export function pictureSize(): PictureSize {
  const SIZES = [1, 0.8, 0.64, 0.5];
  let level = 0;
  /** The one it had before this, to go back to. */
  let before = 0;
  // Nothing is judged while it is still settling in.
  let settling = true;
  let n = 0;
  let sum = 0;
  let was = 0;
  let last = 0;
  let done = false;
  const enough = (of: typeof JUDGE) => n >= of.frames || sum >= of.ms;
  return {
    size: 1,
    frame(ms) {
      // One this long by itself is a hitch, or another tab. One after another, it is the machine.
      const alone = ms > 120 && last <= 120;
      last = ms;
      if (done || alone || ms > 1000) return false;
      n++;
      sum += ms;
      if (!enough(settling ? SETTLE : JUDGE)) return false;
      const mean = sum / n;
      n = sum = 0;
      if (settling) return (settling = false);
      const helped = !was || mean < was * 0.95;
      was = 0;
      if (!helped) {
        level = before;
        done = true;
      } else if (mean > 19.5 && level < SIZES.length - 1) {
        was = mean;
        before = level;
        // Everything is printed again at the new size, so a long way is better gone in one.
        level = Math.min(SIZES.length - 1, level + (mean > 50 ? 2 : 1));
      } else return false;
      settling = true;
      this.size = SIZES[level];
      return true;
    },
  };
}
