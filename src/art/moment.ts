/**
 * How long ago something happened, for a picture that has to know. The game says what is so, and not when it became so, and
 * what happens in it can't depend on what is drawn: so whoever is drawing keeps an eye on it.
 */

/** Asked every frame whether it is so, and what time it is. The answer is seconds since it became so, or null while it isn't. */
export function watch(): (so: boolean, now: number) => number | null {
  let was: boolean | null = null;
  let at = -Infinity;
  return (so, now) => {
    // Already so when we first looked: then it was a long time ago.
    if (so && was === false) at = now;
    else if (!so || now < at) at = -Infinity;
    was = so;
    return so ? now - at : null;
  };
}
