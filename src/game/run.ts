import { persist, save } from "./save";

/** What the last page says about it. */
export interface Result {
  time: number;
  deaths: number;
  notes: number;
  /** Null if there has never been one to keep. */
  best: number | null;
  record: boolean;
  first: boolean;
  /** Of the inside of the box, and not of the way round. */
  inside?: boolean;
}

/** Once round, from waking him to the last word: what is counted on the way. */
export class Run {
  /** Seconds of it, not counting anybody talking. */
  time = 0;
  falls = 0;
  /** Every note struck. */
  notes = 0;
  /** How many of his court have been knocked back into shape. */
  saved = 0;
  /** Unbreakable has made a difference: an edge that would have gone, or a bell that would have fallen quiet. */
  spared = false;

  /** That was all of it. Write it down. */
  finish(): Result {
    const { time, falls, notes } = this;
    const record = !this.spared && (save.bestTime === null || time < save.bestTime);
    const first = save.wins === 0;
    save.wins++;
    if (record) save.bestTime = time;
    save.kept = null;
    persist();
    return { time, deaths: falls, notes, best: save.bestTime, record, first };
  }
}
