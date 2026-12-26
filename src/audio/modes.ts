/** The scales, as semitones from home. Both halves of the score are written in these. */

// Each of these is the one before it with one note let down, and that is always the next one round the circle of fifths.
export const lydian = [0, 2, 4, 6, 7, 9, 11];
export const ionian = [0, 2, 4, 5, 7, 9, 11];
export const mixolydian = [0, 2, 4, 5, 7, 9, 10];
export const dorian = [0, 2, 3, 5, 7, 9, 10];
export const aeolian = [0, 2, 3, 5, 7, 8, 10];
export const phrygian = [0, 1, 3, 5, 7, 8, 10];
// Those with something borrowed.
export const mixolydianFlat6 = [0, 2, 4, 5, 7, 8, 10];
export const harmonicMinor = [0, 2, 3, 5, 7, 8, 11];
// And those with a hole in them, where the note that says "home, and happy" would be. Whoever reaches for it gets its neighbour.
export const hollow = [0, 2, 5, 5, 7, 9, 11];
export const hollowLydian = [0, 2, 2, 6, 7, 9, 11];
