/**
 * BOX BATTLE, cut from squares. Three letters at twice the size of six fill exactly the same width, so
 * the name locks into one block. Every letter is a full square with as little taken away as will read.
 */
type Pt = readonly [number, number];
type Cut = readonly Pt[];

const rect = (x: number, y: number, w: number, h: number): Cut => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

export const CUTS: Record<string, readonly Cut[]> = {
  B: [
    rect(0.36, 0.22, 0.28, 0.15),
    rect(0.36, 0.63, 0.28, 0.15),
    [
      [1, 0.41],
      [0.88, 0.5],
      [1, 0.59],
    ],
  ],
  O: [rect(0.33, 0.33, 0.34, 0.34)],
  X: [
    [
      [0.34, 0],
      [0.66, 0],
      [0.5, 0.27],
    ],
    [
      [0.34, 1],
      [0.66, 1],
      [0.5, 0.73],
    ],
    [
      [0, 0.34],
      [0, 0.66],
      [0.27, 0.5],
    ],
    [
      [1, 0.34],
      [1, 0.66],
      [0.73, 0.5],
    ],
  ],
  A: [rect(0.36, 0.26, 0.28, 0.2), rect(0.36, 0.7, 0.28, 0.3)],
  T: [rect(0, 0.36, 0.33, 0.64), rect(0.67, 0.36, 0.33, 0.64)],
  L: [rect(0.38, 0, 0.62, 0.64)],
  E: [rect(0.4, 0.22, 0.6, 0.16), rect(0.4, 0.62, 0.6, 0.16)],
};

const GAP = 10;
const SMALL = 82;
const BIG = SMALL * 2 + GAP;
const WIDTH = SMALL * 6 + GAP * 5;
const X0 = 500 - WIDTH / 2;
const Y0 = 372;

export const WORDMARK = {
  letters: [
    ...[..."BOX"].map((c, i) => ({ c, x: X0 + i * (BIG + GAP), y: Y0, s: BIG })),
    ...[..."BATTLE"].map((c, i) => ({ c, x: X0 + i * (SMALL + GAP), y: Y0 + BIG + GAP, s: SMALL })),
  ],
  /** He sleeps inside the O. */
  eyeY: Y0 + BIG / 2,
} as const;

/** Traces a letter as a square with its cuts removed (fill with "evenodd"). */
export function traceLetter(ctx: CanvasRenderingContext2D, c: string, x: number, y: number, s: number): void {
  ctx.rect(x, y, s, s);
  for (const cut of CUTS[c] ?? []) {
    cut.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(x + px * s, y + py * s) : ctx.lineTo(x + px * s, y + py * s)));
    ctx.closePath();
  }
}
