/** How many pixels the game is given to fill, by how well this machine is keeping up. For `loop`. */

interface PictureSize {
  /** Of the full size, 1 or less. */
  size: number;
  /** Told how long each frame took. True if the size has just changed. */
  frame(ms: number): boolean;
}

/**
 * Watches how long frames are taking. If the machine can't keep up it is given a smaller picture to fill,
 * and if that turns out not to help (some screens only go that fast) it gets the big one back.
 */
export function pictureSize(): PictureSize {
  const SIZES = [1, 0.8, 0.64, 0.5];
  let level = 0;
  // Nothing is judged while it is still settling in.
  let n = -90;
  let sum = 0;
  let was = 0;
  let done = false;
  return {
    size: 1,
    frame(ms) {
      // Longer than this is a hitch, or another tab.
      if (done || ms > 120) return false;
      if (++n <= 0) return false;
      sum += ms;
      if (n < 100) return false;
      const mean = sum / n;
      n = sum = 0;
      const helped = !was || mean < was * 0.95;
      was = 0;
      if (!helped) {
        level--;
        done = true;
      } else if (mean > 19.5 && level < SIZES.length - 1) {
        was = mean;
        level++;
      } else return false;
      n = -90;
      this.size = SIZES[level];
      return true;
    },
  };
}
