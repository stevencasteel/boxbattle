import{n as e,t}from"./index-NP4COegA.js";var n=e(),r={"index.html":`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#e9dfc9" />
    <meta name="description" content="Ring the bells, and each is the next note. Touch the floor, and the music stops." />
    <meta property="og:title" content="Box Battle" />
    <meta property="og:description" content="Ring the bells, and each is the next note. Touch the floor, and the music stops." />
    <meta property="og:image" content="https://stevencasteel.github.io/boxbattle/cover.png" />
    <title>Box Battle</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"><\/script>
  </body>
</html>
`,"package.json":`{
  "name": "box-battle",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "predev": "node scripts/generate_manifest.js && node scripts/create_source_context.js",
    "dev": "vite",
    "prebuild": "node scripts/generate_manifest.js && node scripts/create_source_context.js",
    "build": "npm run check && vite build",
    "lint": "eslint .",
    "preview": "vite preview",
    "format": "prettier --write \\"src/**/*.{ts,tsx,css}\\" \\"*.{js,ts,html,json,md}\\"",
    "check": "tsc -b && eslint .",
    "qa:roads": "node scripts/qa/roads.mjs",
    "qa:hands": "node scripts/qa/hands.mjs",
    "qa:fights": "node scripts/qa/fights.mjs",
    "qa:play": "node scripts/qa/play.mjs",
    "qa:capture": "node scripts/qa/capture.mjs"
  },
  "dependencies": {
    "@fontsource-variable/jost": "^5.3.1",
    "react": "^19.2.6",
    "react-dom": "^19.2.6"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@types/node": "^24.12.4",
    "@types/react": "^19.2.14",
    "@types/react-dom": "^19.2.3",
    "@vitejs/plugin-react": "^6.0.1",
    "eslint": "^10.3.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.2",
    "globals": "^17.6.0",
    "prettier": "^3.2.5",
    "typescript": "~6.0.2",
    "typescript-eslint": "^8.59.2",
    "vite": "^8.0.12"
  }
}
`,"tsconfig.json":`{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }]
}
`,"tsconfig.app.json":`{
  "compilerOptions": {
    "composite": true,
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "module": "ESNext",
    "skipLibCheck": true,

    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,

    "noUncheckedSideEffectImports": false,

    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
`,"tsconfig.node.json":`{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "module": "esnext",
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
`,"vite.config.ts":`import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  server: { port: 6502, strictPort: true },
  // The source viewer carries the whole codebase, and only loads when opened.
  build: { chunkSizeWarningLimit: 900 },
});
`,"eslint.config.js":`import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "react-refresh/only-export-components": "off",
    },
  },
]);
`,"README.md":`# Box Battle

![Box Battle](public/cover.png)

**Ring the bells, and each is the next note. Touch the floor, and the music stops.**

You are a square. He has more sides than you, and keeps growing them. Ring every bell in the room and his shield comes apart; hit him while it is down, before it grows back. Beat him and the whole place changes: up through the roof after him, along, and then the other way. Six fights and four roads, once round a square.

Play it on [GitHub Pages](https://stevencasteel.github.io/boxbattle/) or [itch.io](https://stevencasteel.itch.io/boxbattle).

## How to play

|        | Keyboard                | Gamepad      |
| ------ | ----------------------- | ------------ |
| Move   | Arrows or WASD          | Stick or pad |
| Jump   | X, Space or \`.\` (twice) | A            |
| Strike | C, J or \`,\`             | X            |
| Dash   | Z, Shift or \`/\`         | B            |
| Pause  | Esc                     | Start        |

Touch controls appear on phones. Every key can be changed in Options.

- **Every strike gives back your jump and your dash.** Hit something and you can keep going up.
- **Strike downward to bounce**: off the king, his court, his shots, the bells, even the spikes.
- **Bells break his shield.** Each one is the next note up, lights a shape in the scene behind you, and takes a plate off him. The bright ones are the ones you still need. After the first fight they fall quiet if you stand about, so stay in the air. Some swing, some wear hats, some have somebody sitting on them, and some want playing in order: any of them will still hold you up.
- **Then hit him.** You have a few seconds before it grows back, and it hurts him twice as much from the air.
- **His court were squares once.** Strike them and they unfold, and are on your side.
- **Between fights there are roads**: thorns, saws, shears, bowstrings that fling you, pages that turn, floors that break, and doors and ledges that open to bells too. Miss, and you are back on the last ledge, no worse off. Miss twice, and it shows you the way.
- **He throws parts of himself.** Strike one and it goes back and stops him cold.
- **Your four edges are your health.** When a side is hit, that side breaks.
- **Red hurts and can be struck. Amber is about to hurt. Bone is safe.**

If you fall, you start again at the fight you reached. He is a little more tired each time, and after a while some of the bells are already rung.

## Working on it

\`\`\`bash
npm install
npm run dev
\`\`\`

\`\`\`bash
npm run build
npm run qa:play      # a bot plays nine whole runs and reports times, deaths and errors
npm run qa:fights    # four bots, from clumsy to good, at each of the six fights
npm run qa:roads     # searches for a way through every stretch of road, quick and unhurried
npm run qa:hands     # asks how often a person would manage each one, first time and practised
npm run qa:capture   # photographs every scene into ./shots
\`\`\`

The QA scripts need Playwright available globally. [docs/DESIGN.md](docs/DESIGN.md) explains why the game is the way it is; [src/game/tuning.ts](src/game/tuning.ts) is where to change how it feels.

React and TypeScript for the shell, Canvas 2D for the picture, raw Web Audio for the sound. No image or audio files: every texture, sheet of scenery and sound is made as you play.

By [Steven Casteel](https://www.stevencasteel.com).
`,"src/game/acts.ts":`import { bridge, type Layout } from "./arena";
import type { HazardDef } from "./hazards";
import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, laneX } from "./tuning";
import { shield, type At, type Kind, type Ward } from "./ward";

/**
 * What he can do. None of it is a spray of anything: each is one big thing, all of which you are shown before
 * it happens, and each leaves you something to bounce on, which is usually him.
 */
export type Move = "swing" | "swings" | "skip" | "skips" | "roll" | "stakes" | "slam" | "lunge" | "lunges" | "organ" | "chorale" | "toss" | "volley" | "feint" | "halo";

/**
 * One fight. Win it and none of this is here any more: the ground, the company, what he does, the colour
 * of the air and the time signature all belong to the act.
 */
export interface Act {
  /** Which corner of the world this happens in, and so how many points he has. */
  corner: 0 | 1 | 2;
  layout: Layout;
  hazards?: readonly HazardDef[];
  /** His shields, in order and then round again, and the bells that take each of them apart. No two together take the same number. */
  wards: readonly Ward[];
  /**
   * Stand on something and what you have rung falls quiet, the last of it first: seconds before that begins,
   * and then between each. Nothing at all to begin with, while there is so much else to learn.
   */
  hush: readonly [number, number] | null;
  /** How quick he is here. */
  pace: number;
  /** How many times he has to be beaten down before he has had enough of the place, and what each of them takes. */
  bars: number;
  hp: number;
  /** Seconds his shield stays down, once he is off his heels. */
  open: number;
  /** With it down, does he only try to keep away? Farther on he goes for you all the harder. */
  meek: boolean;
  /** He opens with the first, then never does the same thing twice running. */
  moves: readonly Move[];
  /** And what he adds to that once he has lost a bar. */
  fury: readonly Move[];
  /** Where he keeps out of the way behind a shield; and where he comes within reach without one. */
  aloof: readonly At[];
  spots: readonly At[];
  mood: Mood;
  theme: Theme;
}

// What there is to a bell besides hitting it. One of these is new in each fight, and the last has all of them.
const swings = (at: At, wide: number, lap: number, from = 0): Kind => ({ at, sway: [wide, 0, lap, from] });
const round = (at: At, wide: number, lap: number, from = 0): Kind => ({ at, sway: [wide, wide * 0.36, lap, from] });
const hat = (...at: At): Kind => ({ at, cap: true });
const held = (...at: At): Kind => ({ at, guard: true });
const tune = (nth: number, ...at: At): Kind => ({ at, nth });
const twice = (...at: At): Kind => ({ at, hits: 2 });

export const ACTS: readonly Act[] = [
  // Five points, and all of the floor. This is where you find out what bells are for, so there is one thing to
  // learn at a time: bells you can reach from the ground, one slow attack, nobody else, and when his shield is
  // down he doesn't fight back. The slam comes when he has lost a bar.
  {
    corner: 0,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 8, y: FLOOR },
        { id: "a", lane: 0, lanes: 1, y: 700 },
        { id: "b", lane: 7, lanes: 1, y: 700 },
      ],
      start: { x: 212, y: FLOOR - 20 },
    },
    wards: [shield("pipes", "ice", [290, 780], [500, 705], [710, 780]), shield("lanterns", "moon", [235, 720], [412, 780], [588, 780], [765, 720])],
    hush: null,
    pace: 0.72,
    bars: 2,
    hp: 6,
    open: 9,
    meek: true,
    moves: ["swing"],
    fury: ["slam"],
    aloof: [[300, 270], [500, 250], [700, 270]],
    spots: [[laneX(2), 730], [500, 700], [laneX(6), 730]],
    mood: "one",
    theme: THEMES.one,
  },
  // Seven. Half the floor is hole, with a plank on two ropes over it, and he has found the organ. Everything in
  // this room hangs, and some of it swings: the first two bells that do are either side of one that doesn't.
  {
    corner: 1,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 2, y: FLOOR },
        { id: "fr", solid: true, lane: 6, lanes: 2, y: FLOOR },
        { id: "a", lane: 2.8, lanes: 2.4, y: 770, rig: "swing" },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    wards: [
      shield("moons", "lilac", [130, 720], swings([310, 640], 105, 4.6), [500, 560], swings([690, 640], 105, 4.6, 0.5), [870, 720]),
      shield("chimes", "teal", [170, 690], round([500, 600], 130, 6.5, 0.75), round([500, 600], 130, 6.5, 0.25), [830, 690]),
    ],
    hush: [2.6, 1.5],
    pace: 0.66,
    bars: 2,
    hp: 7,
    open: 9,
    meek: true,
    moves: ["organ", "skip"],
    fury: ["lunge", "toss"],
    aloof: [[260, 300], [500, 260], [740, 300]],
    spots: [[laneX(2), 600], [500, 470], [laneX(6), 600]],
    mood: "two",
    theme: THEMES.two,
  },
  // Still seven, but the room has tipped over: a rope bridge, and the way up is to the right. Some of the bells
  // wear hats. The first is where you can only get at it from the side or from underneath; the rest are at the
  // height of your head as you cross the bridge.
  {
    corner: 1,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 2, y: FLOOR },
        { id: "fr", solid: true, lane: 7, lanes: 1, y: FLOOR },
        ...bridge(2.5, 3.2, 770, 18),
        { id: "b", lane: 6.1, lanes: 1, y: 580 },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    wards: [
      shield("windows", "moon", hat(205, 775), [370, 625], hat(515, 670), [660, 560]),
      shield("harp", "rose", [140, 640], hat(380, 675), [505, 550], hat(630, 660), [790, 480]),
    ],
    hush: [2.1, 1.2],
    pace: 0.67,
    bars: 2,
    hp: 7,
    open: 7,
    meek: false,
    moves: ["stakes", "slam"],
    fury: ["roll", "swings"],
    aloof: [[250, 300], [450, 260], [700, 230]],
    spots: [[laneX(2), 620], [laneX(3.9), 540], [laneX(5.6), 480]],
    mood: "twoB",
    theme: THEMES.twoB,
  },
  // Eleven. No floor. Two ledges on one bar: stay on this and it goes under, and that one comes up. And his court
  // have started sitting on the bells.
  {
    corner: 2,
    layout: {
      slabs: [
        { id: "a", lane: 1, lanes: 1.2, y: 780, rig: "scale" },
        { id: "b", lane: 5.8, lanes: 1.2, y: 780, rig: "scale" },
        { id: "c", lane: 3.5, lanes: 1, y: 850, sinks: true },
      ],
      start: { x: laneX(1.5), y: 760 },
    },
    wards: [
      shield("blooms", "orchid", [110, 640], [290, 560], held(500, 640), [710, 560], [890, 640]),
      shield("rose", "sky", [120, 600], held(310, 670), twice(500, 560), held(690, 670), [880, 600]),
    ],
    hush: [1.8, 1.1],
    pace: 0.76,
    bars: 2,
    hp: 7,
    open: 7,
    meek: false,
    moves: ["halo", "swings"],
    fury: ["toss", "feint"],
    aloof: [[270, 300], [500, 270], [730, 300]],
    spots: [[laneX(2.6), 600], [500, 520], [laneX(5.4), 600]],
    mood: "three",
    theme: THEMES.three,
  },
  // The two sides of the room pull apart, each on its own pulley, and he comes straight down the middle of it.
  // There is a tune in this one, and it will be played to you first. From left to right to begin with.
  {
    corner: 2,
    layout: {
      slabs: [
        { id: "a", lane: 0, lanes: 1, y: 700, rig: "pulley" },
        { id: "b", lane: 7, lanes: 1, y: 700, rig: "pulley" },
        { id: "c", lane: 3, lanes: 2, y: 850, sinks: true },
      ],
      start: { x: laneX(0.5), y: 680 },
    },
    wards: [
      shield("chimes", "ice", tune(1, 250, 650), tune(2, 415, 570), tune(3, 585, 570), [750, 650]),
      shield("moons", "teal", [130, 560], tune(2, 310, 600), tune(1, 500, 690), tune(3, 690, 600), [870, 560]),
    ],
    hush: [2.2, 1.3],
    pace: 0.6,
    bars: 2,
    hp: 7,
    open: 6.4,
    meek: false,
    moves: ["stakes", "chorale", "skips"],
    fury: ["lunges"],
    aloof: [[260, 290], [500, 260], [740, 290]],
    spots: [[laneX(2.4), 580], [500, 500], [laneX(5.6), 580]],
    mood: "threeB",
    theme: THEMES.threeB,
  },
  // Nothing to stand on, to speak of. If you know the game by now you won't need it.
  {
    corner: 2,
    layout: {
      slabs: [{ id: "c", lane: 3.4, lanes: 1.2, y: 850, rig: "swing" }],
      start: { x: 500, y: 830 },
    },
    wards: [
      shield("stars", "moon", swings([190, 640], 70, 4.2), hat(350, 700), [500, 570], hat(650, 700), swings([810, 640], 70, 4.2, 0.5)),
      shield("stars", "lilac", twice(210, 640), held(405, 560), [595, 560], twice(790, 640)),
      shield(
        "stars",
        "rose",
        [110, 580],
        tune(2, 280, 640),
        round([500, 540], 120, 6.2, 0.75),
        tune(1, 500, 710),
        round([500, 540], 120, 6.2, 0.25),
        tune(3, 720, 640),
        [890, 580],
      ),
    ],
    hush: [1.8, 1.1],
    pace: 0.58,
    bars: 3,
    hp: 6,
    open: 7.2,
    meek: false,
    moves: ["volley", "halo", "skips", "swings"],
    fury: ["chorale", "feint"],
    // Strung across the corner his wheel is never in, to throw you back into the middle of things.
    hazards: [{ kind: "string", x: 735, y: 850, x1: 875, y1: 802, power: 1180 }],
    aloof: [[260, 290], [500, 260], [740, 290]],
    spots: [[laneX(2.6), 560], [500, 640], [laneX(5.4), 560]],
    mood: "threeC",
    theme: THEMES.threeC,
  },
];
`,"src/game/air.ts":`import { wander } from "./render/ink";

/**
 * The draught. There is always a little, and anything big that goes by, lands or is struck pushes some of it
 * about. Everything that hangs asks here, so that it all leans the same way at the same time.
 */
interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  t: number;
}

/** Seconds one takes to die away. */
const LIFE = 0.9;
/** How fast one gets about, so that whatever is farther off hears of it later. */
const SPREAD = 2600;

export class Air {
  private puffs: Puff[] = [];
  private time = 0;

  /** Something went by at (x, y), going this way. World units; a dash is about 1100. */
  push(x: number, y: number, vx: number, vy: number, r = 220): void {
    if (this.puffs.length > 24) this.puffs.shift();
    this.puffs.push({ x, y, vx, vy, r, t: 0 });
  }

  update(dt: number): void {
    this.time += dt;
    for (const p of this.puffs) {
      p.t += dt;
      p.x += p.vx * 0.25 * dt;
      p.y += p.vy * 0.25 * dt;
    }
    this.puffs = this.puffs.filter((p) => p.t < LIFE + p.r / SPREAD);
  }

  /** Which way it is blowing here, as an acceleration. Still air is within about 60 of nothing. */
  at(x: number, y: number): [number, number] {
    let ax = (wander(this.time * 0.5 + x * 0.0016) + wander(this.time * 1.3 + y * 0.002 + 40) * 0.4) * 60;
    let ay = wander(this.time * 0.7 + x * 0.002 + 90) * 16;
    for (const p of this.puffs) {
      const d = Math.hypot(x - p.x, y - p.y) / p.r;
      const t = p.t - (d * p.r) / SPREAD;
      if (d > 1 || t < 0 || t > LIFE) continue;
      const k = (1 - d) * (1 - t / LIFE) * 2.2;
      ax += p.vx * k;
      ay += p.vy * k;
    }
    return [ax, ay];
  }

  shift(dx: number, dy: number): void {
    for (const p of this.puffs) {
      p.x += dx;
      p.y += dy;
    }
  }

  clear(): void {
    this.puffs.length = 0;
  }
}
`,"src/game/arena.ts":`import { strips, tally, wheelAt, type Path, type WheelDef, type Way } from "./path";
import { FLOOR, LANE_W, T, laneX } from "./tuning";
import type { Hung } from "./ward";

/** Something to stand on. Solids block from every side; ledges only catch you on the way down. */
export interface Slab {
  id: string;
  solid: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where it belongs. */
  tx: number;
  ty: number;
  tw: number;
  /** How far it moved sideways this tick, so it can carry whoever is on it. */
  dx: number;
  /** Slides back and forth this far either side of home. */
  glide: number;
  /** Sinks under weight, and climbs back without it. */
  sinks: boolean;
  sunk: number;
  loaded: boolean;
  t: number;
  /** Seconds before it starts moving to its target. */
  delay: number;
  leaving: boolean;
  /** Springs down a little when landed on. */
  dip: number;
  dipV: number;
  /** Which place it belongs to: the corner we are in, the road out of it, or the corner after that. */
  of: Place;
  /** Nowhere on top of it to stand. */
  bare: boolean;
  /** Not there, or not out of the way, until this opens. */
  needs: string | null;
  /** Where a door goes when it does. */
  way: { dx: number; dy: number } | null;
  /** How wide a ledge will be, once it is there. */
  span: number;
  /** Strikes from above before it breaks, for a floor that will; and how many it started with. */
  hits: number;
  whole: number;
  /** The pieces those light. */
  marks: readonly number[];
  /** What it hangs from, and so how it gives when somebody lands on it; and how far along that has taken it. */
  rig: Rig | null;
  /** The ceiling it is tied to. */
  loft: number;
  q: number;
  qv: number;
  /** Was somebody on it a moment ago? */
  was: boolean;
}

/**
 * Things to stand on that move because you do.
 *
 * swing   a plank on two long ropes. It goes the way you were going when you landed.
 * pulley  goes down under you, and its weight goes up. Step off and it comes back a little too far.
 * scale   two of them on one bar. Whatever you do to this one happens to that one the other way up.
 * slat    one of a row, laced together. The row sags where you are.
 */
export type Rig = "swing" | "pulley" | "scale" | "slat";

type Place = "here" | "road" | "next";

export interface Thorns {
  x: number;
  y: number;
  w: number;
  h: number;
  way: Way;
}

export interface Wheel {
  def: WheelDef;
  /** Which road it is on is remembered here, for when everything moves over. */
  ox: number;
  oy: number;
  x: number;
  y: number;
  px: number;
  py: number;
  r: number;
  a: number;
  /** Kicked by being struck. */
  kick: number;
}

/** Safe to touch, good to strike. In the title these are the letters. */
export interface Bell {
  x: number;
  y: number;
  w: number;
  h: number;
  letter: string | null;
  /** Fades after it is struck; colours the letters. */
  ring: number;
  /** Seconds until it is itself again. Until then it will still hold you up, but not as far. */
  rest: number;
  /** How long that was to begin with. */
  spent: number;
  /** Which note it has, from the first time it was struck; -1 before that. */
  tone: number;
  /** 0 to 1 as it arrives; below zero it is still waiting to. */
  born: number;
  /** Pendulum for bells, wobble for letters. */
  a: number;
  av: number;
  /** Letters: height above where they belong, as they drop in, and how squashed the landing left them. */
  lift: number;
  liftV: number;
  sq: number;
  sqV: number;
  falling: { vx: number; vy: number; va: number } | null;
  /** Where the thread is tied. */
  hook: number;
  of: Place;
  /** Not there until this opens. */
  needs: string | null;
  /** Beads still on it, and how many there were. When they have gone, \`gives\` opens. */
  beads: number;
  count: number;
  gives: string | null;
  /** Where it goes next, each time it is struck. */
  rail: [number, number][] | null;
  at: number;
  /** The pieces of the scene that are its own, in the order it lights them. */
  marks: readonly number[];
  /** One of his court comes to sit on this one; and while they have hold of it, it will hold you up but can't be rung. */
  guard: boolean;
  held: boolean;
  /** How far it swings, as in ward.ts, from where; how far through that it is; how much wider than that, and how much of that is on its way. */
  sway: Hung["sway"] | null;
  home: { x: number; y: number };
  phase: number;
  wide: number;
  push: number;
  hat: Hat | null;
  /** Its place in the tune, from 1; and whether its tag has turned over to say so, 0 to 1. */
  nth: number;
  tag: number;
  /** Seconds left of shaking its head. */
  no: number;
  /** How fast it is being taken along; how far that has tipped it on its thread, a little behind whatever the thread does; and its clapper, a little behind that. */
  pull: number;
  tip: number;
  tipV: number;
  clap: number;
  clapV: number;
  /** Being slid along to somewhere else; and being drawn back up, because it isn't wanted. */
  to: [number, number] | null;
  going: boolean;
}

/** A folded paper hat. Down on the bell, or off it and on its way up its own thread. */
export interface Hat {
  on: boolean;
  /** How much of the way down on to the bell it has come. */
  down: number;
  sq: number;
  sqV: number;
  a: number;
  av: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}

const bell = (x: number, y: number, size: number, letter: string | null, born: number): Bell => ({
  x,
  y,
  w: size,
  h: size,
  letter,
  ring: 0,
  rest: 0,
  spent: 1,
  tone: -1,
  born,
  a: 0,
  av: 0,
  lift: 0,
  liftV: 0,
  sq: 0,
  sqV: 0,
  falling: null,
  hook: T,
  of: "here",
  needs: null,
  beads: 0,
  count: 0,
  gives: null,
  rail: null,
  at: 0,
  marks: [],
  guard: false,
  held: false,
  sway: null,
  home: { x, y },
  phase: 0,
  wide: 0,
  push: 0,
  hat: null,
  nth: 0,
  tag: 0,
  no: 0,
  pull: 0,
  tip: 0,
  tipV: 0,
  clap: 0,
  clapV: 0,
  to: null,
  going: false,
});

/** Everything about a bell of his that is not where it is. */
function dress(b: Bell, h: Hung): void {
  b.marks = h.marks;
  b.sway = h.sway ?? null;
  b.home = { x: b.x, y: b.y };
  b.phase = h.sway?.[3] ?? 0;
  // It gets going once it is there.
  b.wide = -1;
  b.push = 0;
  b.hat = h.cap ? { on: true, down: 0, sq: 0, sqV: 0, a: 0, av: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0 } : null;
  b.guard = h.guard ?? false;
  b.held = false;
  b.nth = h.nth ?? 0;
  b.tag = 0;
  b.beads = b.count = h.hits ?? 0;
}

function hung(h: Hung, born: number, ox = 0, oy = 0): Bell {
  const b = bell(h.x + ox, h.y + oy, 46, null, born);
  dress(b, h);
  b.hook = T + oy;
  return b;
}

interface Ledge {
  id: string;
  solid?: boolean;
  lane: number;
  lanes: number;
  y: number;
  glide?: number;
  sinks?: boolean;
  rig?: Rig;
}

export interface Layout {
  slabs: readonly Ledge[];
  start: { x: number; y: number };
}

/** A row of slats from here to there, climbing \`rise\` on the way. No step in it can be more than you would walk up. */
export function bridge(lane: number, lanes: number, y: number, rise: number): Ledge[] {
  const n = Math.round(lanes * 3.75);
  return Array.from({ length: n }, (_, i): Ledge => {
    const u = (i + 0.5) / n;
    return { id: \`s\${i}\`, lane: lane + (i / n) * lanes, lanes: lanes / n - 0.03, y: y - rise * u + 40 * u * (1 - u), rig: "slat" };
  });
}

export const OPEN_FLOOR: Layout = {
  slabs: [{ id: "fl", solid: true, lane: 0, lanes: 8, y: FLOOR }],
  start: { x: 150, y: FLOOR - 20 },
};

const LEDGE_H = 14;

const slab = (id: string, of: Place, solid: boolean, x: number, y: number, w: number, h: number): Slab => ({
  id,
  solid,
  x,
  y,
  w,
  h,
  tx: x,
  ty: y,
  tw: w,
  dx: 0,
  glide: 0,
  sinks: false,
  sunk: 0,
  loaded: false,
  t: 0,
  delay: 0,
  leaving: false,
  dip: 0,
  dipV: 0,
  of,
  bare: false,
  needs: null,
  way: null,
  span: 0,
  hits: 0,
  whole: 0,
  marks: [],
  rig: null,
  loft: T,
  q: 0,
  qv: 0,
  was: false,
});

/** Eight pipes, and eight letters if you don't count the one he is asleep in. */
const pipes = (letters: readonly { c: string; x: number; y: number; s: number }[]): number[][] => {
  const order = letters.filter((l) => l.c !== "O").sort((a, b) => a.x + a.s / 2 - (b.x + b.s / 2) || a.y - b.y);
  return letters.map((l) => (l.c === "O" ? [] : [order.indexOf(l)]));
};

export class Arena {
  slabs: Slab[] = [];
  bells: Bell[] = [];
  /** Letters that hit home this tick. */
  landed: Bell[] = [];
  thorns: Thorns[] = [];
  wheels: Wheel[] = [];
  /** The wheels' clock. */
  t = 0;
  /** What has been opened, on this road. */
  readonly opened = new Set<string>();
  /** Whoever is walking about on it. */
  body: { x: number; vx: number } | null = null;

  /** Move to a layout. Slabs with matching ids travel; the rest leave or arrive. */
  morph(layout: Layout, instant: boolean): void {
    const next = new Map(layout.slabs.map((s) => [s.id, s]));
    for (const s of this.slabs) {
      const to = next.get(s.id);
      if (to && !s.leaving) {
        s.tx = laneX(to.lane);
        s.tw = to.lanes * LANE_W;
        s.ty = to.y;
        s.glide = to.glide ?? 0;
        s.sinks = to.sinks ?? false;
        s.rig = to.rig ?? null;
        s.sunk = s.q = s.qv = 0;
        s.t = 0;
        s.delay = 0;
        next.delete(s.id);
      } else if (!s.leaving) {
        // Solid ground sinks last, so there is time to be somewhere else.
        s.leaving = true;
        s.glide = 0;
        s.delay = s.solid ? 1.2 : 0;
        if (s.solid) s.ty = 1060;
        else {
          s.tx = s.x + s.w / 2;
          s.tw = 0;
        }
      }
    }
    for (const to of next.values()) {
      const x = laneX(to.lane);
      const w = to.lanes * LANE_W;
      const solid = !!to.solid;
      this.slabs.push({
        ...slab(to.id, "here", solid, solid ? x : x + w / 2, solid ? 1060 : to.y, solid ? w : 0, solid ? 200 : LEDGE_H),
        tx: x,
        ty: to.y,
        tw: w,
        glide: to.glide ?? 0,
        sinks: to.sinks ?? false,
        rig: to.rig ?? null,
      });
    }
    if (instant) {
      this.slabs = this.slabs.filter((s) => !s.leaving);
      for (const s of this.slabs) {
        s.x = s.tx;
        s.y = s.ty;
        s.w = s.tw;
        s.delay = 0;
        s.t = 9;
      }
    }
  }

  /**
   * One bell to a piece. The ones already here slide along to the nearest place that wants one; the rest come
   * down from the ceiling, or go back up to it.
   */
  hang(set: readonly Hung[], instant: boolean, delay = 0): void {
    const spare = this.bells.filter((b) => b.of === "here" && !b.letter && !b.going);
    this.bells = this.bells.filter((b) => !b.letter || b.of !== "here");
    if (instant) {
      this.bells = this.bells.filter((b) => b.of !== "here");
      spare.length = 0;
    }
    for (const h of set) {
      const d = (b: Bell) => Math.hypot(b.x - h.x, b.y - h.y);
      const b = spare.sort((p, q) => d(p) - d(q)).shift();
      if (b) {
        b.to = [h.x, h.y];
        dress(b, h);
        b.tone = -1;
        b.rest = Math.min(b.rest, 0.3);
      } else this.bells.push(hung(h, instant ? 1 : -delay * 1.8));
    }
    for (const b of spare) {
      b.going = true;
      b.marks = [];
    }
  }

  /** Lay the road out of this corner, and the next corner at the end of it. */
  pave(p: Path, next: Layout | null, set: readonly Hung[] = []): void {
    const put = (id: string, of: Place, solid: boolean, x: number, y: number, w: number, h: number, more: Partial<Slab> & { from?: number } = {}) => {
      const { from = y, ...rest } = more;
this.slabs.push({ ...slab(id, of, solid, x, from, w, h), ty: y, ...rest });
    };
    const count = tally(p);
    this.t = 0;
    this.opened.clear();
    for (const b of p.blocks) {
      const { door } = b;
      if (door) put("door", "road", true, b.x, b.y, b.w, b.h, { needs: door.when, way: door });
      else put("block", "road", true, b.x, b.y, b.w, b.h, { bare: b.thorns?.includes("u"), from: b.from });
    }
    if (p.step) put("step", "road", false, p.step.x, p.step.y, p.step.w, LEDGE_H, { from: FLOOR });
    p.drums?.forEach((d, i) => put("drum", "road", true, d.x, d.y, d.w, d.h, { hits: d.hits, whole: d.hits, marks: count.drums[i] }));
    p.rests.forEach((r, i) => put(\`rest\${i}\`, "road", false, r.needs ? r.x : r.x - r.w / 2, r.y, r.needs ? 0 : r.w, LEDGE_H, { needs: r.needs ?? null, span: r.w }));
    this.bells = this.bells.filter((b) => b.of !== "here" || b.letter);
    p.bells.forEach((b, i) =>
      this.bells.push({
        ...bell(b.x, b.y, 46, null, -0.4),
        hook: b.y - 74,
        of: "road",
        needs: b.needs ?? null,
        beads: b.hits ?? 0,
        count: b.hits ?? 0,
        gives: b.gives ?? null,
        rail: b.rail ? b.rail.map(([x, y]) => [x, y]) : null,
        marks: count.bells[i],
      }),
    );
    this.thorns = strips(p);
    this.wheels = p.wheels.map((def) => {
      const [x, y] = wheelAt(def, 0);
      return { def, ox: 0, oy: 0, x, y, px: x, py: y, r: def.r, a: 0, kick: 0 };
    });
    if (!next) return;
    const [ox, oy] = [p.dx * p.long, p.dy * p.long];
    for (const s of next.slabs) put(s.id, "next", !!s.solid, laneX(s.lane) + ox, s.y + oy, s.lanes * LANE_W, s.solid ? 200 : LEDGE_H, { glide: s.glide ?? 0, sinks: s.sinks ?? false, rig: s.rig ?? null, loft: T + oy });
    for (const h of set) this.bells.push({ ...hung(h, 1, ox, oy), of: "next" });
  }

  /** Whatever was waiting for this. */
  open(id: string): void {
    this.opened.add(id);
    for (const s of this.slabs) {
      if (s.needs !== id) continue;
      if (s.way) {
        s.tx += s.way.dx;
        s.ty += s.way.dy;
      } else {
        s.tw = s.span;
        s.tx = s.x - s.span / 2;
      }
    }
    for (const b of this.bells) if (b.needs === id) b.born = -0.05;
  }

  /** Everything where it was going. */
  settle(): void {
    for (const s of this.slabs) [s.x, s.y, s.w] = [s.tx, s.ty, s.tw];
  }

  /** Everything that has been struck, as it was before. What is open stays open. */
  rewind(): void {
    for (const b of this.bells) {
      b.rest = 0;
      if (b.gives && !this.opened.has(b.gives)) b.beads = b.count;
      if (!b.rail) continue;
      b.at = 0;
      [b.x, b.y] = b.rail[0];
      b.hook = b.y - 74;
    }
  }

  /** We have arrived: the next corner becomes this one. The road is left where it is until nobody can see it. */
  shift(dx: number, dy: number): void {
    for (const s of this.slabs) {
      s.x += dx;
      s.tx += dx;
      s.y += dy;
      s.ty += dy;
      s.loft += dy;
      s.of = s.of === "next" ? "here" : "road";
      if (s.of === "road") s.id = "gone";
    }
    for (const b of this.bells) {
      b.x += dx;
      b.y += dy;
      b.hook += dy;
      b.home = { x: b.home.x + dx, y: b.home.y + dy };
      if (b.rail) b.rail = b.rail.map(([x, y]) => [x + dx, y + dy]);
      if (b.to) b.to = [b.to[0] + dx, b.to[1] + dy];
      b.of = b.of === "next" ? "here" : "road";
    }
    for (const t of this.thorns) {
      t.x += dx;
      t.y += dy;
    }
    for (const w of this.wheels) {
      w.ox += dx;
      w.oy += dy;
      w.x += dx;
      w.y += dy;
      w.px += dx;
      w.py += dy;
    }
  }

  /** Letters already standing where they belong, for someone to find. */
  stand(letters: readonly { c: string; x: number; y: number; s: number }[], ox: number, of: Place): void {
    const marks = pipes(letters);
    letters.forEach((l, i) => this.bells.push({ ...bell(l.x + l.s / 2 + ox, l.y + l.s / 2, l.s, l.c, 1), of, marks: marks[i] }));
  }

  clear(): void {
    this.slabs.length = this.bells.length = this.thorns.length = this.wheels.length = 0;
  }

  /** Struck. A bell with beads on it loses one; a bell on a rail is off to the next stop. */
  ring(b: Bell): "gives" | "runs" | "beads" | null {
    if (b.rail && b.at < b.rail.length - 1) {
      b.at++;
      return "runs";
    }
    if (!b.beads) return null;
    b.beads--;
    return b.beads || !b.gives ? "beads" : "gives";
  }

  /**
   * What everything that hangs is doing about whoever is on it. \`sunk\` is how far down that has taken it, and
   * for a swing \`q\` is how far over, in turns of its rope.
   */
  private rigs(dt: number): void {
    const row = this.slabs.filter((s) => s.rig === "slat" && !s.leaving);
    const foot = row.findIndex((s) => s.loaded);
    for (const s of this.slabs) {
      if (!s.rig || s.leaving) continue;
      const { body } = this;
      const came = s.loaded && !s.was;
      s.was = s.loaded;
      if (s.rig === "swing") {
        const long = s.ty - s.loft;
        if (came && body) s.qv += body.vx * 0.0007;
        const over = s.loaded && body ? Math.max(-1, Math.min(1, (body.x - s.x - s.w / 2) / (s.w / 2))) : 0;
        s.qv += ((-2600 / long) * s.q - 0.55 * s.qv + over * 0.2 + Math.sin(this.t * 1.9) * 0.035) * dt;
        s.q = Math.max(-0.2, Math.min(0.2, s.q + s.qv * dt));
        s.sunk = -(1 - Math.cos(s.q)) * long;
      } else if (s.rig === "slat") {
        const [i, n] = [row.indexOf(s), row.length];
        const u = (foot + 0.5) / n;
        // Most in the middle, and least at the ends, where it is tied.
        const to = foot < 0 ? 0 : 76 * u * (1 - u) * (i <= foot ? (i + 0.5) / (foot + 0.5) : (n - i - 0.5) / (n - foot - 0.5));
        s.qv += (150 * (to - s.sunk) - 11 * s.qv) * dt;
        s.sunk += s.qv * dt;
      } else {
        // The other end of the bar, if this is one of two.
        const other = s.rig === "scale" ? this.slabs.find((o) => o !== s && o.rig === "scale" && o.of === s.of && !o.leaving) : undefined;
        if (s.loaded) {
          s.qv = 26 + Math.abs(s.sunk) * 0.9 + (came ? 30 : 0);
          // It stops with its feet just out of the thorns. Being slow is one thing.
          s.sunk = Math.min(other ? 128 : 206, s.sunk + s.qv * dt);
        } else if (!other?.loaded && (!other || s.x < other.x)) {
          s.qv += (-(other ? 9 : 46) * s.sunk - (other ? 1.6 : 7) * s.qv) * dt;
          s.sunk += s.qv * dt;
        } else continue;
        if (other) [other.sunk, other.qv] = [-s.sunk, -s.qv];
      }
    }
  }

  /** Where it is on its swing, or on its way round. */
  private carry(b: Bell, dt: number): void {
    const [rx, ry, lap] = b.sway!;
    if (b.to || b.born < 1) b.wide = -1;
    else {
      b.wide += (b.push - b.wide) * (1 - Math.exp(-2.2 * dt));
      b.push *= Math.exp(-0.5 * dt);
      b.phase += dt / lap;
    }
    const a = b.phase * Math.PI * 2;
    const far = 1 + b.wide;
    b.x = b.home.x + Math.sin(a) * rx * far;
    // Going round, or only up a little at either end, as anything on a thread does.
    b.y = b.home.y + (ry ? Math.cos(a) * ry * far : -((Math.sin(a) * rx * far) ** 2) / (2 * (b.home.y - b.hook)));
  }

  /** The hat has springs of its own; and once it is off, somewhere to be. */
  private wear(b: Bell, h: Hat, dt: number): void {
    h.sqV += (-330 * h.sq - 13 * h.sqV) * dt;
    h.sq += h.sqV * dt;
    if (h.on) {
      if (b.born > 0.5) h.down = Math.min(1, h.down + dt * 2.2);
      h.av += (-170 * h.a - 9 * h.av) * dt;
    } else {
      // Its thread takes it up, once it has had its moment.
      h.t += dt;
      h.vy += (h.t < 0.28 ? 900 : -3400) * dt;
      h.vx *= Math.exp(-1.6 * dt);
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (h.y < T - 60) b.hat = null;
    }
    h.a += h.av * dt;
  }

  /** Take down the bells on the road that are no use any more. */
  leave(done: (b: Bell) => boolean): void {
    this.bells = this.bells.filter((b) => b.of !== "road" || !done(b));
  }

  /** Forget the road. */
  sweep(): void {
    this.slabs = this.slabs.filter((s) => s.of === "here");
    this.bells = this.bells.filter((b) => b.of === "here");
    this.thorns.length = this.wheels.length = 0;
  }

  /** The title drops in a letter at a time. */
  spell(letters: readonly { c: string; x: number; y: number; s: number }[]): void {
    const marks = pipes(letters);
    this.bells = letters.map((l, i) => ({ ...bell(l.x + l.s / 2, l.y + l.s / 2, l.s, l.c, 1), lift: 620 + i * 95, marks: marks[i] }));
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-4.2 * dt);
    this.landed.length = 0;
    this.t += dt;
    for (const w of this.wheels) {
      w.px = w.x;
      w.py = w.y;
      const [x, y] = wheelAt(w.def, this.t);
      w.x = x + w.ox;
      w.y = y + w.oy;
      w.kick *= Math.exp(-3 * dt);
      w.a += (7 + w.kick * 22) * dt * (w.def.w < 0 ? -1 : 1);
    }
    this.rigs(dt);
    for (const s of this.slabs) {
      s.dx = 0;
      s.dipV += (-420 * s.dip - 22 * s.dipV) * dt;
      s.dip += s.dipV * dt;
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      s.t += dt;
      const was = s.x;
      // Ease into the glide so nobody is thrown off when it begins.
      const sway = s.glide ? Math.sin((s.t - 2) * 0.95) * s.glide * Math.max(0, Math.min(1, (s.t - 2) / 1.5)) : 0;
      if (s.sinks) s.sunk = s.loaded ? Math.min(220, s.sunk + (26 + s.sunk * 0.9) * dt) : Math.max(0, s.sunk - 120 * dt);
      // A door doesn't dawdle.
      const q = s.needs ? 1 - Math.exp(-8 * dt) : k;
      const over = s.rig === "swing" ? Math.sin(s.q) * (s.ty - s.loft) : 0;
      s.x += (s.tx + sway + over - s.x) * ((s.glide || s.rig) && s.t > 2 ? 1 : q);
      s.y += (s.ty + s.sunk - s.y) * (s.sinks || s.rig ? Math.min(1, 14 * dt) : q);
      s.w += (s.tw - s.w) * q;
      s.dx = s.x - was;
      s.loaded = false;
    }
    this.slabs = this.slabs.filter((s) => !(s.leaving && s.delay <= 0 && (s.solid ? s.y > 1040 : s.w < 6)));
    for (const b of this.bells) {
      const wasX = b.x;
      if (b.rest > 0 && b.rest <= dt && b.spent > 0.5) b.sqV -= 2.4;
      b.rest = Math.max(0, b.rest - dt);
      b.ring = Math.max(0, b.ring - dt * 1.8);
      if (b.going) b.born -= dt * 2.6;
      else if (!b.needs || this.opened.has(b.needs)) b.born = Math.min(1, b.born + dt * (b.needs ? 3.4 : 1.8));
      if (b.rail) {
        const [x, y] = b.rail[b.at];
        const go = 1 - Math.exp(-11 * dt);
        b.x += (x - b.x) * go;
        b.y += (y - b.y) * go;
        b.hook = b.y - 74;
      }
      if (b.to) {
        const go = 1 - Math.exp(-6 * dt);
        const [dx, dy] = [b.to[0] - b.home.x, b.to[1] - b.home.y];
        b.home.x += dx * go;
        b.home.y += dy * go;
        [b.x, b.y] = [b.home.x, b.home.y];
        // It swings behind its thread as it goes.
        b.av += dx * go * 0.012;
        if (Math.abs(dx) + Math.abs(dy) < 0.5) {
          [b.x, b.y] = b.to;
          b.home = { x: b.x, y: b.y };
          b.to = null;
        }
      }
      if (b.sway) this.carry(b, dt);
      if (b.hat) this.wear(b, b.hat, dt);
      const stiff = b.letter ? 260 : 26;
      b.av += (-stiff * b.a - (b.letter ? 11 : 1.5) * b.av) * dt;
      b.a += b.av * dt;
      b.no = Math.max(0, b.no - dt);
      if (!b.letter) {
        // The thread goes, and then the bell, and then what is inside it.
        const jerk = (b.x - wasX) / dt - b.pull;
        b.pull += jerk;
        b.tipV += (-64 * (b.tip - b.a * 2.2) - 4.2 * b.tipV) * dt - jerk * 0.011;
        b.tip = Math.max(-0.7, Math.min(0.7, b.tip + b.tipV * dt));
        b.clapV += (-105 * (b.clap - b.tip) - 2.4 * b.clapV) * dt - b.tipV * 3 * dt;
        b.clap = Math.max(b.tip - 0.75, Math.min(b.tip + 0.75, b.clap + b.clapV * dt));
      }
      b.sqV += (-520 * b.sq - 16 * b.sqV) * dt;
      b.sq += b.sqV * dt;
      if (b.lift > 0) {
        b.liftV -= 5200 * dt;
        b.lift += b.liftV * dt;
        if (b.lift <= 0) {
          b.lift = 0;
          b.sqV = Math.min(5, -b.liftV / 420);
          b.liftV = 0;
          this.landed.push(b);
        }
      }
      if (b.falling) {
        b.falling.vy += 1700 * dt;
        b.x += b.falling.vx * dt;
        b.y += b.falling.vy * dt;
        b.a += b.falling.va * dt;
        b.av = 0;
      }
    }
    this.bells = this.bells.filter((b) => !b.going || b.born > 0);
  }

  /** The highest solid ground at this x, or null over open spikes. */
  groundAt(x: number): number | null {
    for (const s of this.slabs) if (s.solid && s.of === "here" && x >= s.x && x <= s.x + s.w && s.y < 940) return s.y;
    return null;
  }

  /** Something big has gone by, close enough to set the bells swinging. It takes a stroke to ring one. */
  brush(x: number, y: number, r: number, vx: number): void {
    for (const b of this.bells) {
      if (b.of !== "here" || Math.hypot(b.x - x, b.y - y) > r) continue;
      b.av += Math.max(-0.05, Math.min(0.05, vx * 0.00008));
    }
  }

  /** Is this inside something? */
  within(x: number, y: number): boolean {
    return this.slabs.some((s) => s.solid && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  }

  /** The thorns this box is touching, forgiving the tips. */
  pricks(x0: number, y0: number, x1: number, y1: number, ease = 7): Thorns | null {
    return this.thorns.find((t) => x1 > t.x + ease && x0 < t.x + t.w - ease && y1 > t.y + ease && y0 < t.y + t.h - ease) ?? null;
  }
}
`,"src/game/audio.ts":`import { save } from "./save";
import { SCORE, barLength, bone, climb, tone, voice, type Bar, type Mode, type Mood, type Note, type Section, type Zone } from "./score";

/**
 * Everything you hear is made here, as it is needed: plucked strings, a kit, a whistle, a choir, an organ, a
 * stone room.
 * What it plays is in score.ts.
 *
 *   The player has the bells: each is the next note up, with a jingle after it. Everything else they strike
 *   is a muted string and a drum, on the root of whatever chord the band is on: in tune, and going nowhere.
 *   Every stroke starts with the same small tick, whatever it lands on, so that it is always their stroke.
 *   The king is the organ: his pipes fire in threes, out of the same eight notes.
 *   The band listens: the longer you stay up, the more of it plays. Land, and it closes back down. Anything
 *   it does about you it does on the next beat, and when you ring a bell whoever has the tune leans back.
 */
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** The lowest home note each of them will use. The tune sits above it, around and over middle C. */
const LEAD = 50;
const RHYTHM = 50;
const CHORDS = 38;
const BASS = 28;

/** As many sounds as there may be at one time. */
const MOST = 29;

/** Plucked with a pick, with the side of the hand on it, or with the soft of a finger half way along. */
type Touch = "pick" | "mute" | "harp";
const TOUCH = {
  pick: { soft: 0.62, along: 6, ring: 1, secs: 1.7 },
  mute: { soft: 0.4, along: 5, ring: 0.16, secs: 0.42 },
  harp: { soft: 0.26, along: 2.3, ring: 1.15, secs: 1.8 },
} as const;

type Drum = "kick" | "snare" | "ghost" | "rim" | "hat" | "open" | "ride" | "crash" | "tom" | "skin";
/** What a letter in the drum part means: which, how hard, how fast it is played back, and from which side. */
const KIT: Record<string, readonly [Drum, number, number, -1 | 0 | 1]> = {
  k: ["kick", 0.74, 1, 0],
  s: ["snare", 0.62, 1, 0],
  g: ["ghost", 0.2, 1, 0],
  r: ["rim", 0.4, 1, -1],
  o: ["open", 0.32, 1, 1],
  c: ["crash", 0.34, 1, -1],
  h: ["tom", 0.5, 1.62, -1],
  m: ["tom", 0.54, 1.24, 0],
  l: ["tom", 0.6, 0.92, 1],
  b: ["skin", 0.62, 1, 0],
  d: ["skin", 0.26, 2.05, 1],
};
/** The note the choir was recorded on, so to speak. Close to middle C, and a whole number of waves long. */
const SUNG = 262;

class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private band!: GainNode;
  private bandTone!: BiquadFilterNode;
  private duck!: GainNode;
  private hall!: GainNode;
  private layers!: Record<"bass" | "drums" | "tap" | "weave" | "chords" | "pad" | "tune", GainNode>;
  /** The kit, from left to right. */
  private sides!: AudioNode[];
  private guitar!: AudioNode;
  private reeds!: Record<"whistle" | "pipes", PeriodicWave>;
  private wobble!: GainNode;
  private leaning!: GainNode;
  private noise!: AudioBuffer;
  private timer = 0;
  private nextStep = 0;
  private step = 0;
  private mood: Mood = "title";
  private playing = false;
  private chain = 0;
  /** The band has heard that something has changed, and will do something about it on the next beat. */
  private stirred = false;
  /** Whether the tune has been let in, and whether anybody is playing it in this bar. */
  private let = false;
  private singing = false;
  /** What is being played: which part of the form, since when, and how many times it has been right round. */
  private section: Section = SCORE.title.form[0];
  private place = 0;
  private from = 0;
  private pass = 0;
  /** Where to go instead, and not before when. */
  private cued: { place: number; t: number } | null = null;
  /** Bars for the drums to sit out. */
  private hole = 0;
  /** He is down to his last. */
  private last = false;
  /** What chord we are on, and what chord we will be on shortly. */
  private bars: { t: number; bar: Bar }[] = [{ t: 0, bar: SCORE.title.form[0].bars[0] }];
  private echo!: DelayNode;
  private readonly strings = new Map<string, AudioBuffer>();
  private readonly drums = new Map<Drum, AudioBuffer>();
  private choir: AudioBuffer | null = null;
  /** Long notes that somebody is still holding. */
  private held: { gain: AudioParam; until: number }[] = [];
  /** Everything making a noise: until when, and if it can be stopped short, how loud it was and since when. */
  private sounding: { until: number; at: number; vel: number; cut?: (t: number) => void }[] = [];
  private readonly lately = new Map<string, number>();
  private lead!: AudioNode;

  /** Browsers only allow sound after a gesture; call this from one. */
  unlock = () => {
    if (!this.ctx) this.build(new AudioContext({ latencyHint: "interactive" }));
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  };

  get running(): boolean {
    return this.ctx?.state === "running";
  }

  private build(ctx: AudioContext): void {
    this.ctx = ctx;
    const gain = (v: number, to: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    // The limiter lets the first milliseconds of a hit through; this rounds them off instead of clipping.
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 1024 - 1) * 2;
      const a = Math.abs(x);
      curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36));
    }
    ceiling.curve = curve;
    ceiling.connect(ctx.destination);
    limiter.connect(gain(0.8 / 2, ceiling));

    this.master = gain(1.15, limiter);
    this.sfx = gain(save.sound, this.master);
    this.band = gain(save.music, this.master);
    this.duck = gain(1, this.band);
    this.bandTone = ctx.createBiquadFilter();
    this.bandTone.type = "lowpass";
    this.bandTone.frequency.value = 600;
    this.bandTone.Q.value = 0.4;
    this.bandTone.connect(this.duck);

    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;

    // A stone hall: two seconds of darkening, decorrelated noise.
    const ir = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.45 * t);
        d[i] = lp * Math.pow(1 - t, 2.6);
      }
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    this.hall = gain(1, verb);
    verb.connect(gain(0.5, this.master));

    // A small clean amplifier: no mud, some bite, barely breaking up.
    const amp = (to: AudioNode, pan: number, edge = 3.5) => {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(to);
      const warm = ctx.createWaveShaper();
      const c = new Float32Array(1025);
      for (let i = 0; i < c.length; i++) c[i] = Math.tanh((i / 512 - 1) * 1.6) / Math.tanh(1.6);
      warm.curve = c;
      warm.connect(p);
      const bite = ctx.createBiquadFilter();
      bite.type = "peaking";
      bite.frequency.value = 2300;
      bite.gain.value = edge;
      bite.connect(warm);
      // The wood of it.
      const body = ctx.createBiquadFilter();
      body.type = "peaking";
      body.frequency.value = 270;
      body.Q.value = 0.8;
      body.gain.value = 3;
      body.connect(bite);
      const low = ctx.createBiquadFilter();
      low.type = "highpass";
      low.frequency.value = 130;
      low.connect(body);
      return low;
    };
    // Whoever has the tune stands where the bells are, so there is a hand on this.
    this.leaning = gain(1, this.duck);
    // The bass has a bit of a growl, which is also the only part of it a telephone can play.
    const growl = ctx.createWaveShaper();
    const g = new Float32Array(1025);
    for (let i = 0; i < g.length; i++) g[i] = Math.tanh((i / 512 - 1) * 2.2 + 0.18) * 0.72 - 0.128;
    growl.curve = g;
    const cab = ctx.createBiquadFilter();
    cab.type = "lowpass";
    cab.frequency.value = 3000;
    growl.connect(cab);
    cab.connect(this.duck);
    this.layers = {
      bass: gain(0, growl),
      drums: gain(0, this.duck),
      tap: gain(0, amp(this.bandTone, -0.5)),
      weave: gain(0, amp(this.bandTone, 0.62)),
      chords: gain(0, amp(this.bandTone, 0.35)),
      pad: gain(0, this.duck),
      tune: gain(0, this.leaning),
    };
    this.guitar = amp(this.layers.tune, 0.08);
    this.layers.tap.connect(gain(0.16, this.hall));
    this.layers.weave.connect(gain(0.3, this.hall));
    this.layers.chords.connect(gain(0.2, this.hall));
    this.layers.drums.connect(gain(0.07, this.hall));
    this.layers.pad.connect(gain(0.5, this.hall));
    this.leaning.connect(gain(0.3, this.hall));
    this.sides = [-0.35, 0, 0.35].map((x) => {
      const p = ctx.createStereoPanner();
      p.pan.value = x;
      p.connect(this.layers.drums);
      return p;
    });
    // Hardly anything but the note itself, for the whistle. The pipes are all reed.
    const reed = (...h: number[]) => ctx.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
    this.reeds = { whistle: reed(1, 0.3, 0.14, 0.04, 0.02), pipes: reed(0.7, 0.6, 0.55, 0.32, 0.26, 0.14, 0.1, 0.05) };
    // One pair of lungs between them.
    const breath = ctx.createOscillator();
    breath.frequency.value = 5.1;
    this.wobble = ctx.createGain();
    breath.connect(this.wobble);
    breath.start();
    this.lead = amp(this.sfx, 0, 5);

    // The lead comes back three sixteenths later, darker each time, so one note at a time still keeps time.
    this.echo = ctx.createDelay(1);
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 2400;
    this.lead.connect(gain(0.3, this.echo));
    this.echo.connect(dark);
    dark.connect(gain(0.36, this.echo));
    dark.connect(this.sfx);

    // Tune up before anybody has to play: every string in the score, and every drum, a few at a time.
    const later = [
      ...(["kick", "snare", "ghost", "hat", "rim", "open", "tom", "ride", "crash", "skin"] as const).map((d) => () => this.piece(d)),
      () => this.voices(),
      ...Array.from({ length: 72 }, (_, n) => () => this.string(BASS + n)),
      ...Array.from({ length: 36 }, (_, n) => () => this.string(RHYTHM + n, "mute")),
      ...Array.from({ length: 36 }, (_, n) => () => this.string(RHYTHM + n, "harp")),
    ];
    later.forEach((f, n) => window.setTimeout(() => this.ctx && f(), 40 + n * 14));

    this.nextStep = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 30);
    this.applyMood();
  }

  volumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(save.sound, t, 0.03);
    this.band.gain.setTargetAtTime(save.music, t, 0.03);
  }

  suspend(): void {
    if (this.ctx?.state === "running") void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  destroy(): void {
    window.clearInterval(this.timer);
    void this.ctx?.close();
    this.ctx = null;
  }

  // --- voices ---------------------------------------------------------------------------------

  private env(peak: number, at: number, attack: number, decay: number, to: AudioNode): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    g.connect(to);
    return g;
  }

  private pan(x: number, to: AudioNode): AudioNode {
    const p = this.ctx!.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, (x - 500) / 500)) * 0.4;
    p.connect(to);
    return p;
  }

  private osc(type: OscillatorType, f: number, at: number, dur: number, to: AudioNode, toF?: number, glide = dur): void {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (toF) o.frequency.exponentialRampToValueAtTime(toF, at + glide);
    o.connect(to);
    o.start(at);
    o.stop(at + dur + 0.05);
    this.count(at, at + dur + 0.05);
  }

  /**
   * A telephone can only do so many things at once. Too many, and whatever has died away the most is stopped
   * where it is, strings and voices only: nobody will miss it.
   */
  private count(at: number, until: number, vel = 0, cut?: (t: number) => void): void {
    this.room(1);
    this.sounding.push({ at, until, vel, cut });
  }

  /** See that there is space for \`n\` more. */
  private room(n: number): void {
    const t = this.ctx!.currentTime;
    this.sounding = this.sounding.filter((v) => v.until > t);
    while (this.sounding.length > MOST - n) {
      const left = (v: { at: number; vel: number }) => v.vel * Math.exp(-2.5 * Math.max(0, t - v.at));
      const quiet = this.sounding.filter((v) => v.cut && v.at < t).sort((a, b) => left(a) - left(b))[0];
      if (!quiet) break;
      quiet.cut!(t);
      this.sounding = this.sounding.filter((v) => v !== quiet);
    }
  }

  /** Gone in a fiftieth of a second, which is quick, but isn't a click. */
  private damp(gain: AudioParam, source: AudioScheduledSourceNode): (t: number) => void {
    return (t) => {
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(0, t, 0.008);
      source.stop(t + 0.045);
    };
  }

  private hiss(type: BiquadFilterType, f: number, q: number, peak: number, at: number, attack: number, decay: number, to: AudioNode, toF?: number): void {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noise;
    const b = this.ctx!.createBiquadFilter();
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, at);
    if (toF) b.frequency.exponentialRampToValueAtTime(toF, at + attack + decay);
    s.connect(b);
    b.connect(this.env(peak, at, attack, decay, to));
    s.start(at, Math.random());
    s.stop(at + attack + decay + 0.05);
    this.count(at, at + attack + decay + 0.05);
  }

  /** Struck glass: a sine with a quick inharmonic bite and a soft octave above it. */
  private mallet(f: number, at: number, vel: number, decay: number, to: AudioNode, send: number): void {
    const ctx = this.ctx!;
    const out = this.env(vel, at, 0.002, decay, to);
    if (send > 0) {
      const s = ctx.createGain();
      s.gain.value = send;
      out.connect(s);
      s.connect(this.hall);
    }
    const mod = ctx.createOscillator();
    const depth = ctx.createGain();
    mod.frequency.value = f * 3.01;
    depth.gain.setValueAtTime(f * 1.6, at);
    depth.gain.exponentialRampToValueAtTime(1, at + 0.09);
    const car = ctx.createOscillator();
    car.frequency.value = f;
    mod.connect(depth);
    depth.connect(car.frequency);
    car.connect(out);
    // The strike is all over in a tenth of a second. What did the striking needn't stay for the rest.
    for (const [o, until] of [[mod, Math.min(0.1, decay)], [car, decay + 0.05]] as const) {
      o.start(at);
      o.stop(at + until);
      this.count(at, at + until);
    }
    if (decay > 0.5) this.osc("sine", f * 2, at, decay * 0.5, this.env(vel * 0.22, at, 0.002, decay * 0.45, to));
  }

  /**
   * A string, by Karplus and Strong: a burst of noise going round and round a delay line as long as the
   * note is low, losing a little of its edge each time. Each pitch is worked out once and kept.
   */
  private string(midi: number, touch: Touch = "pick"): AudioBuffer {
    const kept = this.strings.get(touch + midi);
    if (kept) return kept;
    const { soft: edge, along, ring, secs: longest } = TOUCH[touch];
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const period = rate / hz(midi);
    const n = Math.floor(period - 0.51);
    const frac = period - 0.5 - n;
    const all = (1 - frac) / (1 + frac);
    const secs = Math.min(longest, midi < 50 ? 1.3 : longest);
    const buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
    const out = buffer.getChannelData(0);
    // Plucked a sixth of the way along, which takes out every sixth harmonic; or half way, and it is a harp.
    const line = new Float32Array(n);
    const pluck = Math.max(1, Math.round(n / along));
    let soft = 0;
    // The same noise every time, so a note is the same note tomorrow.
    let seed = midi * 7919 + 17;
    const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const burst = Array.from({ length: n }, () => (soft += (dice() - soft) * edge));
    for (let i = 0; i < n; i++) line[i] = burst[i] - burst[(i + n - pluck) % n];
    const mean = line.reduce((a, b) => a + b, 0) / n;
    const keep = 0.001 ** (period / rate / ((midi < 50 ? 1.6 : 2.4 - (midi - 50) * 0.028) * ring));
    let i = 0;
    let last = 0;
    let ax = 0;
    let ay = 0;
    let peak = 0;
    for (let t = 0; t < out.length; t++) {
      const v = line[i] - (t < n ? mean : 0);
      out[t] = v;
      peak = Math.max(peak, Math.abs(v));
      const damped = (v + last) * 0.5 * keep;
      last = v;
      ay = all * damped + ax - all * ay;
      ax = damped;
      line[i] = ay;
      i = (i + 1) % n;
    }
    const tail = Math.floor(rate * 0.08);
    // As loud as its neighbours, going by the first fifth of a second and not by its one highest point.
    let power = 0;
    const early = Math.floor(rate * 0.2);
    for (let t = 0; t < early; t++) power += out[t] ** 2;
    const level = Math.min(1.25 / peak, 0.2 / Math.sqrt(power / early));
    for (let t = 0; t < out.length; t++) out[t] *= level * Math.min(1, (out.length - t) / tail);
    this.strings.set(touch + midi, buffer);
    return buffer;
  }

  /** \`ring\` is how long before a finger comes down on it. */
  private pluck(midi: number, at: number, vel: number, to: AudioNode, ring = 1.6, send = 0, bend = 1, touch: Touch = "pick"): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.string(midi, touch);
    s.playbackRate.value = bend;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, at);
    g.gain.setTargetAtTime(0, at + ring, 0.04);
    s.connect(g);
    g.connect(to);
    if (send > 0) {
      const v = ctx.createGain();
      v.gain.value = send;
      g.connect(v);
      v.connect(this.hall);
    }
    s.start(at);
    s.stop(at + ring + 0.2);
    this.count(at, at + Math.min(ring + 0.2, s.buffer.duration), vel, this.damp(g.gain, s));
    return s;
  }

  /** The kit, each piece of it worked out once and kept. */
  private piece(name: Drum): AudioBuffer {
    const kept = this.drums.get(name);
    if (kept) return kept;
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const { sin, exp, PI } = Math;
    const wave = (f: number, t: number) => sin(2 * PI * f * t);
    // How far round it has got, of a note that starts \`by\` higher and settles at \`k\`.
    const falling = (f: number, by: number, k: number, t: number) => sin(2 * PI * f * (t + (by * (1 - exp(-k * t))) / k));
    const metal = [205.3, 304.4, 369.6, 522.7, 540, 800];
    const clang = (t: number, by: number) => metal.reduce((a, f) => a + ((f * by * t) % 1 < 0.5 ? 1 : -1), 0) / 6;
    const [secs, thin, f] = (
      {
        kick: [0.36, 0, (t, n) => Math.tanh(1.7 * falling(53, 2.8, 36, t) * exp(-13 * t)) + n * 0.5 * exp(-200 * t)],
        snare: [0.34, 0.55, (t, n) => 0.75 * falling(192, 0.5, 60, t) * exp(-24 * t) + 0.3 * wave(331, t) * exp(-34 * t) + n * (0.75 * exp(-19 * t) + 0.5 * exp(-90 * t))],
        ghost: [0.12, 0.5, (t, n) => 0.5 * wave(205, t) * exp(-50 * t) + n * 0.8 * exp(-46 * t)],
        rim: [0.09, 0.3, (t, n) => wave(1720, t) * exp(-95 * t) + 0.8 * wave(520, t) * exp(-70 * t) + n * 0.3 * exp(-300 * t)],
        hat: [0.09, 0.93, (t, n) => (clang(t, 11) * 0.6 + n) * exp(-62 * t)],
        open: [0.42, 0.93, (t, n) => (clang(t, 11) * 0.6 + n) * exp(-9 * t)],
        ride: [0.7, 0.9, (t, n) => (clang(t, 9) * 0.5 + n * 0.45) * exp(-6 * t) + n * exp(-120 * t) + 0.09 * wave(3110, t) * exp(-7 * t)],
        crash: [1.2, 0.82, (t, n) => (clang(t, 7.3) * 0.35 + n) * (0.7 * exp(-4 * t) + 0.5 * exp(-16 * t))],
        tom: [0.42, 0, (t, n) => falling(108, 0.6, 26, t) * exp(-9.5 * t) + 0.22 * wave(181, t) * exp(-20 * t) + n * 0.25 * exp(-150 * t)],
        // No snare on it, no click to it, and a hand moving about behind.
        skin: [0.5, 0, (t, n) => falling(74, 0.5, 18, t) * exp(-9 * t) + 0.35 * wave(139, t) * exp(-16 * t) + n * 0.16 * exp(-70 * t)],
      } as const satisfies Record<Drum, readonly [number, number, (t: number, noise: number) => number]>
    )[name];
    const buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
    const out = buffer.getChannelData(0);
    // \`thin\` is how much of the bottom is taken out of the noise, or of the whole of a cymbal.
    let low = 0;
    let peak = 0;
    const all = thin > 0.8;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      const n = Math.random() * 2 - 1;
      const x = all ? f(t, n) : n;
      low += (x - low) * (all ? thin : 0.4);
      const v = all ? x - low : f(t, thin ? n - low * thin : low);
      out[i] = v * Math.min(1, (out.length - i) / 400);
      peak = Math.max(peak, Math.abs(v));
    }
    for (let i = 0; i < out.length; i++) out[i] /= peak;
    this.drums.set(name, buffer);
    return buffer;
  }

  /** Nobody hits a thing the same way twice. */
  private hit(name: Drum, at: number, vel: number, rate = 1, side = 0): void {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.piece(name);
    s.playbackRate.value = rate * (0.985 + Math.random() * 0.03);
    const g = this.ctx!.createGain();
    g.gain.value = vel * (0.88 + Math.random() * 0.24);
    s.connect(g);
    g.connect(this.sides[side + 1]);
    s.start(at);
    this.count(at, at + s.buffer.duration / rate);
  }

  /** Some people a long way off, all on one note and none of them quite. One second, that joins up. */
  private voices(): AudioBuffer {
    if (this.choir) return this.choir;
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(2, rate, rate);
    const loud = [1, 0.42, 0.3, 0.12, 0.05, 0.03];
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      loud.forEach((vel, h) => {
        for (const off of [-1, 0, 1]) {
          // A whole hertz at a time, or the ends won't meet.
          const w = (2 * Math.PI * (SUNG * (h + 1) + off * (1 + (h >> 1)))) / rate;
          const k = 2 * Math.cos(w);
          const start = (ch * 2.1 + h * 1.7 + off * 2.6) % 6.283;
          let [a, b] = [Math.sin(start - w), Math.sin(start - 2 * w)];
          for (let i = 0; i < out.length; i++) {
            const v = k * a - b;
            b = a;
            a = v;
            out[i] += v * vel * 0.24;
          }
        }
      });
    }
    this.choir = buffer;
    return buffer;
  }

  private hold(gain: AudioParam, until: number): void {
    const t = this.ctx!.currentTime;
    this.held = this.held.filter((h) => h.until > t);
    this.held.push({ gain, until });
  }

  /** Everybody stop for breath. The next place is in another key, and mustn't find them still at this one. */
  private release(): void {
    if (this.ctx) for (const { gain } of this.held) {
      gain.cancelScheduledValues(this.ctx.currentTime);
      gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
    this.held = [];
  }

  /** Slow to come and slow to go. */
  private sing(midi: number, at: number, vel: number, dur: number, to: AudioNode, swell = dur * 0.3): void {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.voices();
    s.loop = true;
    s.playbackRate.value = hz(midi) / SUNG;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.setTargetAtTime(vel, at, swell / 2.5);
    g.gain.setTargetAtTime(0, at + dur, 0.12);
    if (to === this.layers.pad) this.hold(g.gain, at + dur + 0.5);
    s.connect(g);
    g.connect(to);
    s.start(at, Math.random());
    s.stop(at + dur + 0.55);
    // First to go: nobody is looking at them.
    this.count(at, at + dur + 0.55, vel * 0.4, this.damp(g.gain, s));
  }

  /**
   * Blown. The breath arrives before the note does, a long one starts to waver, and the ornaments aren't
   * notes, only fingers: a flick up on the way in, that and one down in the middle, or a slide.
   */
  private blow(who: "whistle" | "pipes", mode: Mode, { step, turn }: Note, at: number, dur: number, vel: number, to: AudioNode): void {
    const ctx = this.ctx!;
    const f = hz(tone(mode, LEAD, step));
    const [above, below] = [hz(tone(mode, LEAD, step + 1)), hz(tone(mode, LEAD, step - 1))];
    const o = ctx.createOscillator();
    o.setPeriodicWave(this.reeds[who]);
    const go = (to: number, t: number) => o.frequency.setTargetAtTime(to, at + t, 0.004);
    o.frequency.setValueAtTime(turn === "/" ? f * 0.9 : turn ? above : f, at);
    if (turn === "/") o.frequency.exponentialRampToValueAtTime(f, at + 0.11);
    if (turn === "^" || turn === "~") go(f, 0.035);
    if (turn === "~") for (const [to, t] of [[above, 0.34], [f, 0.4], [below, 0.66], [f, 0.71]]) go(to, dur * t);
    const waver = ctx.createGain();
    waver.gain.setValueAtTime(0, at + Math.min(0.2, dur * 0.4));
    waver.gain.linearRampToValueAtTime(who === "whistle" ? 13 : 5, at + dur);
    this.wobble.connect(waver);
    waver.connect(o.detune);
    o.onended = () => this.wobble.disconnect(waver);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.setTargetAtTime(vel, at, 0.009);
    g.gain.setTargetAtTime(vel * 0.8, at + 0.06, 0.3);
    g.gain.setTargetAtTime(0, at + dur, 0.025);
    this.hold(g.gain, at + dur);
    o.connect(g);
    g.connect(to);
    o.start(at);
    o.stop(at + dur + 0.16);
    this.count(at, at + dur + 0.16);
    if (who === "whistle") this.hiss("bandpass", f * 2, 1.4, vel * 0.3, at, 0.018, Math.min(0.4, dur), to);
  }

  /** A drum with a pitch: it starts sharp, as skins do, and settles on the note. */
  private skin(f: number, at: number, vel: number, decay: number, to: AudioNode): void {
    this.osc("sine", f * 2.1, at, decay, this.env(vel, at, 0.001, decay, to), f, 0.045);
    this.osc("sine", f * 3.2, at, decay * 0.4, this.env(vel * 0.3, at, 0.001, decay * 0.35, to), f * 1.5, 0.04);
  }

  /** A wooden bar. The second of its two notes is two octaves up, and gone almost at once. */
  private wood(f: number, at: number, vel: number, decay: number, to: AudioNode): void {
    this.osc("sine", f, at, decay, this.env(vel, at, 0.001, decay, to));
    this.osc("sine", f * 4, at, decay * 0.3, this.env(vel * 0.42, at, 0.001, decay * 0.28, to));
    this.osc("sine", f * 9.8, at, 0.03, this.env(vel * 0.14, at, 0.001, 0.024, to));
  }

  /** The edge of a stroke. */
  private edge(at: number, vel: number, to: AudioNode): void {
    this.hiss("bandpass", 3100, 0.8, vel, at, 0.001, 0.022, to);
    this.hiss("bandpass", 1500, 1.2, vel * 0.7, at, 0.001, 0.04, to);
  }

  /** Strings stopped with the side of the hand: these notes of the chord, from \`low\` up. */
  private chug(low: number, notes: readonly number[], at: number, vel: number, ring: number, send = 0.12): void {
    const bar = this.barAt(at);
    // No two strokes are quite the same.
    const lean = vel * (0.94 + Math.random() * 0.12);
    notes.forEach((k, i) => this.pluck(voice(bar, low, k), at + i * 0.006, lean * (1 - i * 0.16), this.lead, ring, send, 1 + (Math.random() - 0.5) * 0.004));
  }

  /** The root of the chord that is sounding, or another note of it, for things that aren't strings. */
  private chordal(low: number, k = 0): number {
    return hz(voice(this.barAt(this.ctx!.currentTime), low, k));
  }

  private barAt(t: number): Bar {
    while (this.bars.length > 1 && this.bars[1].t <= t) this.bars.shift();
    return this.bars[0].bar;
  }

  private modeAt(t: number): Mode {
    return this.barAt(t).mode;
  }

  /** A note of the mode that is sounding now, for everything that isn't the band. */
  private deg(d: number, octave = 0): number {
    return hz(tone(this.modeAt(this.ctx!.currentTime), 48 + 12 * octave, d));
  }

  private get sixteenth(): number {
    return 60 / SCORE[this.mood].bpm / 4;
  }

  /** The time, unless this one has only just been heard: two of anything at once are one, not twice as loud. */
  private once(name: string): number | null {
    const t = this.now();
    if (t === null || t - (this.lately.get(name) ?? -1) < 0.08) return null;
    this.lately.set(name, t);
    return t;
  }

  private now(): number | null {
    return this.ctx && this.ctx.state === "running" ? this.ctx.currentTime : null;
  }

  // --- the player's melody ----------------------------------------------------------------------

  /**
   * The \`k\`th bell of \`n\`. Only bells have notes in them, and every one is higher than the one before. A
   * jingle runs up off the top of it, and it is a longer one the nearer you are to the last. One that has
   * been rung already says its own again, with a shorter jingle; and one that hasn't had its rest is a hand
   * laid on a ringing bell, the more so the less of a bounce there was in it (\`give\`).
   */
  ring(k: number, n: number, x: number, fresh: boolean, give = 1): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    const step = climb(this.mood, k, n);
    const f = tone(m, LEAD, step);
    const out = this.pan(x, this.sfx);
    const lean = this.leaning.gain;
    lean.cancelScheduledValues(t);
    lean.setTargetAtTime(0.42, t, 0.012);
    lean.setTargetAtTime(1, t + 0.22, 0.2);
    const jingle = (d: number, i: number, vel: number) => this.mallet(hz(tone(m, LEAD, step + d)), t + 0.055 + i * 0.062, vel, 0.5, out, 0.5);
    this.edge(t, 0.12, out);
    if (!fresh) {
      const open = Math.max(0, give * 1.8 - 0.8);
      this.pluck(f, t, 0.24 + 0.16 * open, this.lead, 0.1 + 0.9 * open, 0.25 * open);
      this.mallet(hz(f), t, 0.08 + 0.1 * open, 0.2 + open, out, 0.4 * open);
      if (open > 0.5) [4, 7].forEach((d, i) => jingle(d, i, 0.09 * open));
      return;
    }
    // Two strings, a hair apart, for the shimmer, and the bell itself on top.
    this.pluck(f, t, 0.56, this.lead, 1.5, 0.3);
    this.pluck(f, t + 0.011, 0.2, this.lead, 1.2, 0.2, 1.0035);
    this.mallet(hz(f), t, 0.2, 1.6, out, 0.5);
    [4, 7, 9, 11].slice(0, 2 + Math.round((2 * k) / Math.max(1, n - 1))).forEach((d, i) => jingle(d, i, 0.12 - i * 0.012));
    // Home again. It has its octave under it.
    if (k === n - 1) this.pluck(tone(m, LEAD, step - 7), t, 0.36, this.lead, 1.6, 0.3);
  }

  /** Anything else you strike: in tune with the band, and always the same, so it never sounds like getting anywhere. */
  knock(on: "king" | "shield" | "mote" | "shot" | "steel", x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.5, out);
    if (on === "king") {
      this.chug(CHORDS, [0, 1, 2], t, 0.37, 0.13);
      this.skin(this.chordal(CHORDS), t, 0.42, 0.18, out);
    } else if (on === "shield") {
      // Glass in the way: shorter, and with a chink to it.
      this.chug(CHORDS, [0, 2], t, 0.44, 0.06);
      this.mallet(this.chordal(CHORDS + 36, 1), t, 0.1, 0.2, out, 0.3);
      this.skin(this.chordal(CHORDS), t, 0.3, 0.1, out);
    } else if (on === "steel") {
      this.chug(RHYTHM, [0, 2], t, 0.43, 0.09);
      const f = this.chordal(RHYTHM + 12);
      for (const p of [1, 2.76, 5.4]) this.osc("triangle", f * p, t, 0.26, this.env(0.17 / p, t, 0.001, 0.24, out));
    } else {
      const big = on === "mote";
      this.chug(RHYTHM, [0, 2], t, big ? 0.42 : 0.37, 0.08);
      this.wood(this.chordal(RHYTHM + (big ? 0 : 12), big ? 0 : 1), t, big ? 0.42 : 0.3, 0.2, out);
    }
  }

  /** A plate coming off his shield. Thin glass. */
  chip(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("highpass", 5200, 0.7, 0.2, t, 0.001, 0.09, this.sfx);
    [0, 0.034, 0.081].forEach((d, i) => this.hiss("bandpass", 3600 + i * 900, 7, 0.34 - i * 0.07, t + d, 0.001, 0.09, this.sfx));
  }

  /** Away along its rail. */
  zip(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1300, 3, 0.8, t + 0.03, 0.03, 0.2, out, 3600);
    for (let i = 0; i < 5; i++) this.wood(this.chordal(RHYTHM + 24), t + 0.05 + i * 0.034, 0.24, 0.04, out);
  }

  /** One layer off something that takes a few strikes. A shell, cracking. */
  husk(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.022, 0.051, 0.094].forEach((d, i) => this.hiss("bandpass", 1400 + ((i * 37) % 5) * 420, 2.4, 1.1 - i * 0.2, t + d, 0.001, 0.035, out));
    this.wood(this.chordal(RHYTHM, 1), t, 0.5, 0.14, out);
  }

  /** A floor with a hole under it: a big drum, and it is tighter the less of it there is left. */
  drum(left: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    this.edge(t, 0.4, this.pan(x, this.sfx));
    this.chug(CHORDS, [0, 1], t, 0.4, 0.12);
    this.skin(this.chordal(CHORDS, Math.max(0, 2 - left)), t, 0.6, 0.34, this.sfx);
    this.husk(x);
  }

  /** The \`k\`th bell of \`n\`, falling quiet; or a piece of the clock going out. Always one lower than the last. */
  quiet(k: number, n: number): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(hz(tone(this.modeAt(t), LEAD, climb(this.mood, k, n))), t, 0.12, 0.2, this.sfx, 0.2);
    this.hiss("bandpass", 1900, 2, 0.12, t, 0.001, 0.035, this.sfx);
  }

  /** The last of them. It all goes at once, and the whole band comes in through the gap. */
  breach(): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    this.hush(0.1, 0.42);
    this.release();
    this.room(18);
    [0, 4, 7, 11, 16].forEach((d, i) => this.pluck(tone(m, 40, d), t + i * 0.012, 0.36, this.lead, 1.5, 0.5));
    // Glass, falling: a handful of bright pieces, none of them on the beat.
    for (let i = 0; i < 5; i++) this.mallet(this.deg(18 - i * 1 + (i % 3) * 2, 2), t + 0.07 + i * 0.06 + Math.random() * 0.02, 0.07, 0.4, this.sfx, 0.6);
    this.osc("sine", 140, t, 0.5, this.env(0.6, t, 0.002, 0.42, this.sfx), 38);
    this.hiss("highpass", 3600, 0.6, 0.3, t, 0.001, 0.5, this.sfx, 7800);
  }

  /**
   * It closes round him again: down, and shut. If it cost him something (\`spent\`) the band breaks off too, and
   * comes back somewhere else; and once he is down to his \`last\` it doesn't hold anything back.
   */
  guard(n: number, spent = false, last = false): void {
    const t = this.now();
    if (t === null) return;
    this.last = last;
    if (spent) {
      this.cued = { place: SCORE[this.mood].form.length - 1, t };
      this.hole = 2;
    }
    this.hiss("bandpass", 420, 1.4, 0.3, t, 0.26, 0.08, this.sfx, 3200);
    for (let i = 0; i < Math.min(n, 11); i++) this.mallet(this.deg(Math.min(n, 11) - i + 3, 1), t + i * 0.028, 0.06, 0.2, this.sfx, 0.3);
    const at = t + 0.32;
    for (const m of [1, 1.5, 2.76]) this.osc("triangle", 196 * m, at, 0.5, this.env(0.15 / m, at, 0.001, 0.42, this.sfx));
    this.osc("sine", 120, at, 0.3, this.env(0.4, at, 0.002, 0.26, this.sfx), 48);
  }

  /** Nothing in the way of it this time. The whole chord, low down, and let go of. */
  wound(deep: boolean): void {
    const t = this.now();
    if (t === null) return;
    this.edge(t, 0.55, this.sfx);
    this.chug(CHORDS, deep ? [0, 1, 2, 4] : [0, 1, 2], t, deep ? 0.36 : 0.32, deep ? 0.42 : 0.24, 0.25);
    this.skin(this.chordal(BASS + 5), t, deep ? 0.42 : 0.4, deep ? 0.3 : 0.2, this.sfx);
    this.hiss("bandpass", 900, 0.8, deep ? 0.5 : 0.36, t, 0.001, 0.09, this.sfx, 380);
    if (deep) this.mallet(this.chordal(CHORDS + 24, 0), t, 0.12, 0.5, this.sfx, 0.5);
  }

  /** Something heavy, moving out of the way. */
  slide(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("lowpass", 340, 1.2, 0.5, t + 0.05, 0.05, 0.42, this.sfx, 170);
    this.osc("sine", 74, t + 0.42, 0.3, this.env(0.5, t + 0.42, 0.002, 0.26, this.sfx), 40);
  }

  /** He is beaten here. The band stops dead, and one enormous chord is left ringing over the hole. */
  phrase(): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    this.hush(0.05, 0.9);
    [0, 4, 8, 9, 13, 16, 18].forEach((d, i) => this.pluck(tone(m, 40, d), t + i * 0.014, 0.4, this.lead, 1.8, 0.6));
    [14, 18, 20].forEach((d, i) => this.mallet(hz(tone(m, LEAD, d)), t + 0.14 + i * 0.09, 0.07, 1.6, this.sfx, 0.8));
    // And under it, while he listens, the floor moves and the chord doesn't.
    [4, 8, 9, 13].forEach((d) => this.sing(tone(m, LEAD, d), t + 0.1, 0.045, 1.9, this.sfx, 0.7));
    this.pluck(tone(m, BASS, 5), t + 0.95, 0.5, this.sfx, 1.3, 0.4);
    this.osc("sine", 110, t, 0.9, this.env(0.6, t, 0.004, 0.8, this.sfx), 41);
    this.hiss("highpass", 5000, 0.5, 0.1, t, 0.004, 0.9, this.sfx);
  }

  /** What was shut is open: the same thing, in passing. */
  mend(): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    [4, 8, 9, 13, 15].forEach((d, i) => this.pluck(tone(m, 52, d), t + i * 0.02, 0.3, this.lead, 1.2, 0.5));
    this.hiss("highpass", 6000, 0.5, 0.06, t, 0.004, 0.4, this.sfx);
  }

  private hush(to: number, s: number): void {
    const t = this.ctx!.currentTime;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(to, t);
    this.duck.gain.setValueAtTime(to, t + s * 0.6);
    this.duck.gain.linearRampToValueAtTime(1, t + s);
  }

  /** \`k\` bells, and you came down, and they have all to be rung again: two damped steps from wherever it had got to. */
  dropped(k: number, n: number): void {
    const t = this.now();
    if (t === null || k < 2) return;
    const from = climb(this.mood, k - 1, n);
    const m = this.modeAt(t);
    this.pluck(tone(m, LEAD, from - 2), t, 0.24, this.lead, 0.05);
    this.pluck(tone(m, LEAD, from - 4), t + 0.09, 0.24, this.lead, 0.05);
  }

  // --- the player's body --------------------------------------------------------------------------

  /** Breath, and a finger drawn up a string: home to the fifth, or from there to the octave. */
  jump(double: boolean): void {
    const t = this.now();
    if (t === null) return;
    const [from, to] = double ? [this.deg(4, 1), this.deg(7, 1)] : [this.deg(0, 1), this.deg(4, 1)];
    this.osc("sine", from, t, 0.13, this.env(0.24, t, 0.006, 0.12, this.sfx), to, 0.07);
    this.hiss("bandpass", 900, 0.8, 0.12, t, 0.008, 0.08, this.sfx, 2200);
  }

  land(hard: number): void {
    const t = this.now();
    if (t === null) return;
    this.skin(this.chordal(CHORDS), t, 0.16 + hard * 0.2, 0.12, this.sfx);
    this.hiss("bandpass", 700, 0.8, 0.12 + hard * 0.12, t, 0.001, 0.05, this.sfx, 420);
  }

  dash(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 600, 0.9, 0.62, t, 0.012, 0.17, this.sfx, 2800);
    this.osc("sine", this.deg(7, 1), t, 0.16, this.env(0.12, t, 0.01, 0.14, this.sfx), this.deg(0, 1));
  }

  /** Air. If it lands there will be something to hear, so this is only as loud as a miss. */
  swing(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 2600, 1, 0.34, t, 0.012, 0.085, this.sfx, 900);
  }

  /** Two strings that don't agree, and the wind knocked out of you. */
  hurt(): void {
    const t = this.now();
    if (t === null) return;
    const root = voice(this.barAt(t), RHYTHM, 0);
    [0, 1, 6].forEach((d, i) => this.pluck(root - 12 + d, t + i * 0.012, 0.24, this.lead, 0.2, 0.3, 0.985));
    this.skin(hz(root - 13), t, 0.6, 0.3, this.sfx);
    this.hiss("lowpass", 1500, 0.7, 0.5, t, 0.001, 0.16, this.sfx, 220);
    this.hush(0.15, 0.9);
  }

  shatter(): void {
    const t = this.now();
    if (t === null) return;
    [7, 5, 2, 0].forEach((d, i) => this.mallet(this.deg(d, 2), t + i * 0.1, 0.2, 0.7, this.sfx, 0.4));
    this.hiss("highpass", 3000, 0.7, 0.2, t, 0.001, 0.35, this.sfx);
  }

  heal(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(4, 3), t + 0.32, 0.12, 0.6, this.sfx, 0.4);
    this.mallet(this.deg(7, 3), t + 0.4, 0.14, 0.9, this.sfx, 0.4);
  }

  // --- the king -------------------------------------------------------------------------------------

  /** A warning always sounds before anything that can hurt: one low organ breath. */
  warn(d = 0): void {
    const t = this.now();
    if (t === null) return;
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(260, t);
    lp.frequency.exponentialRampToValueAtTime(1100, t + 0.4);
    lp.connect(this.env(0.13, t, 0.12, 0.35, this.sfx));
    for (const det of [0.997, 1.004]) this.osc("sawtooth", this.deg(d, 0) * det, t, 0.5, lp);
  }

  /** The pipes speak: the lanes he fires are the chord you hear. */
  chord(lanes: readonly number[]): void {
    const t = this.now();
    if (t === null) return;
    const out = this.env(0.17, t, 0.006, 0.55, this.sfx);
    out.connect(this.hall);
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(3600, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.5);
    lp.connect(out);
    const bar = this.barAt(t);
    lanes.forEach((_, i) => {
      this.osc("square", hz(voice(bar, CHORDS, i)), t, 0.6, lp);
      this.osc("sawtooth", hz(voice(bar, CHORDS + 12, i + 2)) * 1.003, t, 0.6, lp);
    });
    this.osc("sine", 90, t, 0.4, this.env(0.5, t, 0.002, 0.35, this.sfx), 40);
  }

  /** The moment he stops choosing. Whatever is amber now is where it will be. */
  lock(): void {
    const t = this.now();
    if (t === null) return;
    this.wood(this.chordal(RHYTHM + 24), t, 0.26, 0.07, this.sfx);
    this.wood(this.chordal(RHYTHM + 24, 1), t + 0.07, 0.22, 0.07, this.sfx);
  }

  /** Something very heavy going past on the end of a string, loudest half way. */
  swoop(s: number): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 240, 0.8, 0.6, t, s * 0.5, s * 0.42, this.sfx, 900);
    const f = this.chordal(CHORDS);
    this.osc("sine", f * 0.75, t, s, this.env(0.18, t, s * 0.5, s * 0.45, this.sfx), f * 1.5, s * 0.5);
  }

  /** Your own jump, an octave down and a good deal heavier. */
  spring(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", this.deg(0, 0), t, 0.24, this.env(0.5, t, 0.01, 0.22, this.sfx), this.deg(4, 0), 0.12);
    this.osc("triangle", this.deg(0, 1), t, 0.16, this.env(0.14, t, 0.01, 0.14, this.sfx), this.deg(4, 1), 0.1);
    this.hiss("bandpass", 500, 0.8, 0.4, t, 0.01, 0.16, this.sfx, 1500);
  }

  /** One turn of a wheel over boards. */
  rumble(hard: number): void {
    const t = this.now();
    if (t === null) return;
    this.skin(this.chordal(BASS + 5), t, 0.2 + 0.24 * hard, 0.1, this.sfx);
    this.hiss("bandpass", 520, 0.9, 0.2 + 0.24 * hard, t, 0.004, 0.06, this.sfx, 300);
  }

  /** One of his points, going into the floor, and shivering there. */
  stake(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.5, out);
    this.skin(this.chordal(CHORDS), t, 0.6, 0.16, out);
    this.wood(this.chordal(RHYTHM), t, 0.34, 0.2, out);
    for (let i = 0; i < 4; i++) this.osc("triangle", this.chordal(RHYTHM, 2) * (i % 2 ? 1.03 : 0.98), t + 0.03 + i * 0.05, 0.05, this.env(0.1 - i * 0.02, t + 0.03 + i * 0.05, 0.002, 0.045, out));
  }

  slam(): void {
    const t = this.once("slam");
    if (t === null) return;
    this.osc("sine", 130, t, 0.6, this.env(0.75, t, 0.002, 0.5, this.sfx), 32);
    this.hiss("lowpass", 900, 0.6, 0.55, t, 0.001, 0.32, this.sfx, 120);
  }

  rush(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 300, 0.7, 0.95, t, 0.03, 0.4, this.sfx, 1700);
    this.osc("sine", this.chordal(BASS + 5), t, 0.4, this.env(0.24, t, 0.04, 0.34, this.sfx), this.chordal(CHORDS));
  }

  break(): void {
    const t = this.now();
    if (t === null) return;
    this.slam();
    const out = this.env(0.2, t, 0.01, 1.4, this.sfx);
    out.connect(this.hall);
    for (const d of [0, 1, 4]) this.osc("sawtooth", this.deg(d, -1), t, 1.5, out, this.deg(d, -1) * 0.5);
  }

  bell(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(0, 0), t, 0.5, 3.2, this.sfx, 0.9);
    this.mallet(this.deg(4, 0) * 1.004, t, 0.2, 2.4, this.sfx, 0.6);
  }

  /** One of his points breaking away: the scale, coming back down. */
  shed(i: number): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(10 - i, 2), t, 0.24, 1.3, this.sfx, 0.6);
  }

  /** One of his points pushing out: the scale going up, in his voice. */
  grow(i: number): void {
    const t = this.now();
    if (t === null) return;
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.2);
    const out = this.env(0.24, t, 0.003, 0.22, this.sfx);
    lp.connect(out);
    out.connect(this.hall);
    this.osc("sawtooth", this.deg(i, 0) * 0.94, t, 0.25, lp, this.deg(i, 0), 0.05);
    this.hiss("bandpass", 1300, 1.2, 0.26, t, 0.001, 0.05, this.sfx);
  }

  toss(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 900, 1.3, 0.5, t, 0.01, 0.3, this.sfx, 3000);
    this.osc("triangle", this.chordal(RHYTHM + 12), t, 0.24, this.env(0.26, t, 0.004, 0.22, this.sfx), this.chordal(RHYTHM + 12, 1));
  }

  /** His own point, put back where it came from. */
  returned(): void {
    const t = this.now();
    if (t === null) return;
    this.slam();
    for (const d of [0, 4, 9]) this.mallet(this.deg(d, 1), t, 0.2, 1.1, this.sfx, 0.4);
    this.edge(t, 0.5, this.sfx);
    this.chug(CHORDS, [0, 1, 2, 4], t, 0.5, 0.4, 0.3);
  }

  // --- his court: paper, all of them ------------------------------------------------------------------------

  /** The frog, pressing itself flat. */
  squat(x: number): void {
    const t = this.once("squat");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.06, 0.11, 0.15].forEach((d, i) => this.hiss("bandpass", 1500 - i * 200, 4, 1.9, t + d, 0.004, 0.035, out));
    this.osc("triangle", 260, t, 0.2, this.env(0.22, t, 0.03, 0.15, out), 170);
  }

  /** And off. A bent card, let go. */
  hop(x: number): void {
    const t = this.once("hop");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.card(t, 0.5, out, 330);
    this.osc("triangle", 210, t, 0.15, this.env(0.44, t, 0.004, 0.13, out), 560, 0.1);
    this.hiss("bandpass", 1300, 0.9, 1.1, t, 0.012, 0.11, out, 3200);
  }

  /** And down, on its stomach. */
  plop(x: number): void {
    const t = this.once("plop");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.skin(130, t, 0.4, 0.12, out);
    this.hiss("bandpass", 1200, 0.8, 1.6, t, 0.001, 0.05, out, 700);
  }

  /** You came down on it while it was flat. It has been waiting all its life for this. */
  fling(x: number): void {
    const t = this.once("fling");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.6, out);
    this.skin(this.chordal(CHORDS), t, 0.45, 0.2, out);
    this.card(t, 0.6, out, 380);
    // Boing: a ruler on the edge of a desk, being let further and further in.
    const o = this.ctx!.createOscillator();
    const shake = this.ctx!.createOscillator();
    const wide = this.ctx!.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.4);
    shake.frequency.setValueAtTime(17, t);
    shake.frequency.linearRampToValueAtTime(34, t + 0.45);
    wide.gain.setValueAtTime(420, t);
    wide.gain.exponentialRampToValueAtTime(60, t + 0.45);
    shake.connect(wide);
    wide.connect(o.detune);
    o.connect(this.env(0.72, t, 0.004, 0.44, out));
    for (const q of [o, shake]) {
      q.start(t);
      q.stop(t + 0.5);
      this.count(t, t + 0.5);
    }
    this.hiss("bandpass", 700, 0.8, 2.6, t + 0.02, 0.05, 0.38, out, 4200);
    this.crackle(t + 0.05, 0.3, 4, 3000, 0.7, out);
  }

  /** The dart, with its nose up: a paper wing starting to buzz. */
  sight(x: number): void {
    const t = this.once("sight");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    for (let i = 0; i < 7; i++) this.hiss("bandpass", 1700 + i * 170, 5, 0.5 + i * 0.12, t + 0.5 * (1 - (1 - i / 7) ** 1.7), 0.003, 0.03, out);
  }

  /** And down its line. It takes \`s\` seconds, and it is loudest where it is lowest. */
  dive(x: number, s: number): void {
    const t = this.once("dive");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1100, 1.6, 1.1, t, s * 0.45, s * 0.4, out, 3000);
    this.osc("triangle", 680, t, s, this.env(0.1, t, s * 0.45, s * 0.4, out), 300, s * 0.55);
  }

  /** One sail of the pinwheel going by, and how fast. */
  sail(speed: number, x: number): void {
    const t = this.once("sail");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1100 + 1500 * speed, 3, 0.35 + 0.8 * speed, t, 0.003, 0.03, out);
    this.osc("triangle", 300 + 260 * speed, t, 0.03, this.env(0.05 + 0.1 * speed, t, 0.001, 0.026, out));
  }

  /** A lot of air, all at once and then for \`s\` seconds. */
  gust(x: number, s: number): void {
    const t = this.once("gust");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 480, 0.6, 1.5, t, 0.08, s * 0.9, out, 900);
    this.hiss("bandpass", 1500, 0.9, 0.6, t, 0.05, s * 0.7, out, 2600);
    this.crackle(t + 0.05, s * 0.7, 6, 2600, 0.35, out);
  }

  /** One small foot, on a bell it has its wings round. */
  shuffle(x: number): void {
    const t = this.once("shuffle");
    if (t === null) return;
    this.hiss("bandpass", 1500 + Math.random() * 500, 2.5, 0.22, t, 0.006, 0.035, this.pan(x, this.sfx));
  }

  /** All wings and no going anywhere. */
  flutter(x: number): void {
    const t = this.once("flutter");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.075, 0.14, 0.2, 0.26].forEach((d, i) => this.hiss("bandpass", 1500 - i * 110, 1.1, 1 - i * 0.14, t + d, 0.012, 0.04, out, 800));
  }

  /** What it thinks of you. */
  rude(x: number): void {
    const t = this.once("rude");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "bandpass";
    lp.frequency.value = 900;
    lp.Q.value = 0.8;
    lp.connect(out);
    // Two lips, or whatever it has: a flap of paper opening and shutting too slowly to be a note.
    [0, 0.031, 0.06, 0.09, 0.121, 0.154, 0.19, 0.229, 0.272].forEach((d, i) => this.osc("sawtooth", 172 - i * 6, t + d, 0.02, this.env(0.8 - i * 0.04, t + d, 0.002, 0.02, lp), 118));
    this.hiss("bandpass", 1900, 0.8, 0.5, t, 0.03, 0.26, out, 1200);
  }

  /** Paper hands taking hold. */
  grip(x: number): void {
    const t = this.once("grip");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.09, 0.18].forEach((d, i) => this.card(t + d, 0.3, out, 330 + i * 60));
  }

  /** Round once, all together, skirts out, in \`s\` seconds. */
  whirl(x: number, s: number): void {
    const t = this.once("whirl");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    for (let i = 0; i < 6; i++) this.hiss("bandpass", i % 2 ? 1700 : 1100, 1.2, 1.3 - i * 0.1, t + (i * s) / 6.5, s * 0.07, s * 0.1, out, i % 2 ? 1100 : 1900);
  }

  // --- and what they were before ----------------------------------------------------------------------------------

  /** Very small, and pleased to see you. */
  hello(x: number): void {
    const t = this.once("hello");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 520, t, 0.07, this.env(0.17, t, 0.006, 0.055, out), 790);
    this.osc("sine", 640, t + 0.1, 0.1, this.env(0.2, t + 0.1, 0.006, 0.08, out), 1050);
  }

  cheer(x: number): void {
    const t = this.once("cheer");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 560, t, 0.13, this.env(0.12, t, 0.01, 0.11, out), 1120, 0.09);
    this.hiss("bandpass", 2400, 1.4, 0.4, t, 0.004, 0.04, out);
  }

  wince(x: number): void {
    const t = this.once("wince");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 760, t, 0.13, this.env(0.12, t, 0.008, 0.11, out), 430);
  }


  pop(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", this.chordal(RHYTHM), t, 0.13, this.env(0.4, t, 0.002, 0.11, this.sfx), this.chordal(RHYTHM, 2), 0.07);
    this.hiss("bandpass", 900, 1.2, 0.26, t, 0.001, 0.07, this.sfx);
  }

  thud(): void {
    const t = this.now();
    if (t === null) return;
    this.skin(this.chordal(CHORDS), t, 0.5, 0.18, this.sfx);
    this.hiss("bandpass", 700, 0.8, 0.24, t, 0.001, 0.05, this.sfx, 420);
  }

  /** How it ends: the riff from home, all of it, let ring. */
  resolve(i: number): void {
    const t = this.now();
    if (t === null) return;
    const m = SCORE.home.form[0].bars[0].mode;
    const d = SCORE.home.riff[i];
    this.pluck(tone(m, LEAD, d), t, 0.5, this.lead, 1.8, 0.7);
    this.mallet(hz(tone(m, LEAD, d)), t, 0.1, 2.4, this.sfx, 0.7);
    if (i === 7) [0, 4, 8, 9, 13, 16].forEach((q, k) => this.pluck(tone(m, 41, q), t + 0.02 + k * 0.03, 0.36, this.lead, 1.8, 0.7));
  }

  // --- paper, thread, and a bow ----------------------------------------------------------------------------------

  /** Paper: a few small dry noises where one long one would sound like the sea. */
  private crackle(at: number, dur: number, grains: number, f: number, vel: number, to: AudioNode): void {
    for (let i = 0; i < grains; i++) this.hiss("bandpass", f * (0.7 + Math.random() * 0.9), 1.3, vel * (0.6 + Math.random() * 0.4), at + (dur * (i + Math.random() * 0.8)) / grains, 0.002, 0.018 + Math.random() * 0.022, to);
  }

  /** A knuckle on card. */
  private card(at: number, vel: number, to: AudioNode, f = 300): void {
    this.osc("sine", f * 1.5, at, 0.07, this.env(vel, at, 0.001, 0.06, to), f, 0.03);
    this.hiss("bandpass", 1900, 0.8, vel * 2.2, at, 0.001, 0.034, to);
  }

  private lastStrain = -1;
  /** A bowstring being pulled down by someone standing on it: \`pull\` goes from 0 to 1. Called every few ticks. */
  strain(pull: number, x: number): void {
    const t = this.now();
    // The tighter it is, the quicker it ticks.
    if (t === null || t - this.lastStrain < 0.11 - 0.06 * pull) return;
    this.lastStrain = t;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", (700 + 1100 * pull) * (0.94 + Math.random() * 0.12), 5, 1.6 + 3 * pull, t, 0.004, 0.035, out);
    this.osc("triangle", 150 + 110 * pull, t, 0.06, this.env(0.12 + 0.16 * pull, t, 0.006, 0.05, out), 164 + 126 * pull);
  }

  /** And let go of. The thump of it, the string shivering, and the air you have just been thrown through. */
  twang(power: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    const p = 0.55 + 0.45 * Math.min(1, power);
    this.edge(t, 0.4 * p, out);
    this.skin(this.chordal(CHORDS), t, 0.7 * p, 0.2, out);
    for (const [k, vel] of [[0, 0.52], [1, 0.3]]) {
      const string = this.pluck(voice(this.barAt(t), CHORDS, k), t, vel * p, this.lead, 0.5 + 0.35 * p, 0.25);
      // It goes sharp as it is let go, and shakes itself still.
      const shiver = this.ctx!.createOscillator();
      const depth = this.ctx!.createGain();
      shiver.frequency.setValueAtTime(27, t);
      shiver.frequency.linearRampToValueAtTime(15, t + 0.6);
      depth.gain.setValueAtTime(95 * p, t);
      depth.gain.exponentialRampToValueAtTime(1, t + 0.6);
      shiver.connect(depth);
      depth.connect(string.detune);
      shiver.start(t);
      shiver.stop(t + 0.7);
      string.playbackRate.setValueAtTime(1.12, t);
      string.playbackRate.exponentialRampToValueAtTime(1, t + 0.07);
    }
    this.hiss("bandpass", 620, 0.9, 1.5 * p, t + 0.012, 0.03, 0.3, out, 3600);
    this.hiss("highpass", 5200, 0.6, 0.3 * p, t + 0.05, 0.08, 0.3, out);
  }

  /** Shears coming together. */
  snip(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 2600, 2, 1.5, t, 0.05, 0.02, out, 5600);
    const at = t + 0.062;
    for (const m of [1, 1.51, 2.3]) this.osc("triangle", 1870 * m, at, 0.09, this.env(0.24 / m, at, 0.001, 0.08, out));
    this.edge(at, 1.1, out);
    this.card(at, 0.4, out, 420);
  }

  /** A press coming down through paper. */
  punch(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.skin(96, t, 0.5, 0.2, out);
    this.card(t, 0.8, out, 340);
    this.hiss("bandpass", 2300, 0.7, 3, t + 0.006, 0.001, 0.05, out, 900);
    // What it cut out, dropping.
    this.card(t + 0.15, 0.18, out, 520);
    this.card(t + 0.2, 0.1, out, 600);
  }

  /** A needle going through, and pulling its thread after it. */
  stitch(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 940, t, 0.05, this.env(0.5, t, 0.001, 0.04, out), 300, 0.03);
    this.hiss("bandpass", 3000, 1.1, 2, t, 0.001, 0.018, out);
    this.hiss("bandpass", 900, 4, 2.4, t + 0.025, 0.05, 0.09, out, 2900);
  }

  /** Something folded coming undone, gladly. The \`k\`th of a few. */
  unfold(k: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.crackle(t, 0.13, 4, 2500 + 220 * k, 2, out);
    this.wood(this.chordal(RHYTHM + 12), t, 0.55, 0.12, out);
    this.wood(this.chordal(RHYTHM + 12, 1), t + 0.07, 0.55, 0.14, out);
    this.osc("sine", 420, t + 0.02, 0.14, this.env(0.26, t + 0.02, 0.02, 0.1, out), 880, 0.12);
  }

  /** A big page turning over. */
  flap(x: number): void {
    const t = this.once("flap");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 420, 0.7, 1.5, t, 0.12, 0.2, out, 1500);
    this.crackle(t + 0.05, 0.2, 5, 2300, 1, out);
    this.skin(84, t + 0.27, 0.4, 0.14, out);
    this.hiss("bandpass", 1100, 0.8, 1.5, t + 0.27, 0.001, 0.07, out, 500);
  }

  /** Something being folded up. */
  fold(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 2600, 1.1, 1.3, t, 0.03, 0.06, out, 1500);
    this.card(t + 0.085, 0.55, out);
    // The nail run along the crease.
    this.hiss("bandpass", 3300, 2.4, 1, t + 0.13, 0.03, 0.05, out, 4300);
  }

  /** The hard top of a bell, knocked off. */
  cap(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.8, out);
    this.wood(this.chordal(RHYTHM + 12, 1), t, 0.85, 0.12, out);
    // And away across the floor.
    [0.1, 0.17, 0.215, 0.245].forEach((d, i) => this.wood(860 + i * 60, t + d, 0.32 - i * 0.06, 0.035, out));
  }

  /** A bell that can't be rung yet, or not from there, or not before the others. Not a punishment. */
  deny(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    // A thumb in the bell's mouth: "nuh-uh".
    const f = this.chordal(RHYTHM + 12);
    [0, 0.12].forEach((d, i) => {
      this.osc("sine", f * (i ? 0.92 : 1.1), t + d, 0.1, this.env(0.6 - i * 0.08, t + d, 0.008, 0.08, out), f * (i ? 0.72 : 0.98));
      this.osc("triangle", f * (i ? 1.84 : 2.2), t + d, 0.06, this.env(0.36, t + d, 0.006, 0.05, out), f * (i ? 1.44 : 1.96));
    });
  }

  /** The scene showing you which order: bell \`k\` of \`n\`, played softly by itself. */
  cue(k: number, n: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    const f = tone(this.modeAt(t), LEAD, climb(this.mood, k, n));
    this.pluck(f, t, 0.2, this.lead, 0.9, 0.4, 1, "harp");
    this.mallet(hz(f), t, 0.09, 1, this.pan(x, this.sfx), 0.6);
  }

  /** He has had one bar too many taken off him, and he is not having it. */
  roar(): void {
    const t = this.now();
    if (t === null) return;
    // Brass, blown too hard: it opens as it gets louder, and he runs out of breath before it runs out of him.
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 1;
    lp.frequency.setValueAtTime(260, t);
    lp.frequency.exponentialRampToValueAtTime(3800, t + 0.28);
    lp.frequency.exponentialRampToValueAtTime(320, t + 1.15);
    const out = this.env(0.36, t, 0.16, 1.05, this.sfx);
    out.connect(this.hall);
    lp.connect(out);
    for (const k of [0, 1, 2]) {
      const f = this.chordal(CHORDS + 12, k);
      const o = this.ctx!.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f * 0.8, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.02, t + 0.2);
      o.frequency.setValueAtTime(f * 1.02, t + 0.7);
      o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 1.2);
      o.connect(lp);
      o.start(t);
      o.stop(t + 1.25);
    }
    // And a sheet of something torn right down the middle.
    this.hiss("bandpass", 900, 0.7, 1.4, t + 0.04, 0.22, 0.7, this.sfx, 2400);
    this.crackle(t + 0.06, 0.8, 9, 2100, 1.8, this.sfx);
    this.osc("sine", 96, t, 1, this.env(0.36, t, 0.05, 0.85, this.sfx), 42);
  }

  /** A place standing itself up out of the page. */
  popup(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 380, 0.7, 1.3, t, 0.16, 0.2, this.sfx, 1700);
    [0.06, 0.13, 0.19, 0.24, 0.28].forEach((d, i) => {
      this.card(t + d, 0.36 + i * 0.05, this.pan(260 + ((i * 370) % 520), this.sfx), 240 + i * 46);
      this.hiss("bandpass", 1700 + i * 260, 1.3, 0.9, t + d, 0.002, 0.03, this.sfx);
    });
    this.skin(98, t + 0.34, 0.32, 0.2, this.sfx);
  }

  /**
   * The \`i\`th side of a box coming up, of six. Card, and very quietly under it the long way home: down the
   * scale over six, four, one, two, five; and then there.
   */
  box(i: number): void {
    const t = this.now();
    if (t === null) return;
    const { mode } = SCORE.home.form[0].bars[0];
    this.hush(0.25, 2.4);
    this.card(t, 0.16, this.sfx);
    this.hiss("bandpass", 2600, 1.1, 0.4, t, 0.03, 0.06, this.sfx, 1500);
    const root = [5, 3, 0, 1, 4, 0][i];
    const at = t + 0.09;
    const last = i === 5;
    // The one before the last leans on the fourth, and only then lets go of it.
    const over = [[9, 11], [10, 12], [9, 11], [8, 10], [7, 8], [4, 9]][i];
    this.pluck(tone(mode, 36, root), at, 0.17, this.lead, last ? 1.8 : 1.3, 0.5, 1, "harp");
    over.forEach((d, j) => this.pluck(tone(mode, LEAD, d), at + 0.05 + j * 0.045, 0.1, this.lead, 1.5, 0.5, 1, "harp"));
    const top = [11, 10, 9, 8, 7, 7][i];
    this.mallet(hz(tone(mode, LEAD, top)), at + 0.12, 0.07, last ? 2.6 : 1.1, this.sfx, 0.7);
    if (i === 4) this.mallet(hz(tone(mode, LEAD, 6)), at + 0.46, 0.055, 0.9, this.sfx, 0.7);
    if (last) [7, 11, 14].forEach((d, j) => this.pluck(tone(mode, LEAD, d), at + 0.2 + j * 0.05, 0.11, this.lead, 1.7, 0.6, 1, "harp"));
  }

  tick(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(4, 2), t, 0.16, 0.16, this.sfx, 0.2);
  }

  // --- the band ----------------------------------------------------------------------------------------

  /** Move to another part of the score. It starts from the top, on the beat, \`after\` seconds from now. */
  enter(m: Mood, after = 0): void {
    if (m === this.mood && this.playing) return;
    this.release();
    this.mood = m;
    this.playing = true;
    this.step = 0;
    this.hole = (SCORE[m].alone ?? -1) + 1;
    this.place = this.pass = -1;
    this.cued = null;
    this.last = false;
    this.turn(SCORE[m], true);
    if (this.ctx) {
      const t = this.ctx.currentTime + 0.06 + after;
      this.nextStep = t;
      this.bars = [this.bars[0], { t, bar: this.section.bars[0] }];
      this.echo.delayTime.setTargetAtTime(this.sixteenth * 3, t, 0.05);
    }
    this.applyMood();
  }

  /** The band stops. Whatever was ringing rings. */
  still(): void {
    this.playing = false;
    this.release();
    this.applyMood();
  }

  /** His shield is down, and the band has the tune until it is up again. It comes in from the top, through the gap. */
  solo(on: boolean): void {
    if (on === this.let) return;
    this.let = on;
    if (!on || !this.ctx) return;
    this.cued = { place: 0, t: this.ctx.currentTime + 0.25 };
    this.hole = 0;
  }

  /** The band opens up as the chain climbs and closes when it breaks. */
  setChain(n: number): void {
    if (n === this.chain) return;
    this.chain = n;
    if (this.playing) this.stirred = true;
    else this.applyMood();
  }

  private applyMood(t = this.ctx?.currentTime ?? 0): void {
    if (!this.ctx) return;
    this.stirred = false;
    const c = Math.min(8, this.chain) / 8;
    const quiet = this.mood === "title" || this.mood === "home";
    const set = (g: AudioParam, v: number, tau: number) => g.setTargetAtTime(this.playing ? v : 0, t, this.playing ? tau : 0.12);
    const up = c > 0 ? 0.08 : 0.25;
    set(this.layers.bass.gain, quiet ? 0.46 * c : 0.46, 0.08);
    set(this.layers.drums.gain, this.mood === "title" ? 0.4 * Math.max(0, c - 0.25) : quiet ? 0.2 : 0.28 + 0.16 * c, 0.08);
    // The other guitars sit back for whoever has the tune.
    const room = this.singing ? 0.68 : 1;
    set(this.layers.tap.gain, quiet ? 0.4 : (0.28 + 0.24 * c) * room, up);
    set(this.layers.weave.gain, quiet ? 0 : 0.34 * Math.max(0, c - 0.25) * room, up);
    set(this.layers.chords.gain, quiet ? 0.42 : 0.3 + 0.14 * c, 0.1);
    set(this.layers.pad.gain, quiet ? 0 : 0.5, 0.2);
    set(this.layers.tune.gain, 1, 0.05);
    this.bandTone.frequency.setTargetAtTime(quiet ? 3200 : 2200 + 7000 * c * c, t, up);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.playing) return;
    const zone = SCORE[this.mood];
    if (this.nextStep < ctx.currentTime - 0.2) this.nextStep = ctx.currentTime + 0.05;
    while (this.nextStep < ctx.currentTime + 0.12) {
      // Told to go somewhere else, they stop dead until there is a beat to go on. The gap is a real one.
      if (!this.cued || (this.nextStep >= this.cued.t && this.step % zone.foot === 0)) this.playStep(zone, this.step, this.nextStep);
      this.step++;
      this.nextStep += this.sixteenth;
    }
  }

  /** On to the next eight bars or so: what comes next, or where it has been told to go, or somewhere to wait. */
  private turn(z: Zone, idle: boolean): void {
    this.from = this.step;
    if (this.cued) this.place = this.cued.place;
    else if (z.calm && idle && this.section !== z.calm) {
      this.section = z.calm;
      return;
    } else this.place = (this.place + 1) % z.form.length;
    if (this.place === 0 && !this.cued) this.pass++;
    this.cued = null;
    this.section = z.form[this.place];
  }

  private playStep(z: Zone, step: number, t: number): void {
    const len = barLength(z);
    if (this.cued) this.turn(z, false);
    else if ((step - this.from) % len === 0) {
      const over = step - this.from >= len * this.section.bars.length;
      if (over || (this.section === z.calm && this.chain > 2)) this.turn(z, over && this.chain < 2 && !this.let);
    }
    const { section, layers, last } = this;
    const { bars, tap, weave, walk } = section;
    const n = Math.floor((step - this.from) / len);
    const s = (step - this.from) % len;
    const bar = bars[n];
    const next = bars[(n + 1) % bars.length];
    const calm = section === z.calm;
    // Nobody else about: one guitar, and it is cold.
    const cold = calm && z.waits;
    const six = this.sixteenth;
    const high = this.chain >= 4 || last;
    if (s === 0) {
      if (this.bars[this.bars.length - 1].bar !== bar) this.bars.push({ t, bar });
      const sings = !!section.tune && (this.let || calm || !z.waits);
      if (sings !== this.singing) this.stirred = true;
      this.singing = sings;
      if (this.hole > 0) this.hole--;
      // Every other time round, the drums get out of the way for two bars.
      else if (n === 4 && this.pass % 2 > 0 && !calm && !this.let) this.hole = 2;
    }

    let group = 0;
    let at = 0;
    while (at + z.groups[group] <= s) at += z.groups[group++];
    const accent = s === at;
    if (accent && this.stirred) this.applyMood(t);
    // Everybody stops, just before it comes round again, and the drums fall through the hole.
    const end = n === bars.length - 1;
    const stop = end && group === z.groups.length - 1 && this.place === z.form.length - 1 && !calm && !!section.fill;

    // The second guitar: a shape in eighths. Once you are well up, the other hand fills in between.
    const eighth = s >> 1;
    const cell = tap[((step - this.from) >> 1) % tap.length];
    if (!stop && cell !== null) {
      const touch = calm ? (cold ? "pick" : "harp") : this.chain < 2 && z.waits ? "mute" : "pick";
      if (s % 2 === 0) this.pluck(voice(bar, RHYTHM, cell), t, accent ? 0.42 : 0.3, layers.tap, six * (calm ? 9 : tap[(((step - this.from) >> 1) + 1) % tap.length] === null ? 4 : 2.6), 0, 1, touch);
      else if (high && !calm && this.mood !== "home") this.pluck(voice(bar, RHYTHM, (cell + 2) % 6), t, 0.16, layers.tap, six * 0.9);
    }
    // And the third, going round at its own length.
    if (weave && s % 2 === 0 && !stop && this.chain > 2) {
      const k = weave[((step - this.from) >> 1) % weave.length];
      if (k !== null) this.pluck(voice(bar, RHYTHM, k), t, 0.3, layers.weave, six * 3, 0, 1.0015);
    }

    this.melody(z, s, bar, section.tune?.[n], !!section.overheard?.includes(n), t);

    // The chord, once, let ring. Then one push on the way out of the bar.
    if (s === 0) {
      if (!calm) (section.tune ? [0, 3, 4, 6] : [0, 1, 3, 4, 6]).forEach((k, i) => this.pluck(voice(bar, CHORDS, k), t + i * 0.011, i ? 0.24 : 0.3, layers.chords, six * (len - 4)));
      if (!section.tune) for (const k of [1, 3, 4]) this.osc("triangle", hz(voice(bar, CHORDS + 12, k)), t, six * len, this.env(0.05, t, six * 3, six * (len - 3), layers.chords));
      else if (!cold) (z.lead === "pipes" ? [0, 1, 2] : calm ? [0, 1, 4, 6] : [1, 3, 4]).forEach((k) => this.sing(this.pad(z, bar, k), t, calm ? 0.11 : 0.075, six * len - 0.1, layers.pad));
    } else if (accent && group === z.groups.length - 1 && !calm && !stop) [1, 3, 4].forEach((k, i) => this.pluck(voice(bar, CHORDS, k), t + i * 0.008, 0.2, layers.chords, six * 1.6));

    if (walk && s % 2 === 0 && walk[eighth] !== null) this.low(voice(bar, BASS, walk[eighth]), t, six * 7);
    if (section.kit.length) this.beat(z, step, s, n, end, high, bar, next, t);
  }

  /** The tune, if somebody is playing it. If nobody is, then only the note each bar of it leans on, from a long way off. */
  private melody(z: Zone, s: number, bar: Bar, notes: readonly Note[] | undefined, overheard: boolean, t: number): void {
    if (!notes) return;
    const { tune, pad } = this.layers;
    const six = this.sixteenth;
    if (!this.singing) {
      const b = bone(notes);
      // Harmonics, an octave up: somebody working it out for themselves.
      const q = overheard && notes.find((o) => o.at === s);
      if (q) this.pluck(tone(bar.mode, LEAD, q.step) + 12, t, 0.34, this.guitar, q.len * six + 0.2, 0.4, 1, "harp");
      if (s === 0 && b) this.sing(tone(bar.mode, LEAD, b.step), t, 0.13, six * (barLength(z) - 2), pad);
      return;
    }
    const note = notes.find((q) => q.at === s);
    if (!note) return;
    const { step, turn } = note;
    const dur = note.len * six;
    const midi = tone(bar.mode, LEAD, step);
    if (z.lead === "whistle" || z.lead === "pipes") {
      this.blow(z.lead, bar.mode, note, t, dur - (note.len > 2 ? 0.03 : 0.012), z.lead === "whistle" ? 0.115 : 0.14, tune);
    } else {
      const touch = z.lead === "harp" ? "harp" : "pick";
      if (turn === "^") this.pluck(tone(bar.mode, LEAD, step + 1), t - 0.045, 0.22, this.guitar, 0.04);
      const vel = (s === 0 || note.len > 5 ? 0.62 : 0.5) * (z.lead === "harp" ? 0.7 : 0.8);
      for (const [late, v, bend] of [[0, vel, 1], [0.011, vel * 0.42, 1.0035]]) {
        const string = this.pluck(midi, t + late, v, this.guitar, dur + six * 0.6, 0.25, bend, touch);
        if (turn !== "/") continue;
        string.playbackRate.setValueAtTime(bend * 0.891, t + late);
        string.playbackRate.exponentialRampToValueAtTime(bend, t + late + 0.09);
      }
      // The octave, touched and not pressed.
      if (note.len > 5) this.pluck(midi + 12, t + 0.004, 0.13, this.guitar, dur, 0.4, 1, "harp");
    }
    // Second time round it isn't alone.
    if (this.pass % 2 > 0 && this.section !== z.calm && note.len > 3) {
      const under = [2, 3, 4].map((d) => step - d).find((d) => [0, 2, 4].includes((((d - bar.on) % 7) + 7) % 7))!;
      const near = z.climb.some((c) => Math.abs(tone(bar.mode, LEAD, c) - tone(bar.mode, LEAD, under)) === 1);
      if (!near) this.pluck(tone(bar.mode, LEAD, under), t + 0.018, 0.3, this.guitar, dur, 0.2);
    }
  }

  /** What the choir sings: the chord. Except with pipes about, when it is the drone, whatever the chord thinks. */
  private pad(z: Zone, bar: Bar, k: number): number {
    return z.lead === "pipes" ? tone(bar.mode, CHORDS + 7, [0, 4, 7][k]) : voice(bar, CHORDS + 12, k);
  }

  private low(midi: number, t: number, ring: number): void {
    this.pluck(midi, t, 0.62, this.layers.bass, ring);
    this.osc("sine", hz(midi), t, 0.34, this.env(0.34, t, 0.004, 0.32, this.layers.bass));
  }

  private beat(z: Zone, step: number, s: number, n: number, end: boolean, high: boolean, bar: Bar, next: Bar, t: number): void {
    const { kit, fill, ride } = this.section;
    const len = barLength(z);
    const six = this.sixteenth;
    // Coming back in from a hole takes a fill as well.
    const filling = !!fill && (end || this.hole === 1);
    const part = filling ? fill[Math.max(0, this.pass) % fill.length] : kit[n % kit.length];
    const out = this.hole > 0 && s > 0 && !(filling && s >= len >> 1);
    const char = part[s];
    // Bass and kick are one instrument: root, fifth, octave, and then a step away from wherever it is going.
    if (char === "k" || char === "b") {
      const kicks = (q: string) => q.split(/[kb]/).length - 1;
      const nth = kicks(part.slice(0, s));
      const from = voice(bar, BASS, 0);
      const to = voice(next, BASS, 0);
      const leaving = kicks(part.slice(s + 1)) === 0;
      if (!out) this.low(nth === 0 ? from : leaving ? to + (from > to ? 2 : -2) : voice(bar, BASS, nth % 2 ? 1 : 2), t, six * 3.4);
    }
    if (out) return;
    if (char !== ".") {
      const [name, vel, rate, side] = KIT[char];
      this.hit(name, t, vel * (filling && char !== "g" ? 0.75 + (0.35 * s) / len : 1), rate, side);
    }
    if (s === 0 && ((n === 0 && high && fill) || this.hole)) this.hit("crash", t, 0.3, 1, -1);
    // The cymbal counts straight through the bar lines. Whatever the bar is, this is where your foot goes.
    if (step % z.foot === 0) this.hit(ride && high ? "ride" : "hat", t, ride && high ? 0.28 : 0.42, 1, 1);
    else if (step % 2 === 0) this.hit("hat", t, 0.23, 1.06, 1);
    else if (high && !filling && char === ".") this.hit("hat", t, 0.085, 1.1, 1);
  }
}

export const audio = new Audio();
`,"src/game/carton.ts":`import type { Game } from "./game";
import { audio } from "./audio";
import { FLOOR } from "./tuning";

/**
 * Six squares, laid out as a cross and folded up. This is only how far along that is, and who is in it: the
 * order of things is in game.ts, and what it looks like in render/carton.ts.
 */

/** One of the six, on its way to its place, and then opening out flat. */
export interface Sheet {
  from: [number, number];
  /** Seconds since it set off; less than nothing until then. */
  t: number;
}

/** Somebody in it. */
export interface Guest {
  in: boolean;
  /** Along from the middle, and how far their head is above the rim: 0 not at all, 1 enough to see out. */
  x: number;
  to: number;
  up: number;
  want: number;
  v: number;
  lookX: number;
  lookY: number;
  blink: number;
}

/** Seconds in the air, and then seconds opening out. */
export const FLIGHT = 0.6;
export const OPENING = 0.5;
/** Bottom, left, right, back, front, lid. */
export const SIDES = 6;

const guest = (x: number): Guest => ({ in: false, x, to: x, up: 0, want: 0, v: 0, lookX: 0, lookY: 0, blink: 1 });

export class Carton {
  here = false;
  x = 330;
  size = 94;
  sheets: Sheet[] = [];
  /** How far up each side is, 0 to 1, where it is going, and its spring. */
  readonly up = [1, 1, 1, 1, 1, 1];
  readonly to = [1, 1, 1, 1, 1, 1];
  private readonly v = [0, 0, 0, 0, 0, 0];
  /** How shut the lid would be, with nobody in the way of it. */
  cover = 1;
  /** Squashed by whoever has just landed in it, or on the floor beside it. */
  sq = 0;
  sqV = 0;
  /** Was somebody standing on the floor, last tick? */
  private stood = true;
  him = guest(-21);
  you = guest(21);

  constructor(private readonly g: Game) {}

  /** Off the thread, one after another, to wherever each of them belongs. */
  lay(from: readonly [number, number][]): void {
    this.here = true;
    this.x = 330;
    this.size = 94;
    this.sheets = from.map(([x, y], i) => ({ from: [x, y], t: -i * 0.16 }));
    this.up.fill(0);
    this.to.fill(0);
    this.cover = 0;
    this.v.fill(0);
    this.him = guest(0);
    this.you = guest(21);
  }

  /** Already made. On the title, with nobody in it that you can see; or after everything, with both of you. */
  stand(x: number, size: number, guests: boolean): void {
    this.here = true;
    this.x = x;
    this.size = size;
    this.sheets = [];
    for (const a of [this.up, this.to]) a.fill(1);
    this.v.fill(0);
    this.him = guest(-21);
    this.you = guest(21);
    if (guests) for (const q of [this.him, this.you]) Object.assign(q, { in: true, up: 1, want: 1 });
    this.cover = 1;
  }

  /** Every sheet flat on the ground. */
  get laid(): boolean {
    return this.sheets.every((s) => s.t > FLIGHT + OPENING);
  }

  /** Somebody has dropped in. */
  receive(q: Guest): void {
    q.in = true;
    q.up = 1.4;
    q.v = -9;
    this.jog(5);
  }

  jog(v: number): void {
    this.sqV += v;
    this.v[5] -= v * 0.5;
  }

  /** Where somebody has to get to, to be in it. */
  get mouth(): [number, number] {
    return [this.x, FLOOR - this.size * 1.1];
  }

  update(dt: number): void {
    if (!this.here) return;
    const { g } = this;
    // The lid isn't stuck down.
    const down = !!g.player.ground;
    if (g.scene === "title" && down && !this.stood && Math.abs(g.player.x - this.x) < 300) this.jog(3);
    this.stood = down;
    for (const [i, s] of this.sheets.entries()) {
      const was = s.t;
      s.t += dt;
      if (was < FLIGHT && s.t >= FLIGHT) {
        audio.unfold(i, this.x);
        g.air.push(this.x, FLOOR - 30, 160, -60, 160);
      }
    }
    for (let i = 0; i < SIDES; i++) {
      this.v[i] += ((this.to[i] - this.up[i]) * 240 - this.v[i] * 17) * dt;
      this.up[i] += this.v[i] * dt;
      // Card doesn't go through card.
      if (this.up[i] > 1.04) [this.up[i], this.v[i]] = [1.04, this.v[i] * -0.3];
    }
    this.sqV += (-300 * this.sq - 13 * this.sqV) * dt;
    this.sq += this.sqV * dt;
    // The lid is only resting on whoever has their head up.
    const heads = [this.him, this.you].map((q) => (q.in ? q.up : 0));
    this.to[5] = Math.min(this.cover, 1 - 0.4 * Math.max(0, ...heads));
    if (g.scene === "done" && !this.you.in) {
      // He watches what you get up to.
      const [dx, dy] = [g.player.x - this.x, g.player.y - this.mouth[1]];
      const d = Math.hypot(dx, dy) || 1;
      this.him.lookX += (dx / d - this.him.lookX) * 0.15;
      this.him.lookY += (dy / d - this.him.lookY) * 0.15;
    }
    for (const q of [this.him, this.you]) {
      q.v += ((q.want - q.up) * 190 - q.v * 15) * dt;
      q.up += q.v * dt;
      q.x += (q.to - q.x) * (1 - Math.exp(-9 * dt));
      q.blink -= dt;
      if (q.blink < -0.12) q.blink = 1.6 + Math.random() * 3;
    }
  }
}
`,"src/game/faces.ts":`import { audio } from "./audio";
import { Carton } from "./carton";
import type { Game } from "./game";
import { Strand } from "./strand";

/** One in the air, between him and your thread, or on its way back to him. */
export interface Leaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  /** Over and over: which side of it you can see. */
  turn: number;
  size: number;
  /** How red it still is. */
  red: number;
  t: number;
  /** Which way it goes first. */
  way: number;
  /** He is taking it back. */
  his: boolean;
}

const GAP = 15;
/** Seconds they take to find you again. */
const BACK = 0.7;

/**
 * Six fights, and each of them gives back one square, the last of what he took to make himself bigger. A box
 * has six faces. Nobody says so until the end.
 */
export class Faces {
  /** How many you have, and how many of those have been threaded. */
  n = 0;
  on = 0;
  leaves: Leaf[] = [];
  /** What they are on. Two points for the thread, and one for each of them. */
  tail = new Strand(0, 0, 8, GAP, 0.93);
  readonly carton: Carton;
  /** Which side of you it is on, sliding from one to the other. */
  private side = -1;
  private tieX = 0;
  private tieY = 0;
  /** 1 when it is tied to you; less while it is catching up. */
  private back = 1;
  /** Let go of. Seconds since. */
  slack = 0;

  constructor(private readonly g: Game) {
    this.carton = new Carton(g);
  }

  /** How many he is without. */
  get missing(): number {
    return this.n + this.leaves.filter((q) => q.his).length;
  }

  /** A fight is won: one comes loose from him, here. */
  win(x: number, y: number): void {
    const { player: p } = this.g;
    if (!this.n++) this.follow(p.x, p.y);
    this.leaves.push({ x, y, vx: 420 * (Math.sign(p.x - x) || 1), vy: -330, a: 0.4, turn: 0, size: 46, red: 1, t: 0, way: Math.sign(p.x - x) || 1, his: false });
  }

  /** The whole of it somewhere else, at once. */
  private follow(x: number, y: number): void {
    this.tail.shift(x - this.tieX, y - this.tieY);
    [this.tieX, this.tieY] = [x, y];
  }

  /** For somebody who has done all this before: he has to have them again, to begin with. */
  take(): void {
    const { carton: c, g } = this;
    if (!c.here) return;
    c.here = false;
    for (let i = 0; i < 6; i++) this.leaves.push({ x: c.x + (i - 2.5) * 12, y: c.mouth[1] + 40, vx: (i - 2.5) * 130, vy: -520 - (i % 3) * 90, a: i, turn: i, size: 34, red: 0, t: -i * 0.07, way: i % 2 ? 1 : -1, his: true });
    audio.flap(c.x);
    g.air.push(c.x, c.mouth[1], 0, -700, 260);
  }

  /** The far end of what you are trailing. */
  get end(): [number, number] {
    return [this.tail.x[this.on + 1], this.tail.y[this.on + 1]];
  }

  /** Off the thread, all of them, and the thread off you. */
  untie(): void {
    const { tail } = this;
    this.carton.lay(Array.from({ length: 6 }, (_, i) => [tail.x[i + 2], tail.y[i + 2]]));
    this.on = 0;
    this.slack = 0.01;
  }

  update(dt: number): void {
    const { g } = this;
    const { player: p } = g;
    this.carton.update(dt);
    for (const q of this.leaves) this.drift(q, dt);
    this.leaves = this.leaves.filter((q) => q.t < 9);
    if (this.slack) this.slack += dt;
    if (!this.n) return;

    this.side += (-p.face - this.side) * Math.min(1, 11 * dt);
    const [x, y] = [p.x + this.side * 19, p.y - 7 - p.bob];
    if (p.dead) this.back = 0;
    else if (!this.slack) {
      // They wait where you were, and then they come and find you.
      this.back = Math.min(1, this.back + dt / BACK);
      const k = this.back ** 3;
      if (k === 1 && Math.hypot(x - this.tieX, y - this.tieY) > 200) this.follow(x, y);
      this.tieX += (x - this.tieX) * k;
      this.tieY += (y - this.tieY) * k;
    }
    this.tail.step(this.tieX, this.tieY, dt, g.air, p.dead || this.slack ? 700 : 480);
    // It lies along the floor behind you, when there is one.
    const floor = p.ground;
    if (!floor) return;
    const { x: tx, y: ty } = this.tail;
    for (let i = 1; i < tx.length; i++) if (tx[i] > floor.x && tx[i] < floor.x + floor.w) ty[i] = Math.min(ty[i], floor.y + floor.dip - 6);
  }

  /** Down like a leaf, folding itself up as it goes; and then it knows where it is going. */
  private drift(q: Leaf, dt: number): void {
    const { tail, g } = this;
    q.t += dt;
    if (q.t < 0) return;
    const k = Math.exp(-3 * dt);
    const swing = Math.sin(q.t * 4.6);
    q.vx = q.vx * k + swing * q.way * 640 * dt;
    q.vy = q.vy * k + (330 - Math.abs(swing) * 170) * dt;
    q.a += (swing * q.way * 0.55 - q.a) * 5 * dt;
    q.turn += (2.2 + 2.6 * Math.abs(swing)) * dt;
    if (!q.his) q.red = Math.max(0, 1.25 - q.t / 1.2);
    const small = q.his ? 34 : q.t < 0.85 ? 46 : q.t < 1.3 ? 23 : 12;
    if (small < q.size - 4 && q.size === Math.round(q.size)) audio.fold(q.x);
    q.size = Math.abs(q.size - small) < 0.5 ? small : q.size + (small - q.size) * Math.min(1, 18 * dt);

    const { king } = g;
    const slot = this.on + 2;
    const [tx, ty] = q.his ? [king.x, king.y] : [tail.x[slot], tail.y[slot]];
    const pull = (q.t - (q.his ? 0.35 : 1.4)) * (q.his ? 16 : 7);
    if (pull > 0) {
      const u = 1 - Math.exp(-pull * dt);
      q.vx *= 1 - u;
      q.vy *= 1 - u;
      q.x += (tx - q.x) * u;
      q.y += (ty - q.y) * u;
    }
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (pull <= 0 || Math.hypot(tx - q.x, ty - q.y) > (q.his ? 30 : 7)) return;
    q.t = 9;
    if (q.his) {
      king.struck(0, 0, 0);
      return;
    }
    this.on++;
    audio.stitch(q.x);
    // A tug.
    for (let i = 2; i < tail.y.length; i++) tail.y[i] += 5;
    g.fx.burst(q.x, q.y, 3, g.theme.text, 120);
  }

  shift(dx: number, dy: number): void {
    this.tail.shift(dx, dy);
    this.tieX += dx;
    this.tieY += dy;
    for (const q of this.leaves) {
      q.x += dx;
      q.y += dy;
    }
  }

  clear(): void {
    this.n = this.on = this.slack = 0;
    this.leaves.length = 0;
    this.back = 1;
    this.carton.here = false;
  }
}
`,"src/game/foes.ts":`import type { Bell, Slab } from "./arena";
import { audio } from "./audio";
import type { Game } from "./game";
import { BONE, mix } from "./palette";
import type { Box, Dir } from "./player";
import { clampX } from "./shots";
import { Strand } from "./strand";
import { FLOOR, L, LANES, R, SPIKE_Y, T, laneMid } from "./tuning";

/**
 * His court. Each was a little square, and he has folded it into something with more points than that. Knock one
 * back into shape and it undoes itself, and is on your side: see kin.ts.
 *
 * frog      squats, and hops at you. Land on it while it is squashed flat and it throws you to the ceiling.
 * dart      glides about, lines you up, and swoops. Its back is as good as a bell.
 * crane     has its wings round a bell, and won't let you have it.
 * pinwheel  winds itself up, and blows. It can't hurt you with that, and it can be ridden.
 * dolls     cut from one sheet, holding hands. Each you let go looks for the others.
 *
 * Everything that is going to come at you is laid down in amber first, all the way to where it ends.
 */
export type Kind = "dart" | "frog" | "pinwheel" | "crane" | "dolls";
type At = [number, number];

/** One of a chain of them. */
export interface Doll {
  x: number;
  y: number;
  px: number;
  py: number;
}

export interface Foe {
  kind: Kind;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  hp: number;
  r: number;
  /** Nose up or down, or for something that goes round, how far round it is. */
  a: number;
  pa: number;
  /** 1 facing right, -1 left, and in between it is turning round. */
  yaw: number;
  /** How it is banking, or for a crane how high its wings are. */
  roll: number;
  age: number;
  flash: number;
  alive: boolean;
  /** Where he let go of it. */
  fromX: number;
  fromY: number;
  homeX: number;
  homeY: number;
  /** What it is doing, and for how long it has been. */
  mode: number;
  t: number;
  /** Squash (positive is flat and wide), on a spring, and what it is trying to be. */
  sq: number;
  sqV: number;
  sqTo: number;
  way: number;
  /** All of where it is about to go, how wide that is, and how near it is to going: 0 to 1. */
  path: At[];
  wide: number;
  tell: number;
  /** What it is sitting on. */
  seat: Slab | null;
  bell: Bell | null;
  /** Seconds left of whatever face it is pulling. */
  gag: number;
  dolls: Doll[];
  /** How far apart they are. */
  arm: number;
  tail: Strand | null;
}

/** He throws a square of paper, and it is folded before it gets there. */
export const BIRTH = 1.15;
/** So far through showing you, it stops choosing. */
export const LOCK = 0.62;
/** How far a pinwheel blows, and half of how wide. */
export const GUST = { long: 640, half: 66 } as const;

const RADIUS: Record<Kind, number> = { dart: 22, frog: 27, pinwheel: 32, crane: 28, dolls: 20 };
const HP: Record<Kind, number> = { dart: 1, frog: 2, pinwheel: 2, crane: 2, dolls: 3 };
/** How far below the middle of a frog the ground is. */
const FEET = 24;

export type Call = readonly [Kind, number];

export function summon(g: Game, [kind, wanted]: Call): void {
  // Never on top of the player.
  const lane = Math.abs(laneMid(wanted) - g.player.x) < 150 ? LANES - 1 - wanted : wanted;
  const x = laneMid(lane);
  if (kind === "frog") {
    const seat = ledges(g).sort((a, b) => Math.abs(a.x + a.w / 2 - x) - Math.abs(b.x + b.w / 2 - x))[0];
    if (seat) make(g, kind, seat.x + seat.w / 2, seat.y - FEET).seat = seat;
  } else make(g, kind, x, { dart: 440, pinwheel: 800, dolls: 570, crane: 0 }[kind]);
}

/** Somebody to sit on this bell. */
export function perch(g: Game, b: Bell): void {
  make(g, "crane", b.x, b.y - PERCH).bell = b;
}
const PERCH = 32;

function make(g: Game, kind: Kind, homeX: number, homeY: number): Foe {
  const { x, y } = g.king;
  const f: Foe = {
    kind, x, y, px: x, py: y, vx: 0, vy: 0, hp: HP[kind], r: RADIUS[kind], a: 0, pa: 0, yaw: homeX < 500 ? 1 : -1, roll: kind === "pinwheel" ? -Math.PI / 2 : 0,
    age: 0, flash: 0, alive: true, fromX: x, fromY: y, homeX, homeY, mode: 0, t: 0, sq: 0, sqV: 0, sqTo: 0, way: homeX < 500 ? 1 : -1,
    path: [], wide: 0, tell: 0, seat: null, bell: null, gag: 0, dolls: [], arm: 58,
    tail: kind === "dart" || kind === "pinwheel" ? new Strand(x, y, 6, kind === "dart" ? 9 : 8, 0.93) : null,
  };
  if (kind === "dolls") f.dolls = [0, 1, 2].map(() => ({ x, y, px: x, py: y }));
  g.foes.push(f);
  audio.fold(x);
  return f;
}

/** Everything flat enough to sit on. */
const ledges = (g: Game): Slab[] => g.arena.slabs.filter((s) => s.of === "here" && !s.leaving && s.w > 80 && s.y < 940);

/** Every circle of it that can be struck. */
export const bodies = (f: Foe): At[] => (f.kind === "dolls" ? f.dolls.map((d): At => [d.x, d.y]) : [[f.x, f.y]]);

/** Whether touching this point would hurt. Not while it is giddy, or squashed flat, or has its wings round a bell. */
export function stings(f: Foe, x: number, y: number, pad: number): boolean {
  if (f.age < BIRTH || f.kind === "crane" || f.mode === 3 || (f.kind === "frog" && flat(f))) return false;
  return bodies(f).some(([bx, by]) => Math.hypot(bx - x, by - y) < f.r * 0.7 + pad);
}

/** How much of a bounce there is in it. A frog that has been squashed flat has been waiting for this. */
export const springIn = (f: Foe, dir: Dir): number => (dir === "down" && f.kind === "frog" && flat(f) ? 1.42 : 1);
const flat = (f: Foe): boolean => f.mode === 1 || f.mode === 3;

/** Struck, by whatever is in this box. Whether that was the last of it. */
export function struck(g: Game, f: Foe, dir: Dir, out: number, box: Box): boolean {
  f.flash = 0.09;
  f.sqV += dir === "side" ? -7 : 9;
  f.tell = 0;
  if (f.kind === "dolls") return part(g, f, box);
  if (f.kind === "frog") {
    if (springIn(f, dir) > 1) {
      audio.fling(f.x);
      g.fx.ring(f.x, f.y, 20, 150, BONE, 8, 0.4);
      g.air.push(f.x, f.y - 60, 0, -900, 200);
      return true;
    }
    // In the air there is nothing to be squashed against.
    if (f.mode === 2) return true;
    go(f, 3);
    return --f.hp <= 0;
  }
  f.vx += Math.cos(out) * 260;
  f.vy += Math.sin(out) * 260;
  if (--f.hp <= 0) return true;
  if (f.kind === "crane") {
    drop(f);
    audio.flutter(f.x);
    g.fx.burst(f.x, f.y, 6, g.red, 260, -Math.PI / 2, 1.2, 300);
  }
  go(f, f.kind === "crane" ? 2 : 3);
  return false;
}

/** One of them has been let go of. The rest close up. */
function part(g: Game, f: Foe, box: Box): boolean {
  const mid = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  const far = (d: Doll) => Math.hypot(d.x - mid[0], d.y - mid[1]);
  const d = f.dolls.reduce((a, b) => (far(b) < far(a) ? b : a));
  go(f, 3);
  if (--f.hp <= 0) return true;
  f.dolls = f.dolls.filter((q) => q !== d);
  g.kin.free({ ...f, dolls: [d] });
  return false;
}

/** Lets go of whatever it had hold of. For good, if it has been beaten. */
export function drop(f: Foe, forGood = false): void {
  if (!f.bell) return;
  f.bell.held = false;
  if (forGood) f.bell.guard = false;
}

function go(f: Foe, mode: number): void {
  f.mode = mode;
  f.t = 0;
  f.tell = 0;
}

export function stepFoe(g: Game, f: Foe, dt: number): void {
  f.px = f.x;
  f.py = f.y;
  f.pa = f.a;
  for (const d of f.dolls) [d.px, d.py] = [d.x, d.y];
  f.flash = Math.max(0, f.flash - dt);
  f.gag = Math.max(0, f.gag - dt);
  f.sqV += (300 * (f.sqTo - f.sq) - 13 * f.sqV) * dt;
  f.sq += f.sqV * dt;
  f.age += dt;
  if (f.age < BIRTH) {
    // Tossed up, and coming down where he wants it.
    const u = Math.min(1, f.age / (BIRTH * 0.86));
    const e = 1 - (1 - u) ** 2;
    f.x = f.fromX + (f.homeX - f.fromX) * e;
    f.y = f.fromY + (f.homeY - f.fromY) * e - Math.sin(e * Math.PI) * 90;
    for (const d of f.dolls) [d.x, d.y] = [f.x, f.y];
    if (f.age + dt >= BIRTH) {
      f.sqV = 7;
      g.fx.ring(f.x, f.y, f.r, f.r * 2.2, g.red, 4, 0.25);
      audio.pop();
    }
    return;
  }
  f.t += dt;
  MINDS[f.kind](g, f, dt);
}

/** One thing at a time: nothing starts while he is winding up, or another of them is. */
const clear = (g: Game): boolean => g.scene === "fight" && !g.player.dead && !g.king.pipes.length && !g.king.warning && !g.foes.some((f) => f.tell > 0);

/** Show them. \`where\` is asked again until it is fixed. True once, when it is time to go. */
function telling(f: Foe, s: number, wide: number, where: () => At[]): boolean {
  const was = f.tell;
  f.tell = f.t / s;
  f.wide = wide;
  if (was < LOCK || !f.path.length) f.path = where();
  if (was < LOCK && f.tell >= LOCK) {
    audio.lock();
    f.sqV += 5;
  }
  return f.tell >= 1;
}

/** Somewhere along a path, and which way it is going there. */
function along(path: readonly At[], u: number): [number, number, number] {
  const n = path.length - 1;
  const i = Math.min(n - 1, Math.floor(u * n));
  const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
  const t = u * n - i;
  return [ax + (bx - ax) * t, ay + (by - ay) * t, Math.atan2(by - ay, bx - ax)];
}

const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);

const MINDS: Record<Kind, (g: Game, f: Foe, dt: number) => void> = {
  /** Long lazy crossings, and it turns round at each end. Then it stalls, picks a line, and drops down it. */
  dart(g, f, dt) {
    const p = g.player;
    if (f.mode === 0) {
      // Under him, never across him.
      const low = Math.abs(f.x - g.king.x) < 220 ? Math.max(f.homeY, g.king.y + 175) : f.homeY;
      if (f.x < L + 130) f.way = 1;
      if (f.x > R - 130) f.way = -1;
      f.vx = ease(f.vx, f.way * 170, 2.2, dt);
      f.vy = ease(f.vy, (low + Math.sin(f.t * 2.1) * 34 - f.y) * 2.4, 3, dt);
      if (f.t > 2.8 && clear(g)) {
        go(f, 1);
        audio.sight(f.x);
      }
    } else if (f.mode === 1) {
      // Hangs there with its nose up, sliding back a little, like anything about to be let go of.
      const back = f.tell > LOCK ? 60 : 24;
      f.way = Math.abs(p.x - f.x) > 60 && f.tell < LOCK ? Math.sign(p.x - f.x) : f.way;
      f.vx = ease(f.vx, -f.way * back, 5, dt);
      f.vy = ease(f.vy, -back, 5, dt);
      const ready = telling(f, 1.25, 50, () => swoop(f.x, f.y, Math.max(L + 60, Math.min(R - 60, p.x)), Math.min(850, Math.max(f.y + 120, p.y)), f.way));
      if (f.path.length) f.path[0] = [f.x, f.y];
      if (ready) {
        f.mode = 2;
        f.t = 0;
        audio.dive(f.x, 0.95);
      }
    } else if (f.mode === 2) {
      const u = Math.min(1, (f.t / 0.95) ** 1.25);
      const [x, y, a] = along(f.path, u);
      f.vx = (x - f.x) / dt;
      f.vy = (y - f.y) / dt;
      f.way = Math.cos(a) > 0 ? 1 : -1;
      f.tell = 0;
      if (Math.floor(f.t * 20) !== Math.floor((f.t - dt) * 20)) g.air.push(f.x, f.y, f.vx * 0.7, f.vy * 0.7, 150);
      if (u >= 1) {
        // What is left of it carries it up and along.
        f.vx *= 0.4;
        f.vy *= 0.4;
        go(f, 0);
      }
    }
    f.x += f.vx * dt;
    f.y = Math.max(T + 60, f.y + f.vy * dt);
    if (f.mode !== 2) f.x = clampX(g, f.x, 40);
    const v = Math.hypot(f.vx, f.vy);
    const nose = f.mode === 1 ? 0.35 + f.tell * 0.35 : Math.asin(Math.max(-1, Math.min(1, -f.vy / Math.max(120, v))));
    f.a = ease(f.a, nose, f.mode === 2 ? 22 : 6, dt);
    f.yaw = ease(f.yaw, f.way, 5.5, dt);
    // Leans into it: over on one wing in a turn, and flat out in a dive.
    f.roll = ease(f.roll, (f.way - f.yaw) * 0.7 + (f.mode === 2 ? 0.55 : Math.sin(f.t * 1.7) * 0.16), 7, dt);
    f.tail!.step(f.x - Math.cos(f.a) * f.yaw * 30, f.y + Math.sin(f.a) * 30, dt, g.air, 700);
  },

  /** Squat, look, gather, hop. It is flat for a moment every time it comes down. */
  frog(g, f, dt) {
    const p = g.player;
    if (f.mode !== 2) {
      // Whatever it was on has gone.
      if (!f.seat || !ledges(g).includes(f.seat)) {
        f.vy += 1900 * dt;
        f.y += f.vy * dt;
        settle(g, f);
        if (f.y > SPIKE_Y) g.slay(f, -Math.PI / 2);
        return;
      }
      f.x = Math.max(f.seat.x + 20, Math.min(f.seat.x + f.seat.w - 20, f.x + f.seat.dx));
      f.y = f.seat.y + f.seat.dip - FEET;
      f.vx = f.vy = 0;
    }
    if (f.mode === 0) {
      f.sqTo = Math.sin(f.t * 3) * 0.05;
      if (Math.abs(p.x - f.x) > 30) f.way = Math.sign(p.x - f.x);
      if (f.t > 1.5 && clear(g)) {
        go(f, 1);
        audio.squat(f.x);
      }
    } else if (f.mode === 1) {
      f.sqTo = 0.3 + f.tell * 0.2;
      if (telling(f, 1.05, 54, () => hop(g, f))) {
        f.mode = 2;
        f.t = 0;
        f.sqTo = -0.12;
        f.sqV = -9;
        g.dust(f.x, f.y + FEET, 5);
        audio.hop(f.x);
      }
    } else if (f.mode === 2) {
      f.tell = 0;
      const u = Math.min(1, f.t / 0.66);
      const [x, y] = along(f.path, u);
      [f.vx, f.vy] = [(x - f.x) / dt, (y - f.y) / dt];
      [f.x, f.y] = [x, y];
      if (u >= 1) {
        f.vy = 500;
        settle(g, f, 60);
      }
    } else {
      f.sqTo = 0.46;
      if (f.t > (f.hp < HP.frog ? 1.7 : 1)) {
        go(f, 0);
        f.sqV = -5;
      }
    }
  },

  /**
   * Winds itself up, and blows. The wind is as wide as it was drawn, it is strongest close to, and it only moves
   * you: up, if you are over it.
   */
  pinwheel(g, f, dt) {
    const p = g.player;
    // It has its foot in the ground, and can only lean so far.
    const want = Math.max(-2.45, Math.min(-0.69, Math.atan2(Math.min(-1, p.y - f.y), p.x - f.x)));
    f.vx += ((f.homeX - f.x) * 60 - f.vx * 7) * dt;
    f.vy += ((f.homeY - f.y) * 60 - f.vy * 7) * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.mode === 0) {
      f.arm = ease(f.arm, 1.6 + Math.sin(f.t * 1.3), 3, dt);
      f.roll = ease(f.roll, want, 3, dt);
      if (f.t > 2 && clear(g)) {
        go(f, 1);
      }
    } else if (f.mode === 1) {
      f.arm = ease(f.arm, 5 + f.tell * 22, 4, dt);
      if (f.tell < LOCK) f.roll = ease(f.roll, want, 5, dt);
      const [c, s] = [Math.cos(f.roll), Math.sin(f.roll)];
      if (telling(f, 1.35, GUST.half * 2, () => [[f.x + c * 40, f.y + s * 40], [f.x + c * GUST.long, f.y + s * GUST.long]])) {
        f.mode = 2;
        f.t = 0;
        f.vx -= c * 160;
        f.vy -= s * 160;
        audio.gust(f.x, 1.6);
      }
    } else if (f.mode === 2) {
      f.tell = 0;
      f.arm = ease(f.arm, 30, 6, dt);
      gust(g, f, dt);
      if (f.t > 1.6) go(f, 3);
    } else {
      // Giddy.
      f.arm = ease(f.arm, -2, 2, dt);
      if (f.t > 1.5) go(f, 0);
    }
    if (f.mode === 1 && Math.floor((f.a + f.arm * dt) / 1.571) !== Math.floor(f.a / 1.571)) audio.sail(f.tell, f.x);
    f.a += f.arm * dt;
    f.tail!.step(f.x + 2, f.y + 26, dt, g.air, 900);
  },

  /** It has a bell, and it is keeping it. */
  crane(g, f, dt) {
    const p = g.player;
    const b = f.bell!;
    const near = Math.hypot(p.x - f.x, p.y - f.y);
    if (!b.guard || b.going || !g.arena.bells.includes(b)) {
      // Nothing left to sit on. Off through the roof.
      b.held = false;
      f.vy = ease(f.vy, -420, 3, dt);
      f.vx = ease(f.vx, f.way * 160, 3, dt);
      f.roll = Math.sin(f.age * 22);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a = ease(f.a, f.roll, 15, dt);
      f.mode = 0;
      if (f.y < T - 60) f.alive = false;
      return;
    }
    if (Math.abs(p.x - f.x) > 40) f.way = Math.sign(p.x - f.x);
    f.yaw = ease(f.yaw, f.way, 9, dt);
    f.a = ease(f.a, f.roll, 15, dt);
    if (f.mode === 1) {
      // Shuffles from foot to foot, and every so often leans out and lets you know what it thinks of you.
      const step = Math.floor(f.t / 0.5) % 5;
      if (near < 260 && step % 2 && Math.floor((f.t - dt) / 0.5) % 5 !== step) audio.shuffle(f.x);
      f.x = b.x + (step === 1 ? -4 : step === 3 ? 4 : 0) * Math.min(1, near / 200) + b.a * 20;
      f.y = b.y - PERCH + b.ring * 5;
      f.vx = f.vy = 0;
      b.held = true;
      if (p.swing && !p.swing.hit && p.swing.t > 0.12 && near < 200 && f.gag <= 0) {
        f.gag = 1;
        f.sqV = -7;
        audio.rude(f.x);
      }
      if (f.t > 3.2) {
        f.t = 0;
        f.gag = Math.max(f.gag, 0.9);
        if (near < 260) audio.rude(f.x);
      }
      f.roll = ease(f.roll, f.gag > 0 && near < 260 ? -0.35 + Math.sin(f.age * 26) * 0.5 : -1, 16, dt);
      return;
    }
    // Up and off it, all wings; and then back, because it isn't going to give in that easily.
    const up = f.mode === 2 && f.t < 1.1;
    f.vx += ((b.x + (up ? Math.sin(f.t * 9) * 26 : 0) - f.x) * 60 - f.vx * 11) * dt;
    f.vy += ((b.y - PERCH - (up ? 62 : 0) - f.y) * 60 - f.vy * 11) * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.roll = Math.sin(f.age * (up ? 34 : 20)) * 0.95;
    if (!up && Math.hypot(f.x - b.x, f.y - b.y + PERCH) < 5) {
      go(f, 1);
      f.sqV = 7;
      audio.fold(f.x);
    }
  },

  /** Round they go, close together. Then they lean out, all the way round once, and are sick of it. */
  dolls(g, f, dt) {
    const p = g.player;
    if (f.mode < 2) {
      f.vx = ease(f.vx, Math.sign(p.x - f.x) * 40, 0.9, dt);
      f.vy = ease(f.vy, Math.sign(Math.max(550, Math.min(640, p.y)) - f.y) * 30, 0.9, dt);
    } else {
      f.vx = ease(f.vx, 0, 5, dt);
      f.vy = ease(f.vy, 0, 5, dt);
    }
    let [turn, arm] = [1.3, 58];
    if (f.mode === 0) {
      if (f.t > 2.6 && f.hp > 1 && clear(g)) {
        go(f, 1);
        audio.grip(f.x);
      }
    } else if (f.mode === 1) {
      f.vx = ease(f.vx, 0, 8, dt);
      f.vy = ease(f.vy, 0, 8, dt);
      [turn, arm] = [0.5, 46];
      if (telling(f, 1.35, 52, () => Array.from({ length: 37 }, (_, i): At => [f.x + Math.cos((i / 36) * Math.PI * 2 * f.way) * SWING, f.y + Math.sin((i / 36) * Math.PI * 2 * f.way) * SWING]))) {
        f.mode = 2;
        f.t = 0;
        audio.whirl(f.x, 1.2);
      }
    } else if (f.mode === 2) {
      f.tell = 0;
      [turn, arm] = [6.4, SWING];
      if (f.t > 1.25) go(f, 3);
    } else {
      [turn, arm] = [0.15, 50];
      // By itself it can't hold the shape.
      if (f.hp === 1 && f.t > 1.1) g.slay(f, -Math.PI / 2);
      if (f.t > 1.7) go(f, 0);
    }
    f.arm = ease(f.arm, arm, 7, dt);
    f.vy += f.hp === 1 ? 40 * dt : 0;
    f.a += f.way * turn * dt;
    f.x = clampX(g, f.x + f.vx * dt, f.arm + 24);
    f.y = Math.max(T + f.arm + 24, Math.min(FLOOR - f.arm - 10, f.y + f.vy * dt));
    const n = f.dolls.length;
    f.dolls.forEach((d, i) => {
      const o = n === 3 ? i - 1 : n === 2 ? i * 1.5 - 0.75 : 0;
      d.x = ease(d.x, f.x + Math.cos(f.a) * f.arm * o, 13, dt);
      d.y = ease(d.y, f.y + Math.sin(f.a) * f.arm * o, 13, dt);
    });
    // Whatever aims at them had better aim at one of them.
    if (n === 1) [f.x, f.y] = [f.dolls[0].x, f.dolls[0].y];
  },
};
/** How far out they swing. */
const SWING = 122;

/** Down through where you are, and up again on the other side. */
function swoop(x: number, y: number, px: number, py: number, way: number): At[] {
  let ex = px + (Math.abs(px - x) < 170 ? way * 260 : (px - x) * 0.8);
  let ey = Math.max(T + 160, y - 40);
  // Into a corner it can't go on through: it turns at the bottom, and comes back out low.
  if (ex < L + 70 || ex > R - 70) [ex, ey] = [px - Math.sign(ex - 500) * 330, y + (py - y) * 0.45];
  const [cx, cy] = [2 * px - (x + ex) / 2, 2 * py - (y + ey) / 2];
  return Array.from({ length: 25 }, (_, i): At => {
    const u = i / 24;
    const v = 1 - u;
    return [v * v * x + 2 * v * u * cx + u * u * ex, v * v * y + 2 * v * u * cy + u * u * ey];
  });
}

/** From where it is to whichever end or middle of a ledge is nearest you, as long as that is somewhere else. */
function hop(g: Game, f: Foe): At[] {
  const p = g.player;
  const far = ([x, y]: At) => Math.abs(x - p.x) + Math.abs(y - p.y) * 0.3;
  const [x, y] = ledges(g)
    .flatMap((s) => [s.x + 34, s.x + s.w - 34, Math.max(s.x + 34, Math.min(s.x + s.w - 34, p.x)), Math.max(s.x + 34, Math.min(s.x + s.w - 34, f.x + f.way * 190))].map((at): At => [at, s.y - FEET]))
    .filter(([tx, ty]) => Math.abs(tx - f.x) > 100 && Math.abs(tx - f.x) < 300 && f.y - ty < 170)
    .sort((a, b) => far(a) - far(b))[0] ?? [f.x, f.y];
  const top = Math.min(f.y, y) - 120;
  // Up to that and down again, in one curve that goes through all three.
  const [a, b] = [Math.sqrt(f.y - top), Math.sqrt(y - top)];
  return Array.from({ length: 21 }, (_, i): At => {
    const u = i / 20;
    return [f.x + (x - f.x) * u, top + (u * (a + b) - a) ** 2];
  });
}

/** Down on anything there is to be down on. */
function settle(g: Game, f: Foe, give = 26): void {
  const s = ledges(g).find((q) => f.x > q.x - give && f.x < q.x + q.w + give && f.y + FEET >= q.y - 12 && f.y + FEET < q.y + 40);
  f.seat = s ?? null;
  if (!s) {
    if (f.mode === 2) go(f, 0);
    return;
  }
  go(f, 3);
  f.sqV = 9;
  if (!s.solid) s.dipV += 160;
  g.quake(f.x, 0.2);
  g.dust(f.x, s.y, 5);
  audio.plop(f.x);
}

function gust(g: Game, f: Foe, dt: number): void {
  const p = g.player;
  const [c, s] = [Math.cos(f.roll), Math.sin(f.roll)];
  const [dx, dy] = [p.x - f.x, p.y - f.y];
  const far = dx * c + dy * s;
  const power = Math.min(1, f.t * 5, (1.6 - f.t) * 4);
  if (!p.dead && !p.dashing && far > 0 && far < GUST.long && Math.abs(dy * c - dx * s) < GUST.half + 14) {
    const k = power * (1 - (far / GUST.long) * 0.5);
    p.vx += c * 7600 * k * dt;
    if (!p.ground || s < -0.6) p.vy += (s * 640 - p.vy) * Math.min(1, 9 * k * Math.abs(s) * dt);
  }
  if (Math.floor(f.t * 60) % 3) return;
  const side = (Math.random() - 0.5) * GUST.half * 1.7;
  g.fx.burst(f.x + c * 44 - s * side, f.y + s * 44 + c * side, 1, mix(BONE, g.red, Math.random() * 0.25), 950, f.roll, 0.06, 0);
  if (Math.floor(f.t * 60) % 9) return;
  const on = 100 + Math.random() * 420;
  g.air.push(f.x + c * on, f.y + s * on, c * 800, s * 800, 190);
  g.arena.brush(f.x + c * on, f.y + s * on, 120, c * 900);
}

// --- who comes, and when --------------------------------------------------------------------------------------

/** What each fight sends, in order, and then round again. Whoever is to sit on a bell is sent by the bell. */
export interface Court {
  waves: readonly (readonly Call[])[];
  /** Seconds between one lot being finished with and the next. */
  lull: number;
}

/** One for each fight in acts.ts. The first has nobody in it: there is enough to learn. Then somebody new in each. */
export const COURTS: readonly Court[] = [
  { waves: [], lull: 0 },
  { waves: [[["frog", 6]], [["frog", 1]]], lull: 4.5 },
  { waves: [[["dart", 5]], [["frog", 1]], [["dart", 6], ["frog", 2]]], lull: 4.5 },
  { waves: [[["dart", 5]], [["frog", 1]], [["dart", 2], ["dart", 6]]], lull: 3 },
  { waves: [[["pinwheel", 1]], [["dart", 5]], [["pinwheel", 6], ["frog", 3]]], lull: 2.5 },
  { waves: [[["dolls", 5]], [["pinwheel", 1], ["dart", 5]], [["dolls", 2]], [["dart", 2], ["dart", 6]]], lull: 2.5 },
];
`,"src/game/fx.ts":`import { save } from "./save";
import type { RGB } from "./palette";

/** Debris is always slivers and shards. Nothing but the player is ever a square. */
export interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  len: number;
  wide: number;
  g: number;
  life: number;
  max: number;
  color: RGB;
}

export interface Ring {
  x: number;
  y: number;
  r: number;
  to: number;
  width: number;
  life: number;
  max: number;
  color: RGB;
}

/** A solid smear between where a dash began and where the body is now. */
export interface Streak {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  color: RGB;
}

/** A note in the air: from what was struck to the pipe it lights, or from a pipe to the king. */
export interface Flyer {
  x: number;
  y: number;
  sx: number;
  sy: number;
  t: number;
  delay: number;
  bend: number;
  /** The pipe it is going to, or null for the king. */
  lane: number | null;
}

/** Where the body was, a moment ago, mid-dash. */
export interface Ghost {
  x: number;
  y: number;
  sx: number;
  sy: number;
  life: number;
}

/** A torn bit of paper, which falls the way paper does. */
export interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  size: number;
  /** Which side of it you can see, and how quickly that is changing. */
  turn: number;
  turnV: number;
  life: number;
  color: RGB;
}

/** A ring of it, torn, going outwards. */
export interface Shock {
  x: number;
  y: number;
  from: number;
  to: number;
  t: number;
  seed: number;
}

const MAX_SHARDS = 260;

export class Fx {
  shards: Shard[] = [];
  rings: Ring[] = [];
  streaks: Streak[] = [];
  flyers: Flyer[] = [];
  ghosts: Ghost[] = [];
  scraps: Scrap[] = [];
  shocks: Shock[] = [];
  flash = 0;
  shakeX = 0;
  shakeY = 0;
  private amp = 0;
  private dirX = 0;
  private dirY = 0;
  private phase = 0;

  clear(): void {
    this.shards.length = this.rings.length = this.streaks.length = this.flyers.length = this.ghosts.length = this.scraps.length = this.shocks.length = 0;
    this.amp = this.flash = this.shakeX = this.shakeY = 0;
  }

  /** \`dir\` null scatters evenly; otherwise shards spray in a cone around it. */
  burst(x: number, y: number, n: number, color: RGB, speed: number, dir: number | null = null, spread = 0.7, g = 900): void {
    for (let i = 0; i < n && this.shards.length < MAX_SHARDS; i++) {
      const a = dir === null ? (i / n) * Math.PI * 2 + Math.random() * 0.6 : dir + (Math.random() - 0.5) * 2 * spread;
      const v = speed * (0.35 + Math.random() * 0.75);
      const max = 0.25 + Math.random() * 0.35;
      this.shards.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        a,
        va: (Math.random() - 0.5) * 14,
        len: 8 + Math.random() * 14,
        wide: 3 + Math.random() * 5,
        g,
        life: max,
        max,
        color,
      });
    }
  }

  ring(x: number, y: number, from: number, to: number, color: RGB, width = 6, max = 0.35): void {
    if (this.rings.length < 24) this.rings.push({ x, y, r: from, to, width, life: max, max, color });
  }

  /** Directional when given a direction: the frame lurches along the blow instead of wobbling. */
  /** One large piece of something, tumbling away. */
  chunk(x: number, y: number, a: number, v: number, len: number, wide: number, color: RGB): void {
    this.shards.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, a, va: (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 7), len, wide, g: 1100, life: 0.8, max: 0.8, color });
  }

  scrap(x: number, y: number, a: number, v: number, size: number, color: RGB): void {
    if (this.scraps.length > 90) return;
    const r = () => Math.random() - 0.5;
    this.scraps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: r() * 6, va: r() * 9, size, turn: r() * 6, turnV: 6 + r() * 8, life: 1.1 + Math.random() * 0.6, color });
  }

  shock(x: number, y: number, from: number, to: number): void {
    this.shocks.push({ x, y, from, to, t: 0, seed: Math.random() * 90 });
  }

  shake(amp: number, dx = 0, dy = 0): void {
    if (!save.shake || amp < this.amp) return;
    this.amp = Math.min(16, amp);
    this.dirX = dx;
    this.dirY = dy;
    this.phase = 0;
  }

  update(dt: number): void {
    for (const s of this.shards) {
      s.vy += s.g * dt;
      s.vx *= 1 - 1.6 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a += s.va * dt;
      s.life -= dt;
    }
    this.shards = this.shards.filter((s) => s.life > 0);
    for (const s of this.scraps) {
      // Thrown, and then it is only paper.
      const k = Math.exp(-4.2 * dt);
      s.vx = s.vx * k + Math.cos(s.turn) * 260 * dt;
      s.vy = s.vy * k + 520 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a += s.va * dt;
      s.turn += s.turnV * dt;
      s.life -= dt;
    }
    this.scraps = this.scraps.filter((s) => s.life > 0);
    for (const s of this.shocks) s.t += dt / 0.5;
    this.shocks = this.shocks.filter((s) => s.t < 1);
    for (const r of this.rings) {
      r.r += (r.to - r.r) * (1 - Math.exp(-9 * dt));
      r.life -= dt;
    }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const s of this.streaks) s.life -= dt / 0.14;
    this.streaks = this.streaks.filter((s) => s.life > 0);
    for (const s of this.ghosts) s.life -= dt / 0.2;
    this.ghosts = this.ghosts.filter((s) => s.life > 0);
    this.flash = Math.max(0, this.flash - dt * 6);
  }

  /** Shake settles in real time, so it is still moving while hit-stop holds the world. */
  settle(dt: number): void {
    this.phase += dt * 60;
    this.amp *= Math.exp(-11 * dt);
    if (this.amp < 0.3) {
      this.amp = this.shakeX = this.shakeY = 0;
      return;
    }
    if (this.dirX || this.dirY) {
      const k = Math.cos(this.phase * 0.9) * this.amp;
      this.shakeX = this.dirX * k;
      this.shakeY = this.dirY * k;
    } else {
      this.shakeX = Math.sin(this.phase * 1.9) * this.amp;
      this.shakeY = Math.cos(this.phase * 2.3) * this.amp;
    }
  }
}
`,"src/game/game.ts":`import { ACTS, type Act } from "./acts";
import { Arena, OPEN_FLOOR, type Bell, type Slab, type Wheel } from "./arena";
import { audio } from "./audio";
import { Air } from "./air";
import { Faces } from "./faces";
import { BIRTH, COURTS, bodies, drop, perch, springIn, stepFoe, stings, struck, summon, type Foe } from "./foes";
import { Hazards } from "./hazards";
import { Kin } from "./kin";
import { orb, point, stepShot, type Shot } from "./shots";
import { Fx } from "./fx";
import { Input } from "./input";
import { King } from "./king";
import { BLOOD, BONE, RED, THEMES, mix, type RGB, type Theme } from "./palette";
import { PATHS, tally, type Lock, type Path } from "./path";
import { Player, type Box, type Dir } from "./player";
import { nextOf, persist, save } from "./save";
import type { Mood } from "./score";
import { DT, FAR, FIGHT, FLOOR, L, MAX_NOTES, MERCY_FLOOR, MERCY_HUSH, MERCY_NOTES, MERCY_STEP, MERCY_WHOLE, PHASES, PLAYER, PHRASE, R, REST, SIZE, SPIKE_Y, SUN, T } from "./tuning";
import { LEFT, NUMBER, PETALS, perNote, rack, spots, ward, type Ward } from "./ward";
import { WORDMARK } from "./render/wordmark";
import { AFTER_FALL, AGAIN, ARRIVES, FOUR, HAD_FOUR, HUSH, LISTENS, MUTTERS, NOW, ON_THE_ROAD, RETURNS, ROAD_AGAIN, RULE, SO_IT_ENDS, WALK, type Mutter } from "./words";

/** \`turn\` is everything between a phrase and whatever comes after it: he is talking, you can't be hurt. */
export type Scene = "title" | "intro" | "fight" | "turn" | "path" | "dead" | "ending" | "home" | "done";

export interface Result {
  time: number;
  deaths: number;
  notes: number;
  best: number;
  record: boolean;
  first: boolean;
}

export interface Word {
  text: string;
  x: number;
  y: number;
  size: number;
  t: number;
  life: number;
  /** Display lettering for the king's name; otherwise it is speech. */
  title: boolean;
  /** It is on a strip of paper, on two threads, and this is how far that has swung. */
  a: number;
  av: number;
  /** Half of how much room it takes up. */
  hw: number;
  hh: number;
  /** Pulled up out of somebody's way, 0 to 1; and how long it has been, in all. */
  up: number;
  late: number;
}

export interface Core {
  x: number;
  y: number;
  px: number;
  py: number;
  vy: number;
  sq: number;
  sqV: number;
  calm: number;
  landed: boolean;
  /** His eyes, which are the same as yours. */
  open: number;
  openTo: number;
  blink: number;
  lookX: number;
  lookY: number;
  vx: number;
  /** A step rather than a landing. */
  soft: boolean;
  size: number;
  /** Somewhere to be, other than beside you. */
  to: number | null;
}

/** Where on the way round we are, when we are not at a corner. */
export interface Road {
  path: Path;
  /** 0 up, 1 right, 2 down, 3 left. */
  side: number;
  /** Ledges reached. */
  leg: number;
}

type Script = Generator<void, void, void>;

const DOWNWARD = PATHS[2].themes[0];
/** The tune, on the first day and the last. */
const EIGHT = ward("pipes", 8, "sky");

/** The thing in the scene that fills up as you play: where its pieces are, and how each of them is. */
export interface Organ {
  ward: Ward;
  spots: [number, number][];
  /** Where the window would have to be to see it square on, and how far off that it is now. */
  home: { x: number; y: number };
  dx: number;
  dy: number;
  /** On the road it is as far away as the farthest of the scenery, and goes by with it. */
  far: boolean;
  glow: number[];
  /** 0 before it has arrived, 1 in place. */
  in: number;
}

function* wait(s: number): Script {
  for (let t = 0; t < s; t += DT) yield;
}

const near = (x: number, y: number, r: number, b: Box): boolean => {
  const cx = Math.max(b.x0, Math.min(b.x1, x));
  const cy = Math.max(b.y0, Math.min(b.y1, y));
  return (cx - x) ** 2 + (cy - y) ** 2 <= r * r;
};

export class Game {
  readonly input = new Input();
  readonly fx = new Fx();
  readonly arena = new Arena();
  readonly player = new Player(this);
  readonly king = new King(this);
  /** Everything that hangs is moved by this. */
  readonly air = new Air();
  readonly hazards = new Hazards(this);
  readonly kin = new Kin(this);
  readonly faces = new Faces(this);
  shots: Shot[] = [];
  foes: Foe[] = [];

  scene: Scene = "title";
  paused = false;
  theme: Theme = THEMES.light;
  /** Seconds this place has been here. */
  staged = 99;
  /** A theme change spreads as a circle; outside it is still the old one. */
  wipe: { x: number; y: number; r: number; from: Theme } | null = null;
  word: Word | null = null;
  /** The wall runs off the canvas and becomes the page, so its colour is shared with the document. */
  wall: RGB = THEMES.light.wall;

  /** Strikes since the player last stood on something. */
  chain = 0;
  /** The pieces that are alight, in the order they were rung. */
  rung: number[] = [];
  /** Bells since then, in one go, that had nothing left to open. */
  private over = 0;
  /** Bells that have been given a note, this time round. */
  private sung = 0;
  /** Plates that are off to begin with. He is not a monster. */
  private kept = 0;
  /** Seconds spent standing on something, which is what plates need to mend. */
  private rested = 0;
  /** What it takes, and what in the scene is counting. The one before it is still on its way out. */
  organ: Organ = { ward: EIGHT, spots: spots(EIGHT, "title"), home: { x: 0, y: 0 }, dx: 0, dy: 0, far: false, glow: perNote(), in: 1 };
  organWas: Organ | null = null;
  readonly pulse = perNote();
  /** All of it is loose in its sockets: anything heavy sets it rocking, nearest first. */
  readonly jolt = perNote();
  private readonly joltV = perNote();
  /** Seconds left in which he can be hurt, and out of how many. */
  open = 0;
  private openFor = 1;
  /** How solid the shield is: 0 gone, 1 whole. */
  shield = 0;
  /** Shields broken in this fight. */
  shields = 0;
  hp = 0;
  hpMax = 1;
  /** What the bar showed a moment ago. */
  hpWas = 0;
  /** Seconds since he lost a section of it. */
  snapped = 99;
  /** Has it been explained yet? */
  private told = 0;
  /** What he would like to say under his breath, for how long he will go on wanting to, and what he has had his turn at. */
  private owed: { key: Mutter; t: number } | null = null;
  private readonly muttered = new Set<Mutter>();
  /** Seconds since he said anything, and since he muttered. */
  private silent = 0;
  private hushed = 99;
  /** Seconds you have been standing about, and how many of his court he has seen go. */
  private stood = 0;
  private seen = 0;
  private quakes: { x: number; t: number; amp: number }[] = [];
  /** Radius of the sun. It is as far away as he is. */
  sun: number = SUN.near;
  /** Pieces of him you have sent back to it. */
  private sparks = 0;
  private blaze = 0;

  time = 0;
  run = 0;
  /** Which phrase we are on. */
  act = 0;
  road: Road | null = null;
  /** The corner we are at, or the one we left. 0 to 3. */
  stop = 0;
  /** Pieces of him hung along the way down so far. */
  private shedN = 0;
  /** And what each of them lights. */
  private shedMarks: readonly (readonly number[])[] = [];
  /** The road is still lying about, just out of the window. */
  private littered = false;
  /** What the window is looking at. It moves along the road and nowhere else. */
  readonly cam = { x: 0, y: 0, px: 0, py: 0 };
  /** How much of the road has been folded away behind us, so that the scenery doesn't notice when we arrive. */
  readonly gone = { x: 0, y: 0 };
  /** The edges of what can be reached, and how deep the thorns lie. */
  bounds = { l: L, r: R, t: T, bed: SPIKE_Y };
  /** How far out the thorns at the bottom are, 0 to 1. */
  rise = 0;
  /** And where, even after they have gone. */
  thorny: number = SPIKE_Y;
  deaths = 0;
  private deathsHere = 0;
  /** Slips on this stretch of road. After a couple, it shows you the way. */
  slips = 0;
  /** Every note struck this run. */
  notes = 0;
  /** How many of his court have been knocked back into shape. */
  saved = 0;
  private foeTimer = 0;
  private waveN = 0;
  private hold = 0;
  private rate = 1;
  private slowT = 0;
  /** Lane shutters for the retry: 0 open, 1 shut. */
  shutter = 0;
  /** The title's eye: 0 closed, 1 open. */
  eye = 0;
  /** The king with everything taken off him. */
  core: Core | null = null;
  /** When both of them are looking at the same thing. */
  gaze: { x: number; y: number } | null = null;

  private show: Script | null = null;
  private seed = 1;
  private listeners = new Set<() => void>();
  result: Result | null = null;
  /** The QA harness drives the clock itself. */
  manual = false;
  redraw: () => void = () => {};

  constructor() {
    this.toTitle();
  }

  // --- small services ---------------------------------------------------------------------------------------

  /** Gameplay randomness is seeded so a run can be replayed; decoration uses Math.random. */
  rand(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  reseed(n: number): void {
    this.seed = n | 0;
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private tell(): void {
    for (const fn of this.listeners) fn();
  }

  private go(scene: Scene): void {
    this.scene = scene;
    this.tell();
  }

  setPaused(p: boolean): void {
    if (this.paused === p) return;
    this.paused = p;
    this.input.clear();
    this.input.enabled = !p;
    this.tell();
  }

  get red(): RGB {
    return RED;
  }

  get unbreakable(): boolean {
    return save.unbreakable;
  }

  /** Nothing bites while anyone is talking, nor on the first climb, where a fall costs you the climb. */
  get safeSpikes(): boolean {
    if (this.scene === "path") return this.road?.side === 0 && this.road.leg === 0;
    return this.scene !== "fight";
  }

  /** How far round the square we are: 0 to 4. */
  get lap(): number {
    if (this.scene === "title") return 0;
    if (!this.road) return this.stop;
    const { path, side } = this.road;
    const { x, y } = this.player;
    return side + Math.max(0, Math.min(1, ((x - 500) * path.dx + (y - (path.dy > 0 ? 500 : 880)) * path.dy) / path.long));
  }

  /** Stopped dead on a blow. */
  get held(): boolean {
    return this.hold > 0.05;
  }

  freeze(s: number): void {
    this.hold = Math.max(this.hold, s);
  }

  /** Time runs thick for a moment, then catches up with itself. */
  private slow(rate: number, s: number): void {
    this.rate = Math.min(this.rate, rate);
    this.slowT = Math.max(this.slowT, s);
  }

  /** A blow to the room, spreading out from x. */
  quake(x: number, amp: number): void {
    this.quakes.push({ x, t: 0, amp });
  }

  /** What there is to look at. */
  get focus(): { x: number; y: number } {
    if (this.core) return this.core;
    if (this.king.here) return this.king;
    return this.scene === "title" ? { x: 500, y: WORDMARK.eyeY } : this.sunAt;
  }

  get ward(): Ward {
    return this.organ.ward;
  }

  /** Bells so far towards opening whatever is shut. */
  get lit(): number {
    return this.rung.length;
  }

  /** Is this piece alight? While he is open they are only a clock. */
  alight(i: number): boolean {
    return this.open > 0 || this.unlocked ? i < this.shown : this.rung.includes(i);
  }

  /** The one that will fall quiet next, if you go on standing there. */
  get waning(): number {
    return this.rested > 0.2 ? this.rung[this.rung.length - 1] : -1;
  }

  /** Has he lost a bar of it yet? */
  get bloodied(): boolean {
    return this.hp <= this.hpMax - ACTS[this.act].hp;
  }

  /** Nothing between you and him. */
  get exposed(): boolean {
    return this.open > 0;
  }

  /** What is shut on this stretch of road, if anything is. */
  get lock(): Lock | null {
    return this.road ? (this.road.path.locks[this.road.leg] ?? null) : null;
  }

  private get unlocked(): boolean {
    const { lock } = this;
    return !!lock?.opens && this.arena.opened.has(lock.opens);
  }

  /** Pieces alight. While he is open they go out one by one, and that is how long you have. */
  get shown(): number {
    const { n } = this.ward;
    if (this.open > 0) return Math.ceil((n * this.open) / this.openFor);
    return this.unlocked ? n : this.lit;
  }

  /** Something new to fill. The old one goes back where it came from. */
  private raise(w: Ward, mood: Mood, instant = false): void {
    if (w === this.organ.ward && !instant) return;
    this.organWas = instant ? null : this.organ;
    const { road } = this;
    const at = spots(w, mood);
    const home = { x: 0, y: 0 };
    if (road) {
      // Square on half way along the stretch. Closer together, too, so that none of it is ever out of sight.
      const { rests, from } = road.path;
      const [a, b] = [this.seeFrom(rests[road.leg - 1] ?? from), this.seeFrom(rests[road.leg] ?? from)];
      home.x = (a.x + b.x) / 2;
      home.y = (a.y + b.y) / 2;
      const slip = [Math.abs(a.x - b.x), Math.abs(a.y - b.y)].map((d) => 1 - Math.min(0.4, (d * FAR) / 2 / 440));
      // A wheel is one thing, and stays round.
      if (w.shape !== "rose") for (const q of at) {
        q[0] = 500 + (q[0] - 500) * slip[0];
        q[1] = 430 + (q[1] - 430) * slip[1];
      }
    }
    this.organ = { ward: w, spots: at, home, dx: 0, dy: 0, far: !!road, glow: perNote(), in: instant ? 1 : 0 };
    this.sung = 0;
    this.rung = [];
    this.rested = 0;
    this.pulse.fill(0);
    this.jolt.fill(0);
    this.joltV.fill(0);
  }

  /** How much of the band is playing. */
  private hum(): void {
    // As far as you have got, if you are playing; and half of that while you aren't.
    const far = this.unlocked ? PHRASE : (PHRASE * this.lit) / this.ward.n;
    audio.setChain(this.exposed ? PHRASE : Math.round(this.chain ? far : far / 2));
    audio.solo(this.scene === "fight" && this.exposed);
  }

  /** The sun hangs in the window, not in the world. */
  private get sunAt(): { x: number; y: number } {
    return { x: SUN.x + this.cam.x, y: SUN.y + this.cam.y };
  }

  dust(x: number, y: number, n: number): void {
    this.fx.burst(x, y, n, this.theme.slab, 200, -Math.PI / 2, 1.3, 500);
  }

  private say(text: string, life = 2.2, size = 48, y = 230, title = false): void {
    const [hw, hh] = [text.length * size * 0.25 + 36, size * 0.75];
    this.word = { text, x: 500, y, size, t: 0, life, title, a: 0, av: (Math.random() < 0.5 ? -1 : 1) * 0.35, hw, hh, up: 0, late: 0 };
    if (!title && this.scene !== "ending" && this.scene !== "home") this.findRoom(this.word);
    this.silent = 0;
  }

  /** Nothing he says is worth covering a bell for, or a thorn, or you, or himself. Hang it where there is a space. */
  private findRoom(w: Word): void {
    const { cam, player: p, king, road, arena } = this;
    // On a road the window is about to move.
    const at = road ? this.seeFrom(road.path.rests[road.leg - 1] ?? road.path.from) : cam;
    const { hw, hh } = w;
    const round = (x: number, y: number, r: number) => ({ x, y, w: r, h: r });
    const things = [
      round(p.x, p.y, 60),
      ...arena.bells.filter((b) => !b.going).map((b) => (b.to ? round(b.to[0], b.to[1], 36) : round(b.x, b.y, 36))),
      ...arena.wheels.map((q) => round(q.x, q.y, q.r + 20)),
      ...arena.thorns.map((t) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2, w: t.w / 2, h: t.h / 2 })),
      // He will be about, up there, behind his shield.
      ...(road ? [] : ACTS[Math.min(this.act, ACTS.length - 1)].aloof.map(([x, y]) => round(x, y, king.r * 1.6))),
    ];
    const cost = ([x, y]: readonly [number, number]) =>
      things.reduce((s, q) => s + Math.max(0, hw + q.w - Math.abs(q.x - at.x - x)) * Math.max(0, hh + q.h - Math.abs(q.y - at.y - y)), 0) + Math.abs(y - w.y) * 2 + Math.abs(x - 500);
    const side = Math.max(0, 440 - hw);
    const places = [w.y, 104, 160, 330, 430, ...(road ? [540, 640, 800] : [])].flatMap((y) => [0, -side / 2, side / 2, -side, side].map((d) => [500 + d, y] as const));
    [w.x, w.y] = places.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  }

  /** Is anything behind it that somebody would want to see? */
  private crowding(w: Word): boolean {
    const { cam, player: p, king, scene } = this;
    if (scene !== "fight" && scene !== "path") return false;
    const over = (x: number, y: number, r: number) => Math.abs(x - cam.x - w.x) < w.hw + r && Math.abs(y - cam.y - w.y) < w.hh + r;
    if (over(p.x, p.y, 34)) return true;
    return scene === "fight" && ((!king.free && over(king.x, king.y, king.r)) || this.shots.some((s) => over(s.x, s.y, 24)));
  }

  /** Something small, if he gets a moment. Anybody may prompt him; he does each of them once at the most in a run. */
  mutter(key: Mutter, patience = 3): void {
    if (!this.muttered.has(key) && (this.owed?.t ?? 0) < patience) this.owed = { key, t: patience };
  }

  /** He only does it with his shield up, nothing planned, and nobody else talking. */
  private murmur(): void {
    const { king, player: p, owed } = this;
    this.silent += DT;
    this.hushed += DT;
    if (this.saved > this.seen) this.mutter("turned", 6);
    this.seen = this.saved;
    this.stood = this.scene === "fight" && p.ground && Math.abs(p.vx) < 20 ? this.stood + DT : 0;
    if (this.stood > 5) this.mutter("still");
    if (!owed) return;
    owed.t -= DT;
    if (owed.t <= 0) {
      this.owed = null;
      return;
    }
    const busy = this.exposed || this.snapped < 2 || king.warning || king.pipes.length || this.word || this.silent < 3 || this.hushed < 9;
    if (busy || (this.scene !== "fight" && this.scene !== "path") || (!this.act && this.told < 3)) return;
    this.owed = null;
    this.muttered.add(owed.key);
    this.hushed = 0;
    const n = king.limbs.length;
    const text = nextOf(owed.key, MUTTERS[owed.key]).replace("{points}", NUMBER[n].toLowerCase()).replace("{less}", NUMBER[n - 1]);
    const x = this.road ? 500 : Math.max(230, Math.min(770, king.tx));
    this.word = { text, x, y: 82, size: 30, t: 0, life: 2.4, title: false, a: 0, av: 0.3, hw: text.length * 7.5 + 36, hh: 22, up: 0, late: 0 };
  }

  private setTheme(to: Theme, x: number, y: number): void {
    if (to === this.theme) return;
    this.wipe = { x: x - this.cam.x, y: y - this.cam.y, r: 0, from: this.theme };
    this.theme = to;
    this.staged = 0;
    // Home doesn't leap out at anybody.
    if (to !== THEMES.light) audio.popup();
  }

  private snapTheme(to: Theme): void {
    this.staged = 99;
    this.wipe = null;
    this.theme = to;
    this.wall = to.wall;
  }

  // --- the frame ---------------------------------------------------------------------------------------------

  private acc = 0;
  /** Returns how far between ticks the picture should be drawn. */
  advance(dt: number): number {
    this.input.poll();
    if (this.paused) return 1;
    this.fx.settle(dt);
    if (this.hold > 0) {
      this.hold -= dt;
      return 1;
    }
    if (this.slowT > 0) this.slowT -= dt;
    else this.rate += (1 - this.rate) * (1 - Math.exp(-8 * dt));
    this.acc = Math.min(this.acc + dt * this.rate, 0.1);
    while (this.acc >= DT) {
      this.acc -= DT;
      this.tick();
      if (this.hold > 0) {
        this.acc = 0;
        return 1;
      }
    }
    return this.acc / DT;
  }

  tick(): void {
    this.time += DT;
    this.staged += DT;
    this.snapped += DT;
    this.air.update(DT);
    if (this.scene === "fight" || this.scene === "path") this.run += DT;
    this.input.tick();
    this.show?.next();
    this.arena.update(DT);
    for (const b of this.arena.landed) {
      this.fx.shake(b.w > 100 ? 5 : 3, 0, 1);
      this.dust(b.x, b.y + b.h / 2, 4);
      audio.land(b.w > 100 ? 1 : 0.5);
    }
    this.player.update(DT);
    if (this.player.dashing && !this.player.dead) {
      const { x, y, sx, sy } = this.player;
      this.fx.ghosts.push({ x, y, sx, sy, life: 1 });
    }
    this.king.update(DT);

    for (const s of this.shots) stepShot(this, s, DT);
    for (const f of this.foes) stepFoe(this, f, DT);
    this.shots = this.shots.filter((s) => s.alive);
    this.foes = this.foes.filter((f) => f.alive);
    this.hazards.update(DT);
    this.kin.update(DT);
    this.faces.update(DT);
    if (this.scene === "fight") this.muster();
    if (this.scene === "fight" || this.scene === "path") this.contacts();
    if (this.road) this.travel(this.road);
    this.stepCam();
    this.stepFlyers();
    this.stepCore();
    this.fx.update(DT);
    this.wall = mix(this.wall, this.theme.wall, 1 - Math.exp(-5 * DT));

    this.blaze = Math.max(0, this.blaze - DT);
    if (this.blaze === 0 && this.lit === this.ward.n && this.scene !== "fight" && !this.lock?.opens) this.rung = [];
    if (this.scene === "fight") {
      this.duel();
      this.mending();
    }
    this.lights();
    if (this.bounds.bed < Infinity) this.thorny = this.bounds.bed;
    const out = this.bounds.bed < Infinity && this.scene !== "title" && this.scene !== "done" ? 1 : 0;
    this.rise += (out - this.rise) * (1 - Math.exp(-5 * DT));
    for (const q of this.quakes) q.t += DT;
    this.quakes = this.quakes.filter((q) => q.t < 0.8);
    this.sun += (this.sunSize() - this.sun) * (1 - Math.exp(-2.6 * DT));
    if (this.word) {
      const { word: w } = this;
      const [blow] = this.air.at(w.x + this.cam.x, w.y + this.cam.y);
      w.av += (-26 * w.a - 1.6 * w.av - blow * 0.0011) * DT;
      w.a += w.av * DT;
      const inTheWay = !w.title && this.crowding(w);
      w.up += ((inTheWay ? 1 : 0) - w.up) * (1 - Math.exp(-(inTheWay ? 20 : 7) * DT));
      // Nobody can read it up there, so that time doesn't count. Within reason.
      if (w.up > 0.4 && w.late < 2.5) w.late += DT;
      else w.t += DT;
      if (w.t > w.life) this.word = null;
    }
    this.murmur();
    if (this.wipe) {
      this.wipe.r += (500 + this.wipe.r * 3.2) * DT;
      if (this.wipe.r > 1500) this.wipe = null;
    }
    if (this.scene === "title") this.eye += ((this.chain > 0 || this.eye > 0.5 ? 1 : 0) - this.eye) * Math.min(1, 8 * DT);
    for (const s of this.fx.streaks) {
      if (this.player.dashing) {
        s.x1 = this.player.x;
        s.y1 = this.player.y;
        s.life = 1;
      }
    }
  }

  /** The clock on him: his shield is coming back, and when it does it is a different one. */
  private duel(): void {
    this.hpWas += (this.hp - this.hpWas) * (1 - Math.exp(-3.2 * DT));
    this.shield += ((this.exposed ? 0 : 1) - this.shield) * (1 - Math.exp(-(this.exposed ? 30 : 9) * DT));
    // Once he has his breath back.
    if (this.snapped >= 0.8 && this.snapped - DT < 0.8) this.count();
    if (!this.exposed) {
      if (this.snapped >= 0.8) this.recite();
      return;
    }
    const was = this.shown;
    this.open -= DT;
    if (this.open > 0) {
      if (this.shown < was) audio.quiet(this.shown, this.ward.n);
      return;
    }
    const { king, fx } = this;
    this.reshield(0);
    king.guard();
    fx.ring(king.x, king.y, 330, king.r * 1.5, this.ward.hue, 12, 0.45);
    this.count();
  }

  /** How many there are of them now. He always says. */
  private count(): void {
    if (this.told === 2) {
      this.told = 3;
      this.say(AGAIN, 2, 54, 215);
    } else this.say(\`\${NUMBER[this.ward.n]}.\`, 1.3, 64, 215);
  }

  /** A different shield, and the bells that will take it apart. */
  private reshield(delay: number): void {
    this.open = 0;
    this.shields++;
    const { wards, mood } = ACTS[this.act];
    this.raise(wards[this.shields % wards.length], mood);
    this.arena.hang(rack(this.ward, mood), false, delay);
    this.rung = this.headStart();
    audio.guard(this.ward.n, this.snapped === 0, this.hp <= ACTS[this.act].hp);
    this.hum();
  }

  /** Seconds since this shield came up; and since the last of its tune was played. */
  private heard = 0;
  private lost = 0;
  private wanted: Bell | undefined;

  /**
   * If there is a tune in this one, the thing itself plays it through first, each piece and the bell that is
   * its own. After that it is up to you; and if you hesitate, the next one puts its hand up.
   */
  private recite(): void {
    const { tune, due } = this;
    if (!tune.length) return;
    const was = this.heard;
    this.heard += DT;
    const fresh = due === tune[0];
    tune.forEach((b, k) => {
      const at = 0.8 + k * 0.52;
      const [i] = b.marks;
      if (fresh && was < at && this.heard >= at) {
        audio.cue(k, this.ward.n, b.x);
        this.pulse[i] = 1;
        this.joltV[i] += 190;
        b.ring = 0.8;
        b.sqV = 3;
      }
      if (fresh && this.heard > at && this.heard < at + 0.42) this.organ.glow[i] = 1;
      const told = this.rung.includes(i) || (b === due && this.lost > 0.9);
      b.tag += ((told ? 1 : 0) - b.tag) * (1 - Math.exp(-11 * DT));
    });
    if (due !== this.wanted || this.heard < 0.8 + tune.length * 0.52) this.lost = 0;
    this.wanted = due;
    this.lost += DT;
  }

  /** Rung before you begin, for somebody who has fallen a few times. The ones farthest out, and of a tune the start. */
  private headStart(): number[] {
    const { n } = this.ward;
    const across = rack(this.ward, ACTS[this.act].mood).flatMap((h) => h.marks.map((i) => ({ i, nth: h.nth ?? 0 })));
    const outer = Array.from({ length: n }, (_, j) => across[j % 2 ? n - 1 - (j >> 1) : j >> 1]);
    const rung = outer
      .sort((a, b) => a.nth - b.nth)
      .slice(0, Math.min(this.kept, n >> 1))
      .map((q) => q.i);
    for (const b of this.arena.bells) {
      const done = b.marks.filter((i) => rung.includes(i));
      b.tone = Math.max(-1, ...done.map((i) => rung.indexOf(i)));
      if (b.count) b.beads = b.marks.length - done.length;
      // Nothing left to do about that one.
      if (done.length && done.length === b.marks.length) [b.hat, b.guard] = [null, false];
    }
    this.sung = rung.length;
    this.heard = 0;
    return rung;
  }

  /** Stand on something, and what you have rung falls quiet again, the last of it first. */
  private mending(): void {
    const { hush } = this;
    if (!hush || !this.player.ground || this.exposed || this.lit <= Math.min(this.kept, this.ward.n >> 1)) {
      this.rested = 0;
      return;
    }
    this.rested += DT;
    if (this.rested < hush[0] + hush[1]) return;
    this.rested -= hush[1];
    this.quieten();
  }

  /** Not everywhere, and not for somebody who has fallen here enough times already. */
  private get hush(): Act["hush"] {
    return this.deathsHere >= MERCY_HUSH ? null : ACTS[this.act].hush;
  }

  private quieten(): void {
    const i = this.rung.pop();
    const b = this.arena.bells.find((q) => q.marks.includes(i!));
    if (b?.count) b.beads++;
    audio.quiet(b && b.tone >= 0 ? b.tone : this.lit, this.ward.n);
    this.hum();
  }

  /** The lights, coming and going, and whatever has shaken them. */
  private lights(): void {
    const { organ, organWas: old } = this;
    const { n } = organ.ward;
    organ.in += (1 - organ.in) * (1 - Math.exp(-3.4 * DT));
    if (old) {
      old.in -= DT * 1.5;
      if (old.in <= 0) this.organWas = null;
    }
    for (let i = 0; i < MAX_NOTES; i++) {
      const on = this.alight(i) ? 1 : 0;
      organ.glow[i] += (on - organ.glow[i]) * (1 - Math.exp(-(on ? 24 : 7) * DT));
      this.pulse[i] *= Math.exp(-7 * DT);
      for (const q of this.quakes) {
        const d = Math.abs((organ.spots[i % n][0] ?? 500) - q.x) / 1500;
        if (d >= q.t && d < q.t + DT) this.joltV[i] += 620 * q.amp * Math.exp(-d * 2.4);
      }
      this.joltV[i] += (-300 * this.jolt[i] - 9 * this.joltV[i]) * DT;
      this.jolt[i] += this.joltV[i] * DT;
    }
    // And the draught of it, up off the floor and out to both sides.
    for (const q of this.quakes) {
      if (q.t > 0) continue;
      for (const way of [-1, 1]) this.air.push(q.x + this.cam.x + way * 60, 820 + this.cam.y, way * 1700 * q.amp, -700 * q.amp, 1000);
    }
  }

  private sunSize(): number {
    if (this.scene === "title" || this.scene === "done" || this.scene === "home") return SUN.near;
    if (this.scene === "intro" && !this.king.here) return SUN.near;
    const at = [...PHASES.map((p) => p.sun), 132, SUN.near];
    const i = Math.floor(this.lap);
    // On the way down it is you who brings it back.
    if (i === 2 && this.road) return at[2] + (at[3] - at[2]) * Math.min(1, this.sparks / 10);
    return at[i] + ((at[i + 1] ?? at[i]) - at[i]) * (this.lap - i);
  }

  // --- the melody ----------------------------------------------------------------------------------------------

  /** Is there anything here to strike? A floor that breaks only counts from above. */
  anythingIn(b: Box, below = false): boolean {
    if (below && this.drumIn(b)) return true;
    if (this.king.live && near(this.king.x, this.king.y, this.king.r * 0.9, b)) return true;
    if (this.foes.some((f) => f.age > BIRTH && bodies(f).some(([x, y]) => near(x, y, f.r, b)))) return true;
    if (this.shots.some((s) => s.kind === "point" && s.mode !== "struck" && near(s.x, s.y, s.r, b))) return true;
    return this.hazards.anythingIn(b) || this.arena.bells.some((c) => this.bellIn(c, b)) || this.arena.wheels.some((w) => near(w.x, w.y, w.r, b));
  }

  private bellIn(c: Bell, b: Box): boolean {
    const top = c.hat?.on ? 16 : 0;
    return !c.falling && c.born > 0.6 && c.lift < 20 && b.x1 > c.x - c.w / 2 && b.x0 < c.x + c.w / 2 && b.y1 > c.y - c.h / 2 - top && b.y0 < c.y + c.h / 2;
  }

  private drumIn(b: Box): Slab | undefined {
    return this.arena.slabs.find((s) => s.hits > 0 && b.x1 > s.x && b.x0 < s.x + s.w && b.y1 > s.y && b.y0 < s.y + s.h);
  }

  /** Light the piece this belongs to, if there is anything shut and it hasn't been lit already. Which one, or -1. */
  private toll(marks: readonly number[]): number {
    const { scene } = this;
    if (scene === "fight" ? this.exposed : scene === "path" ? this.unlocked : scene !== "title" && scene !== "home" && scene !== "done") return -1;
    const i = marks.find((k) => !this.rung.includes(k)) ?? -1;
    if (i < 0) return -1;
    this.rung.push(i);
    this.pulse[i] = 1;
    return i;
  }

  /** Why it won't ring for this, if it won't: somebody has hold of it, it has its hat on, or it isn't its turn. */
  private mute(b: Bell): "held" | "hat" | "turn" | null {
    if (b.held) return "held";
    if (b.hat?.on) return "hat";
    return b.nth && b !== this.due && this.scene === "fight" && !this.exposed && !this.rung.includes(b.marks[0]) ? "turn" : null;
  }

  /** The next of the tune, if there is any of it left to play. */
  private get due(): Bell | undefined {
    return this.tune.find((b) => !this.rung.includes(b.marks[0]));
  }

  private get tune(): Bell[] {
    return this.arena.bells.filter((b) => b.nth && !b.going).sort((a, b) => a.nth - b.nth);
  }

  /** It held you up, all the way, and that is all it did. Or that was its hat. */
  private balk(b: Bell, why: "held" | "hat" | "turn", dir: Dir): void {
    const { fx, player: p, air } = this;
    const { hat } = b;
    b.sqV = dir === "side" ? -2.5 : 2.5;
    if (why === "hat" && hat && dir !== "down") {
      this.doff(b, dir === "up" ? (b.x < p.x ? -120 : 120) : p.face * 460, dir === "up" ? -520 : -300);
      b.av += 0.2 * p.face;
      fx.ring(b.x, b.y - 24, 16, 70, this.ward.hue, 5, 0.28);
      air.push(b.x, b.y, p.face * 500, -200, 160);
      return;
    }
    audio.deny(b.x - this.cam.x);
    b.no = why === "turn" ? 0.55 : 0;
    if (!hat || why !== "hat") return;
    hat.sqV = 13;
    hat.av += b.x > p.x ? 7 : -7;
  }

  /** Off, and away up its thread. */
  private doff(b: Bell, vx: number, vy: number): void {
    const { hat } = b;
    if (!hat?.on) return;
    Object.assign(hat, { on: false, x: b.x, y: b.y - 26, vx, vy, av: Math.sign(vx) * 13, t: 0 });
    audio.cap(b.x - this.cam.x);
  }

  /**
   * Rung by somebody else, without you. It counts, but it never takes the last plate off: that is yours to do.
   * Whether it did anything.
   */
  chime(b: Bell): boolean {
    if (b.held || this.scene !== "fight" || this.exposed) return false;
    if (b.hat?.on) {
      this.doff(b, 240, -420);
      return true;
    }
    if (this.mute(b) || this.lit >= this.ward.n - 1) return false;
    const i = this.toll(b.marks);
    if (i < 0) return false;
    this.answer(b);
    b.ring = 1;
    b.sqV = 3;
    this.fly(b.x, b.y, i);
    this.chip(i);
    this.sound(true, b, 1, b.x);
    this.hum();
    return true;
  }

  /** The blade's box this tick. One swing is one note, however much it meets. */
  strike(box: Box, dir: Dir): boolean {
    const { king, player: p, fx } = this;
    const hitKing = king.live && near(king.x, king.y, king.r * 0.9, box);
    const foes = this.foes.filter((f) => f.alive && f.age > BIRTH && bodies(f).some(([x, y]) => near(x, y, f.r + 4, box)));
    const met = this.arena.bells.filter((b) => this.bellIn(b, box));
    const mutes = met.map((b) => this.mute(b));
    const bells = met.filter((_, i) => !mutes[i]);
    const wheels = this.arena.wheels.filter((w) => near(w.x, w.y, w.r + 4, box));
    const shots = this.shots.filter((s) => s.alive && s.mode !== "struck" && s.mode !== "hang" && near(s.x, s.y, s.r + (s.kind === "point" ? 12 : 6), box));

    const drum = dir === "down" && !hitKing ? this.drumIn(box) : undefined;
    const snag = this.hazards.strike(box, dir);

    if (!hitKing && !foes.length && !met.length && !wheels.length && !shots.length && !drum && !snag) {
      // Thorns will hold you up, but they don't sing.
      const bed = box.y1 > this.bounds.bed && (this.road || this.arena.groundAt(p.x) === null);
      if (dir === "down" && (bed || this.arena.pricks(box.x0 + 14, box.y0, box.x1 - 14, box.y1, 0))) {
        p.recoilFrom("down", false);
        fx.burst(p.x, Math.min(p.y + 70, this.bounds.bed), 5, BLOOD, 220, -Math.PI / 2, 0.9);
        audio.land(1);
        return true;
      }
      return false;
    }

    const flying = p.airborne;
    const fighting = this.scene === "fight";
    const { exposed } = this;
    const { n } = this.ward;
    if (flying) this.chain++;
    // Everything holds you up. Only what has a piece of its own lights it.
    const i = Math.max(0, this.chain - 1) % PHRASE;
    if (this.lit >= n && !fighting && this.scene !== "path") this.rung = [];
    const tolled = [
      ...bells.map((b) => ({ x: b.x, y: b.y, i: this.toll(b.marks), b })),
      ...(drum ? [{ x: p.x, y: drum.y, i: this.toll(drum.marks) }] : []),
      ...shots.map((s) => ({ x: s.x, y: s.y, i: s.mode === "loose" ? this.toll(this.shedMarks[s.index] ?? []) : -1 })),
    ].filter((q) => q.i >= 0);
    const done = tolled.length > 0 && this.lit === n;
    // Before they are tired out by this one.
    const give = foes.length ? Math.max(...foes.map((f) => springIn(f, dir))) : hitKing || wheels.length || shots.length || drum || snag || !bells.length ? 1 : Math.max(...bells.map((b) => this.spring(b)));
    this.hum();

    const out = dir === "down" ? Math.PI / 2 : dir === "up" ? -Math.PI / 2 : p.face > 0 ? 0 : Math.PI;
    const hurts = hitKing && fighting && exposed;
    const points = shots.filter((s) => s.kind === "point");
    const main = hitKing ? king : (points[0] ?? foes[0] ?? bells[0] ?? met[0] ?? wheels[0] ?? shots[0] ?? snag ?? { x: p.x, y: drum!.y });
    const size = hitKing ? king.r : 18;
    const cx = Math.max(box.x0, Math.min(box.x1, main.x)) - Math.cos(out) * size * 0.4;
    const cy = Math.max(box.y0, Math.min(box.y1, main.y)) - Math.sin(out) * size * 0.4;

    for (const s of shots) {
      if (s.kind === "point") {
        // It is yours now.
        s.mode = "struck";
        s.age = 0;
        s.vx = Math.cos(out) * 900;
        s.vy = Math.sin(out) * 900;
        fx.ring(s.x, s.y, 14, 74, this.theme.player, 6, 0.28);
        fx.shake(6, Math.cos(out), Math.sin(out));
        continue;
      }
      s.alive = false;
      fx.burst(s.x, s.y, 4, RED, 240, out);
    }
    for (const f of foes) if (struck(this, f, dir, out, box)) this.slay(f, out);
    for (const b of bells) {
      b.ring = 1;
      b.av += (b.letter ? 2.6 : 0.34) * (dir === "side" ? p.face : b.x > p.x ? 1 : -1);
      b.tipV += (dir === "side" ? p.face : b.x > p.x ? 1 : -1) * 2.6;
      b.clapV -= Math.sign(b.tipV) * 5;
      b.sqV = dir === "side" ? -4.5 : 4.5;
      if (b.sway) b.push = 0.3;
      // On the road you may stay on one as long as you like, and wait for your moment. In a fight you have to move.
      const rest = b.letter ? REST.letter : b.of === "road" ? REST.road : REST.fight;
      b.rest = b.spent = Math.min(REST.most, b.rest * 0.8 + rest);
      this.answer(b);
    }
    // One thing at a time: if anything rang, that is what you hear.
    if (!bells.length) met.forEach((b, i) => this.balk(b, mutes[i]!, dir));
    if (drum) this.crack(drum);
    for (const w of wheels) this.spark(w, out);
    if (bells.length && !bells[0].letter) fx.ring(bells[0].x, bells[0].y, 20, 62, this.theme.text, 3, 0.4);
    if (!hitKing || !flying) king.calm();
    if (hitKing) {
      if (flying && !done) king.crowd();
      king.struck(Math.cos(out), Math.sin(out), hurts ? 6 : flying ? 1.5 : 0.4);
      fx.shake(hurts ? 8 : 3 + Math.min(4, i * 0.6), Math.cos(out), Math.sin(out));
      if (fighting && !hurts) {
        // Off the shield. It will hold you up, and that is all it will do.
        fx.ring(king.x, king.y, king.r * 1.45, king.r * 1.75, this.ward.hue, 5, 0.22);
      }
    }
    if (fighting) for (const q of tolled) this.chip(q.i);
    fx.burst(cx, cy, hitKing ? 7 + i : 5, this.theme.text, 420, out + Math.PI, 0.9);
    if (this.scene !== "title") fx.ring(cx, cy, 6, 30 + i * 3, this.theme.text, 4, 0.16);
    for (const q of tolled) this.fly(q.x, q.y, q.i);
    this.sound(tolled.length > 0, bells.find((b) => tolled.some((q) => "b" in q && q.b === b)) ?? bells[0], give, main.x - this.cam.x);
    if (hitKing) {
      if (!hurts) audio.knock(fighting ? "shield" : "king", main.x - this.cam.x);
    } else if (points.length || wheels.length || snag) audio.knock("steel", main.x - this.cam.x);
    else if (foes.length || (shots.length && !tolled.length)) audio.knock(foes.length ? "mote" : "shot", main.x - this.cam.x);
    p.recoilFrom(dir, hitKing, give);
    this.anchor = { x: p.x, y: main.y - 60 };
    this.freeze(hurts ? 0.075 : hitKing ? 0.045 : drum ? 0.05 : points.length ? 0.075 : wheels.length ? 0.045 : 0.03);

    if (hurts) this.wound(flying ? FIGHT.air : FIGHT.ground, out);
    if (done) {
      if (fighting) this.breach();
      else if (this.lock?.opens) this.unlock(this.lock);
      else {
        this.blaze = 0.5;
        this.mend();
      }
    }
    if ((this.scene === "done" || (this.scene === "title" && this.eye > 0.6)) && bells.some((b) => b.letter === "O")) this.begin();
    return true;
  }

  /**
   * Bells are the only things with notes in them. A new one is the next note up, and that is its note from
   * then on, however often you come back to it. One with several strikes in it goes up at each, and keeps the last.
   */
  private sound(tolled: boolean, b: Bell | undefined, give: number, x: number): void {
    if (!tolled && !b) return;
    this.notes++;
    // With nothing left to open they just go on up, for the way out.
    const n = b && !b.marks.length ? PHRASE : this.ward.n;
    const fresh = tolled ? !b || b.tone < 0 || b.marks.length > 1 : b!.tone < 0;
    const k = !fresh ? b!.tone : tolled ? Math.min(n - 1, this.sung++) : this.over++ % PHRASE;
    if (b) b.tone = k;
    audio.ring(k, n, x, tolled || fresh, give);
  }

  /** How much of a bounce there is in a bell: all of it, once it has had its rest. */
  private spring(b: Bell): number {
    if (b.rest <= 0 || b.letter || b.of === "road") return 1;
    return Math.max(REST.least, 1 - 0.55 * Math.min(1, b.rest / REST.fight));
  }

  /** A note leaves for its place in the scene. That is in the window, so the note is too. */
  private fly(x: number, y: number, i: number): void {
    const [sx, sy] = [x - this.cam.x, y - this.cam.y];
    this.fx.flyers.push({ x: sx, y: sy, sx, sy, t: 0, delay: 0, bend: (sx - this.organ.spots[i][0] - this.organ.dx) * 0.25, lane: i });
  }

  /** One plate off him. */
  private chip(i: number): void {
    const { king, fx, ward: w } = this;
    const a = king.spin * 0.4 + ((i + 0.5) / w.n) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = [king.x + Math.cos(a) * king.r * 1.6, king.y + Math.sin(a) * king.r * 1.6];
    fx.chunk(x, y, a, 380, 30, 18, w.hue);
    fx.burst(x, y, 4, w.hue, 260, a, 0.8);
    audio.chip();
  }

  /** A bell on the road has been struck, and some of those are waiting to be. */
  private answer(b: Bell): void {
    const did = this.arena.ring(b);
    if (did === "gives") {
      this.arena.open(b.gives!);
      this.fx.ring(b.x, b.y, 24, 130, this.ward.hue, 6, 0.4);
      this.fx.burst(b.x, b.y, 8, this.ward.hue, 360);
    } else if (did === "runs") audio.zip(b.x - this.cam.x);
    else if (did === "beads" && b.beads) {
      // The outermost layer goes, a petal at a time, and there is the next one.
      const hue = LEFT[b.beads];
      const n = PETALS[b.beads];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.3;
        this.fx.chunk(b.x + Math.cos(a) * 30, b.y + Math.sin(a) * 30, a, 260 + (i % 3) * 70, 22, 17, hue);
      }
      this.fx.ring(b.x, b.y, 30, 96, hue, 6, 0.3);
      this.fx.shake(3, 0, 1);
      audio.husk(b.x - this.cam.x);
    }
  }

  /** A floor that will not take much more of this. */
  private crack(s: Slab): void {
    const { player: p, fx } = this;
    s.hits--;
    s.dipV += 220;
    fx.burst(p.x, s.y, 8, this.theme.slab, 420, -Math.PI / 2, 1.2);
    fx.shake(5, 0, 1);
    audio.drum(s.hits, p.x - this.cam.x);
    // The lowest layer of it.
    if (s.hits) for (let x = s.x + 20; x < s.x + s.w; x += 38) fx.chunk(x, s.y + s.h + s.hits * 11, Math.PI / 2 + (Math.random() - 0.5), 60 + Math.random() * 160, 30, 12, LEFT[s.hits]);
    if (s.hits) return;
    this.arena.slabs = this.arena.slabs.filter((q) => q !== s);
    // And whatever was running about on it.
    this.arena.wheels = this.arena.wheels.filter((w) => {
      const rode = Math.abs(w.y + w.r - s.y) < 20 && w.x > s.x && w.x < s.x + s.w;
      if (rode) {
        fx.burst(w.x, w.y, 10, RED, 520);
        for (let i = 0; i < 3; i++) fx.chunk(w.x, w.y, Math.PI * (0.2 + i * 0.3), 420, 40, 26, RED);
      }
      return !rode;
    });
    for (let x = s.x + 24; x < s.x + s.w; x += 46) fx.chunk(x, s.y + s.h / 2, Math.PI / 2 + (Math.random() - 0.5) * 1.6, 180 + Math.random() * 260, 46, 32, this.theme.slab);
    fx.ring(p.x, s.y, 30, 260, this.theme.text, 8, 0.4);
    fx.shake(12, 0, 1);
    this.freeze(0.07);
    audio.slam();
  }

  /**
   * Something heavy has gone through a floor of paper, \`half\` either side of x. The first hole in each lights
   * a piece, the same as breaking one would. Was there any paper there?
   */
  pierce(x: number, y: number, half: number): boolean {
    const [x0, x1] = [x - half, x + half];
    const torn = this.arena.slabs.filter((s) => s.id === "sheet" && Math.abs(s.y - y) < 30 && s.x < x1 && s.x + s.w > x0);
    if (!torn.length) return false;
    const i = this.toll(torn[0].marks);
    const left = torn.flatMap((s) => {
      const cut = (a: number, b: number): Slab => ({ ...s, x: a, tx: a, w: b - a, tw: b - a });
      return [cut(s.x, x0), cut(x1, s.x + s.w)].filter((q) => q.w > 24);
    });
    this.arena.slabs = [...this.arena.slabs.filter((s) => !torn.includes(s)), ...left];
    if (i < 0) return true;
    this.fly(x, y, i);
    this.sound(true, undefined, 1, x - this.cam.x);
    this.hum();
    if (this.lit === this.ward.n && this.lock?.opens) this.unlock(this.lock);
    return true;
  }

  /** The last of the bells, and what was shut is not. */
  private unlock({ opens, at, ward: w }: Lock): void {
    const { fx, player: p } = this;
    this.arena.open(opens!);
    audio.mend();
    audio.slide();
    fx.ring(p.x, p.y, 20, 240, w.hue, 10, 0.5);
    if (at) {
      fx.ring(at.x, at.y, 30, 330, w.hue, 12, 0.6);
      for (let i = 0; i < w.n; i++) {
        const a = ((i + 0.5) / w.n) * Math.PI * 2 - Math.PI / 2;
        fx.chunk(at.x + Math.cos(a) * 40, at.y + Math.sin(a) * 40, a, 300, 24, 16, w.hue);
      }
    }
    fx.shake(8);
    this.quake(500, 0.6);
    this.freeze(0.07);
    this.pulse.fill(1);
  }

  private spark(w: Wheel, out: number): void {
    w.kick = 1;
    this.fx.burst(w.x, w.y, 6, this.theme.text, 520, out + Math.PI, 1.1);
    this.fx.shake(5, Math.cos(out), Math.sin(out));
  }

  /** A whole phrase, for its own sake. */
  private mend(): void {
    const { fx, player: p } = this;
    audio.mend();
    fx.ring(p.x, p.y, 20, 240, this.ward.hue, 10, 0.5);
    fx.shake(5);
    this.freeze(0.06);
    this.pulse.fill(1);
  }

  /** The last plate. For a few seconds he is only a king. */
  private breach(): void {
    const { fx, king, player: p, ward: w } = this;
    this.open = this.openFor = FIGHT.reel + ACTS[this.act].open;
    this.shield = 0;
    audio.breach();
    this.hum();
    this.pulse.fill(1);
    fx.flash = 0.45;
    fx.ring(king.x, king.y, king.r * 1.4, 460, w.hue, 16, 0.6);
    fx.ring(king.x, king.y, king.r, 260, this.theme.text, 8, 0.4);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      fx.chunk(king.x + Math.cos(a) * king.r * 1.5, king.y + Math.sin(a) * king.r * 1.5, a, 420 + Math.random() * 300, 24 + Math.random() * 22, 18, i % 3 ? w.hue : this.theme.text);
    }
    fx.shake(14);
    this.quake(king.x, 0.9);
    this.freeze(0.17);
    this.slow(0.3, 0.26);
    this.clearShots();
    king.stagger(FIGHT.reel);
    if (this.chain >= w.n) this.mutter("aloft", 25);
    // Something back for your trouble; and all of it, if you are new to this, or have had enough of it already.
    let healed = p.heal();
    while ((!this.act || this.deathsHere >= MERCY_WHOLE) && p.heal()) healed = true;
    if (healed) audio.heal();
    if (this.told === 1) {
      this.told = 2;
      this.say(NOW, 2.4, 42, 205);
    }
  }

  private wound(d: number, out: number): void {
    const { fx, king } = this;
    const bar = ACTS[this.act].hp;
    const least = (Math.ceil(this.hp / bar) - 1) * bar;
    this.hp = Math.max(least, this.hp - d);
    audio.wound(d > 1);
    fx.burst(king.x, king.y, 6 + d * 3, RED, 520, out, 0.8);
    if (this.hp > least) return;
    if (!this.hp) {
      this.complete();
      return;
    }
    this.snap(out);
  }

  /**
   * A whole section of him gone, and that is the end of it: he is shut again before you could have swung. He
   * goes up like a paper bag, and you go with it, to somewhere you can stand.
   */
  private snap(out: number): void {
    const { fx, king, player: p } = this;
    this.snapped = 0;
    // It is losing that makes him hurry, not how long you take about it.
    king.tempo += FIGHT.haste;
    if (p.heal()) audio.heal();
    this.clearShots();
    this.reshield(0.5);
    this.shield = 1;
    king.roar(out + Math.PI);
    audio.roar();
    this.kin.cower(1.4);
    audio.slam();
    const [x, y] = this.refuge();
    // Out from under him sooner than up through him.
    p.blow(x, y, p.y > king.y + 30 ? 560 : PLAYER.jump);
    fx.flash = 0.3;
    fx.shock(king.x, king.y, king.r, 620);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
      fx.scrap(king.x + Math.cos(a) * king.r, king.y + Math.sin(a) * king.r, a, 500 + Math.random() * 700, 8 + Math.random() * 16, i % 3 ? RED : BONE);
    }
    this.gust(king.x, king.y, 1500);
    fx.shake(16);
    this.quake(king.x, 1.1);
    this.freeze(0.16);
    this.slow(0.4, 0.14);
  }

  /** Air, away from here, on every side. */
  private gust(x: number, y: number, v: number): void {
    for (let i = 0; i < 6; i++) {
      const [c, s] = [Math.cos((i / 6) * Math.PI * 2), Math.sin((i / 6) * Math.PI * 2)];
      this.air.push(x + c * 210, y + s * 210, c * v, s * v, 330);
    }
  }

  /** The nearest thing to stand on that isn't underneath him. */
  private refuge(): [number, number] {
    const { player: p, king } = this;
    const way = Math.sign(p.x - king.x) || -p.face;
    const spots = this.arena.slabs.filter((s) => s.of === "here" && !s.leaving).map((s): [number, number] => {
      const pad = Math.min(44, s.w / 2);
      return [Math.max(s.x + pad, Math.min(s.x + s.w - pad, king.x + way * 330)), s.y];
    });
    const cost = ([x, y]: [number, number]) => Math.abs(x - p.x) + Math.abs(y - p.y) * 0.5 + Math.max(0, 280 - (x - king.x) * way) * 3;
    return spots.sort((a, b) => cost(a) - cost(b))[0] ?? [p.x, p.y];
  }

  /** He has had enough. Whatever this place was, it is over. */
  private complete(): void {
    const { fx, king, player: p } = this;
    const { corner } = ACTS[this.act];
    audio.phrase();
    this.open = 0;
    this.rung = Array.from({ length: this.ward.n }, (_, i) => i);
    this.shield = 0;
    // The rest of him went with a bang. This just stops.
    fx.flash = 0.22;
    fx.ring(king.x, king.y, king.r * 1.2, 300, this.theme.text, 3, 0.9);
    this.freeze(0.3);
    this.slow(0.16, 0.5);
    king.hush();
    this.pulse.fill(1);
    this.organ.spots.forEach(([x, y], i) => fx.flyers.push({ x, y, sx: x, sy: y, t: 0, delay: 0.1 + i * 0.045, bend: (x - 500) * 0.35, lane: null }));
    king.live = false;
    king.quiet();
    this.clearShots();
    this.clearFoes();
    p.invuln = 9;
    while (p.heal());
    this.faces.win(king.x, king.y);
    this.deathsHere = this.kept = 0;
    const next = ACTS[++this.act];
    this.go("turn");
    this.show = !next ? this.collapse() : next.corner === corner ? this.change() : this.flee();
  }

  /** One of his own points, sent home. */
  returned(s: Shot): void {
    const { king, fx } = this;
    const a = Math.atan2(s.vy, s.vx);
    fx.burst(s.x, s.y, 18, this.theme.player, 620, a + Math.PI, 1);
    if (!king.live) {
      // Nobody to give it back to but the light.
      this.sparks++;
      fx.ring(s.x, s.y, 30, 260, this.theme.text, 6, 0.5);
      return;
    }
    this.mutter("returned", 5);
    king.struck(Math.cos(a), Math.sin(a), 5);
    king.stagger();
    fx.shake(12, Math.cos(a), Math.sin(a));
    fx.ring(king.x, king.y, king.r * 0.6, king.r * 2.6, this.theme.player, 9, 0.35);
    this.freeze(0.09);
    audio.returned();
    // Behind a shield it only makes him see stars, which is as good a time as any to ring something.
    if (this.exposed) this.wound(FIGHT.point, a);
  }

  private stepFlyers(): void {
    const { king, fx } = this;
    for (const f of fx.flyers) {
      if (f.delay > 0) {
        f.delay -= DT;
        continue;
      }
      const home = f.lane !== null;
      f.t = Math.min(1, f.t + DT / (home ? 0.22 : 0.32));
      const e = f.t * f.t;
      if (home) {
        const i = f.lane as number;
        const { spots: at, dx, dy } = this.organ;
        const [hx, hy] = at[i] ? [at[i][0] + dx, at[i][1] + dy] : [500, 400];
        f.x = f.sx + (hx - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
        f.y = f.sy + (hy - f.sy) * e - Math.sin(f.t * Math.PI) * 50;
        if (f.t >= 1) {
          this.joltV[i] += 190;
          this.pulse[i] = Math.max(this.pulse[i], 0.55);
          fx.burst(f.x + this.cam.x, f.y + this.cam.y, 3, this.ward.hue, 200, -Math.PI / 2, 0.9);
        }
        continue;
      }
      f.x = f.sx + (king.x - this.cam.x - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
      f.y = f.sy + (king.y - this.cam.y - f.sy) * e - Math.sin(f.t * Math.PI) * 60;
      if (f.t >= 1) {
        king.struck(0, 0, 2);
        fx.burst(king.x, king.y, 4, this.ward.hue, 480);
      }
    }
    fx.flyers = fx.flyers.filter((f) => f.t < 1);
  }

  /** Both feet on the ground. The song stops. */
  dropChain(): void {
    if (this.chain === 0) return;
    this.king.calm();
    if (this.scene !== "fight" && this.scene !== "path" && this.blaze <= 0) {
      audio.dropped(this.lit, this.ward.n);
      this.rung = [];
    }
    this.chain = this.over = 0;
    this.hum();
  }

  /** Knocked out of it. Where bells can fall quiet at all, that costs you the last of them. */
  stumble(): void {
    if (this.scene !== "fight" || this.exposed || !this.hush) return;
    if (this.lit > Math.min(this.kept, this.ward.n >> 1)) this.quieten();
  }

  // --- the fight ---------------------------------------------------------------------------------------------------

  /** The court comes on in acts: never the next until this one is finished with. */
  private muster(): void {
    const court = COURTS[this.act];
    if (!this.exposed) for (const b of this.arena.bells) if (b.guard && !b.going && b.born >= 1 && !b.to && !this.foes.some((f) => f.bell === b)) perch(this, b);
    this.foeTimer -= DT;
    if (!court.waves.length || this.foeTimer > 0 || this.king.pipes.length || this.foes.some((f) => f.kind !== "crane")) return;
    for (const call of court.waves[this.waveN]) summon(this, call);
    this.waveN = (this.waveN + 1) % court.waves.length;
    this.foeTimer = court.lull;
  }

  /** Not killed. Let out. */
  slay(f: Foe, out: number): void {
    f.alive = false;
    if (f.kind !== "crane") this.foeTimer = Math.max(this.foeTimer, COURTS[this.act]?.lull ?? 0);
    drop(f, true);
    this.kin.free(f);
    this.fx.burst(f.x, f.y, 7, RED, 380, out, 1);
    this.fx.ring(f.x, f.y, f.r, f.r * 2.4, RED, 5, 0.25);
  }

  private contacts(): void {
    const { player: p, king } = this;
    if (p.dead) return;
    const h = 13;
    const box: Box = { x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h };
    for (const w of this.arena.wheels) if (near(w.x, w.y, w.r * 0.84, box) && p.hurt(w.x, w.y)) return;
    // Thorns only bite what is coming at them. Brushing past on the way out is free.
    const thorn = this.arena.pricks(p.x - 17, p.y - 17, p.x + 17, p.y + 17, 10);
    const into = thorn && { u: p.vy >= 0, d: p.vy <= 0, l: p.vx >= 0, r: p.vx <= 0 }[thorn.way];
    if (thorn && into && p.hurt(thorn.way === "l" ? p.x + 40 : thorn.way === "r" ? p.x - 40 : p.x, thorn.way === "u" ? p.y + 60 : thorn.way === "d" ? p.y - 60 : p.y)) return;
    if (king.live && !king.harmless && near(king.x, king.y, king.r * 0.74, box) && p.hurt(king.x, king.y)) return;
    const bite = this.hazards.touch(box);
    if (bite && p.hurt(bite.x, bite.y)) return;
    const pipe = king.pipeHits(box.x0, box.x1);
    if (pipe && p.hurt(p.x, p.y - 60)) return;
    for (const f of this.foes) if (stings(f, p.x, p.y, h) && p.hurt(f.x, f.y)) return;
    for (const s of this.shots) {
      // Yours, or not down yet, or stuck fast.
      if (s.mode === "struck" || s.mode === "hang" || s.mode === "stuck") continue;
      if (near(s.x, s.y, s.r * 0.75, box) && p.hurt(s.x, s.y)) {
        // His points go on their way; they are still his.
        if (s.kind !== "point") s.alive = false;
        return;
      }
    }
  }

  private clearShots(): void {
    for (const s of this.shots) this.fx.burst(s.x, s.y, 2, RED, 200);
    this.shots.length = 0;
    this.king.recall();
  }

  /** He has let go of all of them at once. */
  private clearFoes(): void {
    for (const f of this.foes) this.slay(f, -Math.PI / 2);
    this.foes.length = 0;
  }

  // --- the way round ----------------------------------------------------------------------------------------------------

  /** Is any of this near enough to the window to matter? */
  sees(b: Box): boolean {
    const { x, y } = this.cam;
    return b.x1 > x - 200 && b.x0 < x + SIZE + 200 && b.y1 > y - 200 && b.y0 < y + SIZE + 200;
  }

  /** Open the frame on one side, and put a road there. */
  private lay(side: number): void {
    const path = PATHS[side];
    const { dx, dy, long } = path;
    // The sheets of the scenery only come round again every four thousand. No corner has any that go by, so
    // that is where to begin again from nothing.
    if (side < 3) this.gone.x = this.gone.y = 0;
    this.hazards.set(path.hazards ?? []);
    const act = side < 2 ? ACTS[this.act] : null;
    this.arena.pave(path, act?.layout ?? OPEN_FLOOR, act ? rack(act.wards[0], act.mood) : []);
    // A floor of paper isn't for breaking. Not by you.
    this.arena.slabs.filter((s) => s.id === "drum").forEach((s, i) => {
      if (path.drums?.[i].paper) Object.assign(s, { id: "sheet", hits: 0 });
    });
    this.shedMarks = tally(path).shed;
    if (side === 3) this.arena.stand(WORDMARK.letters, -long, "next");
    if (side === 3) this.kin.gather();
    this.road = { path, side, leg: 0 };
    this.bounds = { l: L + Math.min(0, dx * long), r: R + Math.max(0, dx * long), t: T + Math.min(0, dy * long), bed: side < 2 ? SPIKE_Y : Infinity };
    this.shedN = this.slips = 0;
    this.chain = this.blaze = this.open = this.shield = 0;
    this.raise(path.locks[0].ward, path.mood);
    audio.enter(path.mood);
    this.hum();
  }

  private travel(r: Road): void {
    const { path, side } = r;
    const { player: p, king } = this;
    const ahead = (q: { x: number; y: number }) => (q.x - p.x) * path.dx + (q.y - p.y) * path.dy;
    if (this.scene === "path") {
      const rest = path.rests[r.leg];
      if (rest && (p.ground?.id === \`rest\${r.leg}\` || ahead(rest) < -240)) this.reach(r);
      for (const s of path.streams ?? []) {
        const t = this.arena.t + s.ph;
        if (s.leg === r.leg && ahead(s) > 230 && Math.floor(t / s.every) !== Math.floor((t - DT) / s.every)) this.drop(s, 0);
      }
    }
    // Nothing he throws gets as far as a ledge. You can stand there and watch how they come.
    const home = path.rests[r.leg - 1];
    if (home && path.dx)
      for (const s of this.shots) {
        if (s.kind !== "orb" || (s.x - home.x) * path.dx > home.w / 2 + 50) continue;
        s.alive = false;
        this.fx.burst(s.x, s.y, 3, RED, 160);
      }
    if (side === 0 && r.leg > 0) {
      // The thorns come up after you.
      const { bounds: b } = this;
      b.bed = Math.max(path.rests[r.leg - 1].y + 190, Math.min(b.bed, this.cam.y + SIZE + 40) - 700 * DT);
    }
    if (side < 2) {
      const [last] = path.perches.slice(-1);
      const at = path.perches.find((q) => ahead(q) > 330) ?? last;
      king.tx = at.x;
      king.ty = at.y;
      king.sTo = 0.8;
    } else if (side === 2) this.tumble(path);

    const { x, y } = p;
    const there = [y < FLOOR - 30 - path.long, x > path.long + L + 36, !!p.ground && y > path.long + 800, x < 760 - path.long][side];
    if (there && !p.dead) this.arrive(r);
  }

  private drop(s: { x: number; y: number; vx: number; vy: number }, age: number): void {
    const v = Math.hypot(s.vx, s.vy);
    this.shots.push({ ...orb(s.x + s.vx * age, s.y + s.vy * age, Math.atan2(s.vy, s.vx), v), r: 15, age: 1 });
  }

  /** Whatever hangs or falls along this stretch, as if it had always been there. */
  private stock(r: Road): void {
    this.shots.length = 0;
    for (const s of r.path.streams ?? []) {
      if (s.leg !== r.leg) continue;
      const since = (this.arena.t + s.ph) % s.every;
      const home = r.path.rests[r.leg - 1];
      const far = Math.abs(s.vx ? (s.x - home.x - home.w / 2 - 50) / s.vx : (home.y - s.y) / s.vy);
      for (let t = since; t < far; t += s.every) this.drop(s, t);
    }
    r.path.shed?.slice(0, this.shedN).forEach((q, i) => this.shots.push({ ...point(q.x, q.y, 0, 0, i, "loose"), age: 0.2 }));
  }

  /** A ledge. Breathe. */
  private reach(r: Road): void {
    const { player: p } = this;
    const rest = r.path.rests[r.leg];
    this.deathsHere = this.slips = 0;
    // It is possible to go straight past a ledge before it has appeared. You will want it there if you fall.
    const { opens } = r.path.locks[r.leg];
    if (opens && !this.arena.opened.has(opens)) this.arena.open(opens);
    r.leg++;
    // What is behind you is only something to be confused by.
    this.arena.leave((b) => (b.x - rest.x) * r.path.dx + (b.y - rest.y) * r.path.dy < -40);
    if (r.path.streams?.some((s) => s.leg === r.leg)) this.stock(r);
    this.setTheme(r.path.themes[r.leg] ?? this.theme, rest.x, rest.y);
    if (this.lock) this.raise(this.lock.ward, r.path.mood);
    this.fx.ring(rest.x, rest.y, 20, 200, this.theme.text, 5, 0.5);
    if (p.heal()) audio.heal();
    else audio.tick();
    const line = (save.wins ? ROAD_AGAIN : ON_THE_ROAD)[r.side][r.leg - 1];
    if (line) this.say(line, 2.3, 38, 88);
  }

  /** He falls ahead of you, and comes apart as he goes. */
  private tumble(path: Path): void {
    const { king, player: p, fx } = this;
    if (!king.here) return;
    king.free = false;
    king.awe = 1;
    king.vx = (500 + Math.sin(this.time * 2.3) * 150 - king.x) * 3;
    king.vy = Math.max(0, Math.min(1000, (p.y + 400 - king.y) * 6));
    king.spinV = 2.2;
    const shed = path.shed ?? [];
    const next = shed[this.shedN];
    if (next && king.y > next.y - 30) {
      const { x, y, a } = king.lose(this.shedN + 1);
      this.shots.push({ ...point(next.x, next.y, a, 0, this.shedN, "loose") });
      fx.burst(x, y, 6, RED, 260, a);
      fx.ring(next.x, next.y, 60, 20, RED, 5, 0.3);
      audio.shed(this.shedN);
      this.shedN++;
    } else if (!next) this.square(king.x, king.y);
  }

  /** How fast anything can fall here. On the way down there is time to look around. */
  get falling(): number {
    return this.road?.side === 2 ? 520 : PLAYER.maxFall;
  }

  /** What is left when you take everything off. */
  private square(x: number, y: number): void {
    const { king, fx } = this;
    fx.ring(x, y, 20, 260, RED, 8, 0.6);
    fx.burst(x, y, 12, RED, 340);
    king.here = false;
    king.awe = 0;
    this.core = { x, y, px: x, py: y, vx: 0, vy: 200, sq: 0.5, sqV: 0, calm: 0, landed: false, soft: false, open: 0, openTo: 0, blink: 3, lookX: 0, lookY: 0.4, size: 40, to: null };
    audio.pop();
  }

  private arrive(r: Road): void {
    const { dx, dy, long } = r.path;
    this.gone.x += dx * long;
    this.gone.y += dy * long;
    this.heave(-dx * long, -dy * long);
    this.road = null;
    this.stop = r.side + 1;
    this.littered = true;
    this.bounds = { l: L, r: R, t: T, bed: r.side < 2 ? SPIKE_Y : Infinity };
    this.shots.length = 0;
    if (r.side < 2) {
      this.go("turn");
      this.show = this.corner();
    } else if (r.side === 2) {
      this.go("ending");
      this.show = this.ending();
    } else this.show = this.asleep();
  }

  /** Corners are all the same place. It is the rest of the world that moves. */
  private heave(dx: number, dy: number): void {
    const { player, king, core, fx, cam } = this;
    for (const o of [player, core, cam]) {
      if (!o) continue;
      o.x += dx;
      o.px += dx;
      o.y += dy;
      o.py += dy;
    }
    for (const o of [...fx.shards, ...fx.rings, ...fx.ghosts, ...fx.scraps]) {
      o.x += dx;
      o.y += dy;
    }
    fx.streaks.length = 0;
    for (const o of [king, this.arena, this.air, this.hazards, this.kin, this.faces]) o.shift(dx, dy);
    for (const o of [this.organ, this.organWas]) {
      if (!o) continue;
      o.home.x += dx;
      o.home.y += dy;
    }
  }

  /** The window follows along the road and nowhere else. It never zooms, and it never turns. */
  private anchor = { x: 0, y: 0 };
  /** Where the window goes on the road, for somebody at \`q\` who last touched something at \`foot\`. */
  private seeFrom(q: { x: number; y: number }, foot = q.y): { x: number; y: number } {
    const { dx, dy, long } = this.road!.path;
    let [x, y] = [0, 0];
    if (dx) x = dx > 0 ? Math.max(0, Math.min(long, q.x - 360)) : Math.min(0, Math.max(-long, q.x - 600));
    if (dy < 0) y = Math.min(0, Math.max(-long, Math.max(q.y - 760, Math.min(q.y - 260, foot - 690))));
    if (dy > 0) y = Math.max(0, Math.min(long, q.y - 300));
    return { x, y };
  }

  private stepCam(): void {
    const { cam, player: p, road } = this;
    cam.px = cam.x;
    cam.py = cam.y;
    let x = 0;
    let y = 0;
    if (road) {
      // Hold on the last thing they stood on or bounced off, not on them: a window that bobs is a window you
      // can't aim through. It only follows the body itself when that is about to leave.
      if (p.ground) this.anchor = { x: p.x, y: p.y };
      else if (p.string) this.anchor = p.string.mid;
      ({ x, y } = this.seeFrom(p, this.anchor.y));
    }
    const k = 1 - Math.exp(-(road ? 7 : 4.5) * DT);
    cam.x += (x - cam.x) * k;
    cam.y += (y - cam.y) * k;
    for (const o of [this.organ, this.organWas]) {
      if (!o) continue;
      o.dx = (o.home.x - cam.x) * FAR;
      o.dy = (o.home.y - cam.y) * FAR;
    }
    if (road || !this.littered) return;
    if (Math.hypot(cam.x, cam.y) < 0.6) {
      cam.x = cam.y = 0;
      this.littered = false;
      this.arena.sweep();
      this.hazards.set(ACTS[this.act]?.hazards ?? []);
    }
  }

  // --- scenes ---------------------------------------------------------------------------------------------------------

  toTitle(): void {
    this.setPaused(false);
    this.show = null;
    this.reset();
    this.snapTheme(THEMES.light);
    this.arena.morph(OPEN_FLOOR, true);
    this.arena.spell(WORDMARK.letters);
    this.sun = SUN.near;
    this.player.place(OPEN_FLOOR.start.x, OPEN_FLOOR.start.y);
    this.player.edges = [true, true, true, true];
    this.eye = 0;
    if (save.wins) this.faces.carton.stand(884, 58, false);
    audio.enter("title");
    this.go("title");
  }

  private reset(): void {
    this.arena.clear();
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    for (const o of [this.air, this.hazards, this.kin, this.faces]) o.clear();
    this.gone.x = this.gone.y = this.saved = 0;
    this.king.quiet();
    this.king.here = this.king.live = false;
    this.wipe = null;
    this.word = null;
    this.core = null;
    this.gaze = null;
    this.road = null;
    this.littered = false;
    this.cam.x = this.cam.y = this.cam.px = this.cam.py = 0;
    this.bounds = { l: L, r: R, t: T, bed: SPIKE_Y };
    this.rise = 0;
    this.act = this.stop = this.kept = this.sparks = this.shedN = this.told = 0;
    this.quakes.length = 0;
    this.open = this.shield = this.shields = 0;
    this.raise(EIGHT, "title", true);
    this.snapped = 99;
    this.owed = null;
    this.muttered.clear();
    this.stood = this.seen = 0;
    this.waveN = 0;
    this.slowT = 0;
    this.chain = this.blaze = 0;
    this.run = this.deaths = this.deathsHere = this.notes = 0;
    this.shutter = 0;
    this.rate = 1;
    this.hold = 0;
    this.result = null;
    audio.setChain(0);
  }

  /** The eye is struck, and he wakes up. Every time. */
  begin(): void {
    if (this.scene !== "title" && this.scene !== "done") return;
    const { faces } = this;
    // The first time, asleep in the O. After that, wherever he has got to.
    let bed: [number, number] = [500, WORDMARK.eyeY];
    if (this.scene === "done") {
      if (this.player.tucked) this.climbOut();
      const { x, y, face } = this.player;
      const { x: at, size } = faces.carton;
      bed = faces.carton.mouth;
      this.reset();
      this.arena.morph(OPEN_FLOOR, true);
      this.arena.stand(WORDMARK.letters, 0, "here");
      this.player.place(x, y);
      this.player.face = face;
      this.player.edges = [true, true, true, true];
      this.snapTheme(THEMES.light);
      faces.carton.stand(at, size, false);
    }
    faces.take();
    this.show = this.intro(...bed);
    this.go("intro");
  }

  private line(corner: number): string {
    if (!save.wins) return ARRIVES[corner];
    const n = save.wins;
    return RETURNS[Math.min(n, RETURNS.length) - 1][corner].replace("{n}", NUMBER[n] ?? String(n));
  }

  private *intro(x: number, y: number): Script {
    const { king, arena, fx } = this;
    const [act] = ACTS;
    audio.bell();
    audio.still();
    fx.shake(12);
    this.freeze(0.2);
    for (const b of arena.bells) {
      if (b.letter) b.falling = { vx: (b.x - 500) * 0.9 + (Math.random() - 0.5) * 120, vy: -240 - Math.random() * 260, va: (Math.random() - 0.5) * 7 };
    }
    this.setTheme(act.theme, x, y);
    king.setAct(0, 1, false);
    king.here = true;
    king.x = king.px = x;
    king.y = king.py = y;
    king.vx = king.vy = 0;
    king.tx = 500;
    king.ty = 390;
    king.s = 0.2;
    king.sTo = 0.72;
    king.awe = 0.7;
    yield* wait(0.62);
    // One point at a time, up to five; then all of them together.
    king.sTo = 1;
    yield* king.unfurl(0.13);
    fx.shake(9);
    fx.ring(king.x, king.y, king.r, 330, this.theme.text, 10, 0.5);
    this.quake(500, 0.8);
    audio.slam();
    this.raise(act.wards[0], act.mood);
    arena.morph(act.layout, false);
    // The bells come down once he has finished talking.
    arena.hang(rack(act.wards[0], act.mood), false, 2.6);
    this.say("APHELION", 2.1, 104, 205, true);
    yield* wait(1.35);
    king.gloat = 0.9;
    this.say(this.line(0), 1.9);
    yield* wait(1.1);
    this.notes = 0;
    this.engage(4);
    yield* wait(1.1);
    if (this.scene !== "fight" || this.exposed) return;
    this.told = 1;
    this.say(RULE, 4.6, 38, 425);
  }

  /** On the beat, and you are both allowed to hurt each other again. */
  private engage(company: number): void {
    const { player: p, king } = this;
    audio.enter(ACTS[this.act].mood);
    this.king.guard();
    this.foeTimer = company;
    this.waveN = 0;
    this.blaze = this.chain = this.open = this.shields = this.rested = 0;
    const { bars, hp, wards, mood } = ACTS[this.act];
    this.raise(wards[0], mood);
    this.hpMax = bars * hp;
    this.hp = this.hpWas = this.deathsHere >= MERCY_WHOLE ? Math.ceil(this.hp / hp) * hp : this.hpMax;
    this.rung = this.headStart();
    this.arena.body = p;
    this.hum();
    p.invuln = Math.min(p.invuln, 1);
    if (!this.littered) this.hazards.set(ACTS[this.act].hazards ?? []);
    this.go("fight");
    king.wake();
  }

  /** The phrase lands, and he has to stop and hear it ring. */
  private *reel(): Script {
    const { king } = this;
    audio.still();
    king.tx = 500;
    king.ty = 400;
    king.dizzy = 0.5;
    king.sTo = 0.8;
    yield* wait(0.5);
    king.awe = 1.3;
    this.say(LISTENS[this.act - 1], 1.9, 56, 215);
    yield* wait(1);
  }

  /** Same corner, another room entirely. */
  private *change(): Script {
    const { king, fx, arena } = this;
    const act = ACTS[this.act];
    yield* this.reel();
    this.setTheme(act.theme, king.x, king.y);
    arena.morph(act.layout, false);
    arena.hang(rack(act.wards[0], act.mood), false, 0.7);
    king.setAct(this.act, 1);
    king.s = 0.6;
    king.flourish();
    fx.ring(king.x, king.y, king.r, 520, this.theme.text, 14, 0.7);
    fx.shake(12);
    this.quake(500, 1);
    audio.slam();
    audio.enter(act.mood);
    this.raise(act.wards[0], act.mood);
    yield* wait(1);
    this.engage(1.8);
  }

  /** He goes through the wall. What he leaves is a way out. */
  private *flee(): Script {
    const { king, fx } = this;
    const { corner: side } = ACTS[this.act - 1];
    const { dx, dy, themes } = PATHS[side];
    yield* this.reel();
    king.free = false;
    king.awe = 0;
    for (let t = 0; t < 0.42; t += DT) {
      king.vx = -dx * 260 * t;
      king.vy = -dy * 260 * t;
      king.sTo = 0.8 - t * 0.3;
      yield;
    }
    king.sTo = 1;
    king.vx = dx * 1900;
    king.vy = dy * 1900;
    king.spinV = 12;
    audio.rush();
    while (king.x < R - 30 && king.y > T + 30) yield;
    fx.shake(16);
    this.freeze(0.09);
    audio.slam();
    this.quake(king.x, 1.2);
    fx.burst(king.x, king.y, 26, this.theme.slab, 620, Math.atan2(-dy, -dx), 1.3);
    for (let i = 0; i < 7; i++) fx.chunk(king.x + (Math.random() - 0.5) * 160 * Math.abs(dy), king.y + (Math.random() - 0.5) * 160 * Math.abs(dx), Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 2, 420, 46, 34, this.theme.slab);
    fx.ring(king.x, king.y, 30, 380, this.theme.text, 14, 0.6);
    this.lay(side);
    this.setTheme(themes[0], king.x, king.y);
    this.player.invuln = 0.6;
    king.free = true;
    king.spinV = 0.35;
    this.go("path");
  }

  /** Another corner, two more points or four. */
  private *corner(): Script {
    const { king, fx, player: p } = this;
    const act = ACTS[this.act];
    audio.still();
    p.invuln = 9;
    while (p.heal());
    king.free = true;
    king.tx = 500;
    king.ty = 380;
    king.awe = 0.5;
    yield* wait(0.55);
    // He holds his breath.
    king.sTo = 0.6;
    for (let t = 0; t < 0.4; t += DT) {
      king.x += (Math.random() - 0.5) * 7 * (t / 0.4);
      yield;
    }
    this.setTheme(act.theme, king.x, king.y);
    this.raise(act.wards[0], act.mood);
    king.setAct(this.act, 1, false);
    king.awe = 0.35;
    king.s = 0.6;
    audio.slam();
    fx.shake(10);
    this.quake(500, 1);
    yield* king.unfurl(act.corner === 1 ? 0.075 : 0.055);
    king.gloat = 1;
    this.say(this.line(act.corner), 2, 60);
    yield* wait(1.1);
    this.engage(2.5);
    if (act.corner !== 1) return;
    // The rules have changed, and it is only fair to say so.
    yield* wait(1.2);
    if (!this.exposed) this.say(HUSH, 3.6, 38, 425);
  }

  /** The last phrase. He lets go, and so does the floor. */
  private *collapse(): Script {
    const { king, fx, arena, player: p } = this;
    audio.still();
    audio.break();
    king.tx = 500;
    king.ty = 400;
    king.spinV = 0.12;
    king.awe = 99;
    arena.morph({ slabs: [], start: OPEN_FLOOR.start }, false);
    arena.hang([], false);
    yield* wait(0.9);
    this.say(LISTENS[this.act - 1], 1.7, 60, 215);
    for (let t = 0; t < 1; t += DT) {
      king.sTo = 1 - t * 0.2;
      king.x += (Math.random() - 0.5) * 8 * t;
      yield;
    }
    const { x, y, a } = king.lose(0);
    fx.chunk(x, y, a, 420, 44, 30, RED);
    audio.shed(0);
    yield* wait(0.45);
    king.free = false;
    king.vx = 0;
    king.vy = -260;
    while (king.y < SPIKE_Y) {
      king.vy += 2600 * DT;
      yield;
    }
    audio.slam();
    fx.shake(16, 0, 1);
    this.quake(king.x, 1.4);
    fx.burst(king.x, SPIKE_Y, 26, BLOOD, 700, -Math.PI / 2, 1.1);
    // And there is nothing under you either.
    this.lay(2);
    this.setTheme(DOWNWARD, king.x, SPIKE_Y);
    p.invuln = 0.8;
    this.go("path");
  }

  /** Four of them, and four of you. */
  private *ending(): Script {
    const { player: p, king, arena } = this;
    if (!this.core) this.square(king.x, Math.min(king.y, 700));
    const c = this.core!;
    this.setTheme(THEMES.light, p.x, p.y);
    audio.still();
    p.invuln = 99;
    while (p.heal());
    while (!c.landed) yield;
    yield* wait(0.9);
    // The first thing he sees is himself.
    c.openTo = 1;
    yield* wait(0.75);
    this.say(FOUR, 1.7, 60, 330);
    yield* wait(1.1);
    c.lookX = Math.sign(p.x - c.x) || 1;
    c.lookY = 0;
    yield* wait(0.9);
    this.say(HAD_FOUR, 3, 60, 330);
    // Walk over to him. Or don't; he will understand.
    for (let t = 0; t < 12 && Math.abs(p.x - c.x) > 66; t += DT) {
      c.lookX = Math.sign(p.x - c.x);
      yield;
    }
    c.sqV = -7;
    c.calm = 0.01;
    yield* wait(0.5);
    // The last side of the square. It goes the way he came from.
    while (Math.abs(this.cam.y) > 0) yield;
    if (arena.wheels.length) arena.sweep();
    this.gaze = { x: 40, y: 700 };
    this.lay(3);
    this.go("home");
    yield* wait(0.9);
    this.gaze = null;
    for (const [i, line] of WALK.entries()) {
      while (500 - p.x < 560 + i * 900) yield;
      this.say(line, 2.8, 54, 330);
    }
    for (;;) yield;
  }

  /** The room is just as it was, except for the hole in the O. */
  private *asleep(): Script {
    const c = this.core!;
    const { player: p, fx } = this;
    c.to = 500;
    for (let t = 0; t < 6 && Math.abs(c.x - 500) > 6; t += DT) yield;
    this.gaze = { x: 500, y: WORDMARK.eyeY };
    yield* wait(0.8);
    this.say(SO_IT_ENDS, 2.4, 54, 250);
    yield* wait(1.9);
    audio.still();
    c.sq = 0.6;
    yield* wait(0.18);
    audio.jump(true);
    const [x0, y0] = [c.x, c.y];
    for (let t = 0; t < 1; t += DT / 0.62) {
      c.landed = true;
      c.x = x0 + (500 - x0) * t;
      c.y = y0 + (WORDMARK.eyeY - y0) * t - Math.sin(t * Math.PI) * 120;
      c.size = 40 - 14 * t;
      c.sq = 1 + Math.sin(t * Math.PI) * 0.3;
      yield;
    }
    this.core = null;
    this.eye = 1;
    fx.ring(500, WORDMARK.eyeY, 20, 180, RED, 6, 0.5);
    fx.shake(4, 0, 1);
    for (const b of this.arena.bells) if (b.letter) b.sqV = 3.5;
    this.raise(EIGHT, "home");
    this.blaze = 99;
    yield* wait(0.5);
    for (let i = 0; i < PHRASE; i++) {
      this.rung = Array.from({ length: i + 1 }, (_, k) => k);
      this.blaze = 99;
      this.pulse[i] = 1;
      this.joltV[i] += 260;
      audio.resolve(i);
      // You both look up as it climbs.
      const [x, y] = this.organ.spots[i];
      this.gaze = { x, y };
      yield* wait(i === PHRASE - 1 ? 1.2 : 0.24);
    }
    this.gaze = null;
    p.invuln = 0;
    yield* this.afterwards();
    this.finish();
  }

  /** And then there is this. Once you have seen it you needn't again. */
  private *afterwards(): Script {
    const { faces, player: p, input } = this;
    const scene = this.six();
    for (const a of ["jump", "slash", "dash"] as const) input.take(a);
    while (!scene.next().done && !(save.wins && (input.take("jump") || input.take("slash") || input.take("dash")))) yield;
    this.core = this.gaze = null;
    this.eye = 0;
    if (!faces.carton.you.in) {
      faces.clear();
      faces.carton.stand(330, 94, true);
    }
    p.place(faces.carton.x, FLOOR - 20);
    p.tucked = true;
    p.invuln = 0;
  }

  /** What they were for. */
  private *six(): Script {
    const { faces, player: p, fx } = this;
    const { carton: box, tail } = faces;
    yield* wait(0.5);
    p.led = 690;
    faces.untie();
    this.gaze = { x: tail.x[4], y: tail.y[4] };
    yield* wait(0.5);
    this.gaze = { x: box.x, y: FLOOR - 40 };
    yield* wait(0.35);
    // That is a noise he knows.
    const c: Core = (this.core = { x: 500, y: WORDMARK.eyeY, px: 500, py: WORDMARK.eyeY, vx: 0, vy: 0, sq: 1.3, sqV: 0, calm: 0, landed: true, soft: false, open: 1, openTo: 1, blink: 2, lookX: -0.5, lookY: 0.8, size: 26, to: null });
    this.eye = 0;
    audio.pop();
    // Not quite his whole height, or he would think he was going for a walk.
    yield* this.hop(c, 590, FLOOR - 20, 0.6, 90, 39.9);
    audio.thud();
    this.dust(c.x, FLOOR, 5);
    c.sq = 0.6;
    while (!box.laid) yield;
    yield* wait(0.3);
    // You look at each other, and back at it.
    this.gaze = { x: p.x, y: p.y };
    p.glance(c.x - p.x, 0);
    yield* wait(0.5);
    this.gaze = { x: box.x, y: FLOOR - 60 };
    yield* wait(0.25);
    audio.box(0);
    box.jog(-2);
    yield* wait(0.2);
    for (const [k, i] of [1, 2, 3, 4].entries()) {
      box.to[i] = 1;
      yield* wait(0.17);
      audio.box(k + 1);
      fx.shake(2, 0, 1);
      yield* wait(0.13);
    }
    // The lid stays back. Somebody will want to get in.
    box.cover = -0.25;
    box.jog(2);
    yield* wait(0.55);
    c.sq = 0.6;
    yield* wait(0.16);
    audio.jump(true);
    yield* this.hop(c, ...box.mouth, 0.55, 130, 39.9);
    this.core = null;
    box.receive(box.him);
    audio.thud();
    this.dust(box.x, FLOOR, 5);
    yield* wait(0.45);
    Object.assign(box.him, { want: 1, lookX: 0, lookY: 0 });
    this.gaze = { x: box.x, y: FLOOR - 100 };
    yield* wait(0.55);
    box.him.lookX = 1;
    yield* wait(0.55);
    // Oh. He is in the middle.
    box.him.to = -21;
    box.him.blink = 0;
    box.jog(0.8);
    yield* wait(0.6);
    p.squash(1.25, 0.72);
    yield* wait(0.1);
    audio.jump(true);
    p.led = null;
    yield* this.hop(p, ...box.mouth, 0.6, 150);
    p.tucked = true;
    box.him.want = 0;
    box.receive(box.you);
    box.cover = 1;
    audio.box(5);
    fx.shake(3, 0, 1);
    this.dust(box.x, FLOOR, 7);
    yield* wait(0.75);
    // One of them wants to see out, and then of course the other does.
    Object.assign(box.him, { want: 1, lookX: 0.2, lookY: -0.3 });
    yield* wait(0.4);
    Object.assign(box.you, { want: 1, lookX: -1, lookY: 0 });
    yield* wait(0.35);
    box.him.lookX = 1;
    box.him.lookY = 0;
    yield* wait(0.75);
    box.him.blink = 0;
    yield* wait(0.3);
    for (const q of [box.him, box.you]) q.lookX = q.lookY = 0;
    yield* wait(0.25);
    box.you.blink = 0;
    yield* wait(0.5);
  }

  /** From here to there, in a curve, taking exactly this long about it. */
  private *hop(q: Core | Player, x: number, y: number, s: number, up: number, size?: number): Script {
    const [x0, y0] = [q.x, q.y];
    const from = "size" in q ? q.size : 0;
    for (let t = DT / s; t < 1; t += DT / s) {
      q.x = x0 + (x - x0) * t;
      q.y = y0 + (y - y0) * t - Math.sin(t * Math.PI) * up;
      q.vy = 0;
      if ("size" in q && size) {
        q.landed = true;
        q.size = from + (size - from) * t;
        q.sq = 1 + Math.sin(t * Math.PI) * 0.25;
      } else if (q instanceof Player) q.ground = null;
      yield;
    }
    q.x = x;
    q.y = y;
  }

  /** You have thought of something else to do. He will keep your place. */
  climbOut(): void {
    const { player: p } = this;
    const { carton: box } = this.faces;
    box.you.in = false;
    box.him.to = 0;
    box.jog(-3);
    p.place(...box.mouth);
    p.vy = -PLAYER.jump * 0.8;
    p.vx = 260 * (p.face = this.input.x || 1);
    p.squash(0.75, 1.3);
    audio.jump(false);
    this.dust(box.x, FLOOR - 90, 4);
  }

  private stepCore(): void {
    const c = this.core;
    if (!c) return;
    const { player: p, fx } = this;
    c.px = c.x;
    c.py = c.y;
    c.sqV += ((1 - c.sq) * 300 - c.sqV * 13) * DT;
    c.sq = Math.max(0.4, c.sq + c.sqV * DT);
    if (c.calm > 0) c.calm = Math.min(1, c.calm + DT * 0.3);
    c.blink -= DT;
    if (c.blink < -0.11) c.blink = 1.8 + Math.random() * 3;
    c.open += ((c.blink < 0 ? 0.1 : c.openTo) - c.open) * Math.min(1, (c.openTo && c.open < 0.7 && c.blink > 0 ? 7 : 26) * DT);
    const at = this.gaze ?? (this.scene === "home" ? (Math.sin(this.time * 0.7) > 0.2 ? p : this.sunAt) : null);
    if (at) {
      const d = Math.hypot(at.x - c.x, at.y - c.y) || 1;
      c.lookX += ((at.x - c.x) / d - c.lookX) * 10 * DT;
      c.lookY += ((at.y - c.y) / d - c.lookY) * 10 * DT;
    }
    const floor = FLOOR - 20 + (this.road?.side === 2 ? this.road.path.long : 0);
    if (this.scene === "home" && c.size === 40) {
      // He keeps up. He is out of practice.
      const want = c.to ?? p.x + 78;
      c.vx += (Math.max(-390, Math.min(390, (want - c.x) * 5)) - c.vx) * 9 * DT;
      c.x += c.vx * DT;
      if (c.landed && Math.abs(c.vx) > 60) {
        const eager = p.airborne && this.chain > 1;
        c.landed = false;
        c.soft = !eager;
        c.vy = eager ? -470 : -150;
        c.sqV = 2.4;
      }
    }
    if (c.landed) {
      // Two squares can stand together, but not in the same place.
      const dx = p.x - c.x;
      if (this.scene !== "home" && p.y > floor - 38 && Math.abs(dx) < 52) {
        p.x = c.x + (dx < 0 ? -52 : 52);
        p.vx = 0;
      }
      return;
    }
    // On the way down he stays just ahead of you.
    c.vy = this.road?.side === 2 ? Math.max(200, Math.min(1000, (p.y + 430 - c.y) * 5)) : c.vy + 1100 * DT;
    c.y += c.vy * DT;
    if (c.y < floor) return;
    c.y = floor;
    if (!c.soft && c.vy > 190) {
      c.sq = 0.58;
      c.sqV = 0;
      fx.shake(4, 0, 1);
      audio.thud();
      this.dust(c.x, floor + 20, 8);
      if (this.scene !== "home") {
        c.vy *= -0.28;
        return;
      }
    }
    c.sqV = Math.min(c.sqV, -2);
    c.landed = true;
  }

  private finish(): void {
    const record = !save.unbreakable && (save.bestTime === null || this.run < save.bestTime);
    const first = save.wins === 0;
    save.wins++;
    if (record) save.bestTime = this.run;
    persist();
    this.result = { time: this.run, deaths: this.deaths, notes: this.notes, best: save.bestTime ?? this.run, record, first };
    audio.enter("title");
    this.go("done");
  }

  /** An edge has gone. In a fight you go on without it; on the road you go back to the last ledge. */
  playerHurt(): void {
    const { player: p } = this;
    if (this.scene === "path") this.slip();
    else if (this.scene === "fight" && p.edgeCount === 0) this.fall();
  }

  /** On the road a mistake costs you the last few seconds and nothing else. */
  private slip(): void {
    this.slips++;
    this.shatter(true);
    this.show = this.putBack();
    this.go("dead");
  }

  /** Quickly. Nobody learns anything from waiting. */
  private *putBack(): Script {
    const { player: p, cam } = this;
    const r = this.road!;
    yield* wait(0.24);
    yield* this.shut(true);
    const at = r.leg ? r.path.rests[r.leg - 1] : r.path.from;
    p.place(at.x, r.leg ? at.y - 21 : at.y);
    p.invuln = 0.5;
    this.anchor = { x: p.x, y: p.y };
    this.arena.rewind();
    this.hazards.rewind();
    this.arena.settle();
    // What you broke on the way down stays broken.
    if (!this.unlocked && r.side !== 2) this.rung = [];
    this.fx.clear();
    this.stock(r);
    // Look where they are going to be, before they can.
    for (let i = 0; i < 90; i++) this.stepCam();
    cam.px = cam.x;
    cam.py = cam.y;
    this.go("path");
    yield* this.shut(false);
  }

  private *shut(closing: boolean): Script {
    const s = this.road ? 0.14 : 0.36;
    for (let t = 0; t < s; t += DT) {
      this.shutter = closing ? t / s : 1 - t / s;
      yield;
    }
    this.shutter = closing ? 1 : 0;
  }

  /** The square comes apart into its four edges. */
  private shatter(quick = false): void {
    const { player: p, fx } = this;
    p.dead = true;
    this.deaths++;
    this.deathsHere++;
    this.dropChain();
    audio.shatter();
    this.freeze(quick ? 0.09 : 0.26);
    if (!quick) this.slow(0.35, 0.3);
    fx.shake(quick ? 8 : 14);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
      fx.shards.push({ x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210 - 160, a: a + Math.PI / 2, va: (Math.random() - 0.5) * 9, len: 38, wide: 7, g: 1000, life: 1.1, max: 1.1, color: this.theme.player });
    }
    fx.burst(p.x, p.y, 16, this.theme.player, 420);
  }

  private fall(): void {
    const { king } = this;
    this.shatter();
    king.quiet();
    king.live = false;
    king.gloat = 1.1;
    audio.still();
    this.show = this.retry();
    this.go("dead");
  }

  /** No menu, no score screen: the shutters fall, and you are back at the start of the phrase. */
  private *retry(): Script {
    const { king, player, arena } = this;
    const { layout, corner, wards, mood } = ACTS[this.act];
    yield* wait(0.65);
    yield* this.shut(true);
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    arena.morph(layout, true);
    arena.hang(rack(wards[0], mood), true);
    player.place(layout.start.x, layout.start.y);
    player.edges = [true, true, true, true];
    player.invuln = 1.2;
    king.setAct(this.act, Math.max(MERCY_FLOOR, 1 - this.deathsHere * MERCY_STEP));
    king.x = king.px = 500;
    king.y = king.py = 300;
    king.vx = king.vy = 0;
    king.tx = 500;
    king.ty = 400;
    king.s = 1;
    // Each fall leaves one more bell already rung.
    this.kept = Math.min(MERCY_NOTES, this.deathsHere - 1);
    this.open = this.shield = 0;
    this.word = null;
    this.say(nextOf(\`fall\${corner}\`, AFTER_FALL[corner]), 2.1, 46);
    yield* wait(0.1);
    yield* this.shut(false);
    this.engage(2.5);
  }

  /** Jump to the start of an act. For testing. */
  debugAct(i: number): void {
    const act = ACTS[i];
    this.reset();
    this.act = i;
    this.stop = act.corner;
    this.rise = 1;
    this.raise(act.wards[0], act.mood, true);
    this.snapTheme(act.theme);
    this.arena.morph(act.layout, true);
    this.arena.hang(rack(act.wards[0], act.mood), true);
    this.player.place(act.layout.start.x, act.layout.start.y);
    this.player.edges = [true, true, true, true];
    const { king } = this;
    king.setAct(i, 1);
    king.here = true;
    king.x = king.px = 500;
    king.y = king.py = 330;
    king.vx = king.vy = 0;
    king.s = 1;
    this.sun = PHASES[act.corner].sun;
    this.show = null;
    this.engage(1);
  }

  /** Jump on to one of the roads, at one of its ledges. For testing. */
  debugRoad(side: number, leg = 0): void {
    const before = [0, 2, 5][side];
    this.debugAct(before);
    const { king, player: p } = this;
    king.live = false;
    king.quiet();
    this.act = before + 1;
    if (side === 2) {
      king.lose(0);
      this.arena.clear();
    }
    this.lay(side);
    const r = this.road!;
    this.snapTheme(r.path.themes[0]);
    this.show = null;
    this.go("path");
    p.place(r.path.from.x, r.path.from.y);
    for (let i = 0; i < leg; i++) {
      const { opens } = r.path.locks[i];
      if (opens) this.arena.open(opens);
      this.reach(r);
    }
    this.arena.settle();
    if (leg) p.place(r.path.rests[leg - 1].x, r.path.rests[leg - 1].y - 21);
    if (side === 2 && leg) {
      // He is always just below you, and what he has already lost stays where he lost it.
      king.x = king.px = 500;
      king.y = king.py = p.y + 300;
      for (const q of r.path.shed ?? []) if (q.y < king.y) king.lose(++this.shedN);
      this.stock(r);
    }
    p.invuln = 0.5;
    for (let i = 0; i < 90; i++) this.stepCam();
  }

  destroy(): void {
    this.input.destroy();
  }
}
`,"src/game/hazards.ts":`import type { Slab } from "./arena";
import { audio } from "./audio";
import type { Game } from "./game";
import { RED } from "./palette";
import type { Box, Dir } from "./player";
import { Bowstring, type StringDef } from "./strings";
import { SIZE } from "./tuning";

/**
 * Red things that move, and things that throw you: what there is besides thorns and saws. A road lists its
 * own in path.ts, and a fight can too, in acts.ts. Thorns and saws are in arena.ts, and strings in strings.ts.
 *
 * They all keep the same promise: amber first, for as long as it takes to read, and then red. And whatever
 * is red can be bounced on.
 */
export type HazardDef = StringDef | PageDef | ShearsDef | PunchDef;

type Pt = { x: number; y: number };

/** What each kind has to be able to do. A box is somebody, or somebody's blade. */
interface Hazard {
  /** Roughly where it is, to know whether to bother. */
  readonly span: Box;
  update(dt: number): void;
  touch(b: Box): Pt | null;
  meets(b: Box, dir: Dir): Pt | null;
  struck(at: Pt): void;
  shift(dx: number, dy: number): void;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const cross = (a: Box, b: Box) => a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;
const middle = (b: Box): Pt => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
const slide = (b: Box, dx: number, dy: number): void => {
  b.x0 += dx;
  b.x1 += dx;
  b.y0 += dy;
  b.y1 += dy;
};

/** The point of a line that is nearest to this one. */
function nearest([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], q: Pt): Pt {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((q.x - ax) * dx + (q.y - ay) * dy) / (dx * dx + dy * dy || 1));
  return { x: ax + dx * t, y: ay + dy * t };
}

// --- pages -------------------------------------------------------------------------------------------------------

/**
 * A page in rings on the wall. One side of it is card, and you can stand on that; the other is thorns. Every
 * bell you ring turns every page over.
 */
export interface PageDef {
  kind: "page";
  /** Its left end, and the top of it when the card is up. */
  x: number;
  y: number;
  w: number;
  /** Thorns up, to begin with. */
  thorny?: boolean;
}

/** How deep the thorns are, and how long it takes to turn over. */
export const PAGE = { h: 18, thorns: 26, turn: 0.26 } as const;

export class Page implements Hazard {
  readonly span: Box;
  thorny: boolean;
  /** Seconds since it last turned. */
  t = 9;
  /** Bent by whatever has landed on it. */
  private readonly slab: Slab;

  constructor(
    private readonly g: Game,
    private readonly def: PageDef,
    dx: number,
    dy: number,
  ) {
    const { x, y, w } = def;
    this.span = { x0: x + dx, x1: x + dx + w, y0: y + dy - PAGE.thorns, y1: y + dy + PAGE.h + PAGE.thorns };
    this.thorny = !!def.thorny;
    const on = this.thorny ? 0 : w;
    // prettier-ignore
    this.slab = { id: "page", solid: false, x: x + dx, y: y + dy, w: on, h: PAGE.h, tx: x + dx, ty: y + dy, tw: on, dx: 0, glide: 0, sinks: false, sunk: 0, loaded: false, t: 9, delay: 0, leaving: false, dip: 0, dipV: 0, of: "road", bare: false, needs: null, way: null, span: 0, hits: 0, whole: 0, marks: [], rig: null, loft: 0, q: 0, qv: 0, was: false };
    g.arena.slabs.push(this.slab);
  }

  get dip(): number {
    return this.slab.dip;
  }

  /** As it was before anybody rang anything. */
  rewind(): void {
    this.thorny = !!this.def.thorny;
    this.t = 9;
  }

  turn(): void {
    this.thorny = !this.thorny;
    this.t = 0;
    const { x, y } = middle(this.span);
    this.g.air.push(x, y, 0, this.thorny ? -500 : 500, this.def.w * 0.8);
    audio.flap(x - this.g.cam.x);
  }

  update(dt: number): void {
    this.t += dt;
    // While it is on its way over there is nothing there to stand on, or to be hurt by.
    this.slab.w = this.slab.tw = !this.thorny && this.t > PAGE.turn * 0.7 ? this.def.w : 0;
  }

  private get bite(): Box {
    const { x0, x1, y0, y1 } = this.span;
    return this.thorny ? { x0: x0 + 8, x1: x1 - 8, y0: y0 + 7, y1: y0 + PAGE.thorns + 8 } : { x0: x0 + 8, x1: x1 - 8, y0: y1 - PAGE.thorns - 2, y1: y1 - 7 };
  }

  touch(b: Box): Pt | null {
    const { vy } = this.g.player;
    // Thorns only bite what is coming at them.
    if (this.t < PAGE.turn + 0.1 || (this.thorny ? vy < 0 : vy > 0) || !cross(b, this.bite)) return null;
    return { x: middle(b).x, y: middle(b).y + (this.thorny ? 60 : -60) };
  }

  meets(b: Box, dir: Dir): Pt | null {
    if (dir !== (this.thorny ? "down" : "up") || !cross(b, this.bite)) return null;
    return { x: middle(b).x, y: middle(this.bite).y };
  }

  struck(): void {
    this.slab.dipV += this.thorny ? 160 : -160;
  }

  shift(dx: number, dy: number): void {
    slide(this.span, dx, dy);
  }
}

// --- shears --------------------------------------------------------------------------------------------------------

/** A big pair of scissors, opening and shutting on a beat. Shut, there is a good flat back to them. */
export interface ShearsDef {
  kind: "shears";
  /** The rivet. */
  x: number;
  y: number;
  len: number;
  /** Which way they point, in radians. */
  a: number;
  /** How wide they open, each blade. */
  wide?: number;
  /** Seconds into the beat to begin at. */
  ph?: number;
}

/** Seconds of each part of it, in the order they come. */
export const SHEARS = { open: 1.3, warn: 0.55, snap: 0.07, shut: 1.1, wide: 0.5 } as const;
const BEAT = SHEARS.open + SHEARS.warn + SHEARS.snap + SHEARS.shut;

export class Shears implements Hazard {
  readonly span: Box;
  /** The angle between each blade and the middle. */
  gape = 0;
  /** 0 to 1 while they are about to shut. */
  warn = 0;
  /** Struck. */
  kick = 0;
  readonly at: Pt;
  readonly wide: number;

  constructor(
    private readonly g: Game,
    readonly def: ShearsDef,
    dx: number,
    dy: number,
  ) {
    this.at = { x: def.x + dx, y: def.y + dy };
    this.wide = def.wide ?? SHEARS.wide;
    const { x, y } = this.at;
    this.span = { x0: x - def.len, x1: x + def.len, y0: y - def.len, y1: y + def.len };
    this.update(0);
  }

  update(dt: number): void {
    this.kick *= Math.exp(-7 * dt);
    const t = (this.g.arena.t + (this.def.ph ?? 0)) % BEAT;
    const { open, warn, snap } = SHEARS;
    this.warn = t > open && t < open + warn ? (t - open) / warn : 0;
    if (t < open) this.gape = 1 - (1 - Math.min(1, t / 0.32)) ** 3;
    else if (t < open + warn) this.gape = 1 + 0.1 * Math.sin(Math.PI * Math.min(1, (t - open) / 0.12));
    else this.gape = Math.max(0, 1 - (t - open - warn) / snap);
    if (dt && t >= open + warn + snap && t - dt < open + warn + snap) this.snap();
  }

  /** Together. */
  private snap(): void {
    const { g, def, at } = this;
    const [tx, ty] = this.tip(0);
    this.kick = 0.55;
    g.fx.burst(tx, ty, 6, RED, 360, def.a);
    g.fx.shake(4, -Math.sin(def.a), Math.cos(def.a));
    g.air.push((at.x + tx) / 2, (at.y + ty) / 2, Math.cos(def.a) * 700, Math.sin(def.a) * 700, def.len);
    audio.snip(tx - g.cam.x);
  }

  /** The end of one blade: -1 and 1 are the two of them, 0 is where they meet. */
  tip(side: number): [number, number] {
    const { def, at } = this;
    const a = def.a + side * (this.gape * this.wide + 0.035);
    return [at.x + Math.cos(a) * def.len, at.y + Math.sin(a) * def.len];
  }

  private near(q: Pt): Pt {
    const { x, y } = this.at;
    const [a, b] = [-1, 1].map((k) => nearest([x, y], this.tip(k), q));
    return Math.hypot(a.x - q.x, a.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? a : b;
  }

  touch(b: Box): Pt | null {
    const q = middle(b);
    const at = this.near(q);
    return Math.hypot(at.x - q.x, at.y - q.y) < 13 + 7 ? at : null;
  }

  meets(b: Box): Pt | null {
    const { x, y } = this.at;
    for (const k of [-1, 1]) {
      const [tx, ty] = this.tip(k);
      for (let i = 1; i <= 14; i++) {
        const q = { x: x + ((tx - x) * i) / 14, y: y + ((ty - y) * i) / 14 };
        if (q.x > b.x0 - 8 && q.x < b.x1 + 8 && q.y > b.y0 - 8 && q.y < b.y1 + 8) return q;
      }
    }
    return null;
  }

  struck(at: Pt): void {
    this.kick = 1;
    this.g.fx.burst(at.x, at.y, 6, this.g.theme.text, 480, -Math.PI / 2, 1);
  }

  shift(dx: number, dy: number): void {
    this.at.x += dx;
    this.at.y += dy;
    slide(this.span, dx, dy);
  }
}

// --- the punch -----------------------------------------------------------------------------------------------------

/**
 * An office punch the size of a cupboard, on a rail over a floor of paper. It comes along after you, makes up
 * its mind, and stamps. You can't break that floor. It can.
 */
export interface PunchDef {
  kind: "punch";
  /** The middle of its rail, half the length of it, and the paper underneath. */
  x: number;
  y: number;
  reach: number;
  paper: number;
}

/** How wide a hole, and seconds of each part of it. */
export const PUNCH = { half: 60, look: 1, warn: 0.9, down: 0.07, stay: 0.3, up: 0.5 } as const;

export class Punch implements Hazard {
  readonly span: Box;
  x: number;
  y: number;
  vx = 0;
  /** Looking for you; about to; down; on the way up again. */
  mode: "look" | "warn" | "down" | "up" = "look";
  t = 0;
  /** What it has cut out, on its way down. A picture only. */
  chad: { x: number; y: number; vy: number; a: number } | null = null;

  constructor(
    private readonly g: Game,
    readonly def: PunchDef,
    dx: number,
    dy: number,
  ) {
    this.x = def.x + dx;
    this.y = def.y + dy;
    this.span = { x0: this.x - def.reach - 90, x1: this.x + def.reach + 90, y0: this.y, y1: def.paper + dy };
  }

  /** How far down the die is, 0 to 1. */
  get drop(): number {
    if (this.mode === "down") return Math.min(1, this.t / PUNCH.down) ** 2;
    return this.mode === "up" ? 1 - Math.min(1, this.t / PUNCH.up) ** 0.7 : 0;
  }

  update(dt: number): void {
    const { g, span } = this;
    const { player: p } = g;
    this.t += dt;
    if (this.chad) {
      this.chad.vy += 1500 * dt;
      this.chad.y += this.chad.vy * dt;
      this.chad.a += 5 * dt;
      if (this.chad.y > this.span.y1 + SIZE) this.chad = null;
    }
    // It isn't interested in anybody on another floor.
    const here = !p.dead && p.y > span.y0 && p.y < span.y1;
    if (this.mode === "look") {
      const to = here ? Math.max(span.x0 + 90, Math.min(span.x1 - 90, p.x)) : this.x;
      this.vx += ((to - this.x) * 34 - this.vx * 9) * dt;
      this.vx = Math.max(-420, Math.min(420, this.vx));
      this.x += this.vx * dt;
      // Not until they have landed.
      if (!here || (this.t < 0.1 && !p.ground)) this.t = 0;
      else if (this.t > PUNCH.look && Math.abs(to - this.x) < 46) {
        this.next("warn");
        audio.lock();
      }
      return;
    }
    if (this.mode === "warn") {
      this.vx = 0;
      if (this.t < PUNCH.warn) return;
      this.next("down");
      return;
    }
    if (this.mode === "down" && this.t >= PUNCH.down && this.t - dt < PUNCH.down) this.stamp();
    if (this.mode === "down" && this.t > PUNCH.stay) this.next("up");
    else if (this.mode === "up" && this.t > PUNCH.up) this.next("look");
  }

  private next(mode: Punch["mode"]): void {
    this.mode = mode;
    this.t = 0;
  }

  private stamp(): void {
    const { g, x, span } = this;
    const y = span.y1;
    audio.punch(x - g.cam.x);
    g.fx.shake(11, 0, 1);
    g.freeze(0.05);
    g.air.push(x, y, 0, 900, 300);
    if (!g.pierce(x, y, PUNCH.half)) return;
    this.chad = { x, y: y + 14, vy: 60, a: 0 };
    for (const d of [-1, 1]) g.fx.burst(x + d * PUNCH.half, y, 7, g.theme.text, 360, -Math.PI / 2 + d * 0.7, 0.5);
  }

  /** The part of it that comes down. */
  private get die(): Box {
    const y = this.span.y0 + 100 + (this.span.y1 - this.span.y0 - 100) * this.drop;
    return { x0: this.x - PUNCH.half + 6, x1: this.x + PUNCH.half - 6, y0: this.span.y0, y1: y };
  }

  touch(b: Box): Pt | null {
    if (this.mode !== "down" || !cross(b, this.die)) return null;
    return { x: this.x, y: b.y0 - 40 };
  }

  meets(b: Box, dir: Dir): Pt | null {
    return dir === "side" && this.drop > 0.3 && cross(b, this.die) ? { x: this.x, y: middle(b).y } : null;
  }

  struck(): void {}

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
    slide(this.span, dx, dy);
  }
}

// --- all of them ---------------------------------------------------------------------------------------------------

export class Hazards {
  strings: Bowstring[] = [];
  pages: Page[] = [];
  shears: Shears[] = [];
  punches: Punch[] = [];
  private red: Hazard[] = [];

  constructor(private readonly g: Game) {}

  /** What there is from now on. \`dx, dy\` is where their corner is. */
  set(defs: readonly HazardDef[], dx = 0, dy = 0): void {
    this.clear();
    for (const d of defs) {
      if (d.kind === "string") this.strings.push(new Bowstring(this.g, d, dx, dy));
      else if (d.kind === "page") this.pages.push(new Page(this.g, d, dx, dy));
      else if (d.kind === "shears") this.shears.push(new Shears(this.g, d, dx, dy));
      else this.punches.push(new Punch(this.g, d, dx, dy));
    }
    this.red = [...this.pages, ...this.shears, ...this.punches];
  }

  update(dt: number): void {
    const { g } = this;
    // The bell has only just been struck, and hasn't begun to fade.
    if (this.pages.length && g.arena.bells.some((b) => b.ring === 1)) for (const p of this.pages) p.turn();
    for (const s of this.strings) s.update(dt);
    for (const h of this.red) if (g.sees(h.span)) h.update(dt);
    const { player: p } = g;
    // What an arrow looks like from the side.
    if (p.flung && Math.hypot(p.vx, p.vy) > 640) g.fx.ghosts.push({ x: p.x, y: p.y, sx: p.sx, sy: p.sy, life: 1 });
  }

  /** Is any of it biting this box? From where, if so. */
  touch(box: Box): Pt | null {
    for (const h of this.red) {
      const at = this.g.sees(h.span) && h.touch(box);
      if (at) return at;
    }
    return null;
  }

  /** Is there anything here for a blade to meet? */
  anythingIn(box: Box): boolean {
    const dir = box.y0 > this.g.player.y ? "down" : box.y1 < this.g.player.y ? "up" : "side";
    return (dir === "down" && this.strings.some((s) => s.meets(box))) || this.red.some((h) => h.meets(box, dir));
  }

  /** The blade has met one of them. What it met, or nothing: it holds you up, like a saw does. */
  strike(box: Box, dir: Dir): Pt | null {
    // A string does its own holding up.
    this.strings.find((s) => s.meets(box))?.pluck(dir);
    for (const h of this.red) {
      const at = h.meets(box, dir);
      if (!at) continue;
      h.struck(at);
      return at;
    }
    return null;
  }

  /** Back on the last ledge, to try that again. */
  rewind(): void {
    for (const p of this.pages) p.rewind();
  }

  shift(dx: number, dy: number): void {
    for (const h of [...this.strings, ...this.red]) h.shift(dx, dy);
  }

  /** Everything a tick can change, for the search in scripts/qa/solver.js, and back again. */
  snapshot(): unknown {
    return [...this.strings, ...this.red].map((h) => ({ ...h }));
  }
  restore(was: unknown): void {
    [...this.strings, ...this.red].forEach((h, i) => Object.assign(h, (was as object[])[i]));
  }

  clear(): void {
    if (this.pages.length) this.g.arena.slabs = this.g.arena.slabs.filter((s) => s.id !== "page");
    this.strings = [];
    this.pages = [];
    this.shears = [];
    this.punches = [];
    this.red = [];
  }
}
`,"src/game/input.ts":`import { ACTIONS, save, type Action } from "./save";
import { DT, PLAYER } from "./tuning";

type Flags = Record<Action, boolean>;
const none = (): Flags => ({ left: false, right: false, up: false, down: false, jump: false, slash: false, dash: false });

/**
 * Keyboard, gamepad and touch folded into one set of actions. Presses are latched between ticks, so a
 * tap shorter than a frame still counts, and buffered in simulation time, so hit-stop never eats one.
 */
export class Input {
  readonly held = none();
  private readonly keys = none();
  private readonly latched = none();
  readonly touch = none();
  private readonly scripted = none();
  private readonly buffer: Record<Action, number> = { left: 0, right: 0, up: 0, down: 0, jump: 0, slash: 0, dash: 0 };
  released = none();
  enabled = true;
  device: "keys" | "pad" | "touch" = "keys";
  onStart: (() => void) | null = null;
  private padStart = false;

  constructor() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.clear);
  }

  destroy(): void {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.clear);
  }

  private actionOf(code: string): Action | undefined {
    return ACTIONS.find((a) => save.bindings[a].includes(code));
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled || e.ctrlKey || e.metaKey) return;
    const a = this.actionOf(e.code);
    if (!a) return;
    e.preventDefault();
    if (e.repeat) return;
    this.device = "keys";
    this.keys[a] = this.latched[a] = true;
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const a = this.actionOf(e.code);
    if (a) this.keys[a] = false;
  };

  clear = () => {
    for (const a of ACTIONS) this.keys[a] = this.latched[a] = this.touch[a] = this.scripted[a] = false;
  };

  press(a: Action, down: boolean): void {
    this.device = "touch";
    if (down) this.latched[a] = true;
    this.touch[a] = down;
  }

  /** Used by the QA harness to play the game through the same door as everyone else. */
  script(a: Action, down: boolean): void {
    if (down && !this.scripted[a]) this.latched[a] = true;
    this.scripted[a] = down;
  }

  private readPad(out: Flags): void {
    const pads = navigator.getGamepads?.() ?? [];
    let start = false;
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const b = (i: number) => !!p.buttons[i]?.pressed;
      const [x = 0, y = 0] = p.axes;
      const read: Flags = {
        left: x < -0.4 || b(14),
        right: x > 0.4 || b(15),
        up: y < -0.5 || b(12),
        down: y > 0.5 || b(13),
        jump: b(0),
        slash: b(2) || b(3),
        dash: b(1) || b(5) || b(7),
      };
      for (const a of ACTIONS) {
        if (read[a]) {
          out[a] = true;
          this.device = "pad";
        }
      }
      start ||= b(9);
    }
    if (start && !this.padStart) this.onStart?.();
    this.padStart = start;
  }

  /** Once per rendered frame, so the start button works while the simulation is paused. */
  private pad = none();
  poll(): void {
    this.pad = none();
    this.readPad(this.pad);
  }

  /** Once per simulated tick. */
  tick(): void {
    for (const a of ACTIONS) {
      const was = this.held[a];
      const now = this.enabled && (this.latched[a] || this.keys[a] || this.pad[a] || this.touch[a] || this.scripted[a]);
      if (this.enabled && (this.latched[a] || (now && !was))) this.buffer[a] = PLAYER.buffer;
      else this.buffer[a] = Math.max(0, this.buffer[a] - DT);
      this.released[a] = was && !now;
      this.held[a] = now;
      this.latched[a] = false;
    }
  }

  /** True once per press, up to a few frames late. */
  take(a: Action): boolean {
    if (this.buffer[a] <= 0) return false;
    this.buffer[a] = 0;
    return true;
  }

  get x(): number {
    return (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
  }
}
`,"src/game/kin.ts":`import type { Bell, Slab } from "./arena";
import { audio } from "./audio";
import { BIRTH, bodies, type Foe, type Kind } from "./foes";
import type { Game } from "./game";
import { SHEETS } from "./render/court";
import { stepAt } from "./render/fold";
import { FLOOR, L, R, SPIKE_Y, T } from "./tuning";

/** What one of them is up to. */
type Doing = "opening" | "dazed" | "off" | "sitting" | "leaving" | "walking";

/** Somewhere out of the way to watch from: an end of a ledge, or round the edge of the window, like somebody in the wings. */
interface Seat {
  slab: Slab | null;
  side: number;
  y: number;
}

/** One leap, from there to here. */
interface Leap {
  x: number;
  y: number;
  tx: number;
  ty: number;
  up: number;
  t: number;
  long: number;
}

export interface Little {
  /** What he had made of it, and exactly how it was when it was struck. */
  kind: Kind;
  was: Foe | null;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  doing: Doing;
  t: number;
  /** Squash (positive is flat and wide), on a spring. */
  sq: number;
  sqV: number;
  a: number;
  lookX: number;
  lookY: number;
  open: number;
  leap: Leap | null;
  bell: Bell | null;
  seat: Seat | null;
  /** Seconds until it jumps for joy, and how many more times it will. */
  wait: number;
  joy: number;
  /** Which of those walking home it is, and for the last of them how far it has dropped back. */
  place: number;
}

/** Seconds it takes to come undone, and half of how big it is after that. */
export const OPENING = 1.4;
export const HALF = 12.5;
/** As many as there is room for. */
const MOST = 4;
const HOME = 12;

const KINDS = Object.keys(SHEETS) as Kind[];
const little = (kind: Kind, was: Foe | null, x: number, y: number): Little => ({
  kind, was, x, y, px: x, py: y, vx: 0, vy: 0, doing: "opening", t: 0, sq: 0, sqV: 0, a: 0, lookX: 0, lookY: 0, open: 1,
  leap: null, bell: null, seat: null, wait: 0, joy: 0, place: 0,
});

/**
 * They were all squares once. He folded them into something with more points to it, and when you knock one of
 * them out of that it unfolds, and is a little square again, and helps: it rings a bell for you, and then finds
 * somewhere to watch from. It can't be hurt, and it is never in the way.
 */
export class Kin {
  all: Little[] = [];
  private duck = 0;
  private lit = 0;
  private edges = 4;
  private wasOpen = false;

  constructor(private readonly g: Game) {}

  /** This one has just been knocked back into shape. All of them, if there are several of it. */
  free(f: Foe): void {
    for (const [i, [x, y]] of bodies(f).entries()) {
      this.g.saved++;
      this.all.push({
        ...little(f.kind, { ...f, dolls: f.dolls.slice(i, i + 1) }, x, y),
        vx: Math.max(-200, Math.min(200, f.vx)) * 0.5,
        vy: -170,
        // Not finished being folded yet, some of them.
        t: f.age < BIRTH ? (1 - f.age / BIRTH) * OPENING : 0,
      });
    }
    const here = this.all.filter((k) => k.doing !== "leaving");
    for (const k of here.slice(0, Math.max(0, here.length - MOST))) this.leave(k);
  }

  /** The last side of the square, and everybody is walking home. Called once, as it is laid. */
  gather(): void {
    const n = Math.min(HOME, this.g.saved);
    // They come in from the wings, a good way behind.
    this.all = Array.from({ length: n }, (_, i) => ({ ...little(KINDS[i % KINDS.length], null, R + 40 + i * 24, FLOOR - HALF), doing: "walking" as const, place: i }));
  }

  /** Something loud. Down they go. */
  cower(s: number): void {
    this.duck = Math.max(this.duck, s);
  }

  update(dt: number): void {
    const { g } = this;
    if (g.king.warning?.locked) this.cower(0.35);
    this.duck = Math.max(0, this.duck - dt);
    // A bell is worth a jump, and the last of them is worth three. They feel it when you are hit, too.
    if (g.lit > this.lit) this.cheer(1);
    if (g.exposed && !this.wasOpen) this.cheer(3);
    const hurt = g.player.edgeCount < this.edges;
    [this.lit, this.wasOpen, this.edges] = [g.lit, g.exposed, g.player.edgeCount];
    if (hurt && this.all.length) audio.wince(this.all[0].x - g.cam.x);
    for (const k of this.all) {
      if (hurt) k.sqV += 7;
      k.px = k.x;
      k.py = k.y;
      k.t += dt;
      k.sqV += (260 * ((this.duck > 0 && k.doing === "sitting" ? 0.42 : 0) - k.sq) - 15 * k.sqV) * dt;
      k.sq += k.sqV * dt;
      this[k.doing](k, dt);
      this.eyes(k, dt);
    }
    this.all = this.all.filter((k) => k.t < 60 || k.doing !== "leaving");
  }

  private cheer(n: number): void {
    this.all.forEach((k, i) => {
      if (k.doing === "sitting" && !k.joy) [k.joy, k.wait] = [n, 0.12 + i * 0.09];
    });
  }

  /** One crease at a time. */
  opening(k: Little, dt: number): void {
    const s = SHEETS[k.kind];
    for (let i = 0; i < s.steps; i++) {
      const at = stepAt(s, i) * OPENING;
      if (k.t - dt < at && k.t >= at) {
        k.vy -= 70;
        audio.unfold(i, k.x - this.g.cam.x);
      }
    }
    this.float(k, dt);
    if (k.t < OPENING) return;
    this.go(k, "dazed");
    k.sqV = -6;
    k.open = 0.1;
  }

  /** Where am I? Oh. It's you. */
  dazed(k: Little, dt: number): void {
    this.float(k, dt);
    if (k.t < 0.85) k.a = Math.sin(k.t * 9) * 0.22 * (1 - k.t);
    else if (k.t - dt < 0.85) {
      k.vy = -190;
      k.sqV -= 5;
      audio.hello(k.x - this.g.cam.x);
    }
    if (k.t < 1.25) return;
    k.a = 0;
    // Bells first, the one you are farthest from. If there is one left that is any use.
    const p = this.g.player;
    const far = (b: Bell) => Math.hypot(b.x - p.x, b.y - p.y);
    k.bell = this.g.exposed ? null : (this.g.arena.bells.filter((b) => this.wanted(b)).sort((a, b) => far(b) - far(a))[0] ?? null);
    this.go(k, "off");
    if (k.bell) this.spring(k, k.bell.x, k.bell.y - 20 - HALF);
    else this.sit(k);
  }

  private wanted(b: Bell): boolean {
    return !b.going && !b.held && !b.guard && b.born >= 1 && b.marks.some((i) => !this.g.rung.includes(i)) && !this.all.some((k) => k.bell === b);
  }

  /** On its way to somewhere, a hop at a time. */
  off(k: Little, dt: number): void {
    if (!this.step(k, dt)) return;
    if (k.bell) {
      const b = k.bell;
      k.bell = null;
      // It may have been taken down while they were on their way.
      if (this.g.arena.bells.includes(b) && this.g.chime(b)) this.g.fx.ring(b.x, b.y, 18, 46, this.g.theme.text, 3, 0.3);
      this.sit(k);
    } else if (k.seat) {
      const [x, y] = this.at(k.seat);
      if (Math.hypot(x - k.x, y - k.y) < 8) {
        this.go(k, "sitting");
        return;
      }
      // Along the top of whatever it is on, if it can; and only then across.
      const under = k.seat.slab;
      const same = under && Math.abs(y - k.y) < 14;
      if (same && Math.abs(x - k.x) > 70) this.spring(k, k.x + Math.sign(x - k.x) * 58, k.y, 24, 0.2);
      else this.spring(k, x, y);
    } else this.leave(k);
  }

  sitting(k: Little, dt: number): void {
    const { player: p, scene } = this.g;
    const { slab } = k.seat!;
    const gone = slab && (slab.leaving || !this.g.arena.slabs.includes(slab));
    if (scene === "path" && !slab) {
      this.leave(k);
      return;
    }
    const [x, y] = this.at(k.seat!);
    if (Math.hypot(x - this.g.cam.x - 500, y - this.g.cam.y - 500) > 1100) k.doing = "leaving";
    [k.x, k.y] = [x, y];
    k.a += ((slab ? Math.sin(k.t * 1.7 + x) * 0.05 : -k.seat!.side * (0.2 + Math.sin(k.t * 1.3 + y) * 0.08)) - k.a) * Math.min(1, 9 * dt);
    if (k.joy) {
      k.wait -= dt;
      if (k.wait <= 0 && k.wait + dt > 0) audio.cheer(k.x - this.g.cam.x);
      const u = -k.wait / 0.34;
      if (u >= 0) k.y -= Math.sin(Math.min(1, u) * Math.PI) * 20;
      if (u >= 1) {
        k.joy--;
        k.wait = 0.03;
        k.sqV += 6;
      }
    }
    // Budge up.
    if (gone || (slab && Math.hypot(p.x - x, p.y - y) < 58 && k.t > 0.6)) {
      this.go(k, "off");
      this.sit(k);
    }
  }

  /** Out of the picture, back the way everybody comes on. */
  leaving(k: Little, dt: number): void {
    if (k.leap && !this.step(k, dt)) return;
    const side = k.x < 500 ? -1 : 1;
    k.x += side * 90 * dt;
    if (k.x < L - 40 || k.x > R + 40) k.t = 99;
  }

  /** Home, some way behind. They stop when you stop, and one of them is always late. */
  walking(k: Little, dt: number): void {
    const { g } = this;
    const n = this.all.length;
    const last = k.place === n - 1 && n > 1;
    // Two rows of them, more or less.
    const row = Math.min(24, 190 / n);
    let want = Math.max(g.player.x + 172, (g.core?.x ?? 0) + 96) + g.player.vx * 0.12 + k.place * row + Math.sin(k.place * 5.1) * 7 + (last ? 46 : 0);
    // He is going to sleep. They hang back.
    if (g.scene === "done" || g.core === null || g.core.to !== null) want = R - 170 + (k.place * 150) / n;
    if (k.leap) {
      if (this.step(k, dt)) k.sqV += 3;
      return;
    }
    const d = want - k.x;
    // Not all on the same foot.
    if (k.t < 0.03 + (Math.sin(k.place * 7.3) + 1) * 0.02) return;
    if (Math.abs(d) < (last && Math.abs(d) < 150 && !k.joy ? 90 : 16)) {
      k.joy = 0;
      return;
    }
    // Once the late one sees how far it has got left behind, it runs.
    if (last) k.joy = 1;
    const go = Math.sign(d) * Math.min(Math.abs(d), 22 + Math.abs(d) * 0.6, 124 + (k.place % 3) * 7);
    this.spring(k, k.x + go, FLOOR - HALF, 9 + Math.abs(go) * 0.13, 0.17 + Math.abs(go) * 0.0004);
    k.t = 0;
  }

  /** Paper, coming down. From side to side, and not in any hurry, until there is something under it. */
  private float(k: Little, dt: number): void {
    k.vy += (46 - k.vy) * Math.min(1, 3.4 * dt);
    k.vx += (Math.sin(k.t * 4.2) * 34 - k.vx) * Math.min(1, 3 * dt);
    k.x = Math.max(L + 20, Math.min(R - 20, k.x + k.vx * dt));
    k.y += k.vy * dt;
    const s = this.g.arena.slabs.find((q) => q.of === "here" && k.x > q.x && k.x < q.x + q.w && k.y + HALF > q.y && k.py + HALF <= q.y + 12);
    if (s) {
      if (k.vy > 20) k.sqV += 4;
      k.y = s.y - HALF;
      k.vx = k.vy = 0;
    }
    k.y = Math.min(k.y, SPIKE_Y - 60);
  }

  private go(k: Little, doing: Doing): void {
    k.doing = doing;
    k.t = 0;
    k.joy = 0;
  }

  private leave(k: Little): void {
    this.go(k, "leaving");
    k.bell = null;
    const side = k.x < 500 ? L - 14 : R + 14;
    if (Math.abs(k.x - side) > 60) this.spring(k, side, Math.max(T + 60, k.y - 60));
  }

  /** Down a little, and away. */
  private spring(k: Little, tx: number, ty: number, up = 70, long = 0): void {
    const d = Math.hypot(tx - k.x, ty - k.y);
    k.leap = { x: k.x, y: k.y, tx, ty, up: up + Math.max(0, k.y - ty) * 0.1, t: 0, long: long || 0.3 + Math.min(0.55, d / 900) };
    k.sqV -= 5;
  }

  /** Whether it has come down. */
  private step(k: Little, dt: number): boolean {
    const l = k.leap;
    if (!l) return true;
    l.t = Math.min(1, l.t + dt / l.long);
    k.x = l.x + (l.tx - l.x) * l.t;
    k.y = l.y + (l.ty - l.y) * l.t - Math.sin(l.t * Math.PI) * l.up;
    const way = Math.sign(l.tx - l.x);
    // Far enough up for it, it can't resist.
    k.a = l.up > 60 ? way * Math.PI * 2 * l.t ** 1.4 : way * 0.16 * Math.sin(l.t * Math.PI);
    if (l.t < 1) return false;
    k.leap = null;
    k.a = 0;
    k.sqV = 7;
    return true;
  }

  /** The best of what is free: near, and nowhere that you are. */
  private sit(k: Little): void {
    const p = this.g.player;
    const free: Seat[] = [];
    // Not if it is the only one there is. You need that.
    const slabs = this.g.arena.slabs.filter((q) => q.of === "here" && !q.leaving && q.w > 90);
    if (slabs.length > 1) for (const slab of slabs) for (const side of [-1, 1]) free.push({ slab, side, y: 0 });
    for (const y of [330, 430, 530]) for (const side of [-1, 1]) free.push({ slab: null, side, y });
    const taken = (s: Seat) => this.all.some((o) => o !== k && o.seat && o.doing !== "leaving" && o.seat.slab === s.slab && o.seat.side === s.side && o.seat.y === s.y);
    // Those who were holding hands sit as near to each other as they can.
    const pals = k.kind === "dolls" ? this.all.filter((o) => o !== k && o.kind === "dolls" && o.seat) : [];
    const cost = (s: Seat) => {
      const [x, y] = this.at(s);
      return Math.hypot(x - k.x, y - k.y) + (Math.hypot(x - p.x, y - p.y) < 190 ? 900 : 0) + (s.slab ? 0 : 160) + pals.reduce((sum, o) => sum + Math.hypot(x - this.at(o.seat!)[0], y - this.at(o.seat!)[1]), 0) * 1.5;
    };
    k.seat = free.filter((s) => !taken(s)).sort((a, b) => cost(a) - cost(b))[0] ?? null;
  }

  private at({ slab, side, y }: Seat): [number, number] {
    if (slab) return [side < 0 ? slab.x + 16 : slab.x + slab.w - 16, slab.y + slab.dip - HALF];
    return [side < 0 ? L + 2 : R - 2, y];
  }

  private eyes(k: Little, dt: number): void {
    const { g } = this;
    const { player: p, king } = g;
    let at: { x: number; y: number } = p;
    if (k.leap) at = { x: k.leap.tx, y: k.leap.ty };
    else if (k.doing === "walking") at = g.gaze ?? (k.place % 3 === 1 && g.core ? g.core : p);
    else if (k.doing === "sitting") at = this.duck > 0 || Math.sin(k.t * 0.6 + k.y) > 0.75 ? king : p;
    let [lx, ly] = [at.x - k.x, at.y - k.y];
    const d = Math.hypot(lx, ly) || 1;
    [lx, ly] = [lx / d, ly / d];
    // Still going round.
    if (k.doing === "dazed" && k.t < 0.8) [lx, ly] = [Math.cos(k.t * 13), Math.sin(k.t * 13)];
    k.lookX += (lx - k.lookX) * Math.min(1, 14 * dt);
    k.lookY += (ly - k.lookY) * Math.min(1, 14 * dt);
    const blink = (g.time + k.x * 0.01 + k.place) % 3.1 < 0.1;
    const open = blink || (this.duck > 0 && k.doing === "sitting") ? 0.12 : k.doing === "dazed" && k.t < 0.8 ? 0.6 : 1;
    k.open += (open - k.open) * Math.min(1, 24 * dt);
  }

  shift(dx: number, dy: number): void {
    for (const k of this.all) {
      k.x += dx;
      k.px += dx;
      k.y += dy;
      k.py += dy;
      if (!k.leap) continue;
      k.leap.x += dx;
      k.leap.tx += dx;
      k.leap.y += dy;
      k.leap.ty += dy;
    }
  }

  clear(): void {
    this.all.length = 0;
  }
}
`,"src/game/king.ts":`import type { Game } from "./game";
import { audio } from "./audio";
import { point, stake, wave, type Shot } from "./shots";
import { ACTS, type Move } from "./acts";
import { Strand } from "./strand";
import { DT, FLOOR, L, LANES, LANE_W, PHASES, R, T, laneMid, laneX } from "./tuning";
import type { At } from "./ward";

/** The way something is about to go, and how wide it is. */
export interface Way {
  pts: readonly (readonly [number, number])[];
  w: number;
}

/**
 * Everything amber on screen. Whatever he is going to do next, you are shown all of it first, as wide as it
 * will be. It fills up from his end (\`t\`, 0 to 1); part of the way through it stops moving, with a click, and
 * when it is full he goes.
 */
export interface Warning {
  ways: readonly Way[];
  t: number;
  locked: boolean;
}

/** An organ pipe about to sound, or sounding. */
export interface Pipe {
  lane: number;
  t: number;
  warn: number;
  fire: number;
}

/** One of his points. Each is on its own springs, so he never moves all at once. */
export interface Limb {
  len: number;
  v: number;
  bend: number;
  bv: number;
  /** Has it grown yet? */
  out: boolean;
  /** Thrown, or lost. */
  away: boolean;
  /** Come half off, and hanging by a bit of tape: 0 or 1. */
  slack: number;
}

/** A scrap of something that has come loose, on the end of a thread, and where on him it is caught. */
export interface Scrap {
  strand: Strand;
  /** Round him, and out from the middle as a share of his radius. */
  a: number;
  d: number;
}

type Script = Generator<void, void, void>;

function* wait(s: number): Script {
  for (let t = 0; t < s; t += DT) yield;
}

const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * His chords, spelled as lanes: three of the eight notes you are playing, always. What you dodge is
 * what you hear. No two neighbours share a note, so a lane that has just sounded is always the next
 * safe place to stand.
 */
const TRIADS = [
  [0, 2, 4],
  [3, 5, 7],
  [1, 4, 6],
  [0, 3, 5],
  [2, 4, 6],
  [1, 3, 5],
] as const;

/** The ones where he comes at you himself. */
const CHARGES: ReadonlySet<Move> = new Set<Move>(["swing", "swings", "skip", "skips", "roll", "slam", "lunge", "lunges", "feint"]);

export class King {
  x = 500;
  y = -200;
  px = 500;
  py = -200;
  vx = 0;
  vy = 0;
  /** Where he drifts to when nothing else is moving him. */
  tx = 500;
  ty = 400;
  free = true;
  /** Which corner he is at, and so how many points he has: 0, 1 or 2. */
  phase = 0;
  private act = 0;
  r = 70;
  limbs: Limb[] = [];
  /** More of these every time he is mended. */
  scraps: Scrap[] = [];
  spin = 0;
  spinV = 0.35;

  // The body: overall size, and stretch along an axis. All springs, so everything he does carries through.
  s = 1;
  private sv = 0;
  sTo = 1;
  axis = 0;
  st = 0;
  private stV = 0;
  /** What his stretch is held at; null lets speed decide. */
  private stTo: number | null = null;
  private limbTo = 1;

  // The face.
  lid = 0.12;
  tilt = 0;
  pupil = 1;
  lookX = 0;
  lookY = 0;
  private blink = 2;
  /** Seconds left of looking at what you have behind you, when he thinks you aren't watching. */
  private glance = 0;
  private wince = 0;
  dizzy = 0;
  awe = 0;
  gloat = 0;

  flash = 0;
  here = false;
  /** Can be struck and can hurt. */
  live = false;
  warning: Warning | null = null;
  /** Hanging by a thread, from here. */
  thread: { x: number; y: number } | null = null;
  pipes: Pipe[] = [];
  private script: Script | null = null;
  private last: Move | "" = "";
  tempo = 1;
  /** Time since he last took a hit. */
  since = 9;

  constructor(private readonly g: Game) {}

  setAct(act: number, ease: number, grown = true): void {
    const i = ACTS[act].corner;
    const p = PHASES[i];
    this.act = act;
    this.phase = i;
    this.r = p.radius;
    this.tempo = ACTS[act].pace * ease;
    this.last = "";
    this.limbs = Array.from({ length: p.points }, () => ({ len: grown ? 1 : 0, v: 0, bend: 0, bv: 0, out: grown, away: false, slack: 0 }));
    this.scraps = Array.from({ length: 2 + Math.min(4, this.g.faces.n) }, (_, j) => ({ strand: new Strand(this.x, this.y, 4 + (j % 2) * 2, 9, 0.965), a: j * 2.4 + 0.5, d: 0.74 + (j % 3) * 0.09 }));
    this.dizzy = this.awe = this.gloat = this.wince = 0;
    this.quiet();
  }

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.px += dx;
    this.tx += dx;
    this.y += dy;
    this.py += dy;
    this.ty += dy;
    for (const b of this.scraps) b.strand.shift(dx, dy);
  }

  /** Stop everything he was doing. */
  quiet(): void {
    this.script = null;
    this.warning = null;
    this.pipes.length = 0;
    this.settle();
    for (const s of this.g.shots) if (s.mode === "orbit") s.mode = "home";
  }

  private settle(): void {
    this.free = true;
    this.thread = null;
    this.sTo = this.limbTo = 1;
    this.stTo = null;
    this.spinV = 0.35 * (this.spinV < 0 ? -1 : 1);
  }

  wake(): void {
    this.live = true;
    this.script = this.brain(true);
  }

  angle(i: number): number {
    return this.spin + (i / this.limbs.length) * TAU - Math.PI / 2;
  }

  // --- what is done to him ----------------------------------------------------------------------------------

  struck(dx: number, dy: number, damage: number): void {
    this.flash = 0.07;
    this.since = 0;
    this.wince = 0.16;
    this.sv -= 1.2 + damage * 0.2;
    if (dx || dy) {
      this.axis = Math.atan2(dy, dx);
      this.stV -= 3.4 + damage * 0.5;
    }
    // The near points crumple; the far ones are thrown out by it.
    this.limbs.forEach((l, i) => {
      const d = Math.cos(this.angle(i)) * -dx + Math.sin(this.angle(i)) * -dy;
      l.v += d > 0 ? -d * 9 : -d * 4;
      l.bv += (Math.cos(this.angle(i)) * dy - Math.sin(this.angle(i)) * dx) * 5;
    });
    if (this.free) {
      this.vx += dx * 90;
      this.vy += dy * 90;
    }
  }

  /**
   * He won't stand there and be played like a drum. A few in a row and he is off across the room, and
   * whatever comes between here and there is the middle of the tune.
   */
  private crowded = 0;
  private darting = 0;
  crowd(): void {
    if (this.dizzy > 0) return;
    if (++this.crowded < [4, 4, 3, 3, 3, 2][this.act] || !this.free || this.pipes.length) return;
    this.crowded = 0;
    this.g.mutter("drummed", 6);
    this.darting = 0.9;
    const p = this.g.player;
    const far = [...this.haunts].sort((a, b) => Math.abs(b[0] - p.x) - Math.abs(a[0] - p.x))[0];
    this.tx = far[0];
    this.ty = far[1];
    this.vx = (this.tx - this.x) * 4.5;
    this.vy = -260;
    this.spinV = 9 * Math.sign(this.vx || 1);
    audio.rush();
  }

  /** Behind a shield he keeps out of the way of the bells. Without one he has to come down. */
  private get haunts(): readonly At[] {
    const { spots, aloof } = ACTS[this.act];
    return this.g.exposed ? spots : aloof;
  }

  /** Getting away from you, or with his shield down and not coming at you. You can't hurt yourself on him then. */
  get harmless(): boolean {
    return this.darting > 0 || (this.g.exposed && this.free);
  }

  /** Left alone for a moment. */
  calm(): void {
    this.crowded = 0;
  }

  /** A thrown point has come home. */
  regain(i: number, hard: boolean): void {
    const l = this.limbs[i];
    if (!l) return;
    l.away = false;
    l.len = 0.1;
    l.v = hard ? 14 : 8;
  }

  /** All of them, at once. */
  recall(): void {
    for (const l of this.limbs) if (l.away) l.away = false;
  }

  /** Whatever he was doing, he isn't any more. Hit by one of his own points, or with his shield gone. */
  stagger(s = 1.3): void {
    if (!this.live) return;
    this.quiet();
    this.dizzy = s;
    this.spinV = 7;
    this.crowded = 0;
    this.script = this.then(function* (k) {
      // Low enough to get at.
      k.ty = Math.min(620, Math.max(k.ty, 480));
      for (let t = 0; t < s; t += DT) {
        k.spinV *= 0.965;
        yield;
      }
    });
  }

  /** Seconds left of being too angry to be anything else. */
  fury = 0;
  /** How far he has come apart in the middle, and how fast. What is in there is not for looking at. */
  gape = 0;
  private gapeV = 0;

  /** A whole section of him gone. As big as he can be, and then he isn't there to be hit. */
  roar(from: number): void {
    this.quiet();
    this.dizzy = this.darting = 0;
    this.fury = 0.5;
    this.gapeV = 16;
    const torn = this.limbs[this.limbAt(from, new Set())];
    if (torn) torn.slack = 1;
    this.s = 1.2;
    this.flash = 0.12;
    this.script = this.then(function* (k) {
      k.free = false;
      k.vx = k.vy = 0;
      k.sTo = 1.5;
      k.limbTo = 1.5;
      k.spinV = -3 * Math.sign(k.spinV);
      yield* wait(0.17);
      // In behind it as it shuts.
      k.sTo = 0.7;
      k.limbTo = 0.5;
      k.spinV *= -5;
      yield* wait(0.27);
      // And that goes back where it was, and he would rather you hadn't seen.
      if (torn) {
        torn.slack = 0;
        torn.v = 13;
        audio.cap(k.x);
      }
      k.flourish();
      k.settle();
      // Up out of the way, to be furious in private.
      [k.tx, k.ty] = k.haunts[Math.floor(k.g.rand() * k.haunts.length)];
      yield* wait(1.3);
    });
  }

  /** The last blow. He only stops. */
  hush(): void {
    this.quiet();
    this.vx *= 0.1;
    this.vy *= 0.1;
    this.spinV *= 0.12;
    this.awe = 1.2;
    [this.tx, this.ty] = [this.x, this.y];
  }

  /** He pulls himself in, and it closes round him. */
  guard(): void {
    if (!this.live) return;
    this.quiet();
    this.dizzy = 0;
    this.script = this.then(function* (k) {
      k.sTo = 0.72;
      k.limbTo = 0.5;
      k.spinV = 6 * Math.sign(k.spinV);
      yield* wait(0.34);
      k.flourish();
      k.settle();
      yield* wait(0.25);
    });
  }

  private *then(first: (k: King) => Script): Script {
    yield* first(this);
    this.settle();
    yield* this.brain(false);
  }

  /** His points come out one after another, each a step up the scale. */
  *unfurl(gap: number): Script {
    for (let i = 0; i < this.limbs.length; i++) {
      const l = this.limbs[i];
      l.out = true;
      l.v = 15;
      this.sv += 0.9;
      audio.grow(i);
      yield* wait(gap);
    }
    yield* wait(0.12);
    this.flourish();
  }

  flourish(): void {
    for (const l of this.limbs) l.v += 6;
    this.sv += 3;
  }

  /** One point falls off him for good. Returns where it was. */
  lose(i: number): { x: number; y: number; a: number } {
    const a = this.angle(i);
    const l = this.limbs[i];
    l.away = true;
    l.len = 0;
    this.sv -= 2.4;
    this.axis = a;
    this.stV += 2.2;
    this.wince = 0.12;
    return { x: this.x + Math.cos(a) * this.r * 0.95, y: this.y + Math.sin(a) * this.r * 0.95, a };
  }

  update(dt: number): void {
    this.px = this.x;
    this.py = this.y;
    if (!this.here) return;
    this.flash = Math.max(0, this.flash - dt);
    this.since += dt;
    this.wince = Math.max(0, this.wince - dt);
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.awe = Math.max(0, this.awe - dt);
    this.gloat = Math.max(0, this.gloat - dt);
    this.fury = Math.max(0, this.fury - dt);
    this.gapeV += (-150 * this.gape - 12 * this.gapeV) * dt;
    this.gape = clamp(this.gape + this.gapeV * dt, 0, 1);

    this.script?.next();
    // Whatever he starts next, he means it.
    this.darting = this.free && !this.warning ? Math.max(0, this.darting - dt) : 0;
    if (this.free) {
      if (this.darting > 0) {
        this.spinV += (0.35 * Math.sign(this.spinV) - this.spinV) * 4 * dt;
      }
      const bob = Math.sin(this.g.time * 1.9) * 12;
      this.vx += ((this.tx - this.x) * 9 - this.vx * 5) * dt;
      // He keeps out from behind his own words.
      const { word: w, scene } = this.g;
      const under = w && !w.title && scene === "fight" && w.y < 200 && Math.abs(this.x - w.x) < w.hw + this.r * 1.6 ? w.y + w.hh + this.r * 1.9 : 0;
      this.vy += ((Math.max(under, this.ty) + bob - this.y) * 9 - this.vy * 5) * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.body(dt);
    this.face(dt);
    for (const p of this.pipes) p.t += dt;
    this.pipes = this.pipes.filter((p) => p.t < p.warn + p.fire + 0.16);
  }

  private body(dt: number): void {
    this.spin += this.spinV * dt;
    this.sv += ((this.sTo - this.s) * 260 - this.sv * 15) * dt;
    this.s += this.sv * dt;
    const v = Math.hypot(this.vx, this.vy);
    let to = this.stTo;
    if (to === null) {
      to = Math.min(0.34, v / 4000);
      if (v > 160) this.axis = Math.atan2(this.vy, this.vx);
    }
    // Laughing is all shoulders.
    if (this.gloat > 0) {
      this.axis = Math.PI / 2;
      to = Math.sin(this.gloat * 26) * 0.09 * Math.min(1, this.gloat);
    }
    this.stV += ((to - this.st) * 330 - this.stV * 15) * dt;
    this.st = clamp(this.st + this.stV * dt, -0.5, 0.6);

    for (const b of this.scraps) {
      const [x, y] = [this.x + Math.cos(b.a + this.spin) * this.r * b.d * this.s, this.y + Math.sin(b.a + this.spin) * this.r * b.d * this.s];
      const { strand: q } = b;
      // Put somewhere else altogether, they had better come too.
      if (Math.hypot(x - q.x[0], y - q.y[0]) > 150) q.shift(x - q.x[0], y - q.y[0]);
      q.step(x, y, dt, this.g.air, 1100);
    }

    this.limbs.forEach((l, i) => {
      const a = this.angle(i);
      // Drag: a point trails behind whichever way he is going, and behind his turning.
      const across = -Math.sin(a) * this.vx + Math.cos(a) * this.vy;
      let drag = clamp(-across * 0.0007 - this.spinV * 0.025, -0.42, 0.42);
      // Hanging off, it hangs down.
      if (l.slack) drag = 1.05 * Math.sign(Math.cos(a) || 1);
      l.bv += ((drag - l.bend) * 190 - l.bv * (l.slack ? 5 : 9)) * dt;
      l.bend += l.bv * dt;
      const breath = Math.sin(this.g.time * 2.3 + i * 1.7) * 0.035;
      const len = l.out && !l.away ? this.limbTo + breath : 0;
      l.v += ((len - l.len) * 300 - l.v * 12) * dt;
      l.len = Math.max(-0.1, l.len + l.v * dt);
    });
  }

  private face(dt: number): void {
    const { player: p } = this.g;
    this.blink -= dt;
    if (this.blink < -0.11) this.blink = 1.4 + Math.random() * 3.2;
    const planning = this.warning !== null || this.pipes.some((q) => q.t < q.warn);
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const d = Math.hypot(dx, dy) || 1;

    let lid = 0.14;
    let tilt = 0;
    let pupil = 1;
    if (planning) [lid, tilt, pupil] = [0.34, Math.sign(dx) * 0.34, 0.86];
    if (this.gloat > 0) [lid, tilt] = [0.5, 0];
    if (this.dizzy > 0) [lid, tilt, pupil] = [0.1, 0, 0.7];
    if (this.awe > 0) [lid, tilt, pupil] = [-0.1, 0, 0.62];
    if (this.fury > 0) [lid, tilt, pupil] = [-0.2, 0, 0.4];
    if (this.awe <= 0 && this.fury <= 0 && (this.wince > 0 || this.blink < 0)) lid = 0.97;
    const k = Math.min(1, 26 * dt);
    this.lid += (lid - this.lid) * k;
    this.tilt += (tilt - this.tilt) * k * 0.6;
    this.pupil += (pupil - this.pupil) * k * 0.6;

    // More often, and for longer, the more of them there are.
    const { on, end } = this.g.faces;
    this.glance = Math.max(0, this.glance - dt);
    if (on && !this.glance && this.free && !planning && Math.random() < dt * (0.05 + on * 0.045)) this.glance = 0.5 + on * 0.12;
    if (planning || this.fury > 0 || this.gloat > 0) this.glance = 0;
    if (this.glance > 0) {
      // They are close behind you, so he has to make rather a thing of it.
      const [ex, ey] = [end[0] - p.x, end[1] - p.y];
      const e = Math.hypot(ex, ey) || 1;
      this.stare([dx / d + (1.5 * ex) / e, dy / d + 0.7 + (1.2 * ey) / e], [0.3, 0, 1.12], dt);
      return;
    }

    const roll = this.dizzy > 0 ? this.g.time * 13 : 0;
    const lx = roll ? Math.cos(roll) : dx / d;
    const ly = roll ? Math.sin(roll) : dy / d;
    // The eye goes first, and the body follows.
    this.lookX += (lx - this.lookX) * Math.min(1, 14 * dt);
    this.lookY += (ly - this.lookY) * Math.min(1, 14 * dt);
  }

  private stare([x, y]: [number, number], [lid, tilt, pupil]: [number, number, number], dt: number): void {
    const d = Math.hypot(x, y) || 1;
    const k = Math.min(1, 10 * dt);
    this.lookX += (x / d - this.lookX) * k;
    this.lookY += (y / d - this.lookY) * k;
    if (this.blink >= 0) this.lid += (lid - this.lid) * k;
    this.tilt += (tilt - this.tilt) * k;
    this.pupil += (pupil - this.pupil) * k;
  }

  // --- the mind -----------------------------------------------------------------------------------------

  private readonly moves: Record<Move, () => Script> = {
    swing: () => this.swing(1),
    swings: () => this.swing(2),
    skip: () => this.skip(2),
    skips: () => this.skip(3),
    roll: () => this.roll(),
    stakes: () => this.stakes(3),
    slam: () => this.slam(),
    lunge: () => this.lunge(1),
    lunges: () => this.lunge(this.act < 5 ? 2 : 3),
    organ: () => this.organ(4, 0.78),
    chorale: () => this.organ(3, 0.86),
    toss: () => this.toss(2, 2),
    volley: () => this.volley(3),
    feint: () => this.feint(),
    halo: () => this.halo(),
  };

  private *brain(first: boolean): Script {
    const { moves, fury, meek } = ACTS[this.act];
    // The first time you ever meet him he gives you a moment to look around.
    yield* this.rest(first ? (this.act ? 0.8 : 2.4) : 0.35);
    for (;;) {
      if (meek && this.g.exposed) {
        yield* this.rest(1.4);
        continue;
      }
      // He opens each act with what is new about it, then never repeats himself.
      let pick = moves[0];
      if (!first) {
        const others = (this.g.bloodied ? [...moves, ...fury] : moves).filter((n) => n !== this.last);
        pick = others[Math.floor(this.g.rand() * others.length)] ?? pick;
      }
      first = false;
      this.last = pick;
      // How near he ever got.
      let near = 999;
      const { player: p } = this.g;
      for (const s = this.moves[pick](); !s.next().done; ) {
        near = Math.min(near, Math.hypot(p.x - this.x, p.y - this.y));
        yield;
      }
      if (CHARGES.has(pick) && near > 270) this.g.mutter("missed");
      this.warning = null;
      this.settle();
      yield* this.rest(PHASES[this.phase].rest);
    }
  }

  /** Drift somewhere the player can get at him. This is their turn. */
  private *rest(s: number): Script {
    const spots = this.haunts;
    const p = this.g.player;
    // With nothing between him and you he would rather not stand about.
    if (this.g.exposed) s *= 0.75;
    const open = spots.filter(([x]) => Math.abs(x - this.tx) > 60 && Math.abs(x - p.x) > 110);
    const [x, y] = open.length ? open[Math.floor(this.g.rand() * open.length)] : spots[1];
    this.tx = x;
    this.ty = y;
    if (Math.random() < 0.2) this.g.mutter(Math.random() < 0.5 ? "settles" : "shut", 1.2);
    yield* wait(s / this.tempo);
  }

  /** Show them. \`ways\` is asked again until it is fixed, \`lock\` of the way through; and he leans into it throughout. */
  private *warn(s: number, ways: () => readonly Way[], lean?: (t: number) => void, lock = 0.62): Script {
    const span = s / this.tempo;
    audio.warn(this.phase);
    let now = ways();
    for (let t = 0; t < span; t += DT) {
      const u = t / span;
      const locked = u >= lock;
      if (locked && !this.warning?.locked && t > 0) {
        audio.lock();
        // A last little gathering-in.
        this.sv -= 1.6;
        for (const l of this.limbs) l.v -= 4;
      }
      if (!locked) now = ways();
      lean?.(u);
      this.warning = { ways: now, t: u, locked };
      yield;
    }
    this.warning = null;
  }

  /** Off, along whatever that was. */
  private launch(a: number): void {
    const { fx, theme, air } = this.g;
    air.push(this.x, this.y, Math.cos(a) * 1100, Math.sin(a) * 1100, 300);
    // Everything that isn't stuck down is left behind for a moment.
    this.limbs.forEach((l, i) => {
      const across = Math.sin(this.angle(i) - a);
      l.bv += across * 9;
      l.v -= Math.cos(this.angle(i) - a) * 3;
    });
    const [x, y] = [this.x - Math.cos(a) * this.r * 0.6, this.y - Math.sin(a) * this.r * 0.6];
    fx.burst(x, y, 9, theme.text, 420, a + Math.PI, 0.8);
    fx.ring(this.x, this.y, this.r * 0.7, this.r * 1.7, this.g.red, 7, 0.26);
  }

  /** Be there by the end of this tick. */
  private carry(x: number, y: number): void {
    this.vx = (x - this.x) / DT;
    this.vy = (y - this.y) / DT;
  }

  /** Go and stand somewhere, and take no longer about it than this. */
  private *to(x: number, y: number, s: number): Script {
    this.free = true;
    this.tx = x;
    this.ty = y;
    for (let t = 0; t < s / this.tempo && Math.hypot(this.x - x, this.y - y) > 26; t += DT) yield;
  }

  /** How high up his middle is when he is sitting on whatever is at this x. Spikes don't bother him. */
  private seat(x: number): number {
    return (this.g.arena.groundAt(x) ?? FLOOR + 26) - this.r * 0.72;
  }

  /** He has hit something. Everybody notices. */
  private land(hard: number): void {
    const { g } = this;
    this.axis = Math.PI / 2;
    this.st = -0.46 * hard;
    for (const l of this.limbs) {
      l.v += 8 * hard;
      l.bv += (Math.random() - 0.5) * 14 * hard;
    }
    g.fx.shake(14 * hard, 0, 1);
    // A scrap or two off him, and the air out from under.
    for (const d of [-1, 1]) {
      g.air.push(this.x + d * 90, this.y, d * 900 * hard, -260 * hard, 300);
      g.fx.scrap(this.x + d * this.r * 0.6, this.y, d > 0 ? -0.7 : -2.4, 520 * hard, 9, g.red);
    }
    g.quake(this.x, hard);
    audio.slam();
    if (g.arena.groundAt(this.x) !== null) g.dust(this.x, this.y + this.r * 0.72, Math.round(16 * hard));
  }

  /** The end of any effort: everything flung outward, then caught. */
  private burst(): void {
    this.sv += 4.5;
    this.sTo = this.limbTo = 1;
    for (const l of this.limbs) l.v += 9;
  }

  private rim(a: number): [number, number] {
    return [this.x + Math.cos(a) * this.r * 0.8, this.y + Math.sin(a) * this.r * 0.8];
  }

  /**
   * He hangs himself from the ceiling and swings across, from one side to the other. The corners are safe, and
   * so is above him, and so for that matter is on top of him.
   */
  private *swing(times: number): Script {
    const { g } = this;
    const [reach, wide, pivot] = [560, 0.69, 254];
    const on = (a: number): [number, number] => [500 + Math.sin(a) * reach, pivot + Math.cos(a) * reach];
    let from = this.x < 500 ? -wide : wide;
    yield* this.to(...on(from), 1);
    this.thread = { x: 500, y: T };
    for (let n = 0; n < times; n++) {
      this.free = false;
      const start = from;
      const pts = Array.from({ length: 25 }, (_, i) => on(start * (1 - i / 12)));
      const back = Math.sign(start);
      yield* this.warn(
        n ? 0.6 : 1.05,
        () => [{ pts, w: this.r * 1.5 }],
        (t) => {
          // Drawn back a little farther than he need be, like anything on a string.
          const [x, y] = on(start + back * 0.07 * Math.sin(t * Math.PI * 0.5));
          this.carry(this.x + (x - this.x) * 0.2, this.y + (y - this.y) * 0.2);
          this.axis = Math.atan2(pivot - this.y, 500 - this.x);
          this.stTo = 0.16 * t;
          this.spinV = -5 * t * back;
        },
        0.7,
      );
      const s = 1.42 / this.tempo;
      this.launch(start < 0 ? 0.9 : Math.PI - 0.9);
      this.stTo = null;
      audio.swoop(s);
      for (let t = DT; t < s; t += DT) {
        // A pendulum: slow, quick, slow.
        const a = start * Math.cos((Math.PI * t) / s);
        this.carry(...on(a));
        this.spinV = -7 * Math.sin((Math.PI * t) / s) * -back;
        g.arena.brush(this.x, this.y, this.r + 26, this.vx);
        if (Math.abs(a) < 0.3 && g.arena.groundAt(this.x) !== null && Math.random() < 0.4) g.dust(this.x, FLOOR, 2);
        yield;
      }
      from = -start;
    }
    this.vx = this.vy = 0;
    this.thread = null;
    this.settle();
    yield* wait(0.35 / this.tempo);
  }

  /** He has been watching you. He comes after you the way you go about, a bounce at a time, and the last is a heavy one. */
  private *skip(times: number, tired = true): Script {
    const { g } = this;
    this.free = true;
    for (let n = 0; n < times; n++) {
      const last = n === times - 1;
      let to = 0;
      let pts: [number, number][] = [];
      const from = [this.x, this.y];
      const plan = () => {
        from[0] = this.x;
        from[1] = this.y;
        to = clamp(g.player.x, L + this.r, R - this.r);
        // Never only up and down.
        if (Math.abs(to - from[0]) < 120) to = from[0] + 120 * (from[0] > R - 220 ? -1 : from[0] < L + 220 ? 1 : Math.sign(to - from[0]) || 1);
        const end = this.seat(to);
        const up = Math.max(170, Math.min(from[1] - (T + this.r * 0.8), 300 - Math.max(0, end - from[1]) * 0.4));
        pts = Array.from({ length: 19 }, (_, i) => {
          const u = i / 18;
          return [from[0] + (to - from[0]) * u, from[1] + (end - from[1]) * u - up * 4 * u * (1 - u)];
        });
        return [{ pts, w: this.r * 1.5 }];
      };
      this.free = false;
      yield* this.warn(
        n ? 0.5 : 0.85,
        plan,
        (t) => {
          this.vx *= 0.8;
          this.vy *= 0.8;
          // Down, before up.
          this.axis = Math.PI / 2;
          this.stTo = -0.34 * t;
          this.limbTo = 1 - 0.25 * t;
        },
        0.5,
      );
      const s = 0.62 / this.tempo;
      this.launch(-Math.PI / 2);
      audio.spring();
      this.stTo = null;
      this.st = 0.4;
      this.limbTo = 1.06;
      this.spinV = 8 * (Math.sign(to - from[0]) || 1);
      for (let t = DT; t < s; t += DT) {
        const u = (t / s) * 18;
        const i = Math.min(17, Math.floor(u));
        this.carry(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (u - i), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (u - i));
        yield;
      }
      this.carry(...pts[18]);
      yield;
      this.vx = this.vy = 0;
      this.spinV = 0;
      this.stTo = 0;
      this.limbTo = 1;
      this.land(last && tired ? 0.9 : 0.6);
      if (last && tired) {
        g.freeze(0.05);
        if (g.arena.groundAt(this.x) !== null) for (const d of [-1, 1]) g.shots.push(wave(this.x + d * this.r * 0.7, d));
        yield* wait([1.2, 1, 0.85][this.phase] / this.tempo);
      }
    }
    if (tired) this.settle();
  }

  /** Into the corner, round and round on the spot, and then along the floor to the far wall. He makes a very good wheel. */
  private *roll(): Script {
    const { g } = this;
    const pad = this.r * 0.8;
    const way = this.x < 500 ? 1 : -1;
    const y = FLOOR + 6 - this.r * 0.72;
    yield* this.to(way > 0 ? L + pad : R - pad, y, 1);
    const [a, b] = way > 0 ? [L + pad, R - pad] : [R - pad, L + pad];
    this.free = false;
    let beat = 0;
    yield* this.warn(
      0.95,
      () => [{ pts: [[a, y], [b, y]], w: this.r * 1.5 }],
      (t) => {
        this.carry(this.x + (a - way * 8 * t - this.x) * 0.25, this.y + (y - this.y) * 0.25);
        this.axis = Math.PI / 2;
        this.stTo = -0.14 * t;
        this.spinV = way * (3 + 19 * t * t);
        beat += DT * (4 + 14 * t);
        if (beat < 1) return;
        beat = 0;
        audio.rumble(t * 0.5);
        if (g.arena.groundAt(this.x) !== null) g.fx.burst(this.x - way * 20, FLOOR, 4, g.theme.text, 260 + 240 * t, Math.PI / 2 + way * 1.35, 0.4);
      },
      0.7,
    );
    this.launch(way > 0 ? 0 : Math.PI);
    this.stTo = 0.1;
    this.axis = 0;
    const top = 700 * this.tempo;
    let v = 240;
    for (;;) {
      v = Math.min(top, v + 1500 * DT);
      const x = this.x + way * v * DT;
      if ((b - x) * way <= 0) break;
      // Over the boards, and over the gaps between them.
      this.carry(x, y + (g.arena.groundAt(x) === null ? -14 : Math.abs(Math.sin(x * 0.06)) * -5));
      this.spinV = (way * v) / (this.r * 0.8);
      g.arena.brush(this.x, this.y, this.r + 26, this.vx);
      beat += DT * 13;
      if (beat >= 1) {
        beat = 0;
        audio.rumble(1);
        if (g.arena.groundAt(x) !== null) g.fx.burst(x - way * this.r * 0.4, FLOOR, 4, g.theme.text, 380, Math.PI / 2 + way * 1.3, 0.5);
      }
      yield;
    }
    this.vx = this.vy = 0;
    this.axis = 0;
    this.st = -0.44;
    this.stTo = 0;
    this.spinV = -way * 5;
    g.fx.shake(12, way, 0);
    g.fx.burst(way > 0 ? R : L, this.y, 11, g.theme.slab, 420, way > 0 ? Math.PI : 0, 1);
    g.quake(this.x, 0.8);
    g.freeze(0.05);
    audio.slam();
    // Which has made him giddy.
    this.dizzy = Math.max(this.dizzy, 0.9);
    yield* wait([1.1, 0.95, 0.8][this.phase] / this.tempo);
  }

  /**
   * His points come down through the ceiling, one after another, on a beat. Each shows you where. They stay in
   * the floor for a while, and then they are yours to climb on, or to send back.
   */
  private *stakes(count: number): Script {
    const { g } = this;
    yield* this.to(500, 250, 0.6);
    this.sTo = 0.86;
    this.limbTo = 0.7;
    yield* wait(0.25 / this.tempo);
    const lane = clamp(Math.floor((g.player.x - L) / LANE_W), 0, LANES - 1);
    // The first where you are, and then out to either side, never two next to each other.
    const lanes = [0, 2, -2, 4, -4, 6, -6].map((d) => lane + d).filter((i) => i >= 0 && i < LANES).slice(0, count);
    const beat = 0.5 / this.tempo;
    this.burst();
    const mine: Shot[] = [];
    for (const [n, i] of lanes.entries()) {
      const taken = this.limbs.findIndex((l) => !l.away);
      if (taken < 0) break;
      this.limbs[taken].away = true;
      this.limbs[taken].len = 0;
      const q = stake(laneMid(i), 1.1 / this.tempo, taken);
      mine.push(q);
      g.shots.push(q);
      g.fx.streaks.push({ x0: this.x, y0: this.y - this.r * 0.8, x1: laneMid(i), y1: T, life: 1, color: g.red });
      this.sv += 1.6;
      this.vy += 90;
      if (n === 0) audio.toss();
      audio.warn(i);
      yield* wait(beat);
    }
    // He can't do much without them.
    this.ty = 420;
    this.g.mutter("stuck", 4);
    for (let t = 0; t < 2.6 && mine.some((q) => q.alive); t += DT) yield;
  }

  /**
   * Rise, hang over the player, fall. He sticks where he lands, which is an invitation. The ground runs away
   * from him on both sides.
   */
  private *slam(): Script {
    const { g } = this;
    const { player } = g;
    this.free = true;
    this.stTo = null;
    this.ty = 210;
    for (let t = 0; t < 0.55 / this.tempo; t += DT) {
      this.tx = clamp(player.x, L + this.r, R - this.r);
      yield;
    }
    this.free = false;
    const x = clamp(player.x, L + this.r, R - this.r);
    const end = this.seat(x);
    yield* this.warn(
      0.62,
      () => [{ pts: [[x, 180], [x, end]], w: this.r * 1.5 }],
      (t) => {
        this.vx = (x - this.x) * 14;
        // He draws himself up and gathers before he lets go.
        this.vy = (180 - 34 * t - this.y) * 10;
        this.axis = Math.PI / 2;
        this.stTo = -0.24 * t;
        this.limbTo = 1 - 0.3 * t;
      },
      0.7,
    );
    this.launch(Math.PI / 2);
    this.vx = 0;
    this.vy = 700;
    this.stTo = 0.42;
    this.limbTo = 1.1;
    audio.rush();
    while (this.y + this.vy * DT < end) {
      this.vy = Math.min(2100, this.vy + 9000 * DT);
      yield;
    }
    this.y = end;
    this.vy = 0;
    this.stTo = 0;
    this.limbTo = 1;
    this.land(1);
    g.freeze(0.06);
    if (g.arena.groundAt(this.x) !== null) for (const d of [-1, 1]) g.shots.push(wave(this.x + d * this.r * 0.7, d));
    this.spinV = 0;
    yield* wait([1.25, 1.05, 0.9][this.phase] / this.tempo);
    this.settle();
  }

  /** Look at the player, settle on the line, go. */
  private *lunge(times: number): Script {
    const { g } = this;
    for (let n = 0; n < times; n++) {
      this.free = false;
      let a = 0;
      const pad = this.r * 0.75;
      const aim = () => {
        a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
        // As far as the first wall, or as far as he can get.
        const [c, q] = [Math.cos(a), Math.sin(a)];
        const wall = (o: number, d: number, lo: number, hi: number) => (d > 0.001 ? (hi - o) / d : d < -0.001 ? (lo - o) / d : 9999);
        const far = Math.max(60, Math.min(775, wall(this.x, c, L + pad, R - pad), wall(this.y, q, T + pad, FLOOR - pad)));
        return [{ pts: [[this.x, this.y], [this.x + c * far, this.y + q * far]] as [number, number][], w: this.r * 1.5 }];
      };
      yield* this.warn(n === 0 ? 0.78 : 0.56, aim, (t) => {
        // Back, back, and flat, like something pulled on a string.
        this.vx = -Math.cos(a) * 120 * t;
        this.vy = -Math.sin(a) * 120 * t;
        this.axis = a;
        this.stTo = -0.26 * t;
        this.limbTo = 1 - 0.25 * t;
      });
      this.launch(a);
      const v = 1250;
      this.vx = Math.cos(a) * v;
      this.vy = Math.sin(a) * v;
      this.stTo = null;
      this.st = 0.3;
      this.limbTo = 1.08;
      this.spinV = 14 * (Math.cos(a) < 0 ? -1 : 1);
      audio.rush();
      for (let t = 0; t < 0.62; t += DT) {
        const nx = this.x + this.vx * DT;
        const ny = this.y + this.vy * DT;
        if (nx < L + pad || nx > R - pad || ny < T + pad || ny > FLOOR - pad) {
          g.fx.shake(10, Math.cos(a), Math.sin(a));
          g.fx.burst(clamp(nx, L, R), clamp(ny, T, FLOOR), 9, g.theme.slab, 360, a + Math.PI, 1);
          g.quake(this.x, 0.6);
          // Flat against whatever stopped him.
          this.axis = ny > FLOOR - pad || ny < T + pad ? Math.PI / 2 : 0;
          this.st = -0.42;
          audio.slam();
          break;
        }
        yield;
      }
      this.vx *= -0.16;
      this.vy *= -0.16;
      this.stTo = 0;
      this.spinV = 1.4 * Math.sign(this.spinV);
      yield* wait((n < times - 1 ? 0.24 : 0.6) / this.tempo);
    }
  }

  /** He goes to the loft and plays: triads, one on each beat, each heard as it is seen. */
  private *organ(chords: number, beat: number): Script {
    this.tx = 500;
    this.ty = 200;
    yield* wait(0.45 / this.tempo);
    const from = Math.floor(this.g.rand() * TRIADS.length);
    const step = beat / this.tempo;
    for (let i = 0; i < chords; i++) {
      const lanes = TRIADS[(from + i) % TRIADS.length];
      for (const lane of lanes) this.pipes.push({ lane, t: 0, warn: step, fire: 0.3 });
      audio.warn(lanes[0]);
      // He conducts: up on the breath, down on the beat, leaning toward the chord.
      this.sTo = 0.88;
      this.limbTo = 0.72;
      this.ty = 168;
      this.tx = 500 + (laneMid(lanes[1]) - 500) * 0.16;
      yield* wait(step);
      this.burst();
      this.vy = 420;
      this.ty = 200;
      this.axis = Math.PI / 2;
      this.st = -0.2;
      this.g.fx.shake(6, 0, 1);
      for (const lane of lanes) this.g.quake(laneMid(lane), 0.4);
      audio.chord(lanes);
      yield* wait(0.12);
    }
    yield* wait(0.3);
  }

  /** A bounce, to get above you, and before you have had time to be pleased about that, straight at you. */
  private *feint(): Script {
    yield* this.skip(1, false);
    this.spinV = 1;
    yield* wait(0.08 / this.tempo);
    yield* this.lunge(1);
  }

  /** The limb that points nearest this way and is still attached. */
  private limbAt(a: number, taken: ReadonlySet<number>): number {
    let best = -1;
    let near = 9;
    this.limbs.forEach((l, i) => {
      const d = Math.abs(Math.atan2(Math.sin(this.angle(i) - a), Math.cos(this.angle(i) - a)));
      if (!l.away && !taken.has(i) && d < near) [near, best] = [d, i];
    });
    return best;
  }

  /** How far a point goes before it turns round. */
  private throwing(a: number, far = this.r + 415): Way {
    return { pts: [[this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r], [this.x + Math.cos(a) * far, this.y + Math.sin(a) * far]], w: 46 };
  }

  /** One at a time, each at you, on the beat. Anyone who can count can send them all back. */
  private *volley(count: number): Script {
    const { g } = this;
    const mine: Shot[] = [];
    for (let n = 0; n < count; n++) {
      let a = 0;
      let far = 0;
      yield* this.warn(
        n ? 0.7 : 0.9,
        () => {
          a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          // Just past you, wherever you are.
          far = clamp(Math.hypot(g.player.y - this.y, g.player.x - this.x) + 60, 330, 720);
          return [this.throwing(a, far)];
        },
        (t) => {
          this.axis = a;
          this.stTo = -0.2 * t;
        },
        0.55,
      );
      const i = this.limbAt(a, new Set());
      if (i < 0) break;
      this.limbs[i].away = true;
      this.limbs[i].len = 0;
      const q = point(...this.rim(a), a, (far - this.r * 0.8) * 3.05, i, "out");
      mine.push(q);
      g.shots.push(q);
      this.stTo = null;
      this.st = 0.26;
      this.sv += 3;
      this.vx -= Math.cos(a) * 220;
      this.vy -= Math.sin(a) * 220;
      audio.toss();
      yield* wait(0.1 / this.tempo);
    }
    for (let t = 0; t < 1.6 && mine.some((q) => q.alive); t += DT) yield;
  }

  /** He throws parts of himself. They come back, and so can you make them. */
  private *toss(count: number, rounds: number): Script {
    const { g } = this;
    for (let n = 0; n < rounds; n++) {
      const angles = new Array<number>(count).fill(0);
      const spin = this.spinV;
      yield* this.warn(
        n === 0 ? 0.8 : 0.6,
        () => {
          const a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          for (let i = 0; i < count; i++) angles[i] = a + (i - (count - 1) / 2) * 0.6;
          return angles.map((b) => this.throwing(b));
        },
        (t) => {
          this.axis = (angles[0] + angles[count - 1]) / 2;
          this.stTo = -0.2 * t;
          this.spinV = -3 * t * Math.sign(spin);
        },
      );
      const taken = new Set<number>();
      const flung: Shot[] = [];
      for (const a of angles) {
        const i = this.limbAt(a, taken);
        if (i < 0) continue;
        taken.add(i);
        this.limbs[i].away = true;
        this.limbs[i].len = 0;
        flung.push(point(...this.rim(a), a, 1250, i, "out"));
      }
      g.shots.push(...flung);
      this.stTo = null;
      this.st = 0.28;
      this.spinV = 9 * Math.sign(spin);
      this.sv += 3;
      audio.toss();
      for (let t = 0; t < 3 && flung.some((s) => s.alive); t += DT) {
        this.spinV += (0.35 * Math.sign(spin) - this.spinV) * 3 * DT;
        yield;
      }
      this.spinV = spin;
      yield* wait(0.18 / this.tempo);
    }
  }

  /** Half of him steps off and circles. The ring breathes: in is a wall, out is a door. */
  private *halo(): Script {
    const { g } = this;
    this.tx = 500;
    this.ty = 470;
    this.limbTo = 0.7;
    // As far out as they will go.
    const rim = () => [{ pts: Array.from({ length: 33 }, (_, i): [number, number] => [this.x + Math.cos((i / 32) * TAU) * (this.r * 0.9 + 184), this.y + Math.sin((i / 32) * TAU) * (this.r * 0.9 + 184)]), w: 42 }];
    yield* this.warn(1, rim, undefined, 0.75);
    const way = this.spinV < 0 ? -1 : 1;
    const mine: Shot[] = [];
    this.burst();
    for (let i = 0; i < 10; i += 2) {
      const a = this.angle(i);
      this.limbs[i].away = true;
      this.limbs[i].len = 0;
      const s = point(...this.rim(a), a, 0, i, "orbit");
      mine.push(s);
      g.shots.push(s);
    }
    audio.toss();
    const base = this.angle(0);
    const span = 4.6;
    for (let t = 0; t < span; t += DT) {
      const u = t * this.tempo;
      const open = Math.min(1, t / 0.4) * (0.5 - 0.5 * Math.cos(u * 2.2));
      const reach = this.r * 0.9 + 26 + open * 158;
      this.tx += clamp(g.player.x - this.tx, -45, 45) * DT;
      this.ty += clamp(Math.min(600, g.player.y) - this.ty, -30, 30) * DT;
      mine.forEach((s, i) => {
        if (s.mode !== "orbit") return;
        const a = base + way * u * 1.4 + (i / mine.length) * TAU;
        s.px = s.x;
        s.py = s.y;
        s.x = this.x + Math.cos(a) * reach;
        s.y = this.y + Math.sin(a) * reach;
      });
      if (!mine.some((s) => s.alive)) break;
      yield;
    }
    for (const s of mine) if (s.mode === "orbit") s.mode = "home";
    for (let t = 0; t < 1.5 && mine.some((s) => s.alive); t += DT) yield;
  }

  /** Is a sounding pipe over this stretch of x? */
  pipeHits(x0: number, x1: number): Pipe | null {
    for (const p of this.pipes) {
      if (p.t < p.warn || p.t > p.warn + p.fire * 0.8) continue;
      if (x1 > laneX(p.lane) + 10 && x0 < laneX(p.lane) + LANE_W - 10) return p;
    }
    return null;
  }
}
`,"src/game/loop.ts":`import { draw } from "./render/draw";
import type { Game } from "./game";
import { css } from "./palette";
import { SIZE } from "./tuning";

/**
 * Watches how long frames are taking. If the machine can't keep up it is given a smaller picture to fill,
 * and if that turns out not to help (some screens only go that fast) it gets the big one back.
 */
function pacer(): { size: number; frame(ms: number): boolean } {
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

/** Owns the canvas: keeps it crisp at any size, and runs the frame. */
export function run(game: Game, canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("This browser cannot draw a 2D canvas.");
  let raf = 0;
  let last = performance.now();

  const pace = pacer();
  const fit = () => {
    const px = Math.max(1, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1) * pace.size));
    if (canvas.width !== px) canvas.width = canvas.height = px;
  };
  const watch = new ResizeObserver(fit);
  watch.observe(canvas);
  fit();

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    if (!game.manual && pace.frame(now - last)) fit();
    last = now;
    if (!game.manual) draw(ctx, game, canvas.width / SIZE, game.advance(dt));
    page();
  };

  let painted = "";
  const page = () => {
    const wall = css(game.wall);
    if (wall === painted) return;
    painted = wall;
    document.documentElement.style.setProperty("--wall", wall);
  };
  raf = requestAnimationFrame(frame);
  game.redraw = () => draw(ctx, game, canvas.width / SIZE, 1);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
  };
}
`,"src/game/palette.ts":`/**
 * Colour is grammar, and there are only four words in it:
 *   green  you
 *   red    hurts, and can be struck
 *   amber  is about to hurt
 *   bone   everything that is neither
 * The rest is the dark (or the light) it happens in.
 */
export type RGB = readonly [number, number, number];

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const css = (c: RGB, a = 1): string =>
  a >= 1 ? \`rgb(\${c[0] | 0} \${c[1] | 0} \${c[2] | 0})\` : \`rgb(\${c[0] | 0} \${c[1] | 0} \${c[2] | 0} / \${a.toFixed(3)})\`;

export const BONE = hex("#f4ead6");
export const INK = hex("#191a28");
export const GREEN = hex("#3fe086");
export const RED = hex("#f2433f");
export const BLOOD = hex("#a01d30");
export const AMBER = hex("#ffb52e");

export interface Theme {
  wall: RGB;
  field: RGB;
  /** Whatever is waiting to be lit. */
  pipe: RGB;
  slab: RGB;
  /** The bright line you can stand on. */
  edge: RGB;
  spike: RGB;
  spikeTip: RGB;
  text: RGB;
  player: RGB;
  playerEdge: RGB;
  /** Your own light. */
  lit: RGB;
  /** The air around the sun, and a second ink for the scenery. */
  haze: RGB;
  tint: RGB;
}

const LIGHT: Theme = {
  wall: hex("#e9dfc9"),
  field: hex("#f6eedd"),
  pipe: hex("#efe5d0"),
  slab: hex("#cfc3aa"),
  edge: INK,
  spike: hex("#e9dfc9"),
  spikeTip: hex("#e9dfc9"),
  text: INK,
  player: hex("#1fae62"),
  playerEdge: hex("#0b5a35"),
  lit: hex("#1fae62"),
  haze: hex("#fffaf0"),
  tint: hex("#b9cbd8"),
};

const dark = (wall: string, field: string, pipe: string, slab: string, spike: string, haze: string, tint: string): Theme => ({
  wall: hex(wall),
  field: hex(field),
  pipe: hex(pipe),
  slab: hex(slab),
  edge: BONE,
  spike: hex(spike),
  spikeTip: RED,
  text: BONE,
  player: GREEN,
  playerEdge: hex("#e4ffee"),
  lit: GREEN,
  haze: hex(haze),
  tint: hex(tint),
});

/**
 * It goes from light into the dark, side by side, and comes back out in one long fall. None of the
 * places is ever red, green or amber: those words are taken.
 */
export const THEMES = {
  light: LIGHT,
  one: dark("#12142a", "#212546", "#30365f", "#474e7e", "#5b2136", "#56609a", "#7d6f9f"),
  up: dark("#0f1d38", "#1a3359", "#27477a", "#416797", "#5b2136", "#4f7fb4", "#9a92c4"),
  upB: dark("#0d1838", "#19295f", "#263c80", "#4059a5", "#5b2140", "#4d6cc0", "#9d86cf"),
  upC: dark("#141438", "#23255f", "#34377e", "#5054a6", "#5b2143", "#5f61b8", "#b087c8"),
  two: dark("#150e24", "#2a1c40", "#3f2c5c", "#59427a", "#5f1d33", "#6c4a94", "#5a7f9c"),
  twoB: dark("#200f27", "#3b1c44", "#562e60", "#72477f", "#66203b", "#8a4f8f", "#6b7fb0"),
  right: dark("#1b1825", "#352f43", "#4c455d", "#6c647d", "#642638", "#827798", "#6f8ba6"),
  rightB: dark("#171526", "#2c2846", "#423d64", "#605b88", "#642638", "#746ca6", "#6f93b4"),
  three: dark("#0b0712", "#1a1224", "#2b2038", "#44324f", "#7a1c2e", "#4d3966", "#3f5f78"),
  threeB: dark("#060913", "#0f1729", "#1c2942", "#354566", "#7a1c2e", "#33507a", "#5c5a92"),
  threeC: dark("#050407", "#0d0a13", "#1c1724", "#352e42", "#7a1c2e", "#2c2440", "#4a5a86"),
  down: dark("#1a1530", "#30284e", "#463c6a", "#645a8c", "#7a1c2e", "#8877b4", "#b98fae"),
  downB: dark("#3a3356", "#5b5080", "#73689a", "#968bbd", "#7a1c34", "#c0a6cf", "#e0a9b4"),
  /** The first light, with thorns still in it. */
  morning: { ...LIGHT, wall: hex("#d3cad3"), field: hex("#e6dee0"), pipe: hex("#dcd3d8"), slab: hex("#aa9fb2"), spike: hex("#a01d30"), spikeTip: RED, haze: hex("#fff3e6"), tint: hex("#d9a9b8") },
} as const;
`,"src/game/path.ts":`import type { HazardDef } from "./hazards";
import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, L, R, SIZE, T } from "./tuning";
import { ward, type Ward } from "./ward";

/**
 * The four sides of the world: up, right, down, left. Coordinates are those of the corner the side
 * leaves from; the corner it arrives at is \`long\` away.
 *
 * A side is a few stretches with a ledge to breathe on between them, and a stretch is about ten seconds.
 * Every stretch is shut, and bells are what open it: ring them all, and the ledge is there, or the door is
 * not. How many is on the thing itself, as plates, the same as his shield, and there is a piece of the scene
 * for every one of them. Then each road has something of its own that answers to being struck:
 *
 *   up     a string that throws you, pages that turn, and a bell that has to be struck as often as it has beads
 *   right  a bell that runs on ahead of you, strings that lean, and shears
 *   down   floors that break, and floors that something else has to break, and then what is left of him
 *
 * The spacing comes from REACH in tuning.ts. From one bell to the next is about half of what a bounce can
 * do and never more than three quarters, so the second jump and the dash are always spare. Nothing sharp
 * hangs where a bounce would throw you if you did nothing, and wherever you may have to stay and bounce,
 * nothing sharp comes at all.
 */

/** A face with thorns on it: which way they point. */
export type Way = "u" | "d" | "l" | "r";
export const THORN = 26;

interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Which of its faces are covered. */
  thorns?: string;
  /** Slides up into place from here when the road opens. */
  from?: number;
  /** It is a door: what opens it, and which way it goes. */
  door?: { when: string; dx: number; dy: number };
}

/** A floor that gives way, after so many strikes from above. */
export interface Drum {
  x: number;
  y: number;
  w: number;
  h: number;
  hits: number;
  /** It is only paper, but you would need a press to get through it. There is one, and it follows you. */
  paper?: boolean;
}

/** Something to bounce on. */
export interface BellDef {
  x: number;
  y: number;
  /** Isn't there until this opens. */
  needs?: string;
  /** Has to be struck this many times, and then this opens. */
  hits?: number;
  gives?: string;
  /** Goes on to the next of these every time it is struck. */
  rail?: readonly (readonly [number, number])[];
}

/** What is shut on each stretch, and what it takes. */
export interface Lock {
  ward: Ward;
  opens?: string;
  /** Where its plates hang. */
  at?: { x: number; y: number };
}

interface Strip {
  x: number;
  y: number;
  w: number;
  h: number;
  way: Way;
}

/** A saw. It goes back and forth on a rail, or round and round. It never stops and it never breaks. */
export interface WheelDef {
  x: number;
  y: number;
  r: number;
  /** Half the length of the rail. */
  ax?: number;
  ay?: number;
  orbit?: number;
  /** Radians a second, and where in the swing it begins. */
  w: number;
  ph: number;
}

/** He is up ahead, dropping things: one to a bounce, so if you keep going there is always another. */
export interface Stream {
  x: number;
  y: number;
  vx: number;
  vy: number;
  every: number;
  /** Offset into the cycle. */
  ph: number;
  /** Which stretch it belongs to. */
  leg: number;
}

export interface Rest {
  x: number;
  y: number;
  w: number;
  needs?: string;
}

export interface Path {
  /** From the middle of the corner it leaves to the middle of the corner it arrives at. */
  long: number;
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
  mood: Mood;
  /** Where you start again if you haven't reached the first ledge. */
  from: { x: number; y: number };
  /** Something to start from, up out of the floor of the place before, if the first bell is out of reach. */
  step?: { x: number; y: number; w: number };
  /** One for each stretch. */
  themes: readonly Theme[];
  blocks: readonly Block[];
  strips?: readonly Strip[];
  wheels: readonly WheelDef[];
  bells: readonly BellDef[];
  drums?: readonly Drum[];
  hazards?: readonly HazardDef[];
  /** One for each stretch. */
  locks: readonly Lock[];
  /** Pieces of him, on the way down. */
  shed?: readonly { x: number; y: number }[];
  streams?: readonly Stream[];
  rests: readonly Rest[];
  /** Where he waits, looking back: the last one you haven't nearly caught up with. */
  perches: readonly { x: number; y: number }[];
}

/** Bounce, and what is shut opens. */
const UP: Path = {
  long: 6120,
  dx: 0,
  dy: -1,
  mood: "up",
  from: { x: 500, y: 755 },
  step: { x: 385, y: 775, w: 230 },
  themes: [THEMES.up, THEMES.up, THEMES.up, THEMES.upB, THEMES.upB, THEMES.upC, THEMES.upC],
  bells: [
    // A ladder over solid ground. There is nothing at the top of it until you have rung every rung.
    { x: 500, y: 650 },
    { x: 640, y: 540 },
    { x: 500, y: 430 },
    { x: 360, y: 320 },
    { x: 480, y: 210 },
    { x: 620, y: 110 },
    // The first of these is over the ledge, and higher than you can jump. There is a string under it.
    { x: 420, y: -290 },
    { x: 670, y: -610 },
    { x: 290, y: -800 },
    { x: 430, y: -895 },
    // The same ladder, between thorns, to a door. It is higher than a bounce, so nobody hits their head on it.
    { x: 640, y: -1090 },
    { x: 755, y: -1180 },
    { x: 780, y: -1290 },
    { x: 740, y: -1395 },
    { x: 590, y: -1470 },
    { x: 430, y: -1530 },
    { x: 285, y: -1575 },
    // Every other rung is a saw, right and then left. A saw is only a bell that moves.
    { x: 620, y: -2190 },
    { x: 620, y: -2400 },
    { x: 620, y: -2610 },
    // One bell, that won't wait for you.
    { x: 640, y: -2810, rail: [[640, -2810], [780, -2900], [800, -3005], [700, -3100], [590, -3200], [450, -3290]] },
    // One to a page, and each of them turns all the pages over.
    { x: 480, y: -3510 },
    { x: 620, y: -3715 },
    { x: 380, y: -3925 },
    { x: 620, y: -4135 },
    { x: 380, y: -4345 },
    // Beads: once, twice, once, three times. Each brings the next, and all of them the sky.
    { x: 440, y: -4580, hits: 1, gives: "a" },
    { x: 590, y: -4670, hits: 2, needs: "a", gives: "b" },
    { x: 700, y: -4765, hits: 1, needs: "b", gives: "c" },
    { x: 580, y: -4865, hits: 3, needs: "c", gives: "d" },
  ],
  blocks: [
    { x: L, y: -1910, w: 394, h: 60, door: { when: "up2", dx: -400, dy: 0 } },
    { x: L, y: -1310, w: 500, h: 60, thorns: "udr" },
    { x: 460, y: -1910, w: 500, h: 60, thorns: "udl" },
    { x: L, y: -3150, w: 440, h: 60, thorns: "udr" },
    { x: 212, y: -5014, w: 288, h: 30, door: { when: "up6", dx: -290, dy: 0 } },
    { x: 500, y: -5014, w: 288, h: 30, door: { when: "up6", dx: 290, dy: 0 } },
  ],
  wheels: [
    { x: 780, y: -2295, r: 32, ax: 26, w: 1.1, ph: 0 },
    { x: 450, y: -2505, r: 32, ax: 44, w: 1.1, ph: 2 },
  ],
  hazards: [
    // Straight up, over the ledge; straight up; and then one that leans, and so do you.
    { kind: "string", x: 320, y: -90, x1: 520, y1: -90 },
    { kind: "string", x: 570, y: -400, x1: 770, y1: -400 },
    { kind: "string", x: 620, y: -690, x1: 800, y1: -790 },
    // All the way up what the door has left, in one go.
    { kind: "string", x: 110, y: -1700, x1: 350, y1: -1660, power: 1750, needs: "up2" },
    { kind: "page", x: 650, y: -3590, w: 310, thorny: true },
    { kind: "page", x: L, y: -3800, w: 310 },
    { kind: "page", x: 650, y: -4010, w: 310, thorny: true },
    { kind: "page", x: L, y: -4220, w: 310 },
    // The biggest there is, and then a harp to go up through.
    { kind: "string", x: 330, y: -4910, x1: 550, y1: -4910, power: 1750, needs: "up6" },
    { kind: "string", x: 320, y: -4992, x1: 680, y1: -4992, quick: true, needs: "up6", after: 0.3 },
    { kind: "string", x: 340, y: -5031, x1: 660, y1: -5031, quick: true, needs: "up6", after: 0.42 },
    { kind: "string", x: 360, y: -5070, x1: 640, y1: -5070, quick: true, needs: "up6", after: 0.54 },
    { kind: "string", x: 380, y: -5109, x1: 620, y1: -5109, quick: true, needs: "up6", after: 0.66 },
  ],
  locks: [
    { ward: ward("moons", 6, "moon"), opens: "up0", at: { x: 420, y: 20 } },
    { ward: ward("harp", 4, "rose"), opens: "up1", at: { x: 440, y: -1000 } },
    { ward: ward("windows", 7, "ice"), opens: "up2", at: { x: 236, y: -1880 } },
    { ward: ward("chimes", 3, "sky"), opens: "up3", at: { x: 440, y: -2710 } },
    { ward: ward("moons", 6, "lilac"), opens: "up4", at: { x: 290, y: -3390 } },
    { ward: ward("lanterns", 5, "teal"), opens: "up5", at: { x: 290, y: -4490 } },
    { ward: ward("stars", 7, "moon"), opens: "up6", at: { x: 500, y: -4999 } },
  ],
  rests: [
    { x: 420, y: 20, w: 260, needs: "up0" },
    { x: 440, y: -1000, w: 260, needs: "up1" },
    { x: 480, y: -2100, w: 250 },
    { x: 440, y: -2710, w: 250, needs: "up3" },
    { x: 290, y: -3390, w: 250, needs: "up4" },
    { x: 290, y: -4490, w: 250, needs: "up5" },
  ],
  perches: [
    { x: 300, y: -480 },
    { x: 700, y: -980 },
    { x: 300, y: -1500 },
    { x: 240, y: -2440 },
    { x: 200, y: -2720 },
    { x: 300, y: -3080 },
    { x: 700, y: -3500 },
    { x: 500, y: -4080 },
    { x: 760, y: -5020 },
    { x: 500, y: -5780 },
  ],
};

/** A pair of teeth with a gap between them, from \`top\` to \`bottom\`. */
const gate = (x: number, top: number, bottom: number): Block[] => [
  { x, y: T, w: 56, h: top - T, thorns: "dlr" },
  { x, y: bottom, w: 56, h: SIZE + 60 - bottom, thorns: "ulr" },
];

/** The same bounce, sideways, after a bell that runs. Then: what he throws at you is a bell that comes to meet you. */
const RIGHT: Path = {
  long: 7430,
  dx: 1,
  dy: 0,
  mood: "right",
  from: { x: 900, y: FLOOR - 20 },
  themes: [THEMES.right, THEMES.right, THEMES.rightB, THEMES.rightB, THEMES.right],
  bells: [
    // The first few steps of it have the ground still under them.
    { x: 1060, y: 780, rail: [[1060, 780], [1220, 760], [1385, 780], [1550, 760], [1710, 780]] },
    // Over the gaps, there are strings.
    { x: 2020, y: 710 },
    { x: 2590, y: 740 },
    { x: 3690, y: 740 },
    { x: 3870, y: 760 },
    // Through three gates, and the second is shut.
    { x: 4260, y: 710 },
    { x: 4450, y: 690 },
    { x: 4600, y: 590 },
    // One this side of the shears, one that side, one in the jaws of another pair, and one to say well done.
    { x: 5400, y: 730 },
    { x: 5810, y: 700 },
    { x: 6030, y: 780 },
    { x: 6230, y: 740 },
    // Out over nothing, and then in under the ceiling. What he throws goes by underneath, and will hold you too.
    { x: 6620, y: 760 },
    { x: 6830, y: 780 },
    { x: 7040, y: 770 },
  ],
  locks: [
    { ward: ward("harp", 5, "rose"), opens: "right0", at: { x: 1850, y: 800 } },
    { ward: ward("pipes", 4, "sky"), opens: "right1", at: { x: 4060, y: 800 } },
    { ward: ward("windows", 3, "moon"), opens: "right2", at: { x: 4708, y: 465 } },
    { ward: ward("moons", 4, "teal"), opens: "right3", at: { x: 6410, y: 800 } },
    { ward: ward("lanterns", 3, "lilac"), opens: "right4", at: { x: 7280, y: 750 } },
  ],
  blocks: [
    { x: R, y: FLOOR, w: 480, h: 200, from: FLOOR + 140 },
    // Something under the first of them.
    { x: 1990, y: 890, w: 880, h: 200 },
    // And somewhere to come down.
    { x: 3590, y: 890, w: 340, h: 200 },
    { x: 4692, y: 226, w: 32, h: 480, door: { when: "right2", dx: 0, dy: -486 } },
    ...gate(4340, 330, 800),
    ...gate(4680, 230, 700),
    ...gate(4900, 230, 840),
    { x: 6730, y: T, w: 340, h: 320, thorns: "dlr" },
  ],
  wheels: [{ x: 4810, y: 640, r: 32, ay: 30, w: 1.2, ph: 0 }],
  hazards: [
    { kind: "string", x: 2120, y: 700, x1: 2280, y1: 800, power: 1200 },
    { kind: "string", x: 2690, y: 675, x1: 2850, y1: 775 },
    // From one to another.
    { kind: "string", x: 3210, y: 660, x1: 3370, y1: 760, power: 1200 },
    { kind: "shears", x: 5730, y: 770, len: 225, a: Math.PI },
    { kind: "shears", x: 6030, y: 960, len: 256, a: -Math.PI / 2, wide: 0.5, ph: 1 },
    // And out.
    { kind: "string", x: 7200, y: 700, x1: 7360, y1: 800, needs: "right4" },
  ],
  streams: [{ x: 7290, y: 860, vx: -170, vy: 0, every: 0.8, ph: 0, leg: 4 }],
  rests: [
    { x: 1850, y: 800, w: 240, needs: "right0" },
    { x: 4060, y: 800, w: 240, needs: "right1" },
    // Long enough to stand and watch the shears from.
    { x: 5210, y: 800, w: 340 },
    { x: 6410, y: 800, w: 230, needs: "right3" },
  ],
  perches: [
    { x: 1850, y: 430 },
    { x: 3000, y: 300 },
    { x: 4060, y: 430 },
    { x: 5200, y: 460 },
    { x: 6450, y: 430 },
    { x: 7380, y: 520 },
    { x: 7930, y: 420 },
  ],
};

/** Falling, slowly enough to look around, and breaking whatever is in the way. */
const DOWN: Path = {
  long: 5420,
  dx: 0,
  dy: 1,
  mood: "down",
  from: { x: 780, y: 720 },
  themes: [THEMES.down, THEMES.down, THEMES.downB, THEMES.morning],
  bells: [],
  blocks: [
    // Shelves you can stand on, with something to jump before the way down. The last way down is a door.
    { x: 340, y: 1340, w: 620, h: 60 },
    { x: L, y: 1760, w: 620, h: 60 },
    { x: L, y: 2192, w: 306, h: 36, door: { when: "down0", dx: -310, dy: 0 } },
    { x: 340, y: 2180, w: 620, h: 60 },
    // Anywhere will do for the first hole. Under the second floor it matters where.
    { x: L, y: 3450, w: 290, h: 50, thorns: "u" },
    { x: 670, y: 3450, w: 290, h: 50, thorns: "u" },
    { x: 600, y: 3760, w: 360, h: 60 },
    // The chute.
    { x: L, y: 4220, w: 230, h: 720, thorns: "u" },
    { x: R - 230, y: 4220, w: 230, h: 720, thorns: "u" },
  ],
  drums: [
    { x: L, y: 1352, w: 300, h: 34, hits: 2 },
    { x: 660, y: 1772, w: 300, h: 34, hits: 3 },
    // Paper. You will need some help with it.
    { x: L, y: 2880, w: 920, h: 22, hits: 1, paper: true },
    { x: L, y: 3290, w: 920, h: 22, hits: 1, paper: true },
    { x: L, y: 3760, w: 560, h: 22, hits: 1, paper: true },
    { x: 270, y: 4380, w: 460, h: 34, hits: 2 },
    { x: 270, y: 4640, w: 460, h: 34, hits: 3 },
    { x: 270, y: 4900, w: 460, h: 34, hits: 2 },
  ],
  strips: [
    { x: 450, y: 1340 - THORN, w: 110, h: THORN, way: "u" },
    { x: 440, y: 1760 - THORN, w: 110, h: THORN, way: "u" },
  ],
  wheels: [
    { x: 590, y: 2150, r: 32, ax: 96, w: 1.3, ph: 0 },
    { x: 610, y: 4610, r: 32, ax: 84, w: 1.4, ph: 0 },
    { x: 390, y: 4870, r: 32, ax: 84, w: 1.4, ph: 2 },
  ],
  hazards: [
    { kind: "punch", x: 500, y: 2640, reach: 380, paper: 2880 },
    { kind: "punch", x: 500, y: 3050, reach: 380, paper: 3290 },
    { kind: "punch", x: 320, y: 3520, reach: 200, paper: 3760 },
  ],
  locks: [
    { ward: ward("lanterns", 5, "lilac"), opens: "down0", at: { x: 190, y: 2210 } },
    { ward: ward("windows", 3, "ice"), opens: "down1", at: { x: 230, y: 3950 } },
    { ward: ward("rose", 7, "rose"), opens: "down2", at: { x: 500, y: 5060 } },
    { ward: ward("blooms", 8, "sky"), opens: "down3" },
  ],
  shed: [
    { x: 260, y: 1600 },
    { x: 740, y: 2020 },
    // All the rest of him: eight, which is a phrase. There is a way straight down between them.
    { x: 610, y: 5370 },
    { x: 390, y: 5470 },
    { x: 610, y: 5570 },
    { x: 390, y: 5670 },
    { x: 610, y: 5770 },
    { x: 390, y: 5870 },
    { x: 610, y: 5970 },
    { x: 390, y: 6070 },
  ],
  rests: [
    { x: 190, y: 2480, w: 270 },
    { x: 240, y: 3950, w: 380, needs: "down1" },
    { x: 500, y: 5060, w: 240 },
  ],
  perches: [],
};

const HOME_LONG = 4000;
const HOME: Path = {
  long: HOME_LONG,
  dx: -1,
  dy: 0,
  mood: "home",
  from: { x: 500, y: FLOOR - 20 },
  themes: [THEMES.light],
  bells: Array.from({ length: 13 }, (_, i) => ({ x: 560 - i * 250, y: 770 - (i % 4) * 28 })),
  blocks: [{ x: R - HOME_LONG, y: FLOOR, w: HOME_LONG - R + L, h: 200 }],
  wheels: [],
  rests: [],
  locks: [{ ward: ward("square", 4, "sky") }],
  perches: [],
};

export const PATHS: readonly Path[] = [UP, RIGHT, DOWN, HOME];

/** The thorns on a block's faces, as strips. */
export const strips = (p: Path): Strip[] => [
  ...(p.strips ?? []),
  ...p.blocks.flatMap((b) =>
    [...(b.thorns ?? "")].map((c): Strip => {
      const way = c as Way;
      if (way === "u") return { x: b.x, y: b.y - THORN, w: b.w, h: THORN, way };
      if (way === "d") return { x: b.x, y: b.y + b.h, w: b.w, h: THORN, way };
      if (way === "l") return { x: b.x - THORN, y: b.y, w: THORN, h: Math.min(b.h, SIZE * 2), way };
      return { x: b.x + b.w, y: b.y, w: THORN, h: b.h, way };
    }),
  ),
];

const along = (p: Path, q: { x: number; y: number }) => q.x * p.dx + q.y * p.dy;
/** Which stretch this is on. */
const legOf = (p: Path, q: { x: number; y: number }) => p.rests.filter((r) => along(p, r) < along(p, q)).length;

/**
 * Which pieces each thing lights. Everything that has to be struck to open a stretch has its own, and
 * something that has to be struck more than once, or in more than one place, has that many.
 */
export function tally(p: Path): { bells: number[][]; drums: number[][]; shed: number[][] } {
  const next: number[] = p.locks.map(() => 0);
  const take = (q: { x: number; y: number }, n: number): number[] => {
    const leg = Math.min(p.locks.length - 1, legOf(p, q));
    // On the way home it is only a square, over and over.
    if (p.dx < 0) return [next[leg]++ % p.locks[leg].ward.n];
    return Array.from({ length: n }, () => next[leg]++);
  };
  const bells = p.bells.map((b) => take(b, b.rail?.length ?? b.hits ?? 1));
  const drums = (p.drums ?? []).map((d) => take(d, d.hits));
  // Where there are floors to break, those are what count. After that there is only him.
  const shed = (p.shed ?? []).map((q) => (p.drums?.some((d) => legOf(p, d) === legOf(p, q)) ? [] : take(q, 1)));
  return { bells, drums, shed };
}

/** What there is to stand on or bounce off on one stretch of a road, in the order you come to it. */
export function way(p: Path, leg: number): { x: number; y: number }[] {
  const from = leg ? p.rests[leg - 1] : p.from;
  const to = p.rests[leg];
  const stones = p.bells.flatMap((b) => (b.rail ? b.rail.map(([x, y]) => ({ x, y })) : [b]));
  const strung = (p.hazards ?? []).flatMap((h) => (h.kind === "string" && !h.quick ? [{ x: (h.x + h.x1) / 2, y: (h.y + h.y1) / 2 }] : []));
  const between = [...stones, ...strung, ...p.wheels].filter((q) => along(p, q) > along(p, from) + 20 && (!to || along(p, q) < along(p, to) + 10));
  return [from, ...between.sort((a, b) => along(p, a) - along(p, b)), ...(to ? [to] : [])];
}

/** Where a wheel is, \`t\` seconds in. */
export function wheelAt(w: WheelDef, t: number): [number, number] {
  const a = w.ph + w.w * t;
  if (w.orbit) return [w.x + Math.cos(a) * w.orbit, w.y + Math.sin(a) * w.orbit];
  return [w.x + Math.sin(a) * (w.ax ?? 0), w.y + Math.sin(a) * (w.ay ?? 0)];
}
`,"src/game/player.ts":`import type { Slab } from "./arena";
import type { Game } from "./game";
import type { Bowstring } from "./strings";
import { FLOAT, BOUNCE, PLAYER as P, SPIKE_Y } from "./tuning";
import { audio } from "./audio";

export type Dir = "side" | "up" | "down";
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Edge order: top, right, bottom, left. Four edges, four hits. */
export type Edges = [boolean, boolean, boolean, boolean];

export class Player {
  x = 500;
  y = 500;
  px = 500;
  py = 500;
  vx = 0;
  vy = 0;
  face = 1;
  edges: Edges = [true, true, true, true];
  /** Seconds since each edge was mended, for the glint. */
  mend = [9, 9, 9, 9];

  ground: Slab | null = null;
  airT = 0;
  private coyote = 0;
  private wallT = 0;
  private wallN = 0;
  onWall = 0;
  private hasDouble = true;
  private hasDash = true;
  dashT = 0;
  private dashCd = 0;
  private dashX = 1;
  private dashY = 0;
  private dropT = 0;
  invuln = 0;
  /** The same, but nobody has hurt you: you have been blown somewhere, and it would be unkind. */
  private grace = 0;
  /** Seconds left of going where you were blown, and not where you would like to. */
  blown = 0;
  private stun = 0;
  private recoil = 0;
  private floats = 0;

  /** The string you are standing on. It moves you about until it lets go. */
  string: Bowstring | null = null;
  /** Thrown by one, and going where it was aimed until you do something about it. */
  flung = false;

  swing: { dir: Dir; face: number; t: number; hit: boolean; flip: boolean } | null = null;
  private swingCd = 0;
  private flip = false;

  // Presentation only. Nothing below changes where the body is or what it can do.
  sx = 1;
  sy = 1;
  private svx = 0;
  private svy = 0;
  lean = 0;
  /** A second jump is a somersault. */
  roll = 0;
  /** You are a sheet of card. How far the ends of it trail behind the middle, along and down. */
  curlX = 0;
  curlY = 0;
  private curlVx = 0;
  private curlVy = 0;
  /** How much of its edge can be seen, and on which side. */
  tipX = 0;
  tipY = 0;
  /** One corner that won't stay flat: 0 down, 1 right up. */
  ear = 0;
  private earV = 0;
  private rollV = 0;
  private stride = 0;
  bob = 0;
  /** The eyes lead every movement; the body catches up. */
  lookX = 0.6;
  lookY = 0;
  /** 0 shut, 1 open, more when frightened. */
  open = 1;
  private blink = 2;
  private shut = 0;
  private idle = 0;
  /** Seconds left of looking at something in particular, and which way that is. */
  private eyeing = 0;
  private eyeX = 0;
  private eyeY = 0;
  /** Seconds left of being astonished. */
  private wide = 0;
  /** And of having them screwed up. */
  wince = 0;
  dead = false;
  /** Sitting in a box. The first thing you press gets you out of it. */
  tucked = false;
  /** Walking over there, because it is that part of the story. */
  led: number | null = null;

  constructor(private readonly g: Game) {}

  place(x: number, y: number): void {
    this.x = this.px = x;
    this.y = this.py = y;
    this.vx = this.vy = 0;
    this.ground = this.string = null;
    this.flung = false;
    this.dashT = this.dashCd = this.stun = this.recoil = this.floats = this.blown = this.grace = 0;
    this.swing = null;
    this.swingCd = 0;
    this.sx = this.sy = 1;
    this.svx = this.svy = 0;
    this.lean = this.roll = this.bob = 0;
    this.shut = this.idle = this.wide = this.wince = 0;
    this.curlX = this.curlY = this.ear = this.earV = this.curlVx = this.curlVy = 0;
    this.dead = this.tucked = false;
    this.led = null;
    this.refresh();
  }

  get dashing(): boolean {
    return this.dashT > 0;
  }

  get edgeCount(): number {
    return this.edges.filter(Boolean).length;
  }

  get airborne(): boolean {
    return !this.ground;
  }

  /** Give back the jump and the dash. Every strike does this. */
  refresh(): void {
    this.hasDouble = true;
    this.hasDash = true;
  }

  /** Down on a string. */
  nock(s: Bowstring): void {
    this.string = s;
    this.vx = this.vy = this.dashT = this.floats = this.roll = 0;
    this.coyote = this.wallT = 0;
    this.flung = false;
    this.refresh();
  }

  /** And off it again. */
  fling(vx: number, vy: number): void {
    this.string = null;
    this.vx = vx;
    this.vy = vy;
    this.floats = this.dashT = this.blown = 0;
    this.bounced = this.hang = this.flung = true;
    this.refresh();
    this.squash(0.62, 1.5);
    this.lean = Math.atan2(vx, -vy);
    if (Math.abs(vx) < 200) return;
    // Turning over and pulled out long at once would be a shape it isn't.
    this.squash(0.8, 1.26);
    this.face = Math.sign(vx);
    this.rollV = this.face;
    this.roll = -Math.PI * 2 * this.face;
  }

  squash(sx: number, sy: number): void {
    this.sx = sx;
    this.sy = sy;
    this.svx = this.svy = 0;
  }

  update(dt: number): void {
    const { input } = this.g;
    this.px = this.x;
    this.py = this.y;
    for (let i = 0; i < 4; i++) this.mend[i] += dt;
    if (this.dead) return;
    if (this.tucked) {
      const { jump, slash, dash, left, right } = input.held;
      if (!(jump || slash || dash || left || right)) return;
      this.g.climbOut();
    }
    this.animate(dt);

    this.invuln = Math.max(0, this.invuln - dt);
    this.grace = Math.max(0, this.grace - dt);
    this.blown = this.ground ? 0 : Math.max(0, this.blown - dt);
    this.swingCd = Math.max(0, this.swingCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.recoil = Math.max(0, this.recoil - dt);
    this.dropT = Math.max(0, this.dropT - dt);
    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t > 0.2) this.swing = null;
    }

    if (this.ground) {
      this.coyote = P.coyote;
      this.refresh();
      this.floats = 0;
      this.airT = 0;
      // No grace. The floor is the floor.
      this.g.dropChain();
    } else {
      this.coyote -= dt;
      this.airT += dt;
    }
    if (this.onWall) {
      this.wallT = P.wallCoyote;
      this.wallN = -this.onWall;
      this.refresh();
    } else {
      this.wallT -= dt;
    }

    if (this.string) {
      this.string.hold(dt);
      return;
    }

    if (this.stun > 0) {
      this.stun -= dt;
      this.vy += P.gravity * dt;
      this.vx *= 1 - 3 * dt;
      this.move(dt);
      return;
    }

    if (this.dashT > 0) {
      this.dashT -= dt;
      if (this.dashT < 0.08 && this.dashT + dt >= 0.08) this.g.air.push(this.x, this.y, this.vx * 0.7, this.vy * 0.7, 170);
      if (this.dashT <= 0) {
        this.vx = this.dashX * P.speed * 1.15;
        this.vy = this.dashY * (this.dashY < 0 ? 470 : 600);
      }
      this.trySwing();
      this.move(dt);
      return;
    }

    const off = this.led === null ? 0 : this.led - this.x;
    const ax = this.led === null ? input.x : Math.abs(off) < 14 ? 0 : Math.sign(off);
    if (ax !== 0) this.face = ax;
    const rate = (ax !== 0 ? P.accel : P.decel) * (this.blown > 0 ? 0.04 : this.recoil > 0 ? 0.15 : 1);
    if (!this.flung) this.vx += (ax * P.speed - this.vx) * Math.min(1, rate * dt);
    else if (ax * this.vx < P.speed) this.vx += ax * P.steer * dt;

    const sliding = !this.ground && this.vy > 0 && this.wallT > 0 && ax !== 0 && ax === -this.wallN;
    let g: number = P.gravity;
    // Holding jump, or on the way up from a bounce, you hang at the top. Holding down never drops you faster:
    // down is how you aim.
    if (!this.ground && Math.abs(this.vy) < P.apexSpeed && (input.held.jump || this.hang)) g *= P.apexGravity;
    this.vy = Math.min(this.g.falling, this.vy + g * dt);
    if (sliding) this.vy = Math.min(this.vy, P.wallSlide);

    if (input.take("dash")) this.tryDash(ax);
    if (this.dashT <= 0) this.tryJump();
    this.trySwing();
    this.move(dt);
    this.spikes();
  }

  private tryDash(ax: number): void {
    if (!this.hasDash || this.dashCd > 0) return;
    const { input, fx } = this.g;
    let dx = ax;
    let dy = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0);
    if (dx === 0 && dy === 0) dx = this.face;
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    this.hasDash = this.flung = false;
    this.blown = 0;
    this.dashT = P.dashTime;
    this.dashCd = P.dashCooldown + P.dashTime;
    this.dashX = dx;
    this.dashY = dy;
    this.vx = dx * P.dashSpeed;
    this.vy = dy * P.dashSpeed;
    if (dy > 0) this.dropT = P.dashTime;
    if (Math.abs(dx) > Math.abs(dy)) this.squash(1.4, 0.68);
    else this.squash(0.7, 1.36);
    fx.streaks.push({ x0: this.x, y0: this.y, x1: this.x, y1: this.y, life: 1, color: this.g.theme.player });
    this.roll = 0;
    this.g.freeze(0.035);
    this.g.air.push(this.x - dx * 40, this.y - dy * 40, dx * 900, dy * 900, 200);
    audio.dash();
  }

  private tryJump(): void {
    const { input } = this.g;
    if (this.vy >= 0) this.bounced = false;
    if (input.released.jump && this.vy < 0 && !this.bounced) this.vy *= P.jumpCut;
    if (input.held.down && this.ground && !this.ground.solid && input.take("jump")) {
      this.dropT = 0.2;
      this.vy = 260;
      this.ground = null;
      this.coyote = 0;
      return;
    }
    const can = this.coyote > 0 || this.wallT > 0 || this.hasDouble;
    if (!can || !input.take("jump")) return;
    const wasGround = this.coyote > 0;
    const wall = !wasGround && this.wallT > 0;
    const double = !wasGround && !wall;
    this.vy = double ? -P.double : -P.jump;
    this.blown = 0;
    this.hang = false;
    // A second jump goes on the way you were being thrown.
    if (!double) this.flung = false;
    if (wall) {
      this.vx = this.wallN * P.wallKick;
      this.recoil = 0.13;
      this.wallT = 0;
    }
    if (double) {
      this.hasDouble = false;
      this.rollV = this.face;
      this.roll = -Math.PI * 2 * this.face;
      this.g.fx.ring(this.x, this.y + 20, 8, 34, this.g.theme.text, 3, 0.22);
    } else {
      this.g.dust(this.x - (wall ? this.wallN * 20 : 0), this.y + (wall ? 0 : 20), 5);
    }
    this.coyote = 0;
    this.ground = null;
    this.bounced = false;
    this.squash(0.8, 1.22);
    audio.jump(double);
  }

  /** While rising from a bounce, letting go of jump must not cut it short. */
  private bounced = false;
  /** Rising or falling from a bounce, which floats at the top whether or not jump is held. */
  private hang = false;

  // --- striking ---------------------------------------------------------------------------------------

  private trySwing(): void {
    const { input } = this.g;
    if (this.swingCd <= 0 && input.take("slash")) {
      let dir: Dir = "side";
      if (input.held.down && !this.ground) dir = "down";
      else if (input.held.up) dir = "up";
      else {
        // Nobody should lose a melody to a missed direction: a swing with no direction held finds what is in
        // reach, and in the air anything you are over is something to bounce on.
        const side = this.g.anythingIn(this.reach("side", this.face));
        if (!this.ground && this.g.anythingIn(this.beneath(), true)) dir = "down";
        else if (side) dir = "side";
        else if (!this.ground && this.g.anythingIn(this.reach("down", this.face))) dir = "down";
        else if (this.g.anythingIn(this.reach("up", this.face))) dir = "up";
      }
      this.flip = !this.flip;
      this.swing = { dir, face: this.face, t: 0, hit: false, flip: this.flip };
      this.swingCd = P.swingCooldown;
      if (dir === "side") this.squash(1.2, 0.86);
      else this.squash(0.86, 1.2);
      audio.swing();
    }
    if (this.swing && !this.swing.hit && this.swing.t <= P.swingTime) this.swing.hit = this.g.strike(this.reach(this.swing.dir, this.swing.face), this.swing.dir);
  }

  reach(dir: Dir, face: number): Box {
    const { x, y } = this;
    if (dir === "up") return { x0: x - 50, x1: x + 50, y0: y - 108, y1: y - 6 };
    // Wider than it looks. You needn't be over the middle of a thing to bounce off it.
    if (dir === "down") return { x0: x - 54, x1: x + 54, y0: y + 6, y1: y + 94 };
    return face > 0 ? { x0: x + 2, x1: x + 112, y0: y - 46, y1: y + 46 } : { x0: x - 112, x1: x - 2, y0: y - 46, y1: y + 46 };
  }

  /** Close under your feet, and more below you than beside you. */
  private beneath(): Box {
    return { x0: this.x - 30, x1: this.x + 30, y0: this.y + 34, y1: this.y + 94 };
  }

  /** The blade met something. Bodies react before eyes do, so this is where the game is felt. */
  /** \`give\` is how much spring there is in it: 1, unless it is a bell that has had no time to settle. */
  recoilFrom(dir: Dir, heavy: boolean, give = 1): void {
    this.refresh();
    this.dashT = 0;
    this.flung = false;
    if (dir === "down") {
      this.vy = -BOUNCE * give;
      this.bounced = this.hang = true;
      this.floats = 0;
      this.squash(1 - 0.22 * give, 1 + 0.26 * give);
      this.g.air.push(this.x, this.y + 50, 0, 520 * give, 150);
      this.earV -= 4;
    } else if (!this.ground) {
      const lift = FLOAT[Math.min(this.floats, FLOAT.length - 1)];
      this.vy = Math.min(this.vy, -lift);
      this.bounced = this.hang = true;
      this.floats++;
    }
    if (dir === "side") {
      this.vx = -this.face * (heavy ? 230 : 150);
      this.recoil = 0.1;
    }
  }

  // --- being struck -------------------------------------------------------------------------------------

  /** Returns true if it landed. The edge that breaks is the one that faced the blow. */
  hurt(fromX: number, fromY: number): boolean {
    if (this.dead || this.invuln > 0 || this.grace > 0 || this.dashT > 0) return false;
    const { fx } = this.g;
    const dx = fromX - this.x;
    const dy = fromY - this.y;
    const order = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? [1, 0, 2, 3] : [3, 0, 2, 1]) : dy > 0 ? [2, 1, 3, 0] : [0, 1, 3, 2];
    this.g.dropChain();
    this.g.stumble();
    if (!this.g.unbreakable && !this.g.road) {
      const i = order.find((e) => this.edges[e]);
      if (i !== undefined) this.edges[i] = false;
    }
    const away = dx === 0 ? -this.face : -Math.sign(dx);
    this.vx = away * 420;
    this.vy = -470;
    this.ground = this.string = null;
    this.flung = false;
    this.stun = 0.18;
    this.invuln = P.invulnerable;
    this.swing = null;
    this.squash(1.4, 0.62);
    this.wince = 0.34;
    this.shut = 0.45;
    this.roll = 0;
    fx.burst(this.x, this.y, 12, this.g.theme.playerEdge, 460);
    fx.shake(12);
    this.g.freeze(0.11);
    audio.hurt();
    this.g.playerHurt();
    return true;
  }

  /** Look over there. */
  glance(x: number, y: number): void {
    const d = Math.hypot(x, y) || 1;
    this.eyeing = 0.7;
    [this.eyeX, this.eyeY] = [x / d, y / d];
  }

  /** Off your feet, and down over there. It doesn't hurt. */
  blow(x: number, y: number, up: number): void {
    this.refresh();
    this.dashT = this.stun = this.recoil = 0;
    this.swing = null;
    this.ground = this.string = null;
    this.bounced = true;
    this.hang = this.flung = false;
    this.vy = -up;
    // How long until that is underfoot, going by the way things fall here.
    const drop = Math.max(0, y - P.half - this.y + up ** 2 / (2 * P.gravity));
    const t = up / P.gravity + Math.sqrt((2 * drop) / P.gravity) * 1.06;
    this.vx = Math.max(-900, Math.min(900, ((x - this.x) / t) * 1.7));
    this.blown = t;
    this.grace = t + 0.5;
    this.wide = 0.5;
    this.squash(1.35, 0.7);
    this.rollV = Math.sign(this.vx) || 1;
    this.roll = -Math.PI * 4 * this.rollV;
  }

  /** A broken shield mends one edge. */
  heal(): boolean {
    const i = this.edges.indexOf(false);
    if (i < 0) return false;
    this.edges[i] = true;
    this.mend[i] = 0;
    this.squash(1.3, 1.3);
    return true;
  }

  /** The thorns along the bottom of everything. */
  private spikes(): void {
    if (this.y + 20 < this.g.bounds.bed) return;
    const over = this.g.road ? null : this.g.arena.groundAt(this.x);
    if (over !== null && over < SPIKE_Y) return;
    if (this.g.safeSpikes) {
      this.vy = -1090;
      return;
    }
    this.hurt(this.x, this.y + 60);
    // Spikes always throw you back up, toward the middle, with everything you need to recover.
    this.vy = -1165;
    this.vx = (500 - this.x) * 0.5;
    this.bounced = true;
    this.refresh();
  }

  // --- the body -------------------------------------------------------------------------------------------

  private animate(dt: number): void {
    const { g } = this;
    const pace = Math.min(1, Math.abs(this.vx) / P.speed);
    const ax = this.stun > 0 ? 0 : g.input.x;
    this.idle = pace > 0.1 || !this.ground || this.swing ? 0 : this.idle + dt;

    // At rest it breathes; falling or rising it draws out thin; on a wall it flattens.
    let tx = 1;
    let ty = 1;
    if (this.onWall && !this.ground) [tx, ty] = [0.86, 1.13];
    else if (!this.ground) {
      const k = Math.min(1, Math.abs(this.vy) / 850) ** 2;
      [tx, ty] = [1 - 0.13 * k, 1 + 0.15 * k];
    } else if (this.idle > 0) {
      const breath = Math.sin(this.idle * 2.7) * 0.022;
      [tx, ty] = [1 - breath, 1 + breath];
    }
    const k = 360;
    const c = 16;
    this.svx += ((tx - this.sx) * k - this.svx * c) * dt;
    this.svy += ((ty - this.sy) * k - this.svy * c) * dt;
    this.sx = Math.max(0.5, this.sx + this.svx * dt);
    this.sy = Math.max(0.5, this.sy + this.svy * dt);

    // A square runs in little hops, corner to corner.
    let bob = 0;
    let tip = 0;
    if (this.ground && pace > 0.12) {
      const was = Math.floor(this.stride);
      this.stride += (Math.abs(this.vx) * dt) / 62;
      const foot = Math.floor(this.stride);
      bob = Math.abs(Math.sin(this.stride * Math.PI)) * 5.5 * pace;
      tip = Math.sin(this.stride * Math.PI) * 0.06 * pace;
      if (foot !== was) {
        this.svy -= 1.9 * pace;
        this.svx += 1.5 * pace;
        g.dust(this.x - this.face * 14, this.y + 20, 1);
      }
    }
    this.bob += (bob - this.bob) * Math.min(1, 30 * dt);

    // Lean into a run, back out of a turn.
    let want = 0;
    if (this.ground) want = ax * this.vx < -40 ? -Math.sign(this.vx) * 0.24 : this.vx * 0.00034 + tip;
    else if (!this.onWall) want = Math.max(-0.2, Math.min(0.2, this.vx * 0.0005));
    this.lean += (want - this.lean) * Math.min(1, 16 * dt);
    if (this.ground && ax * this.vx < -80 && Math.random() < 0.4) g.dust(this.x + Math.sign(this.vx) * 16, this.y + 20, 1);
    if (this.onWall && this.vy > 40 && Math.random() < 0.2) g.fx.burst(this.x + this.onWall * 20, this.y - 14, 1, g.theme.slab, 90, -Math.PI / 2, 0.6, 300);

    if (this.roll) {
      this.roll += this.rollV * 17 * dt;
      if (this.ground || this.roll * this.rollV >= 0) this.roll = 0;
    }

    this.card(dt);

    // Where it is looking: at what it is doing, or, given a moment, at him.
    let lx = this.face * 0.75;
    let ly = Math.max(-1, Math.min(1, this.vy / 420)) * 0.9;
    if (this.onWall) lx = -this.onWall;
    if (this.swing) [lx, ly] = this.swing.dir === "side" ? [this.face, 0] : [this.face * 0.4, this.swing.dir === "up" ? -1 : 1];
    this.eyeing = Math.max(0, this.eyeing - dt);
    if (this.eyeing > 0) [lx, ly] = [this.eyeX, this.eyeY];
    const at = this.eyeing > 0 ? null : g.gaze ?? (this.idle > 0.5 ? g.focus : null);
    if (at) {
      const d = Math.hypot(at.x - this.x, at.y - this.y) || 1;
      lx = (at.x - this.x) / d;
      ly = (at.y - this.y) / d;
    }
    this.lookX += (lx - this.lookX) * Math.min(1, 20 * dt);
    this.lookY += (ly - this.lookY) * Math.min(1, 20 * dt);

    this.blink -= dt;
    if (this.blink < -0.1) this.blink = 1.2 + Math.random() * 3.4;
    this.shut = Math.max(0, this.shut - dt);
    let open = 1;
    if (this.edgeCount === 1 || (this.vy > 620 && !this.ground)) open = 1.25;
    if (this.swing && this.swing.t < 0.14) open = 0.55;
    if (this.shut > 0 || this.blink < 0) open = 0.12;
    this.wide = Math.max(0, this.wide - dt);
    this.wince = Math.max(0, this.wince - dt);
    if (this.wide > 0) open = 1.45;
    this.open += (open - this.open) * Math.min(1, 34 * dt);
  }

  /** What a sheet of card does about being moved: bends, shows its edge, and lifts at one corner. */
  private card(dt: number): void {
    const [cx, cy] = [-this.vx * 0.0062, -this.vy * 0.0048].map((v) => Math.max(-6.5, Math.min(6.5, v)));
    this.curlVx += ((cx - this.curlX) * 420 - this.curlVx * 17) * dt;
    this.curlVy += ((cy - this.curlY) * 420 - this.curlVy * 17) * dt;
    this.curlX += this.curlVx * dt;
    this.curlY += this.curlVy * dt;
    // It turns its face the way it is going, so the edge you see is the one behind.
    const k = 1 - Math.exp(-14 * dt);
    this.tipX += (Math.max(-6, Math.min(6, -this.vx * 0.012 - this.lookX * 1.4)) - this.tipX) * k;
    this.tipY += (Math.max(-2, Math.min(5, 3 - this.vy * 0.006)) - this.tipY) * k;
    const up = this.dashT > 0 ? 1 : this.ground ? 0.1 + 0.05 * Math.sin(this.idle * 1.3) : Math.min(0.85, 0.12 + Math.max(0, this.vy) / 900 + Math.abs(this.vx) / 2600);
    this.earV += ((up - this.ear) * 300 - this.earV * 13) * dt;
    this.ear = Math.max(0, Math.min(1.1, this.ear + this.earV * dt));
  }

  private move(dt: number): void {
    const { slabs } = this.g.arena;
    const h = P.half;

    // Ride the slab underfoot, wherever it is going.
    if (this.ground) {
      this.ground.loaded = true;
      this.x += this.ground.dx;
      this.y = this.ground.y + this.ground.dip - h;
    }

    const { l, r, t } = this.g.bounds;
    this.x += this.vx * dt;
    this.onWall = 0;
    for (const s of slabs) {
      if (!s.solid || this.y + h <= s.y + 6 || this.y - h >= s.y + s.h - 2) continue;
      if (this.x + h >= s.x && this.x - h <= s.x + s.w) {
        const side = this.x < s.x + s.w / 2 ? 1 : -1;
        this.x = side > 0 ? s.x - h : s.x + s.w + h;
        this.vx = side > 0 ? Math.min(0, this.vx) : Math.max(0, this.vx);
        if (!this.ground) this.onWall = side;
      }
    }
    if (this.x - h <= l) {
      this.x = l + h;
      this.vx = Math.max(0, this.vx);
      if (!this.ground) this.onWall = -1;
    } else if (this.x + h >= r) {
      this.x = r - h;
      this.vx = Math.min(0, this.vx);
      if (!this.ground) this.onWall = 1;
    }

    const wasFeet = this.y + h;
    const wasHead = this.y - h;
    const fall = this.vy;
    this.y += this.vy * dt;
    let roof = t;
    if (this.vy < 0) {
      for (const s of slabs) {
        const under = s.y + s.h;
        if (s.solid && this.x + h - 2 > s.x && this.x - h + 2 < s.x + s.w && wasHead >= under - 4 && this.y - h < under) roof = Math.max(roof, under);
      }
    }
    if (this.y - h < roof && roof > t) {
      // Clipped the corner of something overhead: slip round it rather than stop dead.
      for (let i = 2; i <= P.corner; i += 2) {
        const side = [-i, i].find((d) => this.vx * d >= 0 && this.clear(this.x + d));
        if (side === undefined) continue;
        this.x += side;
        roof = t;
        break;
      }
    }
    if (this.y - h < roof) {
      this.y = roof + h;
      this.vy = Math.max(0, this.vy);
      if (this.dashT > 0 && this.dashY < 0) this.dashT = 0;
    }
    let ground: Slab | null = null;
    if (this.vy >= 0) {
      for (const s of slabs) {
        if (!s.solid && (this.dropT > 0 || s.w < 20)) continue;
        if (this.x + h - 4 <= s.x || this.x - h + 4 >= s.x + s.w) continue;
        const top = s.y + s.dip;
        if (this.y + h >= top - 0.5 && wasFeet <= top + (s.solid ? 26 : 10)) {
          if (!ground || top < ground.y) ground = s;
        }
      }
    }
    if (this.onWall) this.flung = false;
    if (ground) {
      this.hang = this.flung = false;
      this.y = ground.y + ground.dip - h;
      if (!this.ground) this.landed(ground, fall);
      this.vy = 0;
      this.bounced = false;
    }
    this.ground = ground;
  }

  /** Nothing solid where the square would be, \`x\` along. */
  private clear(x: number): boolean {
    const h = P.half - 2;
    return !this.g.arena.slabs.some((s) => s.solid && x + h > s.x && x - h < s.x + s.w && this.y + h > s.y && this.y - h < s.y + s.h);
  }

  private landed(s: Slab, speed: number): void {
    if (this.airT < 0.06) return;
    const hard = Math.min(1, speed / 700);
    this.squash(1 + 0.42 * hard, 1 - 0.38 * hard);
    if (speed > 800) this.wince = 0.13;
    this.earV -= 14 * hard;
    this.curlVy += 170 * hard;
    if (hard > 0.4) for (const d of [-1, 1]) this.g.air.push(this.x + d * 50, this.y, d * 420 * hard, -120 * hard, 130);
    if (!s.solid) s.dipV += 40 + 160 * hard;
    if (hard > 0.25) this.g.dust(this.x, this.y + 20, 3 + Math.round(hard * 5));
    audio.land(hard);
  }
}
`,"src/game/qa.ts":`import type { Game } from "./game";
import { ACTIONS, type Action } from "./save";

/**
 * With \`?qa=1\` (or in development) the game is reachable as \`window.__BOX__\`: stop the clock, press
 * buttons, step the simulation a tick at a time and look. Nothing here runs otherwise.
 */
export function exposeForTests(game: Game): void {
  if (!import.meta.env.DEV && !new URLSearchParams(location.search).has("qa")) return;
  const box = {
    game,
    /** Run \`ticks\` steps with exactly these buttons held, honouring hit-stop, then draw. */
    step(ticks: number, held: readonly Action[] = [], paint = true): void {
      game.manual = true;
      for (const a of ACTIONS) game.input.script(a, held.includes(a));
      for (let i = 0; i < ticks; i++) game.advance(1 / 60);
      if (paint) game.redraw();
    },
    live(): void {
      for (const a of ACTIONS) game.input.script(a, false);
      game.manual = false;
    },
  };
  (window as unknown as { __BOX__: typeof box }).__BOX__ = box;
}
`,"src/game/render/bells.ts":`import type { Bell, Hat } from "../arena";
import type { Game } from "../game";
import { BONE, INK, css, mix, type RGB, type Theme } from "../palette";
import { save } from "../save";
import { T } from "../tuning";
import { LEFT, PETALS } from "../ward";
import { halo, ink, over } from "./ink";
import { sleeper } from "./king";
import { TAU, disc, easeOut, lerp, type Ctx } from "./pen";
import { plate, seen, type View } from "./plate";
import { rigs } from "./rig";
import { isDay } from "./scenery";
import { traceLetter } from "./wordmark";

/** Bells, and the letters, which are bells. */

function letter(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g;
  ctx.save();
  ctx.translate(b.x, b.y - b.lift + b.h / 2);
  ctx.rotate(b.a);
  // Falling letters stretch; landed ones squash from the foot up.
  const fall = b.lift > 0 ? Math.min(0.22, -b.liftV / 9000) : 0;
  ctx.scale(1 + b.sq * 0.8 - fall * 0.6, 1 - b.sq + fall);
  ctx.translate(0, -b.h / 2);
  const shape = (dx: number, dy: number) => {
    ctx.beginPath();
    traceLetter(ctx, b.letter!, -b.w / 2 + dx, -b.h / 2 + dy, b.w);
  };
  shape(b.w * 0.045, b.w * 0.07);
  ctx.fillStyle = css(mix(th.slab, INK, 0.2), 0.36);
  ctx.fill("evenodd");
  shape(0, 0);
  // Yours for as long as its pipe is.
  const mine = b.marks.length ? g.organ.glow[b.marks[0]] : 0;
  ctx.fillStyle = css(mix(INK, th.lit, b.falling ? 0 : Math.max(b.ring, mine)));
  ctx.fill("evenodd");
  // Pulled off a wooden block that has seen a lot of use.
  ctx.save();
  ctx.clip("evenodd");
  ctx.beginPath();
  ctx.rect(-b.w, -b.h, b.w * 2, b.h * 2);
  over(ctx, "bare", 0.3);
  over(ctx, "gleam", 0.12);
  ctx.restore();
  if (b.letter === "O" && b.w > 100 && !b.falling) {
    const c = b.w * 0.34;
    ctx.beginPath();
    ctx.rect(-c / 2, -c / 2, c, c);
    ink(ctx, mix(th.field, th.slab, 0.14), 0.12);
    ctx.fillStyle = css(INK, 0.16);
    ctx.fillRect(-c / 2, -c / 2, c, c * 0.09);
    ctx.fillRect(-c / 2, -c / 2, c * 0.07, c);
    sleeper(ctx, c, g.eye * (Math.sin(g.time * 0.9) > 0.985 ? 0.1 : 1), g.player.x - b.x, g.player.y - b.y, save.wins > 0);
  }
  ctx.restore();
}

/** Somewhere it goes next, and after that. */
function rail(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g;
  const { hue } = g.ward;
  const stops = b.rail!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, color, a] of [[9, th.wall, 0.45], [2.5, hue, 0.5]] as const) {
    ctx.strokeStyle = css(color, a * b.born);
    ctx.lineWidth = w;
    ctx.beginPath();
    stops.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
  }
  stops.forEach(([x, y], i) => {
    if (i <= b.at) return;
    disc(ctx, x, y, i === b.at + 1 ? 15 + Math.sin(g.time * 6) * 1.5 : 11);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4), 0.85);
    ctx.fill();
    ctx.strokeStyle = css(hue, i === b.at + 1 ? 1 : 0.55);
    ctx.lineWidth = i === b.at + 1 ? 3.5 : 2.5;
    ctx.stroke();
  });
}

/** How far out layer \`i\` of a bell comes. The one in the middle is the bell. */
const REACH = [21, 31, 41] as const;

/**
 * One layer of paper petals, folded shut round what is inside. There is one for each strike it will take
 * after the next, each its own colour and size; they go round slowly, each the other way from the last.
 */
function petals(ctx: Ctx, i: number, turn: number, flash: number, dull: number, th: Theme): void {
  const n = PETALS[i];
  const [r, color] = [REACH[i], mix(mix(LEFT[i], th.field, dull * 0.45), BONE, flash * 0.6)];
  const half = Math.PI / n;
  const trace = () => {
    for (let k = 0; k < n; k++) {
      const a = turn + k * half * 2;
      if (!k) ctx.moveTo(Math.cos(a - half) * r * 0.8, Math.sin(a - half) * r * 0.8);
      ctx.bezierCurveTo(Math.cos(a - half * 0.8) * r * 1.16, Math.sin(a - half * 0.8) * r * 1.16, Math.cos(a + half * 0.8) * r * 1.16, Math.sin(a + half * 0.8) * r * 1.16, Math.cos(a + half) * r * 0.8, Math.sin(a + half) * r * 0.8);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 7);
  ctx.beginPath();
  trace();
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  trace();
  ink(ctx, color, 0.3);
  // Folds, and the dark it is folded round.
  ctx.strokeStyle = css(mix(color, INK, 0.5), 0.75);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = turn + (k * 2 + 1) * half;
    ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
  }
  ctx.stroke();
  disc(ctx, 0, 0, REACH[i - 1] + 2.5);
  ctx.fillStyle = css(mix(color, INK, 0.72));
  ctx.fill();
}

/** A bell, \`k\` times its size, hung by its crown from (0, -26). Round enough to be safe, and then a lip. */
function dome(ctx: Ctx, k: number): void {
  ctx.beginPath();
  ctx.moveTo(-23 * k, 15 * k);
  ctx.quadraticCurveTo(-16 * k, 9 * k, -16.5 * k, -4 * k);
  ctx.bezierCurveTo(-16.5 * k, -17 * k, -9 * k, -25 * k, 0, -25 * k);
  ctx.bezierCurveTo(9 * k, -25 * k, 16.5 * k, -17 * k, 16.5 * k, -4 * k);
  ctx.quadraticCurveTo(16 * k, 9 * k, 23 * k, 15 * k);
  ctx.quadraticCurveTo(0, 23 * k, -23 * k, 15 * k);
  ctx.closePath();
}

/** What the card is, what is cut into it, and how much of its spring it has got back. */
interface Coat {
  color: RGB;
  mark: RGB | null;
  rim: RGB | null;
  full: number;
}

function body(ctx: Ctx, g: Game, b: Bell, k: number, { color, mark, rim, full }: Coat): void {
  const { theme: th } = g;
  const day = isDay(th);
  const low = day ? BONE : INK;
  ctx.save();
  ctx.translate(6, 9);
  dome(ctx, k);
  ctx.fillStyle = \`rgb(0 0 0 / \${day ? 0.14 : 0.3})\`;
  ctx.fill();
  ctx.restore();
  // The clapper: behind the lip, and always a little late.
  ctx.save();
  ctx.translate(0, -12 * k);
  ctx.rotate(b.clap - b.tip);
  ctx.strokeStyle = css(mix(color, low, 0.55));
  ctx.lineWidth = 2.6 * k;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 34 * k);
  ctx.stroke();
  disc(ctx, 0, 37 * k, 6.4 * k);
  ink(ctx, mix(color, low, 0.24), 0.3);
  ctx.restore();
  dome(ctx, k);
  if (full < 1) {
    // Spent. It fills again from the bottom.
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4));
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = css(rim ?? th.text, 0.45);
    ctx.fillRect(-30 * k, (20 - 46 * full) * k, 60 * k, 60 * k);
    ctx.restore();
    ctx.strokeStyle = css(rim ?? th.text, 0.7);
    ctx.lineWidth = 2.6;
    dome(ctx, k);
    ctx.stroke();
  } else {
    ink(ctx, color, 0.24, day ? "bare" : "worn");
    // Lit from the left, and folded once down the side that isn't.
    ctx.beginPath();
    ctx.moveTo(3 * k, -25 * k);
    ctx.bezierCurveTo(12 * k, -24 * k, 16.5 * k, -17 * k, 16.5 * k, -4 * k);
    ctx.quadraticCurveTo(16 * k, 9 * k, 23 * k, 15 * k);
    ctx.quadraticCurveTo(16 * k, 18.5 * k, 9 * k, 19 * k);
    ctx.quadraticCurveTo(11 * k, -14 * k, 3 * k, -25 * k);
    ctx.fillStyle = css(low, 0.17);
    ctx.fill();
  }
  ctx.strokeStyle = css(low, full < 1 ? 0.2 : 0.3);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-17.5 * k, 9 * k);
  ctx.quadraticCurveTo(0, 16 * k, 17.5 * k, 9 * k);
  ctx.stroke();
  // Its mark: cut into it, and full of light once it has been rung.
  if (mark && full >= 1) {
    ctx.save();
    ctx.translate(0, -5 * k);
    plate(ctx, g.ward.shape, 23 * k);
    ink(ctx, mark, 0.1);
    ctx.restore();
  }
  if (rim && full >= 1) {
    ctx.strokeStyle = css(rim);
    ctx.lineWidth = 3;
    dome(ctx, k);
    ctx.stroke();
  }
  // What it hangs by.
  ctx.strokeStyle = css(full < 1 ? (rim ?? th.text) : mix(color, low, 0.3), full < 1 ? 0.7 : 1);
  ctx.lineWidth = 3;
  disc(ctx, 0, -27.5 * k, 4 * k);
  ctx.stroke();
}

/** A hat, folded out of a sheet of paper the way everybody knows how. It sits at (0, 0). */
function hat(ctx: Ctx, h: Hat, hue: RGB): void {
  const cone = (side: number) => {
    ctx.beginPath();
    ctx.moveTo(side * 2, -43);
    ctx.lineTo(side * 29, 0);
    ctx.lineTo(0, 5);
    ctx.lineTo(-side * 2, -43);
    ctx.closePath();
  };
  const brim = () => {
    ctx.beginPath();
    ctx.moveTo(-41, -1);
    ctx.lineTo(-30, -14);
    ctx.lineTo(0, -7);
    ctx.lineTo(30, -14);
    ctx.lineTo(41, -1);
    ctx.lineTo(0, 11);
    ctx.closePath();
  };
  ctx.save();
  ctx.rotate(h.a);
  ctx.scale(1 + h.sq * 0.8, 1 - h.sq);
  ctx.save();
  ctx.translate(6, 9);
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  brim();
  ctx.fill();
  cone(-1);
  ctx.fill();
  cone(1);
  ctx.fill();
  ctx.restore();
  cone(-1);
  ink(ctx, mix(hue, BONE, 0.18), 0.3);
  cone(1);
  ink(ctx, mix(hue, INK, 0.42), 0.4);
  brim();
  ink(ctx, mix(hue, BONE, 0.42), 0.3);
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(30, -14);
  ctx.lineTo(41, -1);
  ctx.lineTo(0, 11);
  ctx.closePath();
  ctx.fillStyle = css(INK, 0.2);
  ctx.fill();
  ctx.strokeStyle = css(INK, 0.4);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-30, -14);
  ctx.lineTo(0, -7);
  ctx.lineTo(30, -14);
  ctx.moveTo(0, -7);
  ctx.lineTo(0, 11);
  ctx.stroke();
  ctx.restore();
}

/** Tied on underneath: blank, until it turns over to say which of them this is. */
function tag(ctx: Ctx, b: Bell, hue: RGB, lit: boolean, sway: number): void {
  ctx.save();
  ctx.translate(0, 18);
  ctx.rotate(sway);
  ctx.strokeStyle = css(BONE, 0.7);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.stroke();
  const turned = Math.cos(b.tag * Math.PI);
  ctx.translate(0, 22);
  ctx.scale(Math.max(0.08, Math.abs(turned)) * (1 + 0.24 * b.tag), 1 + 0.24 * b.tag);
  const wide = 38;
  const card = () => {
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(5, -4);
    ctx.lineTo(wide / 2, 5);
    ctx.lineTo(wide / 2, 27);
    ctx.lineTo(-wide / 2, 27);
    ctx.lineTo(-wide / 2, 5);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 6);
  card();
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  ctx.fill();
  ctx.restore();
  const front = turned < 0;
  card();
  ink(ctx, front ? (lit ? hue : BONE) : mix(hue, INK, 0.4), 0.24);
  ctx.fillStyle = css(front ? INK : BONE, front ? 1 : 0.35);
  if (front) for (let i = 0; i < b.nth; i++) {
    disc(ctx, (i - (b.nth - 1) / 2) * 11, 15.5, 4.6);
    ctx.fill();
  } else ctx.fillRect(-9, 13, 18, 2.4);
  ctx.restore();
}

/** Somebody has hold of it: bound round and round with a strip of paper, and it can hardly breathe. */
function bound(ctx: Ctx, th: Theme): void {
  dome(ctx, 1.08);
  ctx.save();
  ctx.clip();
  for (const [y, a] of [[-15, 0.42], [6, 0.36], [-5, -0.4], [15, -0.34]]) {
    ctx.save();
    ctx.translate(0, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.rect(-34, -5, 68, 10);
    ink(ctx, mix(th.slab, BONE, a < 0 ? 0.4 : 0.22), 0.4);
    ctx.fillStyle = css(INK, 0.45);
    ctx.fillRect(-34, 4, 68, 1.8);
    ctx.restore();
  }
  ctx.restore();
}

/** Where one that swings is going to go, lightly, in chalk. */
function arc(ctx: Ctx, th: Theme, b: Bell): void {
  const [rx, ry] = b.sway!;
  const { x, y } = b.home;
  const far = 1 + b.wide;
  if (far < 0.1) return;
  ctx.strokeStyle = css(mix(th.haze, BONE, 0.5), 0.55);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 9]);
  ctx.lineCap = "round";
  ctx.beginPath();
  if (ry) ctx.ellipse(x, y, rx * far, ry * far, 0, 0, TAU);
  else {
    const long = y - b.hook;
    const a = Math.atan((rx * far) / long);
    ctx.arc(x, b.hook, long, Math.PI / 2 - a, Math.PI / 2 + a);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

export function bells(ctx: Ctx, g: Game, v: View): void {
  rigs(ctx, g, v);
  const { theme: th } = g;
  const { hue } = g.ward;
  const day = isDay(th);
  for (const b of g.arena.bells) {
    if (b.rail && b.born > 0 && seen(v, Math.min(...b.rail.map((p) => p[0])) - 20, Math.min(...b.rail.map((p) => p[1])) - 20, 2000, 2000)) rail(ctx, g, b);
    if (b.sway && !b.to && !b.going && seen(v, b.x - 300, b.y - 300, 600, 600)) arc(ctx, th, b);
  }
  // Once it is open, or he is, a bell is only something to bounce on.
  const counted = g.exposed || (!!g.lock?.opens && g.arena.opened.has(g.lock.opens));
  for (const b of g.arena.bells) {
    if (b.born <= 0 || !seen(v, b.x - 120, b.y - 800, 240, 1600)) continue;
    if (b.letter) {
      letter(ctx, g, b);
      continue;
    }
    const y = lerp(b.hook, b.y, easeOut(b.born));
    // How many layers there are round it, and how much of its spring it has got back.
    const layers = b.beads > 1 ? b.beads - 1 : 0;
    const full = b.rest > 0 ? 1 - b.rest / b.spent : 1;
    const k = (layers ? 0.74 : b.beads ? 1.14 : 1) * (1 + b.ring * 0.16);
    // One with a piece of its own wears the mark of it, and is the brightest thing about until it has been rung.
    const counts = !counted && b.marks.length > 0;
    const rung = counts && b.marks.every((i) => g.alight(i));
    const due = counts && !rung && !b.held;
    const flicker = rung && b.marks.includes(g.waning) ? 0.5 + 0.5 * Math.sin(g.time * 26) : 0;
    const beat = due ? 0.5 + 0.5 * Math.sin(g.time * 3.4 - b.x * 0.01) : 0;
    // Its turn, and it has begun to wonder whether you know.
    const asks = rung ? 0 : b.tag;
    if (b.beads) halo(ctx, b.x, y, 84 + layers * 26 + b.ring * 60 + beat * 14, LEFT[layers], 0.5 + beat * 0.16);
    else halo(ctx, b.x, y, 74 + b.ring * 70 + beat * 16 + asks * 34, rung || due ? hue : b.rest > 0 ? th.haze : mix(th.text, hue, 0.12), (due ? 0.34 + beat * 0.14 + asks * 0.24 : rung ? 0.12 : b.rest > 0 ? 0.1 : 0.2) + b.ring * 0.4);

    // The thread. A bell that swings pulls it over; any other only shivers it.
    const from = b.sway ? b.home.x : b.x;
    const lean = Math.atan2(from - b.x, y - b.hook);
    const shiver = Math.sin(b.a) * Math.min(90, y - b.hook);
    ctx.save();
    ctx.translate(b.x - shiver, y);
    ctx.strokeStyle = css(th.text, b.sway ? 0.42 : 0.26);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (!b.rail) {
      ctx.moveTo(from - b.x + shiver, b.hook - y);
      ctx.quadraticCurveTo((from - b.x + shiver) / 2 - b.av * 14, (b.hook - y) / 2, 0, -29);
    }
    if (b.hook !== T && !b.rail) {
      ctx.moveTo(from - b.x + shiver - 11, b.hook - y);
      ctx.lineTo(from - b.x + shiver + 11, b.hook - y);
    }
    ctx.stroke();

    // From its crown: leaning with the thread, blown about, wondering, or saying no.
    const [ax] = g.air.at(b.x, y);
    const no = b.no > 0 ? Math.sin(b.no * 34) * Math.min(1, b.no * 3) * 0.42 : 0;
    const want = asks * Math.sign(g.player.x - b.x) * (0.2 + 0.07 * Math.sin(g.time * 7));
    ctx.translate(0, -26);
    ctx.rotate(b.tip + lean + Math.max(-0.3, Math.min(0.3, ax * 0.0015)) - want + no);
    ctx.translate(0, 26);
    ctx.scale(1 + b.sq, 1 - b.sq);
    for (let i = layers; i > 0; i--) {
      // Those that are left jump when one goes.
      const pop = 1 + b.ring * 0.16 + beat * 0.03;
      ctx.save();
      ctx.scale(pop, pop);
      petals(ctx, i, g.time * (i % 2 ? 0.5 : -0.36) + i, b.ring, 1 - full, th);
      ctx.restore();
    }
    const marked = counts && !b.rail && (b.of !== "road" || !b.count);
    const color = b.held ? mix(th.text, th.slab, 0.5) : rung ? mix(mix(th.field, hue, 0.5), BONE, flicker * 0.7) : th.text;
    body(ctx, g, b, k, {
      color,
      mark: !marked ? null : rung ? mix(hue, BONE, 0.35 + b.ring * 0.4) : mix(th.field, hue, day ? 0.6 : 0.3),
      rim: rung ? hue : null,
      full,
    });
    if (b.held) bound(ctx, th);
    if (b.nth) tag(ctx, b, hue, rung, b.clap * 0.8);
    if (b.hat?.on) {
      ctx.translate(0, -17 - (1 - easeOut(b.hat.down)) * (y - b.hook));
      hat(ctx, b.hat, mix(hue, th.slab, 0.42));
    }
    ctx.restore();
    if (b.hat && !b.hat.on) {
      ctx.save();
      ctx.strokeStyle = css(th.text, 0.4);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(b.x, b.hook - 10);
      ctx.lineTo(b.hat.x, b.hat.y - 36);
      ctx.stroke();
      ctx.translate(b.hat.x, b.hat.y);
      hat(ctx, b.hat, mix(hue, th.slab, 0.42));
      ctx.restore();
    }
    if (b.count) {
      // Beads: this many more.
      for (let i = 0; i < b.count; i++) {
        const a = Math.PI / 2 - (i - (b.count - 1) / 2) * 0.4;
        const [px, py] = [b.x + Math.cos(a) * 56, y + Math.sin(a) * 56];
        disc(ctx, px, py, 7.5);
        ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
        ctx.fill();
        if (i < b.beads) {
          disc(ctx, px, py, 6.5);
          ink(ctx, LEFT[i], 0.2);
        } else {
          ctx.strokeStyle = css(LEFT[i], 0.4);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }
}
`,"src/game/render/carton.ts":`import { FLIGHT, OPENING, type Carton, type Guest } from "../carton";
import type { Game } from "../game";
import { BLOOD, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { FLOOR } from "../tuning";
import { eyes, square } from "./hero";
import { ink, wander } from "./ink";
import { clamp, easeOut, lerp, type Ctx } from "./pen";

/** The only thing here with an inside. Seen from a little above and a little to one side. */
type V3 = readonly [number, number, number];
const [YAW, PITCH] = [0.36, 0.42];
const [CY, SY, CP, SP] = [Math.cos(YAW), Math.sin(YAW), Math.cos(PITCH), Math.sin(PITCH)];

/** One side: a corner, the way along, the way across, and which way is in. */
interface Side {
  o: V3;
  u: V3;
  v: V3;
  n: V3;
}
const on = ({ o, u, v, n }: Side, a: number, b: number, h = 0): V3 => [0, 1, 2].map((i) => o[i] + u[i] * a + v[i] * b + n[i] * h) as unknown as V3;

/** Where each of the six is, for how far up they all are. The bottom is a unit square; the lid hangs off the back. */
function sides(up: readonly number[]): Side[] {
  const at = (i: number): [number, number] => [Math.cos((up[i] * Math.PI) / 2), Math.sin((up[i] * Math.PI) / 2)];
  const [[lc, ls], [rc, rs], [bc, bs], [fc, fs]] = [at(1), at(2), at(3), at(4)];
  const t = ((up[3] + up[5]) * Math.PI) / 2;
  const back: Side = { o: [0, 0, 1], u: [0, bs, bc], v: [1, 0, 0], n: [0, bc, -bs] };
  return [
    { o: [0, 0, 0], u: [0, 0, 1], v: [1, 0, 0], n: [0, 1, 0] },
    { o: [0, 0, 0], u: [-lc, ls, 0], v: [0, 0, 1], n: [ls, lc, 0] },
    { o: [1, 0, 0], u: [rc, rs, 0], v: [0, 0, 1], n: [-rs, rc, 0] },
    back,
    { o: [0, 0, 0], u: [0, fs, -fc], v: [1, 0, 0], n: [0, fc, fs] },
    { o: on(back, 1, 0), u: [0, Math.sin(t), Math.cos(t)], v: [1, 0, 0], n: [0, Math.cos(t), -Math.sin(t)] },
  ];
}

export function carton(ctx: Ctx, g: Game, c: Carton): void {
  if (!c.here) return;
  const S = c.size;
  // Flat out it has to lie a little farther back, to be on the floor at all.
  const back = 1 - clamp(c.up[4]);
  const to = ([x, y, z]: V3): [number, number] => {
    const [a, b] = [(x - 0.5) * CY + (z - 0.5) * SY, -(x - 0.5) * SY + z * CY];
    return [a * S, -(y * CP + (b + SY * 0.5 + back * 1.05) * SP) * S];
  };
  /** Is the inside of it turned towards us? */
  const inside = ({ n }: Side) => n[1] * SP - (n[2] * CY - n[0] * SY) * CP > 0;
  const all = sides(c.up);

  ctx.save();
  ctx.translate(c.x, FLOOR);
  const quad = (pts: readonly V3[]) => {
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(...to(p));
    ctx.closePath();
  };
  if (!c.sheets.length || c.laid) {
    ctx.fillStyle = css(INK, 0.2);
    quad([[-0.05, 0, -0.1], [1.25, 0, -0.1], [1.5, 0, 0.9], [0.2, 0, 1]]);
    if (back < 0.5) ctx.fill();
  }
  ctx.scale(1 + c.sq * 0.6, 1 - c.sq);

  const panel = (i: number) => {
    const s = c.sheets[i];
    const side = all[i];
    const t = s ? s.t - FLIGHT : OPENING;
    if (t < 0) return;
    const color = shade(side, inside(side));
    opening(ctx, (a, b, h) => to(on(side, a, b, h)), clamp(t / OPENING), color, i);
  };
  const order = [0, 3, 1, 2, 4, 5];
  for (const i of order) if (inside(all[i])) panel(i);
  for (const [q, mine] of [[c.him, false], [c.you, true]] as const) if (q.in) head(ctx, g, c, q, mine);
  for (const i of order) if (!inside(all[i])) panel(i);
  ctx.restore();

  for (const [i, s] of c.sheets.entries()) {
    if (s.t >= FLIGHT) continue;
    const u = Math.max(0, s.t) / FLIGHT;
    const [x, y] = to(on(all[i], 0.06, 0.06));
    const k = u * u * (3 - 2 * u);
    leaf(ctx, lerp(s.from[0], c.x + x, k), lerp(s.from[1], FLOOR + y, k) - Math.sin(u * Math.PI) * 150, 12, wander(i * 3 + g.time * 2) * 1.2 * (1 - u), u * 9 + i, 0);
  }
}

/** Paper, in this light: paler on top, darker down the side, and darker again indoors. */
function shade({ n }: Side, inner: boolean): RGB {
  const out: V3 = inner ? n : [-n[0], -n[1], -n[2]];
  const lit = out[1] * 0.75 - out[0] * 0.5 - out[2] * 0.25;
  return mix(mix(BONE, [255, 252, 244], clamp(lit) * 0.6), [150, 128, 118], clamp(0.32 - lit * 0.42) + (inner ? 0.1 * (1 - n[1]) : 0));
}

/**
 * It was folded small, three times each way. It comes undone a fold at a time, and every fold leaves a line. \`t\`
 * is how far along that is.
 */
function opening(ctx: Ctx, at: (a: number, b: number, h: number) => [number, number], t: number, color: RGB, seed: number): void {
  const step = t * 6;
  const done = Math.min(6, Math.floor(step));
  const long = 0.125 * 2 ** Math.ceil(done / 2);
  const wide = 0.125 * 2 ** Math.floor(done / 2);
  const face = (pts: [number, number][], c: RGB) => {
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(...p);
    ctx.closePath();
    ink(ctx, c, 0.16);
    ctx.strokeStyle = css(INK, 0.78);
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.stroke();
  };
  face([at(0, 0, 0), at(long, 0, 0), at(long, wide, 0), at(0, wide, 0)], color);
  // The lines it was folded along, still a little red from where it has been.
  ctx.beginPath();
  for (const q of [0.25, 0.5, 0.75]) {
    if (q < long) {
      ctx.moveTo(...at(q, 0, 0));
      ctx.lineTo(...at(q + wander(seed + q * 9) * 0.01, wide, 0));
    }
    if (q < wide) {
      ctx.moveTo(...at(0, q, 0));
      ctx.lineTo(...at(long, q + wander(seed * 3 + q * 9) * 0.01, 0));
    }
  }
  ctx.strokeStyle = css(RED, 0.26);
  ctx.lineWidth = 1.3;
  ctx.stroke();
  if (done === 6) return;
  // The bit that is on its way over.
  const a = (step - done) * Math.PI;
  const [c, s] = [-Math.cos(a), Math.sin(a)];
  const pale = mix(color, BLOOD, 0.12 * s);
  if (done % 2) face([at(0, wide, 0), at(long, wide, 0), at(long, wide + wide * c, wide * s), at(0, wide + wide * c, wide * s)], pale);
  else face([at(long, 0, 0), at(long, wide, 0), at(long + long * c, wide, long * s), at(long + long * c, 0, long * s)], pale);
}

/** Whoever is in there, as far down as the front of it lets you see. */
function head(ctx: Ctx, g: Game, c: Carton, q: Guest, mine: boolean): void {
  const { theme: th, player: p } = g;
  ctx.save();
  const k = c.size / 94;
  ctx.translate((q.x - 2) * k, -c.size * 0.9 - (easeOut(clamp(q.up)) * 43 + (q.up - clamp(q.up)) * 60 - 24) * k);
  ctx.scale(k, k);
  if (mine) square(ctx, p.edges, p.mend, th.player, th.playerEdge, 40);
  else {
    ctx.beginPath();
    ctx.rect(-20, -20, 40, 40);
    ink(ctx, mix(RED, INK, 0.12), 0.34);
  }
  eyes(ctx, 0, 0, 1, q.lookX, q.lookY, q.blink < 0 ? 0.1 : 1, mine ? INK : th.field);
  ctx.restore();
}

/** One of them while it is still small: bone, with a crease in it that is not quite the same colour. */
export function leaf(ctx: Ctx, x: number, y: number, size: number, a: number, turn: number, red: number): void {
  const flat = Math.cos(turn);
  const h = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(1, 0.25 + 0.75 * Math.abs(flat));
  ctx.beginPath();
  ctx.rect(-h, -h, size, size);
  ink(ctx, mix(mix(BONE, INK, flat < 0 ? 0.14 : 0), RED, red * (flat < 0 ? 0.75 : 1)), size > 20 ? 0.35 : 0);
  ctx.strokeStyle = css(INK, 0.6);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-h, h);
  ctx.lineTo(h, -h);
  ctx.strokeStyle = css(mix(RED, BLOOD, red), 0.55);
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.stroke();
  ctx.restore();
}
`,"src/game/render/court.ts":`import { BIRTH, LOCK, bodies, type Foe, type Kind } from "../foes";
import type { Game } from "../game";
import { AMBER, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { paper, sheetOf, undone, type Sheet, type V3 } from "./fold";
import { eyes } from "./hero";
import { halo, wander } from "./ink";
import { TAU, clamp, disc, easeOut, lerp, type Ctx } from "./pen";
import { lane } from "./warnings";

/** His court: what each of them is folded from, how it holds itself, and what its eyes are doing. */

/** Both sides of something that is the same on both: given one half, corner for corner. */
type Corner = readonly [number, number, number, number, number, number];
type Face = [number, number, number];
const across = (half: readonly Corner[], y: boolean): Corner[] => half.map(([a, b, c, d, e, k]) => (y ? [a, -b, c, -d, e, k] : [-a, b, -c, d, e, k]));
/** And its faces: the first \`mid\` corners are on the fold and belong to both halves, which have \`n\` more each. */
const both = (faces: readonly Face[], mid: number, n: number): Face[] => [...faces, ...faces.map((f) => f.map((i) => (i < mid ? i : i + n)) as Face)];

/** An aeroplane. Its nose is the middle of one side, folded in to a point twice over, with the flaps underneath. */
const DART: Sheet = (() => {
  const half: Corner[] = [
    [0.517, 0.2, 0.6, 0.2, 0, 0],
    [-1, 0.2, -0.82, 0.2, 0, 0],
    [-1, 0.828, -1.12, 1.12, 0, 0],
    [-1, 1, -0.95, 0.8, -0.05, 1],
    [0, 1, -0.41, 0.02, -0.05, 1],
    [0.586, 1, 0, 0.41, -0.03, 2],
    [1, 1, 0, 0, -0.03, 2],
  ];
  const faces: Face[] = [[0, 1, 3], [0, 3, 2], [2, 3, 4], [2, 4, 5], [2, 5, 6], [0, 2, 6], [0, 6, 7], [0, 7, 8]];
  return sheetOf([[1, 0, 1, 0, 0, 0], [-1, 0, -0.72, 0, 0, 0], ...half, ...across(half, true)], both(faces, 2, 7));
})();

/** From in front: two bumps for its eyes, and back legs pleated like a squeezebox. */
const FROG: Sheet = (() => {
  const half: Corner[] = [
    [-1, -1, -0.56, -0.98, 0.1, 1],
    [-1, 0, -0.92, -0.18, 0.05, 2],
    [-1, 0.33, -1.42, 0.16, 0.12, 2],
    [-1, 0.66, -0.8, 0.44, 0.3, 2],
    [-1, 1, -1.38, 0.8, 0.2, 0],
    [-0.5, 1, -0.5, 0.8, 0.42, 0],
  ];
  const faces: Face[] = [[0, 1, 3], [0, 3, 4], [0, 4, 5], [0, 5, 6], [0, 6, 7], [0, 7, 8], [0, 8, 2]];
  return sheetOf([[0, 0, 0, 0.02, 0.75, 0], [0, -1, 0, -0.5, 0.35, 1], [0, 1, 0, 0.42, 0.4, 0], ...half, ...across(half, false)], both(faces, 3, 6));
})();

/** Four cuts in from the corners, and every other point brought to the middle and pinned there. */
const PINWHEEL: Sheet = (() => {
  const corners: Corner[] = [[0, 0, 0, 0, 0.1, 0]];
  const faces: Face[] = [];
  for (let q = 0; q < 4; q++) {
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][q];
    const put = (x: number, y: number, bx: number, by: number, z: number, k: number) => corners.push([x * c - y * s, x * s + y * c, bx * c - by * s, bx * s + by * c, z, k]);
    const i = corners.length;
    put(-0.5, -0.5, -0.46, -0.46, 0.2, q);
    put(-1, -1, -0.04, -0.02, 0.34, q);
    put(0, -1, 0.04, -0.94, 0.3, q);
    put(1, -1, 1, -1, -0.12, q);
    faces.push([i, i + 1, i + 2], [0, i, i + 2], [0, i + 2, i + 3]);
  }
  return sheetOf(corners, faces);
})();

/** The four corners of it are its head, its tail and its wings, the way they always are. */
const CRANE: Sheet = sheetOf(
  [
    [0, 0, 0, 0.44, 0.24, 0],
    [-1, -1, 1.32, -0.62, 0, 1],
    [-0.5, -1, 0.98, -0.98, 0.04, 1],
    [0, -1, 0.44, -0.06, 0.12, 2],
    [1, -1, -0.2, -1.2, 0.5, 0],
    [1, 0, -0.5, 0.02, 0.12, 2],
    [1, 1, -1.22, -0.7, 0, 3],
    [0, 1, -0.46, 0.2, -0.1, 3],
    [-1, 1, 0.1, -1.2, -0.5, 0],
    [-1, 0, 0.46, 0.16, -0.1, 2],
    [-1, -0.5, 0.86, -0.7, -0.04, 1],
    [1, -0.5, -0.6, -0.62, 0.4, 0],
    [-1, 0.5, 0.42, -0.62, -0.4, 0],
  ],
  [[1, 2, 10], [2, 3, 10], [3, 9, 10], [3, 0, 9], [3, 4, 0], [4, 11, 0], [11, 5, 0], [5, 6, 0], [6, 7, 0], [7, 8, 0], [8, 12, 0], [12, 9, 0]],
);

/** A head, two hands to hold, and a skirt. */
const DOLL: Sheet = (() => {
  const half: Corner[] = [
    [-0.4, -1, -0.32, -0.92, 0.05, 2],
    [-0.6, -1, -0.24, -0.42, 0.05, 2],
    [-0.25, -0.55, -0.13, -0.5, 0.1, 2],
    [-1, -1, -1, -0.38, 0, 1],
    [-1, 0, -0.17, 0, 0.05, 1],
    [-1, 1, -0.68, 0.86, 0, 0],
  ];
  const faces: Face[] = [[0, 5, 3], [3, 5, 4], [6, 4, 7], [4, 5, 7], [5, 1, 7], [7, 1, 8], [1, 2, 8]];
  return sheetOf([[0, -1, 0, -1.22, 0.1, 2], [0, 0, 0, -0.02, 0.3, 1], [0, 1, 0, 0.74, 0.35, 0], ...half, ...across(half, false)], [[0, 5, 11], [5, 1, 11], ...both(faces, 3, 6)]);
})();

export const SHEETS: Record<Kind, Sheet> = { dart: DART, frog: FROG, pinwheel: PINWHEEL, crane: CRANE, dolls: DOLL };
/** Half a side of the square each was. */
export const SIZES: Record<Kind, number> = { dart: 34, frog: 30, pinwheel: 32, crane: 36, dolls: 28 };

/** How each holds itself, this instant. \`i\` is which, if there are several of it. */
export function pose(f: Foe, alpha: number, i = 0): V3[] {
  return POSES[f.kind](f, alpha, i);
}

const POSES: Record<Kind, (f: Foe, alpha: number, i: number) => V3[]> = {
  /** Wings up a little from the keel, and then the whole of it banked, tipped and turned round. */
  dart(f, alpha) {
    const flap = 0.22 + clamp(Math.abs(f.vy) / 900) * 0.25 + Math.sin(f.age * 9) * 0.05;
    const [cr, sr] = [Math.cos(f.roll), Math.sin(f.roll)];
    const nose = lerp(f.pa, f.a, alpha);
    const [cp, sp] = [Math.cos(nose), Math.sin(nose)];
    const yaw = Math.acos(clamp((f.yaw + 1) / 2) * 2 - 1);
    const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
    const [ce, se] = [Math.cos(0.8), Math.sin(0.8)];
    return DART.bent.map(([x, y, low]): V3 => {
      const out = Math.max(0, Math.abs(y) - 0.2);
      // The wingtips are behind the rest of it, in everything it does.
      const z = (Math.min(0.2, Math.abs(y)) - 0.2) * 2.3 + out * flap + low * 0.6;
      const w = Math.sign(y) * (out + Math.min(0.2, Math.abs(y)) * 0.2);
      const [y1, z1] = [w * cr - z * sr, w * sr + z * cr];
      const [x2, z2] = [x * cp - z1 * sp, x * sp + z1 * cp];
      const [x3, y3] = [x2 * cy - y1 * sy, x2 * sy + y1 * cy];
      return [x3, y3 * se - z2 * ce, y3 * ce + z2 * se];
    });
  },

  /** Down on its feet, however tall it is being, and its back legs stay behind when it goes. */
  frog(f) {
    const flying = f.mode === 2;
    const k = 1 - f.sq;
    const wide = 1 + f.sq * 0.5;
    return FROG.bent.map(([x, y, z]): V3 => {
      const foot = clamp((y - 0.1) / 0.7);
      const lag = flying ? foot * clamp(Math.abs(f.vy) / 700) : 0;
      return [x * lerp(1, wide, 1) * (1 - lag * 0.45) - f.vx * 0.0009 * lag, 0.8 - (0.8 - y) * k + lag * Math.sign(-f.vy) * 0.5, z];
    });
  },

  /** Round and round, and turned towards wherever it is going to blow. */
  pinwheel(f, alpha) {
    const a = lerp(f.pa, f.a, alpha);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [cr, sr] = [Math.cos(f.roll), Math.sin(f.roll)];
    const thin = 0.74;
    return PINWHEEL.bent.map(([x, y, z]): V3 => {
      const [x1, y1] = [x * c - y * s, x * s + y * c];
      // Foreshortened along the way it is facing, and the middle of it stands out that way.
      const u = (x1 * cr + y1 * sr) * thin + z * 0.62;
      const v = -x1 * sr + y1 * cr;
      return [u * cr - v * sr, u * sr + v * cr, z * thin - (x1 * cr + y1 * sr) * 0.62];
    });
  },

  /** Wings up, wings down, or both of them round the front of whatever it is sitting on. */
  crane(f) {
    const held = f.mode === 1 ? clamp(-f.roll * 1.6 - 0.2) : 0;
    const nag = f.gag > 0 ? Math.sin(f.age * 30) * 0.08 : 0;
    const out = f.gag > 0 ? 0.2 : 0;
    const yaw = Math.abs(f.yaw) < 0.25 ? 0.25 * Math.sign(f.yaw || 1) : f.yaw;
    return CRANE.bent.map(([x, y, z], i): V3 => {
      const near = i === 4 || i === 11 ? 1 : i === 8 || i === 12 ? -1 : 0;
      if (near) {
        // The tip of a wing is always a little behind the middle of it.
        const tip = i < 10;
        const [w, long] = tip ? [f.a, 1.3] : [f.roll, 0.72];
        const flap: V3 = [x - 0.1, 0.05 - Math.sin(w * 1.1 + 0.15) * long, near * (0.2 + Math.cos(w) * long * 0.6)];
        const hug: V3 = tip ? [near * -0.26, 1.42, 0.75] : [near * -0.86, 0.72 + f.sq * 0.5, 0.5];
        [x, y, z] = [lerp(flap[0], hug[0], held), lerp(flap[1], hug[1], held), lerp(flap[2], hug[2], held)];
      }
      if (i === 1 || i === 2 || i === 10) {
        x += out + nag;
        y += Math.sin(f.age * 2.3) * 0.05 + out * 0.5 - nag * 0.6;
      }
      if (i === 6) y += Math.sin(f.age * 2.3 - 1) * 0.07 + nag * 1.6;
      return [x * yaw * (1 + f.sq * 0.3), 0.44 - (0.44 - y) * (1 - f.sq * 0.6), z];
    });
  },

  /** Arms out to whoever is on either side, skirt swinging out behind. */
  dolls(f, _, i) {
    const me = f.dolls[i];
    const [prev, next] = [f.dolls[i - 1], f.dolls[i + 1]];
    const u = SIZES.dolls;
    const tilt = lean(f, i);
    const [c, s] = [Math.cos(-tilt), Math.sin(-tilt)];
    /** Half way to them, as far as it will stretch; with nobody there it is a hand held out, feeling about. */
    const hand = (to: typeof me | undefined, d: number): [number, number] => {
      if (!to) return [d * 0.98, -0.42 + Math.sin(f.age * (f.hp === 1 ? 14 : 3) + d) * 0.24];
      const [hx, hy] = [(to.x - me.x) / 2 / u, (to.y - me.y) / 2 / u];
      const long = Math.min(1, 2.4 / (Math.hypot(hx, hy) || 1)) * 1.02;
      return [(hx * c - hy * s) * long, (hx * s + hy * c) * long - 0.1 * (1 - long)];
    };
    // Whichever of them is to its left has its left hand.
    const flip = next ? next.x < me.x : !!prev && prev.x > me.x;
    const [left, right] = flip ? [hand(next, -1), hand(prev, 1)] : [hand(prev, -1), hand(next, 1)];
    const swing = clamp(Math.abs(f.arm - 50) / 70) * 0.25;
    return DOLL.bent.map(([x, y, z], k): V3 => {
      if (k === 6) return [left[0], left[1], z];
      if (k === 12) return [right[0], right[1], z];
      const low = clamp(y / 0.8);
      return [x * (1 + f.sq * 0.4) + low * Math.sin(f.age * 5 + i) * 0.08, 0.86 - (0.86 - y) * (1 - f.sq * 0.6) + low * swing * 0.4, z];
    });
  },
};

/** Dolls hang outwards from the middle when they are going fast enough. */
function lean(f: Foe, i: number): number {
  const d = f.dolls[i];
  const fast = clamp((f.arm - 58) / 60);
  return clamp(Math.abs(d.x - f.x) / 60) * Math.sign(d.x - f.x) * -0.5 * fast + Math.sin(f.age * 2.6 + i * 2) * 0.09;
}

export function foe(ctx: Ctx, g: Game, f: Foe, alpha: number): void {
  // The first of them lays out what any of them is about to do, so that nobody is underneath it.
  if (f === g.foes[0]) for (const o of g.foes) if (o.tell > 0 && o.path.length) lane(ctx, g, { pts: straightUp(o) ? o.path.slice(0, 11) : o.path, w: o.wide }, o.tell, o.tell >= LOCK);
  const spots = bodies(f);
  const color = f.flash > 0 ? BONE : RED;
  const gap = mix(g.theme.field, g.theme.wall, 0.6);
  const lag: [number, number] = [(f.px - f.x) * (1 - alpha), (f.py - f.y) * (1 - alpha)];
  if (f.age < BIRTH) {
    const u = 1 - clamp((f.age - 0.12) / (BIRTH - 0.2));
    // Falling, and turning over as it goes, and it can see what is coming.
    unfolding(ctx, SHEETS[f.kind], pose(f, 1), f.x + lag[0], f.y + lag[1], { u, size: SIZES[f.kind] * lerp(1, 0.6, easeOut(u)), spin: u * 4 * f.way, gap, scared: true, look: [f.homeX > f.x ? 0.6 : -0.6, 0.5] });
    return;
  }
  spots.forEach(([x0, y0], i) => {
    const [x, y] = f.dolls[i] ? [lerp(f.dolls[i].px, x0, alpha), lerp(f.dolls[i].py, y0, alpha)] : [x0 + lag[0], y0 + lag[1]];
    halo(ctx, x, y, f.r * 3, RED, 0.16);
    if (f.kind === "pinwheel") stick(ctx, g, f, x, y);
    if (f.tail) streamer(ctx, f, color);
    ctx.save();
    ctx.translate(x, y);
    if (f.kind === "dolls") ctx.rotate(lean(f, i));
    const at = pose(f, alpha, i);
    if (f.tell > 0) shiver(ctx, f);
    paper(ctx, SHEETS[f.kind], at, SIZES[f.kind], color, gap);
    const [dx, dy] = [g.player.x - x, g.player.y - y];
    const d = Math.hypot(dx, dy) || 1;
    FACES[f.kind](ctx, f, at, [dx / d, dy / d], i);
    ctx.restore();
    if (f.kind === "pinwheel" && f.mode === 2) wind(ctx, f, x, y);
  });
}

/** Nowhere to go but where it is. It is the same way down again, so one of them will do. */
const straightUp = (f: Foe): boolean => f.kind === "frog" && f.path[0][0] === f.path[f.path.length - 1][0];

/** Something held as tight as it will go. */
function shiver(ctx: Ctx, f: Foe): void {
  if (f.tell > LOCK) ctx.translate(Math.sin(f.age * 90) * 1.6, 0);
}

interface Opening {
  u: number;
  size: number;
  spin: number;
  gap: RGB;
  scared: boolean;
  look: [number, number];
}

/** Part of the way between a square and whatever he made of it. The same picture for doing and undoing. */
export function unfolding(ctx: Ctx, s: Sheet, from: V3[], x: number, y: number, o: Opening): void {
  // Turned before it is lit, so that the light goes round it.
  const [c, q] = [Math.cos(o.spin), Math.sin(o.spin)];
  const at = undone(s, from, o.u).map(([px, py, pz]): V3 => [px * c - py * q, px * q + py * c, pz]);
  const clean = clamp((o.u - 0.25) / 0.65);
  ctx.save();
  ctx.translate(x, y);
  paper(ctx, s, at, o.size, RED, o.gap, clean);
  if (o.u > 0.8) {
    const wake = clamp((o.u - 0.8) / 0.2);
    ctx.rotate(o.spin);
    eyes(ctx, 0, 0, o.size / 20, o.look[0], o.look[1], wake * (o.scared ? 1.35 : 1), INK);
  }
  ctx.restore();
}

// --- faces -------------------------------------------------------------------------------------------------------

/** A round white with a dot that follows you. Closed, it is a line. \`lid\` is how far the top of it is down, and how that leans. */
function bead(ctx: Ctx, x: number, y: number, r: number, look: readonly [number, number], open: number, white: RGB, tilt = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = css(INK, 0.55);
  ctx.beginPath();
  ctx.ellipse(0, 0, r + 1.6, Math.max(1.6, r * Math.min(1, open)) + 1.6, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, r, Math.max(1.5, r * Math.min(1, open)), 0, 0, TAU);
  ctx.fillStyle = css(white);
  ctx.fill();
  if (open > 0.35) {
    ctx.fillStyle = css(INK);
    disc(ctx, look[0] * r * 0.42, look[1] * r * 0.42 * Math.min(1, open), r * (open > 1 ? 0.36 : 0.5));
    ctx.fill();
  }
  if (tilt) {
    // A brow, and what it thinks of you.
    ctx.rotate(tilt);
    ctx.fillStyle = css(mix(RED, INK, 0.45));
    ctx.fillRect(-r * 1.25, -r * 1.35, r * 2.5, r * 0.75);
  }
  ctx.restore();
}

/** Everybody blinks, and never two together. */
const blinks = (f: Foe, i = 0): number => ((f.age + i * 0.9 + f.homeX * 0.013) % 2.7 < 0.1 ? 0.1 : 1);
const mood = (f: Foe): RGB => (f.tell > 0 ? mix(BONE, AMBER, clamp(f.tell * 3)) : BONE);

type Paint = (ctx: Ctx, f: Foe, at: V3[], look: [number, number], i: number) => void;
const FACES: Record<Kind, Paint> = {
  dart(ctx, f, at, look) {
    const [a, b] = [at[0], at[2]];
    const s = SIZES.dart;
    bead(ctx, lerp(a[0], b[0], 0.95) * s, (lerp(a[1], b[1], 0.95) - 0.06) * s, 5.2, look, f.mode === 1 ? 0.62 : f.mode === 2 ? 1.1 : blinks(f), mood(f), f.mode ? 0.28 * f.way : 0);
  },
  frog(ctx, f, at, look) {
    const s = SIZES.frog;
    const open = f.mode === 3 ? 0.1 : f.mode === 1 ? 0.75 : f.mode === 2 ? 1.2 : blinks(f);
    for (const [k, d] of [[3, 1], [9, -1]]) bead(ctx, (at[k][0] + d * 0.12) * s, (at[k][1] + 0.3 * (1 - f.sq)) * s, 7.5, look, open, mood(f), f.mode === 1 ? 0.35 * d : 0);
    // As wide as it is, and turned down at the ends.
    const y = (at[2][1] - 0.18 * (1 - f.sq)) * s;
    ctx.strokeStyle = css(mix(RED, INK, 0.7));
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-11, y);
    ctx.quadraticCurveTo(0, y + (f.mode === 2 ? 8 : -4), 11, y);
    ctx.stroke();
  },
  pinwheel(ctx, f, at, look) {
    const [x, y] = [at[0][0] * SIZES.pinwheel, at[0][1] * SIZES.pinwheel];
    // Giddy: it is still going round in there.
    const seen: [number, number] = f.mode === 3 ? [Math.cos(f.t * 11), Math.sin(f.t * 11)] : look;
    bead(ctx, x, y, 9, seen, f.mode === 1 ? 1 - f.tell * 0.5 : f.mode === 2 ? 0.3 : blinks(f), mood(f));
  },
  crane(ctx, f, at, look) {
    const s = SIZES.crane;
    const [h, b, n] = [at[1], at[2], at[10]];
    if (f.gag > 0 && f.mode === 1) {
      // The lower half of a beak, and what is in it.
      const wag = Math.sin(f.age * 38) * 3;
      ctx.fillStyle = css(mix(RED, INK, 0.45));
      ctx.beginPath();
      ctx.moveTo(n[0] * s, n[1] * s);
      ctx.lineTo(h[0] * s * 0.94, h[1] * s + 9);
      ctx.lineTo(lerp(n[0], h[0], 0.4) * s, lerp(n[1], h[1], 0.4) * s);
      ctx.fill();
      ctx.strokeStyle = css(mix(RED, BONE, 0.55));
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lerp(n[0], h[0], 0.4) * s, lerp(n[1], h[1], 0.4) * s + 3);
      ctx.lineTo(h[0] * s * 1.06, h[1] * s + 5 + wag);
      ctx.stroke();
    }
    bead(ctx, (h[0] * 0.24 + b[0] * 0.44 + n[0] * 0.32) * s, (h[1] * 0.24 + b[1] * 0.44 + n[1] * 0.32) * s, 5, look, f.mode === 2 ? 1.3 : f.gag > 0 ? 0.3 : blinks(f), BONE, f.mode === 1 && f.gag <= 0 ? 0.3 * f.way : 0);
  },
  dolls(ctx, f, at, look, i) {
    const s = SIZES.dolls;
    const [x, y] = [at[0][0] * s, (at[0][1] + 0.42) * s];
    const open = f.mode === 2 ? 0.15 : f.hp === 1 ? 1.3 : blinks(f, i);
    // With one of them gone the others look round for it.
    const seen: [number, number] = f.hp < 3 && f.mode === 3 ? [Math.sin(f.t * 5 + i * 2), -0.2] : look;
    for (const d of [-1, 1]) {
      ctx.fillStyle = css(mood(f));
      const h = Math.max(1.6, 6.5 * open);
      ctx.fillRect(x + d * 3.6 + seen[0] * 1.8 - 1.6, y + seen[1] * 1.6 - h / 2, 3.2, h);
    }
    ctx.strokeStyle = css(mood(f), 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (f.mode === 1 || f.mode === 2) ctx.arc(x + seen[0] * 1.8, y + 5, 2.6, 0, Math.PI);
    else ctx.arc(x + seen[0] * 1.8, y + 8.5, 2.6, Math.PI, TAU);
    ctx.stroke();
  },
};

// --- what they trail ---------------------------------------------------------------------------------------------

/** A strip of the same paper, tied on, and always a little behind. */
function streamer(ctx: Ctx, f: Foe, color: RGB): void {
  const { x, y } = f.tail!;
  ctx.lineCap = "round";
  for (const [w, c] of [[3.4, mix(color, INK, 0.35)], [2, mix(color, BONE, 0.3)]] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.beginPath();
    f.tail!.trace(ctx);
    ctx.stroke();
  }
  if (f.kind !== "dart") return;
  // Bows, like a kite.
  ctx.fillStyle = css(color);
  for (const i of [2, 4]) {
    const a = Math.atan2(y[i] - y[i - 1], x[i] - x[i - 1]);
    const [c, s] = [Math.cos(a) * 3, Math.sin(a) * 3];
    ctx.beginPath();
    ctx.moveTo(x[i] - s * 2 - c, y[i] + c * 2 - s);
    ctx.lineTo(x[i] - s * 2 + c, y[i] + c * 2 + s);
    ctx.lineTo(x[i] + s * 2 - c, y[i] - c * 2 - s);
    ctx.lineTo(x[i] + s * 2 + c, y[i] - c * 2 + s);
    ctx.fill();
  }
}

/** Pushed into the ground, or whatever there is, and it bends when it blows. */
function stick(ctx: Ctx, g: Game, f: Foe, x: number, y: number): void {
  const foot = Math.max(y + 60, g.arena.groundAt(f.homeX) ?? 1000);
  for (const [w, c, d] of [[7, mix(INK, g.theme.wall, 0.4), 2], [4.4, mix(BONE, g.theme.slab, 0.45), 0]] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.quadraticCurveTo(f.homeX + d, y + 60, f.homeX + d, foot);
    ctx.stroke();
  }
}

/** You can see it go: long curls of it, and scraps in it. */
function wind(ctx: Ctx, f: Foe, x: number, y: number): void {
  const k = Math.min(1, f.t * 4, (1.6 - f.t) * 3);
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f.roll);
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const run = (f.t * 1.5 + i * 0.37) % 1;
    const from = 50 + run * 470;
    const long = 130 * Math.sin(run * Math.PI);
    const o = (i - 3) * 19;
    ctx.strokeStyle = css(BONE, 0.42 * k * Math.sin(run * Math.PI));
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    for (let q = 0; q <= 6; q++) ctx.lineTo(from + (q / 6) * long, o + wander(i * 7 + f.t * 3 + q * 0.4) * 9);
    ctx.stroke();
  }
  ctx.restore();
}
`,"src/game/render/cutouts.ts":`import { SIZE } from "../tuning";
import { css, mix, type RGB, type Theme } from "../palette";
import { blob, box, cut, gouge, over, wander } from "./ink";
import { TAU, type Ctx } from "./pen";

/** Things cut out of card, for the scenery to be made of. */
export type Rand = () => number;

export interface Tones {
  th: Theme;
  day: boolean;
  /** What this sheet is cut from, what catches the light on it, and what doesn't. */
  body: RGB;
  lit: RGB;
  dim: RGB;
  /** The second ink. */
  tint: RGB;
  /** A window with somebody in. */
  glow: RGB;
}
export type Paint = (q: Ctx, c: Tones, r: Rand) => void;

/** How finely this sheet is being printed. Shadows don't scale by themselves. */
let scale = 1;
export const pressAt = (k: number): void => void (scale = k);
export type Pt = [number, number];

/** A piece of card, laid on whatever is already there: its shadow, its colour, and how it printed. */
export function card(q: Ctx, trace: () => void, color: RGB, lift = 14, wear = 0.34): void {
  q.save();
  if (lift) {
    q.shadowColor = \`rgb(0 0 0 / \${Math.min(0.5, 0.22 + lift * 0.012)})\`;
    q.shadowBlur = lift * scale;
    q.shadowOffsetX = lift * 0.45 * scale;
    q.shadowOffsetY = lift * 0.7 * scale;
  }
  q.beginPath();
  trace();
  q.fillStyle = css(color);
  q.fill("evenodd");
  q.restore();
  q.beginPath();
  trace();
  q.save();
  q.clip("evenodd");
  q.globalAlpha *= wear;
  q.fillStyle = "#000";
  over(q, "worn", 1);
  over(q, "bare", 0.3);
  q.restore();
}

/** Work only inside this. */
export function inside(q: Ctx, trace: () => void, work: () => void): void {
  q.save();
  q.beginPath();
  trace();
  q.clip("evenodd");
  work();
  q.restore();
}

/** Gouge marks scattered over an area, all going the way they are told. */
export function marks(q: Ctx, r: Rand, [x, y, w, h]: readonly [number, number, number, number], n: number, color: RGB, alpha: number, way: (x: number, y: number) => number, len = 34, wide = 2.4): void {
  q.fillStyle = css(color, alpha);
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [gx, gy] = [x + r() * w, y + r() * h];
    gouge(q, gx, gy, way(gx, gy) + (r() - 0.5) * 0.12, len * (0.5 + r() * 0.9), wide * (0.5 + r() * 0.8), (r() - 0.5) * 5);
  }
  q.fill();
}

export const LEVEL = () => 0;
export const DROP = () => Math.PI / 2;

/** A shape with one side to the light: gouged away on the left, hatched on the right. */
export function round(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  marks(q, r, [x, y, w * 0.32, h], Math.max(3, (w * h) / 1500), c.lit, 0.5, DROP, 46, 2.2);
  marks(q, r, [x + w * 0.62, y, w * 0.4, h], Math.max(3, (w * h) / 1100), c.dim, 0.5, DROP, 54, 3);
}

export function column(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, broken = false): void {
  const top: Pt[] = broken ? [[x, y + 26], [x + w * 0.3, y - 6], [x + w * 0.55, y + 22], [x + w * 0.8, y + 4], [x + w, y + 34]] : [[x, y], [x + w, y]];
  const shaft = () => cut(q, [...top, [x + w, y + h], [x, y + h]], 2.4, x + 3);
  card(q, shaft, c.body, 16);
  inside(q, shaft, () => {
    round(q, r, c, x, y, w, h);
    const flutes = Math.max(2, Math.round(w / 18));
    q.fillStyle = css(c.dim, 0.42);
    q.beginPath();
    for (let i = 1; i < flutes; i++) for (let t = 0; t < h; t += 90) gouge(q, x + (i * w) / flutes, y + t + r() * 14, Math.PI / 2, 78, 2.2, 1);
    q.fill();
  });
  if (broken) return;
  for (const [cy, k] of [[y - 4, 1.35], [y + 16, 1.18]] as const) card(q, () => cut(q, box(x - (w * (k - 1)) / 2, cy, w * k, 20), 1.6, cy + x), mix(c.body, c.lit, 0.24), 8);
}

/** A pointed window or doorway, as a hole. */
export function lancet(q: Ctx, x: number, y: number, w: number, h: number): void {
  const m = x + w / 2;
  q.moveTo(x, y + h);
  q.lineTo(x, y + w * 0.75);
  q.quadraticCurveTo(x + w * 0.04, y + w * 0.24, m, y);
  q.quadraticCurveTo(x + w * 0.96, y + w * 0.24, x + w, y + w * 0.75);
  q.lineTo(x + w, y + h);
  q.closePath();
}

/** Clouds are scallops of card, one row on another, each with its own curls cut in. */
export function cloud(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  const n = Math.max(3, Math.round(w / 74));
  const puffs = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const s = Math.sin(u * Math.PI) ** 0.6;
    return [x + u * w, y - h * 0.3 * s * (0.6 + r() * 0.7), Math.max(16, (w / n) * (0.62 + r() * 0.36) * (0.6 + s * 0.5))] as const;
  });
  const trace = () => {
    puffs.forEach(([px, py, pr], i) => blob(q, px, py, pr, 3, i * 7 + x));
    cut(q, box(x + w * 0.05, y - h * 0.1, w * 0.9, h * 0.42), 5, x + y, 30);
  };
  // All one piece, so the puffs are joined and not cut out of one another.
  q.save();
  q.shadowColor = "rgb(0 0 0 / 0.26)";
  q.shadowBlur = 20 * scale;
  q.shadowOffsetX = 6 * scale;
  q.shadowOffsetY = 12 * scale;
  q.beginPath();
  trace();
  q.fillStyle = css(c.body);
  q.fill("nonzero");
  q.restore();
  q.save();
  q.beginPath();
  trace();
  q.clip("nonzero");
  q.beginPath();
  q.rect(x - 60, y - h * 2, w + 120, h * 4);
  over(q, "worn", 0.34);
  // Curls: a few arcs inside each puff, brighter to the left.
  for (const [px, py, pr] of puffs) {
    for (let k = 0; k < 3; k++) {
      q.strokeStyle = css(c.lit, 0.55 - k * 0.14);
      q.lineWidth = 3.4 - k * 0.8;
      q.beginPath();
      const s = pr * (0.86 - k * 0.22);
      for (let t = 0; t <= 12; t++) {
        const a = Math.PI * (1.02 + (t / 12) * (0.82 - k * 0.16));
        const rr = s + wander(px + t * 0.6 + k * 9) * 2.4;
        q.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      }
      q.stroke();
    }
  }
  marks(q, r, [x, y + h * 0.02, w, h * 0.34], w / 9, c.dim, 0.5, LEVEL, 44, 3);
  q.restore();
}

/** The line of the land. Joins up with itself at the edges. */
export function ridge(q: Ctx, r: Rand, c: Tones, y: number, amp: number, seed: number, lift = 18, strokes = 1): (x: number) => number {
  const f = (x: number) => {
    const a = (x / SIZE) * TAU;
    return y + Math.sin(a + seed) * amp * 0.55 + Math.sin(a * 2 + seed * 2.3) * amp * 0.32 + Math.sin(a * 5 + seed * 4.1) * amp * 0.1;
  };
  const trace = () => {
    q.moveTo(-60, SIZE + 80);
    for (let x = -60; x <= SIZE + 60; x += 14) q.lineTo(x, f(x) + wander(((x + SIZE) % SIZE) / 22 + seed * 11) * 2.6);
    q.lineTo(SIZE + 60, SIZE + 80);
    q.closePath();
  };
  card(q, trace, c.body, lift);
  inside(q, trace, () => {
    // Ploughed: furrows that follow the hill down.
    for (let k = 0; k < 9 * strokes; k++) {
      const down = 10 + k * (13 + k * 2.2);
      q.fillStyle = css(k % 3 ? c.dim : c.lit, 0.44 - k * 0.022);
      q.beginPath();
      for (let x = -40 + r() * 60; x < SIZE + 40; x += 40 + r() * 70) gouge(q, x, f(x) + down, Math.atan2(f(x + 30) - f(x), 30), 30 + r() * 54, 2.6 + r() * 1.6, 2);
      q.fill();
    }
  });
  return f;
}

/** A thorny arm, curling in on itself. Never red, so never dangerous. */
export function briar(q: Ctx, r: Rand, c: Tones, x: number, y: number, a: number, len: number, wide: number, curl: number): void {
  const pts: Pt[] = [];
  let [px, py, pa] = [x, y, a];
  const n = 46;
  for (let i = 0; i <= n; i++) {
    pts.push([px, py]);
    pa += (curl * (0.3 + (i / n) * 1.9)) / n;
    px += (Math.cos(pa) * len) / n;
    py += (Math.sin(pa) * len) / n;
  }
  const w = (i: number) => wide * (1 - i / n) ** 0.7 * 0.5 + 1.2;
  const side = (i: number): Pt => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n, i + 1)];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    return [-(by - ay) / d, (bx - ax) / d];
  };
  const trace = () => {
    for (let i = 0; i <= n; i++) {
      const [nx, ny] = side(i);
      const thorn = i % 5 === 2 && i < n - 4 ? wide * 0.62 * (1 - i / n) + 7 : 0;
      q.lineTo(pts[i][0] + nx * (w(i) + thorn), pts[i][1] + ny * (w(i) + thorn));
    }
    for (let i = n; i >= 0; i--) {
      const [nx, ny] = side(i);
      const thorn = i % 5 === 0 && i > 2 && i < n - 4 ? wide * 0.62 * (1 - i / n) + 7 : 0;
      q.lineTo(pts[i][0] - nx * (w(i) + thorn), pts[i][1] - ny * (w(i) + thorn));
    }
    q.closePath();
  };
  q.save();
  q.shadowColor = "rgb(0 0 0 / 0.4)";
  q.shadowBlur = 14 * scale;
  q.shadowOffsetX = 6 * scale;
  q.shadowOffsetY = 10 * scale;
  q.beginPath();
  trace();
  q.fillStyle = css(c.body);
  q.fill();
  q.restore();
  q.beginPath();
  trace();
  over(q, "worn", 0.3);
  // A lit edge down one side of it.
  q.fillStyle = css(c.lit, 0.6);
  q.beginPath();
  for (let i = 1; i < n - 3; i += 3) {
    const [nx, ny] = side(i);
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 2];
    const up = ny * -0.7 + nx * -0.7 > 0 ? 1 : -1;
    gouge(q, ax + nx * w(i) * 0.5 * up, ay + ny * w(i) * 0.5 * up, Math.atan2(by - ay, bx - ax), (len / n) * 2.6 * (0.8 + r() * 0.4), 1.8, 0);
  }
  q.fill();
}

/** A bell, the size of a room. */
export function greatBell(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(tilt);
  const trace = () => {
    q.moveTo(-s * 0.16, 0);
    q.quadraticCurveTo(-s * 0.46, s * 0.06, -s * 0.48, s * 0.5);
    q.quadraticCurveTo(-s * 0.5, s * 0.86, -s * 0.72, s * 1.02);
    q.lineTo(s * 0.72, s * 1.02);
    q.quadraticCurveTo(s * 0.5, s * 0.86, s * 0.48, s * 0.5);
    q.quadraticCurveTo(s * 0.46, s * 0.06, s * 0.16, 0);
    q.closePath();
  };
  q.strokeStyle = css(c.body);
  q.lineWidth = 7;
  q.beginPath();
  q.moveTo(0, 6);
  q.lineTo(-tilt * 60, -900);
  q.stroke();
  card(q, () => blob(q, 0, s * 1.06, s * 0.15, 1.5, x), c.dim, 6);
  card(q, trace, c.body, 18);
  inside(q, trace, () => {
    round(q, r, c, -s * 0.6, 0, s * 1.2, s);
    for (const [t, w] of [[0.2, 3], [0.74, 6], [0.8, 3], [0.92, 4]] as const) {
      q.fillStyle = css(c.lit, 0.45);
      q.fillRect(-s, s * t, s * 2, w);
    }
  });
  q.restore();
}

/** Clipped into a box, as trees are where he comes from. */
export function tree(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number): void {
  card(q, () => cut(q, [[x - s * 0.05, y], [x - s * 0.03, y - s], [x + s * 0.03, y - s], [x + s * 0.06, y]], 1.5, x), c.dim, 4);
  const crown = () => cut(q, box(x - s * 0.33, y - s * 1.4, s * 0.66, s * 0.74), s * 0.014, x * 0.3, 14);
  card(q, crown, c.body, 10);
  inside(q, crown, () => {
    marks(q, r, [x - s * 0.5, y - s * 1.6, s * 0.55, s], s / 3, c.lit, 0.6, () => -0.9, s * 0.16, 2.4);
    marks(q, r, [x, y - s * 1.4, s * 0.5, s], s / 3, c.dim, 0.5, () => -0.9, s * 0.18, 2.6);
  });
}

/** Four sides and a roof. */
export function house(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, lamp: number): void {
  const wall = () => cut(q, box(x, y - s, s, s + 30), 1.4, x);
  card(q, wall, c.body, 8);
  inside(q, wall, () => round(q, r, c, x, y - s, s, s + 20));
  card(q, () => cut(q, [[x - s * 0.14, y - s], [x + s * 0.5, y - s * 1.62], [x + s * 1.14, y - s]], 1.5, x + 9), c.dim, 7);
  // Lit, or, a good way from home, not.
  q.fillStyle = css(lamp ? mix(c.tint, c.th.haze, 0.35) : c.dim, lamp || 0.8);
  for (const i of [0, 1]) q.fillRect(x + s * (0.2 + i * 0.36), y - s * 0.7, s * 0.22, s * 0.26);
}

/** An empty frame, leaning. Somebody else's corners. */
export function frame(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, tilt: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(tilt);
  const w = s * 0.17;
  const trace = () => {
    cut(q, box(-s / 2, -s / 2, s, s), 2.6, x + s);
    cut(q, box(-s / 2 + w, -s / 2 + w, s - w * 2, s - w * 2), 2, x + s + 5);
  };
  card(q, trace, c.body, 16);
  inside(q, trace, () => {
    marks(q, r, [-s / 2, -s / 2, s, w], s / 12, c.lit, 0.55, LEVEL, 30, 2.2);
    marks(q, r, [-s / 2, -s / 2, w, s], s / 12, c.lit, 0.45, DROP, 30, 2.2);
    marks(q, r, [-s / 2, s / 2 - w, s, w], s / 8, c.dim, 0.6, LEVEL, 34, 2.8);
    marks(q, r, [s / 2 - w, -s / 2, w, s], s / 8, c.dim, 0.6, DROP, 34, 2.8);
  });
  q.restore();
}

export function beam(q: Ctx, r: Rand, c: Tones, x0: number, y0: number, x1: number, y1: number, w: number): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  q.save();
  q.translate(x0, y0);
  q.rotate(a);
  const trace = () => cut(q, box(0, -w / 2, len, w), 2.4, x0 + y1);
  card(q, trace, c.body, 18);
  inside(q, trace, () => {
    const up = Math.cos(a) >= 0 ? -1 : 1;
    marks(q, r, [0, up < 0 ? -w / 2 : w * 0.2, len, w * 0.3], len / 16, c.lit, 0.5, LEVEL, 60, 2);
    marks(q, r, [0, up < 0 ? w * 0.1 : -w / 2, len, w * 0.4], len / 9, c.dim, 0.55, LEVEL, 70, 3);
    // Knots.
    for (let i = 0; i < len / 260; i++) {
      const kx = 60 + r() * (len - 120);
      q.strokeStyle = css(c.dim, 0.6);
      q.lineWidth = 2;
      for (const k of [5, 9]) {
        q.beginPath();
        q.ellipse(kx, 0, k * 1.8, k * 0.8, 0, 0, TAU);
        q.stroke();
      }
    }
  });
  q.restore();
}

/** Cloth, hanging, in folds. */
export function drape(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, way: number): void {
  const trace = () => {
    q.moveTo(x, y);
    q.lineTo(x + w * way, y);
    for (let t = 0; t <= 16; t++) {
      const u = t / 16;
      q.lineTo(x + way * w * (1 - 0.42 * Math.sin(u * 2.5) + 0.06 * Math.sin(u * 19)), y + u * h);
    }
    q.lineTo(x, y + h);
    q.closePath();
  };
  card(q, trace, c.body, 22);
  inside(q, trace, () => {
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.4) / 9;
      q.fillStyle = css(i % 2 ? c.lit : c.dim, i % 2 ? 0.3 : 0.6);
      q.beginPath();
      for (let k = 0; k < 4; k++) gouge(q, x + way * w * u * (1 - 0.34 * Math.sin((k / 4) * 2.5)), y + (k * h) / 4 - 10, Math.PI / 2 + way * 0.05 * (k - 1.5), h / 3.4, 3 + r() * 5, 6 * way);
      q.fill();
    }
  });
}

/** Leaves on a hanging stem. */
export function vine(q: Ctx, r: Rand, c: Tones, x: number, y: number, len: number, s: number): void {
  const at = (t: number): Pt => [x + Math.sin(t * 3 + x) * 16 * t, y + t * len];
  q.strokeStyle = css(c.body);
  q.lineWidth = 4;
  q.beginPath();
  for (let i = 0; i <= 12; i++) q.lineTo(...at(i / 12));
  q.stroke();
  const n = Math.round(len / 24);
  for (let i = 1; i <= n; i++) {
    const [lx, ly] = at(i / n);
    const a = (i % 2 ? 0.5 : Math.PI - 0.5) + (r() - 0.5) * 0.5;
    q.fillStyle = css(i % 3 ? c.body : mix(c.body, c.lit, 0.35));
    q.beginPath();
    gouge(q, lx, ly, a, s * (0.8 + r() * 0.5), s * 0.42, 3);
    q.fill();
  }
}

/** Grass, close to, along the bottom. */
export function reeds(q: Ctx, r: Rand, c: Tones, x0: number, x1: number, y: number, tall: number): void {
  for (let x = x0; x < x1; x += 7 + r() * 9) {
    q.fillStyle = css(mix(c.body, r() < 0.3 ? c.lit : c.dim, r() * 0.5));
    q.beginPath();
    gouge(q, x, y + 10, -Math.PI / 2 + (r() - 0.5) * 0.6, tall * (0.45 + r() * 0.75), 3 + r() * 3, (r() - 0.5) * 34);
    q.fill();
  }
}

export function brokenPipe(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const trace = () => cut(q, [[-w / 2, -h / 2 + 20], [0, -h / 2 - 8], [w / 2, -h / 2 + 12], [w / 2, h / 2], [-w / 2, h / 2]], 2, x + y);
  card(q, trace, c.body, 14);
  inside(q, trace, () => {
    round(q, r, c, -w / 2, -h / 2, w, h);
    q.fillStyle = css(c.dim, 0.8);
    q.beginPath();
    q.moveTo(-w * 0.24, h * 0.24);
    q.lineTo(w * 0.24, h * 0.24);
    q.lineTo(w * 0.14, h * 0.1);
    q.lineTo(-w * 0.14, h * 0.1);
    q.fill();
  });
  q.restore();
}

export function shard(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  card(q, () => cut(q, [[-s, s * 0.2], [s * 0.2, -s * 0.5], [s, s * 0.1], [s * 0.1, s * 0.46]], 1.6, x), c.body, 10);
  q.fillStyle = css(c.lit, 0.5);
  q.beginPath();
  q.moveTo(-s, s * 0.2);
  q.lineTo(s * 0.2, -s * 0.5);
  q.lineTo(s * 0.1, -s * 0.06);
  q.fill();
  q.restore();
}

// --- signs of him ------------------------------------------------------------------------------------------------

/** So many points, from \`n\` upwards; and at four, no points at all. */
export function points(q: Ctx, x: number, y: number, R: number, n: number, a = -Math.PI / 2): void {
  const deep = n === 4 ? 0 : 0.56 + Math.min(0.24, n * 0.014);
  for (let i = 0; i < (deep ? n * 2 : n); i++) {
    const t = a + (n === 4 ? Math.PI / 4 : 0) + (i / (deep ? n * 2 : n)) * TAU;
    const s = deep && i % 2 ? R * deep : R;
    if (i) q.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
    else q.moveTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
  }
  q.closePath();
}

/** Somebody has been counting: in fives, and he has never needed more than eleven. */
export function tally(q: Ctx, c: Tones, x: number, y: number, n: number, h = 30): void {
  q.fillStyle = css(mix(c.lit, c.glow, 0.4), 0.9);
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [g, k] = [Math.floor(i / 5), i % 5];
    const gx = x + g * h * 1.6;
    if (k < 4) gouge(q, gx + k * h * 0.26, y + wander(i * 3 + x) * 3, Math.PI / 2 + wander(i + x) * 0.1, h, 4.4, 1);
    else gouge(q, gx - h * 0.2, y + h * 0.76, -0.5, h * 1.36, 4.4, 1);
  }
  q.fill();
}

/** Up the side of a door, the way you would measure a child. */
export function growth(q: Ctx, c: Tones, x: number, y: number, step: number, to: number, w: number): void {
  q.strokeStyle = q.fillStyle = css(c.lit, 0.95);
  q.lineWidth = 2.4;
  for (let n = 4; n <= to; n++) {
    const at = y - (n - 4) * step;
    q.beginPath();
    q.moveTo(x, at);
    q.lineTo(x + w, at + wander(n * 7) * 2);
    q.stroke();
    q.beginPath();
    points(q, x + w * 0.62, at - 13, 9, n);
    q.fill();
  }
}

/** Round the outside of six squares, all joined: as wide as three and as long as four. */
export const NET = [[-0.5, 0], [0.5, 0], [0.5, 2], [1.5, 2], [1.5, 3], [0.5, 3], [0.5, 4], [-0.5, 4], [-0.5, 2], [-1.5, 2], [-1.5, 1], [-0.5, 1]] as const;

/** Six squares, all joined. Nobody has said what it is for. */
export function net(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const trace = () => cut(q, NET.map(([u, v]) => [u * s, (v - 2) * s] as const), 1, x, 18);
  card(q, trace, mix(c.body, c.lit, 0.4), 8);
  q.strokeStyle = css(c.dim, 0.8);
  q.lineWidth = 1.6;
  q.setLineDash([4, 4]);
  q.strokeRect(-s / 2, -s, s, s);
  q.beginPath();
  q.moveTo(-s / 2, s);
  q.lineTo(s / 2, s);
  q.stroke();
  q.setLineDash([]);
  q.restore();
}

/** Folded flat and leaned against something. */
export function flats(q: Ctx, c: Tones, x: number, y: number, s: number, n: number, way = 1): void {
  for (let i = 0; i < n; i++) {
    const [dx, lean] = [x + way * i * s * 0.2, way * (0.24 + i * 0.06) * s];
    card(q, () => cut(q, [[dx + lean, y - s], [dx + lean + way * s * 0.09, y - s], [dx + way * s * 0.09, y], [dx, y]], 1, i + x), i % 2 ? c.body : mix(c.body, c.lit, 0.35), 5);
  }
}

/** A hole with corners, where somebody was. */
export function taken(q: Ctx, x: number, y: number, s: number, a = 0): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  cut(q, box(-s / 2, -s / 2, s, s), 1.2, x, 9);
  q.restore();
}

export function shears(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  for (const way of [1, -1]) {
    card(q, () => cut(q, [[way * -s * 0.1, 0], [way * s * 0.13, -s], [way * s * 0.05, 0]], 0.8, x), mix(c.body, c.lit, 0.6), 4);
    q.strokeStyle = css(c.body);
    q.lineWidth = s * 0.09;
    q.beginPath();
    q.ellipse(way * s * 0.17, s * 0.32, s * 0.12, s * 0.2, way * -0.4, 0, TAU);
    q.stroke();
  }
  q.restore();
}

/** Teeth all round, and a hole through the middle. */
export function crown(q: Ctx, x: number, y: number, w: number, n: number): void {
  const h = w * 0.62;
  q.moveTo(x - w / 2, y);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    q.lineTo(x - w * 0.58 + u * w * 1.16, y - h * (0.8 + 0.2 * Math.sin(u * Math.PI)));
    if (i < n - 1) q.lineTo(x - w * 0.5 + (u + 0.5 / (n - 1)) * w, y - h * 0.4);
  }
  q.lineTo(x + w / 2, y);
  q.closePath();
}
`,"src/game/render/draw.ts":`import { ACTS } from "../acts";
import type { Game } from "../game";
import { BONE, THEMES, css, mix, type RGB, type Theme } from "../palette";
import { PATHS } from "../path";
import { FAR, L, LANES, LANE_W, R, SIZE, SUN, T, laneX } from "../tuning";
import { bells } from "./bells";
import { foe } from "./court";
import { faces } from "./faces";
import { hanging } from "./hanging";
import { hazards, spikes, thorns, wheels } from "./hazards";
import { player, slash } from "./hero";
import { hud } from "./hud";
import { blob, halo, sheet, wander } from "./ink";
import { drawOrgan } from "./instruments";
import { kin } from "./kin";
import { core, king, shield } from "./king";
import { TAU, clamp, disc, easeOut, lerp, type Ctx } from "./pen";
import type { View } from "./plate";
import { drawSheet, drawSky, fit, isDay, prepare, printNext, reprint, snap, type Look } from "./scenery";
import { points, shots } from "./shots";
import { slabs, trail } from "./stage";
import { pipesOfWar, thread, warnings } from "./warnings";
import { word } from "./words";

export function draw(ctx: Ctx, g: Game, scale: number, alpha: number): void {
  const { fx, theme } = g;
  fit(scale, theme);
  ready(g);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.wall);
  ctx.fillRect(0, 0, SIZE, SIZE);
  const [sx, sy] = [fx.shakeX, fx.shakeY].map((v) => Math.round(v * scale) / scale);
  ctx.translate(sx, sy);

  const cx = lerp(g.cam.px, g.cam.x, alpha);
  const cy = lerp(g.cam.py, g.cam.y, alpha);
  const look = looking(g, cx, cy, sx, sy);
  // Nothing is clipped to the window. The wall goes on last, over whatever sticks out.
  through(ctx, g, (th) => room(ctx, g, th, from(g, th, look)));
  // The flash is behind everyone: the world whites out and the figures stay sharp against it.
  if (fx.flash > 0) {
    ctx.fillStyle = css(theme.text, Math.min(1, fx.flash * 1.4));
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  // The window stays where it is. The world goes past behind it.
  const above = g.scene === "fight" || !!g.road || g.scene === "turn";
  const behind = g.word && (!above || g.word.title);
  if (behind) word(ctx, g);
  pipesOfWar(ctx, g);
  ctx.save();
  ctx.translate(-cx, -cy);
  const view: View = { x0: cx, y0: cy, x1: cx + SIZE, y1: cy + SIZE };
  warnings(ctx, g);
  // On the road he is a long way off, and running.
  const away = g.king.here && g.scene !== "turn" && !!g.road;
  if (away) king(ctx, g, alpha);
  spikes(ctx, g, view);
  slabs(ctx, g, view);
  thorns(ctx, g, view);
  wheels(ctx, g, view, alpha);
  hazards(ctx, g, view, alpha);
  bells(ctx, g, view);
  if (g.road && g.slips > 1) trail(ctx, g, view);
  for (const f of g.foes) foe(ctx, g, f, alpha);
  // His shots come out from under him.
  shots(ctx, g, alpha);
  if (g.king.here && !away) {
    thread(ctx, g, alpha);
    king(ctx, g, alpha);
    if (g.scene === "fight") shield(ctx, g, alpha);
  }
  kin(ctx, g, alpha);
  faces(ctx, g, alpha);
  if (g.core) core(ctx, g, alpha);
  points(ctx, g, alpha);
  streaks(ctx, g);
  player(ctx, g, alpha);
  slash(ctx, g, alpha);
  effects(ctx, g);
  ctx.restore();
  flyers(ctx, g);
  through(ctx, g, (th) => {
    const v = from(g, th, look);
    drawSheet(ctx, th, "front", v);
    hanging(ctx, g, th, "front", v);
    drawSheet(ctx, th, "close", v);
  });
  motes(ctx, g, cx + look.ox, cy + look.oy, true);
  if (g.word && !behind) word(ctx, g);
  if (g.shutter > 0) shutters(ctx, g);
  surround(ctx, g, scale);

  if (g.scene !== "title") hud(ctx, g);
}

/** Where you are in the room, a little behind where you really are. */
let leanX = 0;
let leanY = 0;
let since = 0;
/** What the scenery needs to know. */
function looking(g: Game, cx: number, cy: number, sx: number, sy: number): Look {
  const { player: p, road, time } = g;
  const k = 1 - Math.exp(-4 * clamp(time - since));
  since = time;
  leanX += ((road ? 0 : (p.x - 500) / 460) - leanX) * k;
  leanY += ((road ? 0 : (p.y - 600) / 460) - leanY) * k;
  const long = road ? road.path.long * (road.path.dx + road.path.dy) : 0;
  return { cx, cy, ox: g.gone.x, oy: g.gone.y, time, sx, sy, nx: leanX, ny: leanY, up: g.staged, leaving: false, long };
}
/** The place being left folds away again. Not at the end: there the light only changes. */
const from = (g: Game, th: Theme, v: Look): Look => (g.wipe?.from !== th ? v : g.theme === THEMES.light ? { ...v, up: 99 } : { ...v, leaving: true });

/** Once for the place we are in; twice, one inside a spreading circle, when it is turning into another. */
function through(ctx: Ctx, g: Game, paint: (th: Theme) => void): void {
  if (!g.wipe) {
    paint(g.theme);
    return;
  }
  const { x, y, r, from } = g.wipe;
  paint(from);
  ctx.save();
  ctx.beginPath();
  if (r > 0) blob(ctx, x, y, r, 9, 3);
  ctx.clip();
  paint(g.theme);
  ctx.restore();
}

/** Scenery is printed before anyone needs it, one sheet a frame, while there is something else to look at. */
let printed: Theme | null = null;
function ready(g: Game): void {
  if (g.theme !== printed) {
    printed = g.theme;
    prepare(g.theme, ...next(g.theme));
  }
  beat++;
  if (beat % 3 === 0 && reprint()) {
    printed = null;
    return;
  }
  // In the middle of anything, only while the world is holding its breath.
  const busy = g.scene === "fight" || g.scene === "path";
  if (busy ? g.held : beat % 4 === 0) printNext();
}
let beat = 0;
const ORDER: readonly Theme[] = [THEMES.light, ...ACTS.flatMap((a, i) => [a.theme, ...(ACTS[i + 1]?.corner === a.corner ? [] : PATHS[a.corner].themes)])];
const next = (th: Theme): Theme[] => {
  const i = ORDER.indexOf(th);
  return i < 0 ? [] : [...new Set(ORDER.slice(i + 1, i + 3))].filter((t) => t !== th);
};

/** Everything behind the fight, from the sky forward. */
function room(ctx: Ctx, g: Game, th: Theme, look: Look): void {
  ctx.save();
  // The sky is too far away to be shaken.
  ctx.translate(-look.sx, -look.sy);
  drawSky(ctx, th, g.sun);
  ctx.restore();
  drawSheet(ctx, th, "deep", look);
  drawSheet(ctx, th, "far", look);
  hanging(ctx, g, th, "far", look);
  organs(ctx, g, th, look, true);
  shafts(ctx, g, th);
  drawSheet(ctx, th, "mid", look);
  hanging(ctx, g, th, "mid", look);
  motes(ctx, g, look.cx + look.ox, look.cy + look.oy, false);
  organs(ctx, g, th, look, false);
  drawSheet(ctx, th, "near", look);
  hanging(ctx, g, th, "near", look);
}

/** What fills up as you play. On the road it is a part of the distance, and goes by as slowly as that does. */
function organs(ctx: Ctx, g: Game, th: Theme, look: Look, far: boolean): void {
  for (const o of [g.organWas, g.organ]) {
    if (!o || o.far !== far) continue;
    const [x, y] = [snap((o.home.x - look.cx) * FAR), snap((o.home.y - look.cy) * FAR)];
    ctx.save();
    ctx.translate(x - look.sx * 0.45, y - look.sy * 0.45);
    if (o === g.organ) drawOrgan(ctx, o, th, g.time, g.pulse, g.jolt, x, y);
    else drawOrgan(ctx, o, th, g.time, NONE, NONE, x, y);
    ctx.restore();
  }
}
const NONE = new Array<number>(16).fill(0);

const SUNLIT: RGB = [255, 251, 242];

/** Light from it, falling across everything that isn't close. */
function shafts(ctx: Ctx, g: Game, th: Theme): void {
  const day = isDay(th);
  const strength = (day ? 0.2 : 0.085) * clamp(g.sun / 120 + 0.25);
  ctx.save();
  ctx.translate(SUN.x, SUN.y);
  for (let i = 0; i < 5; i++) {
    const a = 0.34 + i * 0.27 + Math.sin(g.time * 0.11 + i * 2.2) * 0.04;
    const w = 0.035 + 0.03 * ((i * 7) % 3);
    ctx.fillStyle = css(day ? SUNLIT : mix(th.haze, BONE, 0.3), strength * (0.7 + 0.3 * Math.sin(g.time * 0.5 + i * 1.9)));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500);
    ctx.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500);
    ctx.fill();
  }
  ctx.restore();
}

/** Dust, near and far. The near ones are out of focus and go by faster. */
function motes(ctx: Ctx, g: Game, cx: number, cy: number, front: boolean): void {
  const { theme: th } = g;
  const wrap = (v: number) => ((v % 1080) + 1080) % 1080 - 40;
  const color = isDay(th) ? mix(th.slab, BONE, 0.3) : mix(th.haze, BONE, 0.5);
  const n = front ? 9 : 30;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(Math.sin(i * 12.9 + (front ? 4 : 1)) * 9973) % 1;
    const b = Math.abs(Math.sin(i * 78.2 + (front ? 9 : 2)) * 6151) % 1;
    const p = front ? 1.2 + a * 0.35 : 0.35 + b * 0.5;
    const x = wrap(a * 1080 + g.time * (6 + b * 12) + wander(g.time * 0.23 + i * 7) * 34 - cx * p);
    const y = wrap(b * 1080 - g.time * (5 + a * 9) + wander(g.time * 0.19 + i * 5) * 26 - cy * p);
    const s = front ? 15 + a * 17 : 1.3 + a * 2.1;
    const alpha = front ? 0.13 : 0.24 + 0.24 * Math.sin(g.time * 1.3 + i);
    if (front) halo(ctx, x, y, s, color, alpha);
    else {
      ctx.fillStyle = css(color, Math.max(0.03, alpha));
      disc(ctx, x, y, s);
      ctx.fill();
    }
  }
}

/** The window: a hole cut in a thick board, so everything in it is inside something. */
let depth: HTMLCanvasElement | null = null;
let hole: Path2D | null = null;
function surround(ctx: Ctx, g: Game, scale: number): void {
  if (!hole || depth?.width !== Math.round(SIZE * scale)) {
    hole = new Path2D();
    hole.rect(-60, -60, SIZE + 120, SIZE + 120);
    const e = (q: number, k: number) => wander(q / 27 + k * 31) * 2.3;
    hole.moveTo(L + e(1100, 0), SIZE + 60);
    for (let y = SIZE + 40; y > T; y -= 24) hole.lineTo(L + e(y, 0), y);
    for (let x = L; x < R; x += 24) hole.lineTo(x, T + e(x, 1));
    for (let y = T; y < SIZE + 60; y += 24) hole.lineTo(R + e(y, 2), y);
    hole.lineTo(R, SIZE + 60);
    hole.closePath();
    const [c, q] = sheet(SIZE * scale, SIZE * scale);
    q.scale(scale, scale);
    // Its shadow, thickest under the edges the light comes over.
    for (const [blur, dx, dy, a] of [[26, 10, 16, 0.7], [90, 0, 0, 0.5]] as const) {
      q.save();
      q.clip(hole, "nonzero");
      q.shadowColor = \`rgb(0 0 0 / \${a})\`;
      q.shadowBlur = blur * scale;
      // Drawn from off to one side, so that only the shadow of it lands here.
      q.shadowOffsetX = (3000 + dx) * scale;
      q.shadowOffsetY = dy * scale;
      q.translate(-3000, 0);
      q.fill(hole, "evenodd");
      q.restore();
    }
    q.globalCompositeOperation = "destination-out";
    q.fill(hole, "evenodd");
    depth = c;
  }
  ctx.globalAlpha = isDay(g.theme) ? 0.3 : 0.8;
  // There is none of it in the middle.
  const [e, k] = [Math.round(150 * scale), 1 / scale];
  const [w, h] = [depth.width, depth.height];
  for (const [x, y, dw, dh] of [[0, 0, e, h], [w - e, 0, e, h], [e, 0, w - e * 2, e]]) ctx.drawImage(depth, x, y, dw, dh, x * k, y * k, dw * k, dh * k);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.wall);
  ctx.fill(hole, "evenodd");
  ctx.strokeStyle = css(mix(g.wall, g.theme.text, 0.2), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke(hole);
}

function streaks(ctx: Ctx, g: Game): void {
  for (const s of g.fx.streaks) {
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    if (len < 4) continue;
    ctx.save();
    ctx.translate(s.x1, s.y1);
    ctx.rotate(Math.atan2(s.y1 - s.y0, s.x1 - s.x0));
    const h = 28 * s.life;
    ctx.fillStyle = css(s.color, 0.45 * s.life);
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(-len * (0.4 + 0.6 * s.life), 0);
    ctx.lineTo(0, h / 2);
    ctx.fill();
    ctx.restore();
  }
}

function effects(ctx: Ctx, g: Game): void {
  const { fx } = g;
  for (const r of fx.rings) {
    const t = r.life / r.max;
    ctx.strokeStyle = css(r.color, Math.min(1, t * 1.6));
    ctx.lineWidth = Math.max(0.5, r.width * t);
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.stroke();
  }
  for (const s of fx.shards) {
    const t = Math.min(1, (s.life / s.max) * 1.8);
    const c = Math.cos(s.a);
    const n = Math.sin(s.a);
    const l = (s.len / 2) * t;
    const w = (s.wide / 2) * t;
    ctx.fillStyle = css(s.color);
    ctx.beginPath();
    ctx.moveTo(s.x + c * l, s.y + n * l);
    ctx.lineTo(s.x - c * l - n * w, s.y - n * l + c * w);
    ctx.lineTo(s.x - c * l + n * w, s.y - n * l - c * w);
    ctx.fill();
  }
}

function flyers(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  for (const f of g.fx.flyers) {
    if (f.delay > 0) continue;
    const c = f.lane === null ? mix(g.ward.hue, BONE, 0.5) : mix(g.ward.hue, th.lit, 0.25);
    halo(ctx, f.x, f.y, 44, c, 0.5);
    ctx.fillStyle = css(c);
    disc(ctx, f.x, f.y, f.lane === null ? 10 - f.t * 3 : 7);
    ctx.fill();
  }
}

function shutters(ctx: Ctx, g: Game): void {
  ctx.fillStyle = css(g.wall);
  const h = SIZE - T;
  for (let i = 0; i < LANES; i++) {
    const t = clamp(g.shutter * 1.8 - (i / LANES) * 0.8);
    if (t > 0) ctx.fillRect(laneX(i) - 1, T - 8, LANE_W + 2, (h + 8) * easeOut(t));
  }
}
`,"src/game/render/faces.ts":`import type { Game } from "../game";
import { INK, css } from "../palette";
import { carton, leaf } from "./carton";
import { clamp, type Ctx } from "./pen";
import { scraps } from "./scraps";

/** The six: on a thread behind you, on their way to it, and what they were for. Drawn just behind you. */
export function faces(ctx: Ctx, g: Game, _alpha: number): void {
  const { faces: f, theme: th } = g;
  scraps(ctx, g);
  carton(ctx, g, f.carton);
  const { tail } = f;
  if (f.n && f.slack < 2) {
    ctx.save();
    ctx.globalAlpha = clamp((2 - f.slack) * 2);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tail.x[0], tail.y[0]);
    const end = f.slack ? 7 : f.on + 1;
    for (let i = 1; i <= end; i++) ctx.lineTo(tail.x[i], tail.y[i]);
    for (const [w, c] of [[4, css(th.wall, 0.45)], [1.4, css(th.text, 0.85)]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    for (let i = f.on + 1; i > 1; i--) {
      const [dx, dy] = [tail.x[i] - tail.x[i - 1], tail.y[i] - tail.y[i - 1]];
      // A little shadow, so that they are in front of whatever is behind them.
      ctx.fillStyle = css(INK, 0.35);
      ctx.fillRect(tail.x[i] - 4, tail.y[i] - 2, 11, 11);
      leaf(ctx, tail.x[i], tail.y[i], 12, Math.atan2(dy, dx) + 0.785, dx * 0.05 + i, 0);
    }
    ctx.restore();
  }
  for (const q of f.leaves) if (q.t > 0) leaf(ctx, q.x, q.y, q.size, q.a, q.turn, q.red);
}
`,"src/game/render/fold.ts":`import { BLOOD, BONE, INK, RED, mix, css, type RGB } from "../palette";
import { over, print } from "./ink";
import { TAU, clamp, polygon, type Ctx } from "./pen";

/** Folded paper: how anything made of it catches the light. */

/** The light is up and to the left, wherever the sun has got to. */
export const LIGHT = -2.36;
/** A face of folded paper: brighter towards the light, darker away from it. */
export const face = (color: RGB, a: number): RGB => {
  const k = Math.cos(a - LIGHT);
  return k > 0 ? mix(color, BONE, k * 0.24) : mix(color, BLOOD, -k * 0.62);
};
/** Its shadow on the scene behind. */
export function cast(ctx: Ctx, trace: () => void, x: number, y: number, dx = 9, dy = 14): void {
  ctx.save();
  ctx.translate(x + dx, y + dy);
  trace();
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.restore();
}
/** A shape with \`n\` sides, creased from the middle to each corner. \`turn\` is how it is lying. */
export function folded(ctx: Ctx, r: number, n: number, color: RGB, turn: number, a = 0): void {
  for (let i = 0; i < n; i++) {
    const [p, q] = [a + (i / n) * TAU, a + ((i + 1) / n) * TAU];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(p) * r, Math.sin(p) * r);
    ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    ctx.closePath();
    const c = face(color, (p + q) / 2 + turn);
    ctx.fillStyle = css(c);
    ctx.fill();
    // Closes the hairline between two faces.
    ctx.strokeStyle = css(c);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  polygon(ctx, r, n, a);
  over(ctx, "worn", 0.36);
}

// --- one square, folded into something -------------------------------------------------------------------------

/** Across, down, and towards you. */
export type V3 = [number, number, number];

/**
 * A square of paper and what it has been made into. Every corner of every crease is somewhere on the square, -1
 * to 1, and somewhere else on the thing; and it gets from one to the other at one of a few steps, the way you
 * would do it with your hands. So folding it up, undoing it, and the creases it keeps are all this one list.
 */
export interface Sheet {
  flat: V3[];
  bent: V3[];
  step: number[];
  steps: number;
  faces: [number, number, number][];
}

/** \`corners\` are x and y on the square, then x, y and z on the thing, then which step takes it from one to the other. */
export const sheetOf = (corners: readonly (readonly [number, number, number, number, number, number])[], faces: [number, number, number][]): Sheet => ({
  flat: corners.map(([x, y]) => [x, y, 0]),
  bent: corners.map(([, , x, y, z]) => [x, y, z]),
  step: corners.map((c) => c[5]),
  steps: Math.max(...corners.map((c) => c[5])) + 1,
  // All of them the same way up while it is flat.
  faces: faces.map(([a, b, c]) => ((corners[b][0] - corners[a][0]) * (corners[c][1] - corners[a][1]) > (corners[b][1] - corners[a][1]) * (corners[c][0] - corners[a][0]) ? [a, b, c] : [a, c, b])),
});

/** Where each step of it begins, 0 to 1, and how long each takes: the next has begun before the last is done. */
export const stepAt = (s: Sheet, k: number): number => 0.14 + (k / s.steps) * 0.7;
const LASTS = 0.2;

/** All of it, \`u\` of the way undone, starting from however it was holding itself. */
export function undone(s: Sheet, pose: readonly V3[], u: number): V3[] {
  const slack = clamp(u / 0.2);
  return pose.map((p, i) => {
    const [b, f] = [s.bent[i], s.flat[i]];
    const q = [p[0] + (b[0] - p[0]) * slack, p[1] + (b[1] - p[1]) * slack, p[2] + (b[2] - p[2]) * slack];
    // Turning over about a crease, seen from straight above, is this. It comes up towards you half way.
    const t = clamp((u - stepAt(s, s.step[i])) / LASTS);
    const k = (1 - Math.cos(t * Math.PI)) / 2;
    const up = Math.sin(t * Math.PI) * 0.5 * Math.hypot(f[0] - q[0], f[1] - q[1]) * (b[2] < 0 ? -1 : 1);
    return [q[0] + (f[0] - q[0]) * k, q[1] + (f[1] - q[1]) * k, q[2] * (1 - k) + up];
  });
}

/** The light again, now that things have a front to them. */
const SUN: V3 = [-0.52, -0.68, 0.52];

/**
 * Paper, a face at a time, the farthest first. It is \`color\` on the outside and paler inside. \`clean\` is how much
 * of his red has gone out of it, and then what shows is where it used to be folded.
 */
export function paper(ctx: Ctx, s: Sheet, at: readonly V3[], size: number, color: RGB, gap: RGB, clean = 0): void {
  const front = mix(color, BONE, clean);
  const back = mix(mix(color, BONE, 0.55), BONE, clean);
  const dark = mix(BLOOD, mix(BONE, INK, 0.4), clean);
  const faces = s.faces.map(([a, b, c]) => {
    const [p, q, r] = [at[a], at[b], at[c]];
    const [ux, uy, uz, vx, vy, vz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2], r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const way = nz < 0 ? -1 : 1;
    const k = ((nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * way) / (Math.hypot(nx, ny, nz) || 1) - SUN[2];
    const c0 = way > 0 ? front : back;
    return { p, q: way > 0 ? q : r, r: way > 0 ? r : q, z: p[2] + q[2] + r[2], c: k > 0 ? mix(c0, BONE, k * 0.62) : mix(c0, dark, Math.min(0.85, -k * 0.95)) };
  });
  faces.sort((a, b) => a.z - b.z);
  const all = new Path2D();
  for (const { p, q, r } of faces) {
    all.moveTo(p[0] * size, p[1] * size);
    all.lineTo(q[0] * size, q[1] * size);
    all.lineTo(r[0] * size, r[1] * size);
    all.closePath();
  }
  const under = (dx: number, dy: number, fill: string) => {
    ctx.translate(dx, dy);
    ctx.fillStyle = fill;
    ctx.fill(all);
    ctx.translate(-dx, -dy);
  };
  ctx.lineJoin = "round";
  under(5, 9, "rgb(0 0 0 / 0.26)");
  // Clear of whatever is behind it, and with a cut edge: it is thin, but it is not nothing.
  ctx.strokeStyle = css(gap);
  ctx.lineWidth = 6;
  ctx.stroke(all);
  under(0.8, 1.8, css(mix(dark, INK, 0.35)));
  ctx.lineWidth = 0.8;
  for (const { p, q, r, c } of faces) {
    ctx.beginPath();
    ctx.moveTo(p[0] * size, p[1] * size);
    ctx.lineTo(q[0] * size, q[1] * size);
    ctx.lineTo(r[0] * size, r[1] * size);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = css(c);
    ctx.fill();
    ctx.stroke();
  }
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.3;
  ctx.fillStyle = print(ctx, "worn");
  ctx.fill(all);
  ctx.globalAlpha = a;
  if (clean < 0.3) return;
  ctx.strokeStyle = css(RED, 0.4 * clean);
  ctx.lineWidth = 1;
  ctx.stroke(all);
}
`,"src/game/render/hanging.ts":`import type { Game } from "../game";
import { THEMES, css, mix, type RGB, type Theme } from "../palette";
import { Strand, type Breeze } from "../strand";
import { DT, SIZE } from "../tuning";
import { NET, crown, points, type Tones } from "./cutouts";
import { blob, rng, wander } from "./ink";
import { TAU, clamp, type Ctx } from "./pen";
import { PLACES } from "./places";
import { SPEED, along, onto, tones, type Look } from "./scenery";

/**
 * Whatever hangs in the scenery and moves by itself. It is tied to the sheet it belongs to, so it goes by with
 * it and stands up with it, and it leans in the same draught as everything else: less, and later, the farther
 * away it is. A handful to a place, each with a reason to be there, and none of it where a bell hangs.
 */
type Layer = "far" | "mid" | "near" | "front";

/** The wind where a thing is, and what moves it. */
interface Wind extends Breeze {
  time: number;
  /** How far the window has moved since the last tick. */
  dx: number;
  dy: number;
}
interface Thing {
  depth: Layer;
  /** Where it is tied. Nothing reaches more than half a window from there. */
  at: readonly [number, number];
  step(w: Wind): void;
  draw(ctx: Ctx, c: Tones): void;
  /** In the window, and not on the sheet. */
  loose?: boolean;
}

// --- paper -------------------------------------------------------------------------------------------------------

/** A piece of card: its shadow, the edge of it the light catches, and it. */
function piece(ctx: Ctx, c: Tones, trace: () => void, color: RGB, drop = 6): void {
  for (const [d, fill] of [[drop, \`rgb(0 0 0 / \${c.day ? 0.08 : 0.2})\`], [-1.4, css(mix(color, c.glow, 0.4))], [0, css(color)]] as const) {
    ctx.save();
    ctx.translate(d * 0.7, d);
    ctx.beginPath();
    trace();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }
}
function line(ctx: Ctx, s: Strand, color: RGB, w: number): void {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = w;
  ctx.beginPath();
  s.trace(ctx);
  ctx.stroke();
}
const last = (s: Strand): readonly [number, number] => [s.x[s.x.length - 1], s.y[s.y.length - 1]];

/** What may be on the end of a string. Drawn hanging from (0, 0). */
type Body = (ctx: Ctx, c: Tones) => void;

const tassel = (s: number): Body => (ctx, c) => {
  piece(ctx, c, () => {
    ctx.arc(0, s * 0.3, s * 0.3, 0, TAU);
    ctx.moveTo(-s * 0.2, s * 0.5);
    for (let i = 0; i <= 5; i++) ctx.lineTo(-s * 0.42 + (i / 5) * s * 0.84, s * (i % 2 ? 1.36 : 1.5));
    ctx.lineTo(s * 0.2, s * 0.5);
  }, mix(c.body, c.lit, 0.4), 4);
};
/** A shape with so many sides, or points. */
const token = (n: number, s: number): Body => (ctx, c) => piece(ctx, c, () => points(ctx, 0, s, s, n), mix(c.body, c.lit, 0.5), 5);
/** Out. */
const lamp = (s: number): Body => (ctx, c) => {
  piece(ctx, c, () => blob(ctx, 0, s, s * 0.8, 1, s, 1.1), mix(c.body, c.lit, 0.3));
  ctx.strokeStyle = css(c.dim, 0.8);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const k of [0.25, 0.62]) ctx.ellipse(0, s, s * 0.8 * k, s * 0.86, 0, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = css(c.dim);
  ctx.fillRect(-s * 0.3, s * 0.06, s * 0.6, s * 0.14);
  ctx.fillRect(-s * 0.3, s * 1.8, s * 0.6, s * 0.14);
};
const sandbag = (s: number): Body => (ctx, c) => {
  piece(ctx, c, () => {
    ctx.moveTo(-s * 0.16, 0);
    ctx.quadraticCurveTo(-s * 0.7, s * 1.1, -s * 0.5, s * 1.7);
    ctx.quadraticCurveTo(0, s * 1.94, s * 0.5, s * 1.7);
    ctx.quadraticCurveTo(s * 0.7, s * 1.1, s * 0.16, 0);
  }, mix(c.body, c.lit, 0.24));
};
const shears = (s: number): Body => (ctx, c) => {
  ctx.lineWidth = s * 0.1;
  for (const way of [1, -1]) {
    piece(ctx, c, () => {
      ctx.moveTo(way * -s * 0.06, s * 0.6);
      ctx.lineTo(way * s * 0.2, s * 2);
      ctx.lineTo(way * s * 0.1, s * 0.6);
    }, mix(c.body, c.lit, 0.6), 4);
    ctx.strokeStyle = css(c.body);
    ctx.beginPath();
    ctx.ellipse(way * s * 0.18, s * 0.28, s * 0.14, s * 0.26, way * 0.4, 0, TAU);
    ctx.stroke();
  }
};
const net = (s: number): Body => (ctx, c) => {
  piece(ctx, c, () => {
    for (const [i, [x, y]] of NET.entries()) {
      if (i) ctx.lineTo(x * s, y * s);
      else ctx.moveTo(x * s, y * s);
    }
    ctx.closePath();
  }, mix(c.body, c.lit, 0.45), 5);
  ctx.strokeStyle = css(c.dim, 0.8);
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.rect(-s / 2, s, s, s);
  ctx.moveTo(-s / 2, s * 3);
  ctx.lineTo(s / 2, s * 3);
  ctx.stroke();
  ctx.setLineDash([]);
};
/** A frame, and him in it. Or not him any more, or only the back of it. */
const portrait = (s: number, n: number | "turned" | "empty"): Body => (ctx, c) => {
  const [w, h] = [s * 0.86, s];
  ctx.strokeStyle = css(c.dim, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, s * 0.24);
  ctx.lineTo(0, 0);
  ctx.lineTo(w * 0.3, s * 0.24);
  ctx.stroke();
  const [x, y] = [-w / 2, s * 0.24];
  const wood = mix(c.body, c.lit, 0.55);
  piece(ctx, c, () => {
    ctx.rect(x, y, w, h);
    if (n === "empty") for (const [px, py] of [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]) ctx.lineTo(x + w * (0.14 + 0.72 * px), y + h * (0.12 + 0.76 * py));
  }, wood, 7);
  if (n === "empty") return;
  ctx.fillStyle = css(n === "turned" ? mix(c.body, c.lit, 0.25) : c.dim);
  ctx.fillRect(x + w * 0.12, y + h * 0.1, w * 0.76, h * 0.8);
  ctx.fillStyle = css(wood);
  if (n === "turned") {
    // Stretchers, and the wedges in the corners.
    ctx.fillRect(x, y + h * 0.46, w, h * 0.08);
    ctx.fillRect(x + w * 0.46, y, w * 0.08, h);
    return;
  }
  ctx.beginPath();
  points(ctx, 0, y + h / 2, w * 0.31, n);
  ctx.fill();
  ctx.fillStyle = css(c.dim);
  ctx.beginPath();
  points(ctx, 0, y + h / 2, w * 0.1, 4);
  ctx.fill();
};
const scrap = (s: number, seed: number): Body => (ctx, c) => piece(ctx, c, () => {
  for (let i = 0; i < 5; i++) ctx.lineTo(wander(seed + i * 3) * s * 0.3 + (i < 2 ? -1 : 1) * s * 0.4, [0, 1.3, 1, 1.5, 0.1][i] * s);
  ctx.closePath();
}, mix(c.body, c.lit, 0.3), 4);

// --- things ------------------------------------------------------------------------------------------------------

/** Something on the end of a string. */
function hung(depth: Layer, x: number, y: number, len: number, body: Body | null, wide = 2.4, gravity = 1100): Thing {
  const n = Math.max(4, Math.round(len / 34));
  const s = new Strand(x, y, n, len / (n - 1), 0.985);
  return {
    depth,
    at: [x, y],
    step: (w) => s.step(x, y, DT, w, gravity),
    draw(ctx, c) {
      line(ctx, s, mix(c.body, c.lit, 0.4), wide);
      if (!body) return;
      ctx.save();
      ctx.translate(...last(s));
      ctx.rotate(s.lean - Math.PI / 2);
      body(ctx, c);
      ctx.restore();
    },
  };
}

/** Something that swings from one nail, and never quite straight. */
function nailed(depth: Layer, x: number, y: number, body: Body, crooked = 0): Thing {
  let [a, v] = [crooked, 0];
  return {
    depth,
    at: [x, y],
    step(w) {
      const [ax, ay] = w.at(x, y + 50);
      v += (-70 * (a - crooked) - 1.7 * v - (ax + ay * 0.3) * 0.011) * DT;
      a += v * DT;
    },
    draw(ctx, c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      body(ctx, c);
      ctx.restore();
    },
  };
}

type Wash = "flag" | "square" | "shirt" | "net" | "lamp" | "gap";
/** Somebody's washing, or what is left of a party. */
function strung(depth: Layer, [x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number], slack: number, wash: readonly Wash[], size: number): Thing & { s: Strand } {
  const n = wash.length + 2;
  const s = new Strand(x0, y0, n, (Math.hypot(x1 - x0, y1 - y0) * slack) / (n - 1), 0.94);
  for (let i = 0; i < n; i++) {
    s.x[i] = x0 + ((x1 - x0) * i) / (n - 1);
    s.y[i] = y0 + ((y1 - y0) * i) / (n - 1);
  }
  const a = wash.map(() => 0);
  const v = wash.map(() => 0);
  return {
    depth,
    at: [(x0 + x1) / 2, (y0 + y1) / 2],
    s,
    step(w) {
      s.step(x0, y0, DT, w, 900, [x1, y1]);
      for (let i = 0; i < wash.length; i++) {
        const [ax, ay] = w.at(s.x[i + 1], s.y[i + 1] + size);
        v[i] += (-60 * a[i] - 3 * v[i] - ax * 0.034 - ay * 0.01) * DT;
        a[i] = Math.max(-1.6, Math.min(1.6, a[i] + v[i] * DT));
      }
    },
    draw(ctx, c) {
      line(ctx, s, mix(c.body, c.lit, 0.3), 2);
      for (const [i, w] of wash.entries()) {
        if (w === "gap") continue;
        ctx.save();
        ctx.translate(s.x[i + 1], s.y[i + 1]);
        ctx.rotate(a[i]);
        const color = mix(c.body, c.lit, 0.3 + (i % 3) * 0.16);
        const z = size;
        if (w === "lamp") lamp(z * 0.5)(ctx, c);
        else if (w === "net") net(z * 0.42)(ctx, c);
        else piece(ctx, c, () => {
          // Cloth trails behind itself.
          const t = v[i] * -z * 0.06;
          if (w === "flag") {
            ctx.moveTo(-z / 2, 0);
            ctx.lineTo(z / 2, 0);
            ctx.lineTo(t, z * 1.2);
          } else {
            const k = w === "shirt" ? 0.36 : 0.5;
            ctx.moveTo(-z * k, 0);
            if (w === "shirt") for (const [px, py] of [[-0.8, 0.3], [-0.66, 0.6], [-0.36, 0.42]]) ctx.lineTo(px * z, py * z);
            ctx.quadraticCurveTo(-z * k, z * 0.7, -z * k + t, z * 1.1);
            ctx.lineTo(z * k + t, z * 1.1);
            ctx.quadraticCurveTo(z * k, z * 0.7, z * k, z * 0.42);
            if (w === "shirt") for (const [px, py] of [[0.66, 0.6], [0.8, 0.3]]) ctx.lineTo(px * z, py * z);
            ctx.lineTo(z * k, 0);
          }
          ctx.closePath();
        }, color, 5);
        ctx.restore();
      }
    },
  };
}

/** Three shapes on two sticks, forever turning. */
function mobile(depth: Layer, x: number, y: number, len: number, s: number, sides: readonly number[]): Thing {
  const top = new Strand(x, y, 4, len / 3, 0.985);
  let [turn, v] = [0, 0.3];
  return {
    depth,
    at: [x, y],
    step(w) {
      top.step(x, y, DT, w);
      const [ax] = w.at(...last(top));
      v += (ax * 0.004 + (0.35 - v) * 0.5) * DT;
      turn += v * DT;
    },
    draw(ctx, c) {
      const [hx, hy] = last(top);
      const color = mix(c.body, c.lit, 0.5);
      line(ctx, top, color, 2);
      const tilt = (top.lean - Math.PI / 2) * 1.4 + Math.sin(turn * 1.7) * 0.06;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(tilt);
      ctx.strokeStyle = css(color);
      ctx.lineWidth = 3.4;
      const at = sides.map((_, i) => Math.cos(turn + (i * TAU) / sides.length) * s * 2.2);
      ctx.beginPath();
      ctx.moveTo(Math.min(...at), 0);
      ctx.lineTo(Math.max(...at), 0);
      ctx.stroke();
      sides.forEach((n, i) => {
        ctx.save();
        ctx.translate(at[i], 0);
        ctx.rotate(-tilt * 1.6);
        const drop = s * (0.9 + i * 0.7);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, drop);
        ctx.stroke();
        ctx.translate(0, drop);
        ctx.scale(Math.cos(turn * 1.6 + i * 2) * 0.9 + 0.1, 1);
        token(n, s * 0.62)(ctx, c);
        ctx.restore();
      });
      ctx.restore();
    },
  };
}

/** Round and round: a gear, or the sails of a mill. */
function wheel(depth: Layer, x: number, y: number, r: number, speed: number, kind: "gear" | "mill", n = 9): Thing {
  let [a, v] = [0, speed];
  return {
    depth,
    at: [x, y],
    step(w) {
      const push = kind === "mill" ? w.at(x, y)[0] * 0.002 : 0;
      v += (speed + push - v) * 1.5 * DT;
      a += v * DT;
    },
    draw(ctx, c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      const color = mix(c.body, c.lit, 0.3);
      if (kind === "gear") {
        piece(ctx, c, () => {
          for (let i = 0; i < n * 4; i++) {
            const t = ((i + 0.5) / (n * 4)) * TAU;
            const q = i % 4 < 2 ? r : r * 0.82;
            ctx.lineTo(Math.cos(t) * q, Math.sin(t) * q);
          }
          ctx.closePath();
          ctx.arc(0, 0, r * 0.52, 0, TAU, true);
        }, color, 4);
        ctx.strokeStyle = css(color);
        ctx.lineWidth = r * 0.12;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const t = (i / 3) * Math.PI;
          ctx.moveTo(Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.6);
          ctx.lineTo(-Math.cos(t) * r * 0.6, -Math.sin(t) * r * 0.6);
        }
        ctx.stroke();
      } else {
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          piece(ctx, c, () => {
            ctx.rect(-r * 0.03, 0, r * 0.06, r);
            ctx.rect(r * 0.03, r * 0.42, r * 0.44, r * 0.52);
          }, color, 3);
        }
      }
      ctx.restore();
    },
  };
}

/** It points whichever way the wind last blew. */
function vane(depth: Layer, x: number, y: number, s: number): Thing {
  let [a, v] = [0.4, 0];
  return {
    depth,
    at: [x, y],
    step(w) {
      const [ax] = w.at(x, y);
      v += (ax * 0.03 - Math.sin(a) * 1.4 - v * 0.9) * DT;
      a += v * DT;
    },
    draw(ctx, c) {
      const color = mix(c.body, c.lit, 0.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = css(color);
      ctx.fillRect(-2, -s, 4, s);
      ctx.translate(0, -s);
      ctx.scale(Math.cos(a), 1);
      piece(ctx, c, () => {
        for (const [px, py] of [[1, 0], [0.6, -0.24], [0.6, -0.07], [-0.6, -0.07], [-0.9, -0.3], [-0.9, 0.3], [-0.6, 0.07], [0.6, 0.07], [0.6, 0.24]]) ctx.lineTo(px * s, py * s);
        ctx.closePath();
      }, color, 3);
      ctx.fillStyle = css(color);
      ctx.beginPath();
      crown(ctx, 0, -s * 0.1, s * 0.5, 5);
      ctx.fill();
      ctx.restore();
    },
  };
}

/** Folded out of one sheet each. They sit where they like until something lands too hard. */
function birds(depth: Layer, perches: readonly (() => readonly [number, number])[], s: number): Thing {
  const all = perches.map((at, i) => ({ at, x: 0, y: 0, vx: 0, vy: 0, away: 0, face: i % 2 ? 1 : -1, bob: i * 1.7 }));
  let time = 0;
  return {
    depth,
    at: perches[0](),
    step(w) {
      ({ time } = w);
      for (const [i, b] of all.entries()) {
        const [px, py] = b.at();
        if (b.away <= 0) {
          [b.x, b.y] = [px, py];
          const [ax, ay] = w.at(px, py);
          if (Math.hypot(ax, ay) < 420) continue;
          b.away = 7 + i * 0.8;
          b.vx = (Math.sign(ax) || b.face) * (90 + i * 26);
          b.vy = -330 - i * 40;
          b.face = Math.sign(b.vx);
          continue;
        }
        b.away -= DT;
        // Back in, once it has been quiet for a bit, in a long glide.
        const home = clamp((3.2 - b.away) / 3.2);
        if (home === 0) {
          b.vy += (-150 - b.vy) * DT;
          b.vx += b.face * 60 * DT;
          b.x += b.vx * DT;
          b.y += b.vy * DT;
        } else {
          const u = home * home * (3 - 2 * home);
          b.x = px - b.face * (1 - u) * 520;
          b.y = py - Math.sin((1 - u) * 1.5) * 380;
          if (b.away <= 0) b.face *= -1;
        }
      }
    },
    draw(ctx, c) {
      for (const b of all) {
        const gliding = b.away < 1.6;
        const beat = Math.sin(time * (gliding ? 5 : 21) + b.bob) * (gliding ? 0.2 : 1);
        if (b.away > 0) bird(ctx, c, b.x, b.y, b.face, s, gliding ? 0.24 : -0.3, beat);
        else bird(ctx, c, b.x, b.y, b.face, s, Math.max(0, Math.sin(time * 0.9 + b.bob * 3) - 0.86) * 3, null);
      }
    },
  };
}

/** Folded, and with its wings folded too, or beating. */
function bird(ctx: Ctx, c: Tones, x: number, y: number, face: number, s: number, tilt: number, beat: number | null): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * s, s);
  ctx.rotate(tilt);
  ctx.fillStyle = css(mix(c.body, c.lit, 0.55));
  ctx.beginPath();
  // Tail, body, neck, beak.
  for (const [px, py] of [[-1.3, -0.9], [-0.4, -0.1], [0.4, -0.16], [0.86, -1.1], [1.26, -0.96], [0.98, -0.86], [0.6, 0], [0, 0.2]]) ctx.lineTo(px, py - 0.2);
  ctx.fill();
  ctx.fillStyle = css(mix(c.body, c.lit, 0.95));
  ctx.beginPath();
  ctx.moveTo(-0.44, -0.3);
  ctx.lineTo(0.42, -0.34);
  if (beat === null) ctx.lineTo(-0.96, -0.62);
  else ctx.lineTo(-0.3, -1.7 * beat - 0.3);
  ctx.fill();
  ctx.restore();
}

/** Some that were never going to stop here. */
function flock(depth: Layer, n: number, s: number): Thing {
  let t = 4;
  return {
    depth,
    at: [0, 0],
    loose: true,
    step: () => (t += DT),
    draw(ctx, c) {
      for (let i = 0; i < n; i++) {
        const u = ((t - i * 0.34) % 15) / 9;
        const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
        bird(ctx, c, -80 + u * 1200 - Math.abs(side) * 34, 620 - u * 420 + side * 34 + Math.sin(t * 1.4 + i) * 12, 1, s, -0.2, Math.sin(t * 15 + i * 1.9));
      }
    },
  };
}

/** Bits of paper, all over the window, taking their time. \`up\` if they are going slower than you are. */
function falling(depth: Layer, n: number, size: number, sides: readonly number[], speed: number, seed: number): Thing {
  const r = rng(seed);
  const all = Array.from({ length: n }, (_, i) => ({ x: r() * 1100 - 50, y: r() * 1100 - 50, vx: 0, a: r() * TAU, w: (r() - 0.5) * 2, s: size * (0.6 + r() * 0.8), n: sides[i % sides.length], ph: r() * 9 }));
  const wrap = (v: number) => ((((v + 50) % 1100) + 1100) % 1100) - 50;
  let time = 0;
  return {
    depth,
    at: [0, 0],
    loose: true,
    step(w) {
      ({ time } = w);
      for (const b of all) {
        const [ax, ay] = w.at(b.x, b.y);
        b.vx += (ax * 1.4 - b.vx * 1.6) * DT;
        b.x = wrap(b.x + (b.vx + Math.sin(time * 1.3 + b.ph) * 34) * DT - w.dx);
        b.y = wrap(b.y + (speed * (0.7 + b.s / size / 3) + ay * 0.3) * DT - w.dy);
        b.a += (b.w + b.vx * 0.02) * DT;
      }
    },
    draw(ctx, c) {
      for (const [shade, k] of [[mix(c.body, c.lit, 0.7), 0], [mix(c.body, c.lit, 1.2), 1]] as const) {
        ctx.fillStyle = css(shade);
        ctx.beginPath();
        for (const [i, b] of all.entries()) {
          if (i % 2 !== k) continue;
          // Turning over as they come.
          const flat = Math.cos(time * 1.7 + b.ph);
          const [co, si] = [Math.cos(b.a), Math.sin(b.a)];
          for (let j = 0; j < b.n; j++) {
            const t = (j / b.n) * TAU + Math.PI / 4;
            const [px, py] = [Math.cos(t) * b.s, Math.sin(t) * b.s * flat];
            const [qx, qy] = [b.x + px * co - py * si, b.y + px * si + py * co];
            if (j) ctx.lineTo(qx, qy);
            else ctx.moveTo(qx, qy);
          }
          ctx.closePath();
        }
        ctx.fill();
      }
    },
  };
}

/** It goes where it likes, and gets bigger the less of it there is. */
function smoke(depth: Layer, x: number, y: number, s: number): Thing {
  const all = Array.from({ length: 5 }, (_, i) => ({ t: i / 5, x: 0, i }));
  return {
    depth,
    at: [x, y],
    step(w) {
      const [ax] = w.at(x, y - 70);
      for (const b of all) {
        b.x += (14 + ax * 0.16) * b.t * DT;
        b.t += DT / 6;
        if (b.t > 1) [b.t, b.x] = [0, 0];
      }
    },
    draw(ctx, c) {
      for (const b of all) {
        ctx.fillStyle = css(mix(c.body, c.lit, 0.55), (1 - b.t) * clamp(b.t * 8) * 0.75);
        ctx.beginPath();
        blob(ctx, x + b.x + wander(b.t * 3 + b.i * 9) * 12, y - b.t * s * 9, s * (0.35 + b.t * 0.9), s * 0.12, b.i * 3);
        ctx.fill();
      }
    },
  };
}

/** Links, or planks: something heavy, in pieces, that used to reach the other side. */
function chain(depth: Layer, x: number, y: number, n: number, s: number, kind: "link" | "plank"): Thing {
  const gap = kind === "link" ? s * 1.5 : s;
  const t = new Strand(x, y, n, gap, 0.99);
  return {
    depth,
    at: [x, y],
    step: (w) => t.step(x, y, DT, w, 1500),
    draw(ctx, c) {
      const color = mix(c.body, c.lit, 0.3);
      if (kind === "plank") line(ctx, t, color, 2.4);
      ctx.strokeStyle = css(color);
      ctx.lineWidth = s * 0.3;
      for (let i = 1; i < n; i++) {
        ctx.save();
        ctx.translate((t.x[i] + t.x[i - 1]) / 2, (t.y[i] + t.y[i - 1]) / 2);
        ctx.rotate(Math.atan2(t.y[i] - t.y[i - 1], t.x[i] - t.x[i - 1]));
        if (kind === "link") {
          ctx.beginPath();
          ctx.ellipse(0, 0, s, i % 2 ? s * 0.5 : s * 0.12, 0, 0, TAU);
          ctx.stroke();
        } else if (i % 4 !== 3) {
          ctx.rotate(wander(i * 5 + x) * 0.3);
          piece(ctx, c, () => ctx.rect(-s * 0.2, -s * 0.9, s * 0.42, s * 1.8), color, 4);
        }
        ctx.restore();
      }
    },
  };
}

/** Leaves on a stem that is really moving. */
function creeper(depth: Layer, x: number, y: number, len: number, s: number): Thing {
  const n = Math.max(4, Math.round(len / 22));
  const t = new Strand(x, y, n, len / (n - 1), 0.97);
  return {
    depth,
    at: [x, y],
    step: (w) => t.step(x, y, DT, w, 700),
    draw(ctx, c) {
      line(ctx, t, c.body, 3.4);
      ctx.fillStyle = css(c.day ? mix(c.body, c.lit, 0.2) : c.body);
      ctx.beginPath();
      for (let i = 1; i < n; i++) {
        const a = Math.atan2(t.y[i] - t.y[i - 1], t.x[i] - t.x[i - 1]) + (i % 2 ? 1 : -1) * 0.95;
        const [ex, ey] = [t.x[i] + Math.cos(a) * s, t.y[i] + Math.sin(a) * s];
        const [nx, ny] = [-Math.sin(a) * s * 0.4, Math.cos(a) * s * 0.4];
        ctx.moveTo(t.x[i], t.y[i]);
        ctx.quadraticCurveTo((t.x[i] + ex) / 2 + nx, (t.y[i] + ey) / 2 + ny, ex, ey);
        ctx.quadraticCurveTo((t.x[i] + ex) / 2 - nx, (t.y[i] + ey) / 2 - ny, t.x[i], t.y[i]);
      }
      ctx.fill();
    },
  };
}

// --- where it all goes ---------------------------------------------------------------------------------------------

const sit = (x: number, y: number) => () => [x, y] as const;
const DOWNPOUR = (): Thing[] => [falling("far", 9, 9, [4, 3], 26, 5), falling("near", 6, 14, [4, 3, 5], 60, 8), flock("far", 5, 15)];

const RIGS = new Map<Theme, () => Thing[]>([
  [THEMES.light, () => [
    wheel("far", 420, 585, 58, 0.22, "mill"),
    ...[[80, 90], [140, 56], [704, 84], [776, 130], [838, 74], [908, 116], [962, 90]].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ]],
  [THEMES.one, () => [
    nailed("far", 372, 560, portrait(92, "turned"), 0.05),
    nailed("far", 650, 556, portrait(104, 5), -0.07),
    hung("near", 128, 40, 400, tassel(34), 5),
    hung("near", 872, 40, 330, tassel(34), 5),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => hung("front", 41 + i * 120, 66, 30, tassel(15), 3)),
  ]],
  [THEMES.up, () => [
    strung("far", [212, 640], [558, 610], 1.03, ["shirt", "square", "square", "shirt"], 38),
    strung("far", [636, 212], [788, 236], 1.05, ["square", "shirt"], 34),
    birds("near", [sit(104, 158), sit(900, 438), sit(890, 438)], 12),
    hung("near", 110, 534, 44, lamp(16)),
    hung("near", 890, 794, 60, lamp(16)),
  ]],
  [THEMES.upB, () => [
    vane("far", 171, 140, 44),
    vane("far", 775, 548, 50),
    hung("far", 171, 500, 210, tassel(18), 3),
    hung("far", 775, 950, 190, tassel(18), 3),
    birds("near", [sit(98, 629), sit(84, 629), sit(898, 129)], 12),
    hung("near", 104, 148, 90, null, 5, 500),
  ]],
  [THEMES.upC, () => [
    hung("mid", 160, 188, 150, sandbag(30), 3),
    hung("mid", 846, 688, 120, sandbag(30), 3),
    hung("near", 84, 380, 130, null, 5),
    hung("near", 916, 130, 170, null, 5),
  ]],
  [THEMES.two, () => [
    nailed("far", 884, 560, portrait(96, 7), 0.06),
    nailed("far", 136, 566, portrait(82, "turned"), -0.08),
    wheel("mid", 786, 780, 60, 0.35, "gear", 9),
    mobile("mid", 176, 70, 70, 34, [4, 5, 7]),
    hung("near", 872, 78, 120, shears(38)),
  ]],
  [THEMES.twoB, () => {
    const wire = strung("front", [-30, 74], [1030, 52], 1.003, Array<Wash>(9).fill("gap"), 10);
    return [
      smoke("mid", 93, 622, 16),
      smoke("mid", 901, 542, 18),
      vane("mid", 700, 790, 40),
      strung("near", [20, 236], [360, 60], 1.03, ["square", "shirt", "net", "square"], 40),
      wire,
      strung("front", [-30, 96], [1030, 88], 1.006, Array<Wash>(9).fill("gap"), 10),
      birds("front", [4, 6, 7, 9].map((i) => () => [wire.s.x[i], wire.s.y[i] - 2] as const), 14),
    ];
  }],
  [THEMES.right, () => [
    strung("mid", [788, 596], [1146, 646], 1.06, ["flag", "flag", "gap", "flag", "flag", "flag", "gap", "flag"], 24),
    birds("mid", [sit(136, 640), sit(152, 640), sit(780, 588)], 12),
    ...[[420, 80], [474, 120], [872, 90]].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ]],
  [THEMES.rightB, () => [
    strung("mid", [240, 690], [566, 670], 1.04, ["lamp", "lamp", "gap", "lamp"], 34),
    ...[[420, 80], [474, 120], [872, 90]].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ]],
  [THEMES.three, () => [
    nailed("far", 236, 420, portrait(92, 11), 0.2),
    hung("mid", 196, 262, 60, scrap(26, 3), 2, 500),
    hung("mid", 806, 236, 56, net(19), 2, 600),
    hung("front", 88, 300, 50, scrap(20, 9), 2, 500),
    falling("mid", 8, 7, [3], 36, 4),
  ]],
  [THEMES.threeB, () => [
    chain("mid", 218, 472, 9, 32, "plank"),
    chain("mid", 782, 472, 5, 32, "plank"),
    chain("near", 116, 0, 15, 15, "link"),
    chain("near", 880, 0, 10, 15, "link"),
    falling("far", 16, 5, [4], 40, 7),
    falling("near", 7, 7, [4], 76, 9),
  ]],
  [THEMES.threeC, () => [
    hung("mid", 170, 0, 170, portrait(96, "empty"), 2),
    hung("mid", 846, 0, 230, portrait(80, "empty"), 2),
    hung("near", 92, 0, 420, null, 2, 500),
    hung("near", 912, 0, 340, null, 2, 500),
    falling("far", 8, 4, [4], 16, 3),
  ]],
  [THEMES.down, DOWNPOUR],
  [THEMES.downB, DOWNPOUR],
  [THEMES.morning, DOWNPOUR],
]);

/** The places that are up, and what is hanging in each. */
const rigs = new Map<Theme, { things: Thing[]; time: number; cx: number; cy: number }>();

/** How much of the draught gets as far as each sheet. */
const FEELS: Record<Layer, number> = { far: 0.45, mid: 0.7, near: 1, front: 1.1 };

function step(g: Game, th: Theme, v: Look): Thing[] {
  let rig = rigs.get(th);
  if (!rig) {
    // As if it had been hanging there for a while.
    for (const old of rigs.keys()) if (old !== g.theme && old !== g.wipe?.from) rigs.delete(old);
    rig = { things: RIGS.get(th)!(), time: g.time - 3, cx: v.cx, cy: v.cy };
    rigs.set(th, rig);
  }
  const ticks = Math.min(180, Math.round((g.time - rig.time) / DT));
  if (ticks <= 0) return rig.things;
  const [dx, dy] = [(v.cx - rig.cx) / ticks, (v.cy - rig.cy) / ticks];
  [rig.time, rig.cx, rig.cy] = [g.time, v.cx, v.cy];
  // Not when the whole road has just been folded away.
  const jump = Math.hypot(dx, dy) > 200 ? 0 : 1;
  for (const t of rig.things) {
    const k = FEELS[t.depth];
    const [ox, oy] = t.loose ? [0, 0] : along(th, t.depth, v);
    const wind: Wind = {
      time: g.time,
      dx: dx * SPEED[t.depth] * jump,
      dy: dy * SPEED[t.depth] * jump,
      at(x, y) {
        // Whichever of them is in the window.
        const wx = x + ox + (x + ox < 0 && ox ? SIZE : 0);
        const wy = y + oy + (y + oy < 0 && oy ? SIZE : 0);
        const [ax, ay] = g.air.at(wx + v.cx, wy + v.cy);
        return [ax * k, ay * k];
      },
    };
    for (let i = 0; i < ticks; i++) t.step(wind);
  }
  return rig.things;
}

/** Called straight after each sheet is laid. */
export function hanging(ctx: Ctx, g: Game, th: Theme, depth: Layer, v: Look): void {
  const things = step(g, th, v);
  if (!things.some((t) => t.depth === depth)) return;
  const c = tones(th, depth);
  const { wrap } = PLACES.get(th)!;
  const [x, y] = along(th, depth, v);
  ctx.save();
  ctx.lineCap = "round";
  if (onto(ctx, th, depth, v)) {
    for (const t of things) {
      if (t.depth !== depth) continue;
      if (t.loose || !wrap) {
        t.draw(ctx, c);
        continue;
      }
      for (const o of [-SIZE, 0, SIZE]) {
        const [dx, dy] = wrap === "x" ? [x + o, 0] : [0, y + o];
        const from = wrap === "x" ? t.at[0] + dx : t.at[1] + dy;
        if (from < -450 || from > SIZE + 450) continue;
        ctx.save();
        ctx.translate(dx, dy);
        t.draw(ctx, c);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}
`,"src/game/render/hazards.ts":`import type { Game } from "../game";
import { PAGE, PUNCH, type Page, type Punch, type Shears } from "../hazards";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "../palette";
import { THORN } from "../path";
import type { Box } from "../player";
import { L, SIZE } from "../tuning";
import { box, cut, ink, over } from "./ink";
import { TAU, clamp, disc, lerp, type Ctx } from "./pen";
import { hash, seen, type View } from "./plate";
import { strings } from "./strings";

/** Everything red that was here before you were. */

/** One row of thorns, from (0, 0) along x, pointing up. No two are the same length. */
function row(ctx: Ctx, th: Theme, len: number, tall: number, from = 0): void {
  const n = Math.max(2, Math.round(len / 23));
  const w = len / n;
  const top = (i: number): [number, number] => [(i + 0.5) * w + (hash(i + from) - 0.5) * 6, -tall * (0.9 + hash(i * 3 + from + 1) * 0.16)];
  const fill = (color: RGB, half: 0 | 1, k: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y] = top(i);
      const [l, r] = [(i - 0.08) * w, (i + 1.08) * w];
      ctx.moveTo(x, y);
      // Bent a little, like something that grew.
      if (half) ctx.lineTo(lerp(x, (l + r) / 2 + 2, k), y * (1 - k) + 1);
      else ctx.quadraticCurveTo(lerp(x, l, k * 0.6) + 2, y * (1 - k * 0.55), lerp(x, l, k), y * (1 - k) + 1);
      ctx.lineTo(lerp(x, r, k), y * (1 - k) + 1);
      ctx.closePath();
    }
    ctx.fill();
  };
  const k = Math.min(0.66, 21 / tall);
  fill(th.spike, 0, 1);
  fill(mix(th.spike, [0, 0, 0], 0.3), 1, 1);
  fill(th.spikeTip, 0, k);
  fill(mix(th.spikeTip, BLOOD, 0.5), 1, k);
}

/** The thorns along the bottom of everything. */
export function spikes(ctx: Ctx, g: Game, v: View): void {
  if (g.rise < 0.01) return;
  const { theme: th } = g;
  const y = g.thorny + (1 - g.rise) * 90;
  if (y - 20 > v.y1) return;
  const first = Math.floor((v.x0 + L) / 23);
  // Another row behind, out of the light.
  ctx.save();
  ctx.translate(first * 23 - 11, y + 34);
  ctx.globalAlpha = 0.9;
  row(ctx, { ...th, spike: mix(th.spike, th.wall, 0.55), spikeTip: mix(th.spikeTip, th.wall, 0.62) }, 23 * 44, 56, first + 40);
  ctx.restore();
  // Thorns grow on something. Red all the way down would be a wall of danger where there is only a roof.
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, SIZE + 260);
  ink(ctx, th.slab, 0.4);
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, 62);
  ink(ctx, th.spike, 0.5);
  ctx.save();
  ctx.translate(first * 23, y + 41);
  row(ctx, th, 23 * 43, 51, first);
  ctx.restore();
}

const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 } as const;

export function thorns(ctx: Ctx, g: Game, v: View): void {
  for (const t of g.arena.thorns) {
    if (!seen(v, t.x - 10, t.y - 10, t.w + 20, t.h + 20)) continue;
    ctx.save();
    // Rooted in the face behind them.
    if (t.way === "u") ctx.translate(t.x, t.y + t.h);
    else if (t.way === "d") ctx.translate(t.x + t.w, t.y);
    else if (t.way === "r") ctx.translate(t.x, t.y);
    else ctx.translate(t.x + t.w, t.y + t.h);
    ctx.rotate(TURN[t.way]);
    row(ctx, g.theme, t.way === "u" || t.way === "d" ? t.w : t.h, THORN + 4, t.w + t.h);
    ctx.restore();
  }
}

// --- saws --------------------------------------------------------------------------------------------------------

/** Round, because they turn; toothed, because they bite. */
export function wheels(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { theme: th } = g;
  for (const w of g.arena.wheels) {
    const x = lerp(w.px, w.x, alpha);
    const y = lerp(w.py, w.y, alpha);
    const { ax = 0, ay = 0, orbit = 0 } = w.def;
    const span = Math.max(ax, ay, orbit * 2) + w.r + 20;
    const hx = w.def.x + w.ox;
    const hy = w.def.y + w.oy;
    if (!seen(v, hx - span, hy - span, span * 2, span * 2)) continue;
    // The slot it runs in.
    const track = () => {
      ctx.beginPath();
      if (orbit) ctx.arc(hx, hy, orbit, 0, TAU);
      else {
        ctx.moveTo(hx - ax, hy - ay);
        ctx.lineTo(hx + ax, hy + ay);
      }
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.5);
    ctx.lineWidth = 9;
    track();
    ctx.strokeStyle = css(th.text, 0.2);
    ctx.lineWidth = 2;
    track();
    const teeth = 11;
    const saw = (r: number, deep: number) => {
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.quadraticCurveTo(Math.cos(a + 0.1) * (r - deep), Math.sin(a + 0.1) * (r - deep), Math.cos(a + 0.2) * (r - deep), Math.sin(a + 0.2) * (r - deep));
      }
      ctx.closePath();
    };
    const r = w.r * (1.18 + w.kick * 0.12);
    ctx.save();
    ctx.translate(x + 7, y + 11);
    ctx.rotate(w.a);
    saw(r, 10);
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    ctx.rotate(w.a);
    saw(r + 6, 9);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
    ctx.fill();
    saw(r, 11);
    ink(ctx, mix(RED, BONE, clamp(w.kick * 3 - 2.2)), 0.42);
    ctx.restore();
    // The light stays where it is while it turns.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, TAU);
    ctx.clip();
    ctx.fillStyle = css(mix(RED, BONE, 0.4), 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, r, -2.9, -1.7);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.fillStyle = css(BLOOD, 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.1, 1.5);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
    disc(ctx, 0, 0, w.r * 0.54);
    ink(ctx, BLOOD, 0.4);
    ctx.rotate(w.a);
    ctx.fillStyle = css(mix(BLOOD, INK, 0.45));
    for (let i = 0; i < 4; i++) {
      disc(ctx, Math.cos((i * TAU) / 4) * w.r * 0.36, Math.sin((i * TAU) / 4) * w.r * 0.36, w.r * 0.075);
      ctx.fill();
    }
    disc(ctx, 0, 0, w.r * 0.17);
    ink(ctx, BONE, 0.2);
    ctx.restore();
  }
}

// --- things that move ----------------------------------------------------------------------------------------------

/**
 * They are all made the same way, so that you can tell which end bites without being told: red card with a
 * point to it, dark as blood underneath, and what holds it, or turns it, is cut from the same card as the walls.
 */
const BRIGHT = mix(RED, BONE, 0.4);

/** Card in the colours of the place: handles, posts and rivets. None of it hurts. */
function fitting(ctx: Ctx, th: Theme, k = 0): void {
  ink(ctx, mix(mix(th.slab, th.haze, 0.25), th.wall, k), 0.4);
}

function page(ctx: Ctx, g: Game, p: Page): void {
  const { theme: th } = g;
  const { x0, x1, y0 } = p.span;
  const [w, y] = [x1 - x0, y0 + PAGE.thorns + PAGE.h / 2];
  // It hangs from whichever wall is nearer.
  const left = x0 < 500;
  const u = clamp(p.t / PAGE.turn);
  // Half way over you see the whole of it. It goes a bit too far, and comes back.
  const a = Math.PI * (u < 1 ? u * u * (3 - 2 * u) : 1);
  const wag = p.t < PAGE.turn ? 0 : Math.exp(-6 * (p.t - PAGE.turn)) * Math.sin((p.t - PAGE.turn) * 24) * 0.05;
  const up = p.thorny ? -Math.cos(a) : Math.cos(a);
  const h = PAGE.h + Math.sin(a) * 52;
  ctx.save();
  ctx.translate(left ? x0 : x1, y + p.dip);
  ctx.rotate((left ? 1 : -1) * (wag + p.dip * 0.0016));
  const from = left ? 0 : -w;
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fillRect(from + 8, -h / 2 + 13, w, h);
  // \`up\` is 1 with the thorns on top, -1 with them underneath.
  ctx.save();
  ctx.translate(left ? from : 0, 0);
  if (up < 0) ctx.rotate(Math.PI);
  else ctx.translate(left ? 0 : -w, 0);
  ctx.translate(left && up < 0 ? -w : 0, -h / 2 + 2);
  row(ctx, th, w, Math.max(5, Math.abs(up) * (PAGE.thorns + 4)), w + p.span.y0);
  ctx.restore();
  ctx.beginPath();
  cut(ctx, box(from, -h / 2, w, h), 1.4, x0 * 0.01 + 3);
  ink(ctx, mix(th.slab, th.haze, 0.2 + 0.25 * Math.sin(a)), 0.4);
  if (h > PAGE.h + 4) {
    // The side the thorns grow out of goes by.
    ctx.beginPath();
    ctx.rect(from + 14, -h / 2 + 8, w - 28, h - 16);
    ctx.fillStyle = css(mix(RED, BLOOD, 0.5), 0.6 * Math.sin(a));
    ctx.fill();
    over(ctx, "shade", 0.4);
  }
  // The card side has the bright line on it that means you can stand there; the other is red to the root.
  const lip = (up < 0 ? -1 : 1) * (h / 2 - 2);
  ctx.fillStyle = css(mix(th.slab, th.edge, clamp(0.55 - up)));
  ctx.fillRect(from - 1, lip - 2.2, w + 2, 4.6);
  ctx.fillStyle = css(th.spike);
  ctx.fillRect(from + 4, -lip - 2, w - 8, 4);
  ctx.restore();
  // The rod it turns on, and the rings.
  const edge = left ? x0 : x1;
  const inward = left ? 1 : -1;
  for (const d of [22, 46]) {
    ctx.beginPath();
    ctx.ellipse(edge + inward * d, y + p.dip * 0.4, 6, 17 + Math.sin(a) * 18, 0, 0, TAU);
    ctx.lineWidth = 7;
    ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.8);
    ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = css(mix(th.haze, BONE, 0.45));
    ctx.stroke();
  }
}

/** One blade of the two, from the rivet along x, with its edge towards +y. */
function blade(ctx: Ctx, len: number, color: RGB, edge: RGB): void {
  ctx.beginPath();
  ctx.moveTo(-14, -15);
  ctx.quadraticCurveTo(len * 0.5, -21, len + 5, 1);
  ctx.quadraticCurveTo(len * 0.5, 14, -14, 17);
  ctx.closePath();
  ink(ctx, color, 0.42);
  ctx.beginPath();
  ctx.moveTo(18, 13);
  ctx.quadraticCurveTo(len * 0.5, 14, len + 5, 1);
  ctx.quadraticCurveTo(len * 0.5, 3, 18, 6);
  ctx.closePath();
  ctx.fillStyle = css(edge);
  ctx.fill();
}

function shears(ctx: Ctx, g: Game, s: Shears): void {
  const { theme: th } = g;
  const { len, a } = s.def;
  const { x, y } = s.at;
  const flat = Math.abs(Math.cos(a)) > 0.5;
  if (flat) {
    // A post to hold it up.
    ctx.beginPath();
    ctx.rect(x - 13, y, 26, SIZE);
    fitting(ctx, th, 0.35);
    over(ctx, "shade", 0.4);
  }
  if (s.warn) {
    // All of where they are about to be.
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, len + 4, a - s.wide - 0.05, a + s.wide + 0.05);
    ctx.closePath();
    ctx.fillStyle = css(AMBER, 0.12 + 0.16 * s.warn);
    ctx.fill();
    ctx.strokeStyle = css(AMBER, 0.9);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.arc(x, y, len + 4, a - s.wide, a + s.wide);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const shake = s.warn ? Math.sin(g.time * 90) * 0.012 * (0.4 + s.warn) : 0;
  const tone = (c: RGB) => mix(mix(c, AMBER, s.warn * 0.4), BONE, clamp(s.kick * 2 - 1.2));
  // Whichever is on top, or to the left, has the light on it.
  const lower = Math.cos(a) - Math.sin(a) > 0 ? 1 : -1;
  for (const shadow of [true, false]) {
    for (const k of [lower, -lower]) {
      ctx.save();
      ctx.translate(x + (shadow ? 9 : 0), y + (shadow ? 14 : 0));
      ctx.rotate(a + k * (s.gape * s.wide + 0.035) + shake * k + s.kick * 0.05 * Math.sin(s.kick * 20));
      ctx.scale(1, -k);
      // The handle goes the other way, on the other side.
      ctx.beginPath();
      ctx.moveTo(8, 12);
      ctx.quadraticCurveTo(-40, 18, -58, 6);
      ctx.ellipse(-92, 26, 44, 30, 0.35, -0.6, TAU - 0.6);
      ctx.ellipse(-92, 26, 27, 16, 0.35, 0, TAU, true);
      if (shadow) {
        ctx.fillStyle = "rgb(0 0 0 / .28)";
        ctx.fill("evenodd");
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(len * 0.5, -20, len + 5, 1);
        ctx.quadraticCurveTo(len * 0.5, 14, 0, 16);
        ctx.fill();
      } else {
        ctx.fillStyle = css(mix(mix(th.slab, th.haze, 0.25), th.wall, k === lower ? 0.3 : 0));
        ctx.fill("evenodd");
        // The lower one is in its own shade.
        blade(ctx, len, tone(k === lower ? mix(RED, BLOOD, 0.72) : RED), tone(k === lower ? mix(RED, BLOOD, 0.2) : BRIGHT));
      }
      ctx.restore();
    }
  }
  disc(ctx, x, y, 11);
  fitting(ctx, th);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.4));
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 4);
  ctx.lineTo(x + 6, y + 4);
  ctx.stroke();
}

function punch(ctx: Ctx, g: Game, p: Punch): void {
  const { theme: th } = g;
  const { x, y } = p;
  const paper = p.span.y1;
  const half = PUNCH.half;
  // The rail.
  ctx.beginPath();
  ctx.rect(p.span.x0 + 10, y + 16, p.span.x1 - p.span.x0 - 20, 12);
  fitting(ctx, th, 0.5);
  const foot = y + 98 + (paper - y - 98) * p.drop;
  if (p.mode === "warn" || (p.mode === "look" && p.t > 0.05)) {
    const sure = p.mode === "warn";
    const k = sure ? 0.5 + 0.5 * clamp(p.t / PUNCH.warn) : 0.35 * clamp(p.t * 2);
    if (sure) {
      ctx.fillStyle = css(AMBER, 0.1 + 0.14 * k);
      ctx.fillRect(x - half, foot, half * 2, paper - foot);
    }
    // The ring it will cut, closing in as it makes up its mind.
    const wide = sure ? 1 + 0.5 * (1 - clamp(p.t / 0.18)) : 1;
    ctx.strokeStyle = css(AMBER, sure ? 1 : k);
    ctx.lineWidth = sure ? 5 : 3;
    if (!sure) ctx.setLineDash([9, 9]);
    ctx.beginPath();
    ctx.ellipse(x, paper + 2, half * wide, 15 * wide, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const lean = Math.max(-0.12, Math.min(0.12, -p.vx * 0.0004)) + (p.mode === "warn" ? Math.sin(g.time * 80) * 0.008 : 0);
  ctx.save();
  ctx.translate(x, y + 20);
  ctx.rotate(lean);
  ctx.translate(-x, -y - 20);
  // The die: red, round, and sharp all along the bottom.
  const die = (dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(x - half + dx, y + 70 + dy);
    ctx.lineTo(x + half + dx, y + 70 + dy);
    ctx.lineTo(x + half + dx, foot - 13 + dy);
    const n = 8;
    for (let i = n; i > 0; i--) {
      const at = x - half + (i * half * 2) / n + dx;
      ctx.lineTo(at - half / n, foot + 2 + dy);
      ctx.lineTo(at - (half * 2) / n, foot - 13 + dy);
    }
    ctx.closePath();
  };
  die(9, 12);
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fill();
  die(0, 0);
  ink(ctx, mix(RED, AMBER, p.mode === "warn" ? 0.3 * clamp(p.t / PUNCH.warn) : 0), 0.42);
  // Round, so it is dark down one side and bright down the other.
  const tall = foot - 14 - (y + 70);
  ctx.fillStyle = css(BLOOD, 0.75);
  ctx.fillRect(x + half * 0.42, y + 70, half * 0.58, tall);
  ctx.fillStyle = css(BRIGHT, 0.7);
  ctx.fillRect(x - half * 0.8, y + 70, half * 0.2, tall);
  ctx.fillStyle = css(BLOOD);
  ctx.fillRect(x - half, foot - 22, half * 2, 7);
  // The cupboard it comes out of, with a lever that goes down as it does.
  ctx.beginPath();
  cut(ctx, box(x - 80, y, 160, 84), 1.6, 5);
  ctx.save();
  ctx.translate(9, 12);
  ctx.fillStyle = "rgb(0 0 0 / .25)";
  ctx.fill();
  ctx.restore();
  fitting(ctx, th);
  ctx.beginPath();
  cut(ctx, box(x - 66, y + 13, 132, 58), 1.4, 9);
  ctx.fillStyle = css(mix(th.slab, th.wall, 0.4));
  ctx.fill();
  over(ctx, "shade", 0.4);
  for (const [dx, dy] of [[-73, 7], [73, 7], [-73, 77], [73, 77]]) {
    disc(ctx, x + dx, y + dy, 3.6);
    ctx.fillStyle = css(mix(th.haze, BONE, 0.4));
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x - 52, y + 42);
  ctx.rotate(-0.5 + p.drop * 0.75 + (p.mode === "warn" ? -0.16 * clamp(p.t / PUNCH.warn) : 0));
  ctx.beginPath();
  cut(ctx, box(0, -7, 112, 14), 1.2, 2);
  fitting(ctx, th);
  disc(ctx, 112, 0, 13);
  fitting(ctx, th, 0.2);
  disc(ctx, 0, 0, 9);
  ink(ctx, mix(th.haze, BONE, 0.4), 0.2);
  ctx.restore();
  ctx.restore();
  const { chad } = p;
  if (!chad) return;
  // What it cut out, falling flat, and then not so flat.
  ctx.save();
  ctx.translate(chad.x + Math.sin(chad.a) * 14, chad.y);
  ctx.rotate(Math.sin(chad.a * 1.3) * 0.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, half - 3, 12 + Math.abs(Math.sin(chad.a)) * 36, 0, 0, TAU);
  ink(ctx, mix(BONE, th.slab, 0.2), 0.3);
  ctx.restore();
}

/** Blades, presses, pages, strings: whatever g.hazards has. Drawn between the ledges and the bells. */
export function hazards(ctx: Ctx, g: Game, v: View, _alpha: number): void {
  const near = ({ x0, y0, x1, y1 }: Box) => seen(v, x0 - 60, y0 - 60, x1 - x0 + 120, y1 - y0 + 200);
  const { pages, shears: pairs, punches } = g.hazards;
  for (const p of pages) if (near(p.span)) page(ctx, g, p);
  for (const s of pairs) if (near(s.span)) shears(ctx, g, s);
  for (const p of punches) if (near(p.span)) punch(ctx, g, p);
  strings(ctx, g, v);
}
`,"src/game/render/hero.ts":`import type { Game } from "../game";
import { BONE, INK, css, mix, type RGB } from "../palette";
import { halo, ink, over } from "./ink";
import { clamp, easeOut, lerp, type Ctx } from "./pen";

/** You. */

/** Two upright marks. You have them, and so did he. */
export function eyes(ctx: Ctx, x: number, y: number, s: number, lookX: number, lookY: number, open: number, color: RGB): void {
  const h = Math.max(2.6, 12 * open) * s;
  const w = (open < 0.3 ? 7.5 : 5.2) * s;
  ctx.fillStyle = css(color);
  for (const d of [-1, 1]) {
    // The far eye tucks in as the head turns.
    const ex = x + (d * (6.6 - Math.abs(lookX) * 0.9) + lookX * 6) * s;
    ctx.fillRect(ex - w / 2, y + (lookY * 5.5 - 1.5) * s - h / 2, w, h);
  }
}

/** Screwed up tight: the outer ends of them pulled in towards the middle. */
function squeezed(ctx: Ctx, x: number, y: number): void {
  ctx.strokeStyle = css(INK);
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(x + d * 11.5, y - 5.5);
    ctx.lineTo(x + d * 4.5, y - 1);
    ctx.lineTo(x + d * 11.5, y + 3.5);
  }
  ctx.stroke();
}

/** How a square of card is lying: bent, tipped so that you see its edge, one corner lifted. Everything in units of itself. */
export interface Pose {
  curlX: number;
  curlY: number;
  tipX: number;
  tipY: number;
  ear: number;
  /** Which way it is facing: the corner that lifts is the one behind. */
  face: number;
}
const FLAT: Pose = { curlX: 0, curlY: 0, tipX: 0, tipY: 0, ear: 0, face: 1 };

type Pt = [number, number];

/**
 * One square of thick card, four edges. An edge that has been lost is a side that has been bitten.
 * This is the health bar.
 */
export function square(ctx: Ctx, edges: readonly boolean[], mend: readonly number[], fill: RGB, line: RGB, size: number, pose: Pose = FLAT): void {
  const h = size / 2;
  const bite = size * 0.13;
  /** Where that much of the way across and down it really is. The middle leads and the ends come after. */
  const at = (u: number, v: number): Pt => [u * h + pose.curlX * (v * v - 0.35), v * h + pose.curlY * (u * u - 0.35)];
  const turn = (e: number, u: number, v: number): Pt => (e === 0 ? at(u, v) : e === 1 ? at(-v, u) : e === 2 ? at(-u, -v) : at(v, -u));
  // Clockwise from the top left. Straight sides need a few points as well, to bend at.
  const rim: Pt[] = [];
  for (let e = 0; e < 4; e++) {
    const cuts = edges[e] ? [-1, -0.5, 0, 0.5] : [-1, -0.62, -0.3, 0.02, 0.38, 0.66];
    for (const u of cuts) {
      const b = edges[e] || u === -1 ? 0 : ({ "-0.62": 0.9, "-0.3": 0.25, "0.02": 1.35, "0.38": 0.35, "0.66": 1 }[String(u)] ?? 0);
      rim.push(turn(e, u, -1 + (b * bite) / h));
    }
  }
  const trace = (dx = 0, dy = 0) => {
    ctx.beginPath();
    for (const [x, y] of rim) ctx.lineTo(x + dx, y + dy);
    ctx.closePath();
  };
  const { tipX, tipY } = pose;
  if (tipX || tipY) {
    // How thick it is: the same shape again behind, and everything in between.
    const side = mix(fill, INK, 0.52);
    ctx.fillStyle = css(side);
    ctx.strokeStyle = css(side);
    ctx.lineWidth = 1;
    trace(tipX, tipY);
    ctx.fill();
    ctx.beginPath();
    rim.forEach(([x, y], i) => {
      const [p, q] = rim[(i + 1) % rim.length];
      // Only the sides that are turned this way.
      if ((q - y) * tipX - (p - x) * tipY <= 0) return;
      ctx.moveTo(x, y);
      ctx.lineTo(p, q);
      ctx.lineTo(p + tipX, q + tipY);
      ctx.lineTo(x + tipX, y + tipY);
      ctx.closePath();
    });
    ctx.fill();
    ctx.stroke();
    // Layers, if you look closely.
    trace(tipX * 0.55, tipY * 0.55);
    ctx.strokeStyle = css(mix(fill, BONE, 0.25), 0.55);
    ctx.stroke();
  }
  trace();
  ink(ctx, fill, 0.3);
  // Folded once, corner to corner, and the crease still catches the light.
  ctx.save();
  ctx.clip();
  const [a, b, c] = [at(1, -1), at(1, 1), at(-1, 1)];
  const [mx, my] = at(0, 0);
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.quadraticCurveTo(mx * 2 - (a[0] + c[0]) / 2, my * 2 - (a[1] + c[1]) / 2, ...a);
  ctx.closePath();
  ctx.fillStyle = css(line === BONE ? INK : mix(fill, INK, 0.6), 0.2);
  ctx.fill();
  over(ctx, "shade", 0.3);
  if (pose !== FLAT) {
    ctx.beginPath();
    ctx.moveTo(...c);
    ctx.quadraticCurveTo(mx * 2 - (a[0] + c[0]) / 2, my * 2 - (a[1] + c[1]) / 2, ...a);
    ctx.strokeStyle = css(BONE, 0.2 + Math.min(0.5, (Math.abs(pose.curlX) + Math.abs(pose.curlY)) * 0.08));
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();
  const w = (size * 0.115) / h;
  for (let e = 0; e < 4; e++) {
    if (!edges[e]) continue;
    const fresh = clamp(1 - mend[e] / 0.5);
    const out = fresh * 0.3;
    ctx.fillStyle = css(mix(line, BONE, fresh));
    ctx.beginPath();
    for (const u of [-1, -0.5, 0, 0.5, 1]) ctx.lineTo(...turn(e, u * (1 + out), -1 - out));
    for (const u of [1, 0.5, 0, -0.5, -1]) ctx.lineTo(...turn(e, u * (1 + out), -1 + w));
    ctx.closePath();
    ctx.fill();
  }
  if (pose.ear > 0.04) dogEar(ctx, at, pose, fill, line);
}

/** The corner behind, up at the top, coming over towards you. */
function dogEar(ctx: Ctx, at: (u: number, v: number) => Pt, pose: Pose, fill: RGB, line: RGB): void {
  const d = -pose.face;
  const e = 0.18 + pose.ear * 0.66;
  const [p, q] = [at(d * (1 - e), -1), at(d, -1 + e)];
  const tip = at(d * (1 - e * (0.35 + pose.ear * 0.5)), -1 + e * (0.4 + pose.ear * 0.5));
  const corner = at(d, -1);
  // What is under it is the dark behind you.
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(corner[0] + d * 1.5, corner[1] - 1.5);
  ctx.lineTo(...q);
  ctx.closePath();
  ctx.fillStyle = css(mix(fill, INK, 0.72));
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(tip[0] + 1.5, tip[1] + 2.5);
  ctx.lineTo(...q);
  ctx.fillStyle = css(INK, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(...tip);
  ctx.lineTo(...q);
  ctx.closePath();
  ctx.fillStyle = css(mix(line, fill, 0.32));
  ctx.fill();
}

export function player(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p, theme: th } = g;
  for (const s of g.fx.ghosts) {
    const w = 40 * s.sx * (0.5 + 0.5 * s.life);
    const h = 40 * s.sy * (0.5 + 0.5 * s.life);
    ctx.fillStyle = css(th.player, 0.34 * s.life);
    ctx.fillRect(s.x - w / 2, s.y - h / 2, w, h);
  }
  if (p.dead || p.tucked) return;
  // Hurt: blink, but never vanish.
  const biting = g.scene === "fight" || g.scene === "path";
  const dim = p.invuln > 0 && p.invuln < 90 && biting && Math.floor(p.invuln * 14) % 2 === 0;
  const feet = p.ground ? 20 : 0;
  // Down to the last edge, it cannot quite keep still.
  const shiver = p.edgeCount === 1 && biting ? Math.sin(g.time * 70) * 0.9 : 0;
  halo(ctx, p.x, p.y, 96, th.player, 0.2);
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha) + 6, lerp(p.py, p.y, alpha) + feet - p.bob + 9);
  ctx.rotate(p.lean);
  ctx.scale(p.sx, p.sy);
  ctx.translate(0, -feet);
  ctx.rotate(p.roll);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fillRect(-20, -20, 40, 40);
  ctx.restore();
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha) + shiver, lerp(p.py, p.y, alpha) + feet - p.bob);
  ctx.rotate(p.lean);
  ctx.scale(p.sx, p.sy);
  ctx.translate(0, -feet);
  ctx.rotate(p.roll);
  ctx.globalAlpha = dim ? 0.45 : 1;
  // Turned over in the air, its edge is still on the side away from where it is going.
  const [c, s] = [Math.cos(p.roll + p.lean), Math.sin(p.roll + p.lean)];
  const pose: Pose = { curlX: p.curlX, curlY: p.curlY, tipX: p.tipX * c + p.tipY * s, tipY: p.tipY * c - p.tipX * s, ear: p.ear, face: p.face };
  ctx.fillStyle = css(mix(th.field, th.wall, 0.4), 0.9);
  ctx.beginPath();
  ctx.rect(-24, -24, 48, 48);
  ctx.rect(-23 + pose.tipX, -23 + pose.tipY, 46, 46);
  ctx.fill();
  square(ctx, p.edges, p.mend, p.dashing ? mix(th.player, BONE, 0.45) : th.player, th.playerEdge, 40, pose);
  if (p.wince > 0) squeezed(ctx, -p.curlX * 0.35, -p.curlY * 0.35);
  else eyes(ctx, -p.curlX * 0.35, -p.curlY * 0.35, 1, p.lookX, p.lookY, p.open, INK);
  ctx.restore();
}

/** One bone crescent, sweeping. Alternate swings alternate direction, and it grows with the melody. */
export function slash(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p } = g;
  const s = p.swing;
  if (!s) return;
  const t = clamp((s.t + alpha / 60) / 0.17);
  if (t >= 1) return;
  const base = s.dir === "up" ? -Math.PI / 2 : s.dir === "down" ? Math.PI / 2 : s.face > 0 ? 0 : Math.PI;
  const way = s.flip ? 1 : -1;
  const from = -1.35;
  const to = 1.25;
  const head = base + way * lerp(from, to, easeOut(t));
  const tail = base + way * lerp(from, to, clamp(t * 1.5 - 0.5) ** 1.5);
  const power = g.shown / g.ward.n;
  const r = 98 + power * 14;
  const blade = (color: RGB, thick: number, reach: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = lerp(tail, head, i / steps);
      ctx.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
    }
    // Thin at the tail, full at the head.
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const a = lerp(tail, head, u);
      const w = thick * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.62) * (1 - t * 0.55) * u;
      ctx.lineTo(Math.cos(a) * (reach - w), Math.sin(a) * (reach - w));
    }
    ctx.closePath();
    ctx.fill();
    // Dry at the edges, the way a brush is when it moves that fast.
    over(ctx, "drag", 0.4);
  };
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha));
  if (power > 0) blade(mix(g.theme.lit, g.ward.hue, power), 44 + power * 16, r + 5);
  blade(g.theme.text, 34 + power * 8, r);
  ctx.restore();
}
`,"src/game/render/hud.ts":`import { ACTS } from "../acts";
import type { Game } from "../game";
import { BONE, RED, css, mix } from "../palette";
import { L, R } from "../tuning";
import { square } from "./hero";
import { ink } from "./ink";
import { clamp, type Ctx } from "./pen";

/** In the wall above the window: your four edges, and the four sides of the world. No words. */
export function hud(ctx: Ctx, g: Game): void {
  if (g.scene === "ending" || g.scene === "home" || g.scene === "done" || (g.scene === "intro" && g.wipe)) return;
  const { theme: th, player: p } = g;
  ctx.save();
  ctx.translate(L + 13, 20);
  // On a nail and a thread, like the rest of it.
  const string = css(mix(g.wall, th.text, 0.5));
  ctx.fillStyle = string;
  ctx.fillRect(-0.75, -24, 1.5, 14);
  ctx.rotate(p.invuln > 0.6 && p.invuln < 9 ? Math.sin(g.time * 22) * 0.16 : Math.sin(g.time * 1.1) * 0.02);
  square(ctx, p.edges, p.mend, th.player, th.playerEdge, 24);
  ctx.restore();

  // The map is a square: up, right, down and home. You start at the bottom left of it.
  const h = 11;
  const at = (lap: number): [number, number] => {
    const side = Math.min(3, Math.floor(lap));
    const t = lap - side;
    return ([[-h, h - 2 * h * t], [-h + 2 * h * t, -h], [h, -h + 2 * h * t], [h - 2 * h * t, h]] as [number, number][])[side];
  };
  ctx.save();
  ctx.translate(R - 13, 20);
  ctx.fillStyle = string;
  ctx.fillRect(-0.75, -24, 1.5, 14);
  ctx.lineWidth = 3;
  ctx.lineCap = "square";
  ctx.strokeStyle = css(mix(g.wall, th.text, 0.22));
  ctx.strokeRect(-h, -h, h * 2, h * 2);
  ctx.strokeStyle = css(th.text);
  ctx.beginPath();
  ctx.moveTo(-h, h);
  for (let i = 1; i <= g.lap; i++) ctx.lineTo(...at(i));
  const [x, y] = at(g.lap);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = css(th.player);
  ctx.fillRect(x - 5, y - 5, 10, 10);
  ctx.restore();

  if (g.scene === "fight" && !g.road) health(ctx, g);
}

/** Seconds a piece of it takes to come down. */
const DROP = 1;

/**
 * What he has left, in as many pieces as he has shields. They hang from the top of the frame like everything else,
 * and one that is finished with breaks across the middle and comes down.
 */
function health(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  const { bars } = ACTS[g.act];
  const { hue } = g.ward;
  const gap = 12;
  const w = (400 - gap * (bars - 1)) / bars;
  const h = 14;
  const per = g.hpMax / bars;
  const solid = g.exposed ? 0 : g.shield;
  const lost = g.snapped < DROP ? Math.ceil(g.hp / per - 0.01) : -1;
  const knock = Math.exp(-g.snapped * 3.2) * Math.sin(g.snapped * 21);
  const thread = css(mix(g.wall, th.text, 0.5));
  const shape = (a: number, b: number) => {
    // Cut on the slant, like the ends of a ribbon.
    ctx.beginPath();
    ctx.moveTo(a * w + 3, -h / 2);
    ctx.lineTo(b * w + 3, -h / 2);
    ctx.lineTo(b * w - 3, h / 2);
    ctx.lineTo(a * w - 3, h / 2);
    ctx.closePath();
  };
  for (let i = 0; i < bars; i++) {
    const x = 300 + i * (w + gap);
    const [now, was] = [g.hp, g.hpWas].map((v) => clamp((v - i * per) / per));
    if (i === lost) {
      half(ctx, x, w, h, g.snapped, -1);
      half(ctx, x, w, h, g.snapped, 1);
    }
    const near = lost < 0 ? 0 : knock * Math.sign(i - lost || 1);
    ctx.save();
    ctx.translate(x, 21 + Math.abs(near) * 3);
    ctx.rotate(near * 0.05);
    ctx.fillStyle = thread;
    // Where it was, the threads are still up there.
    const cut = i > lost && now <= 0 ? 7 : 30;
    for (const u of [0.12, 0.88]) ctx.fillRect(u * w - 0.75, -30, 1.5, cut + 4);
    if (now > 0) {
      shape(0, 1);
      ink(ctx, mix(g.wall, th.text, 0.16), 0.3);
      if (was > now + 0.002) {
        shape(now, was);
        ctx.fillStyle = css(BONE);
        ctx.fill();
      }
      shape(0, now);
      ink(ctx, mix(RED, mix(g.wall, hue, 0.22), solid * 0.42), 0.45);
      shape(0, 1);
      ctx.strokeStyle = css(mix(mix(g.wall, th.text, 0.4), hue, solid), 0.5 + solid * 0.5);
      ctx.lineWidth = 1.5 + solid * 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** One end of a piece that has broken, on its way down past the window. */
function half(ctx: Ctx, x: number, w: number, h: number, t: number, side: number): void {
  // It takes a moment to notice.
  const fall = Math.max(0, t - 0.05 - (side > 0 ? 0.05 : 0));
  const k = clamp((DROP - t) / 0.25);
  ctx.save();
  ctx.translate(x + w * (0.5 + side * 0.25) + side * 26 * fall, 21 + 640 * fall * fall);
  ctx.rotate(side * (0.12 * Math.min(1, fall * 12) + 1.5 * fall));
  ctx.scale(k, k);
  const e = -side * w * 0.25;
  ctx.beginPath();
  ctx.moveTo(-e, -h / 2);
  ctx.lineTo(e, -h / 2);
  for (const [q, y] of [[7, -h / 6], [-4, h / 6], [5, h / 2]]) ctx.lineTo(e + q * side, y);
  ctx.lineTo(-e, h / 2);
  ctx.closePath();
  ink(ctx, mix(RED, BONE, clamp(1 - t / 0.2)), 0.45);
  ctx.restore();
}
`,"src/game/render/ink.ts":`import { css, type RGB } from "../palette";
import { TAU, type Ctx } from "./pen";

/**
 * Nothing here is a clean shape. Everything on screen is meant to look cut out of card with a knife and
 * printed off a block: edges that waver, ink that didn't take everywhere, gouge marks left in the
 * background, shadows where one sheet lies over another. It is all worked out here, from numbers.
 */

export function rng(seed: number): () => number {
  let s = (seed * 2654435761) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth wandering between -1 and 1, the same every time for the same place. */
const TABLE = (() => {
  const r = rng(77);
  return Float32Array.from({ length: 1024 }, () => r() * 2 - 1);
})();
export function wander(t: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return TABLE[i & 1023] * (1 - u) + TABLE[(i + 1) & 1023] * u;
}

/** Drawn again seven times a second, the way a pencil test is, so nothing is ever quite still. */
export const boil = (time: number): number => (Math.floor(time * 7) % 4) * 37;

export function sheet(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext("2d") as Ctx];
}

// --- edges ---------------------------------------------------------------------------------------------------

type Pt = readonly [number, number];

/** Along these points with a knife: straight enough, and never quite. Adds to the current path. */
export function cut(ctx: Ctx, pts: readonly Pt[], amp: number, seed: number, step = 26): void {
  const n = pts.length;
  let d = seed * 13.7;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % n];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const k = Math.max(1, Math.round(len / step));
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const o = wander(d + (t * len) / step) * amp;
      const x = ax + (bx - ax) * t + nx * o;
      const y = ay + (by - ay) * t + ny * o;
      if (i || j) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    d += len / step + 5.3;
  }
  ctx.closePath();
}

export const box = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Round, by hand. */
export function blob(ctx: Ctx, x: number, y: number, r: number, amp: number, seed: number, squash = 1): void {
  const n = Math.max(30, Math.min(96, Math.round(r / 2.2)));
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    // Comes back to where it began.
    const q = r + wander(seed * 9.1 + 4 + Math.cos(a) * 2.2 + 40) * amp + wander(seed * 5.3 + Math.sin(a) * 2.9 + 90) * amp;
    if (i) ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * squash);
    else ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q * squash);
  }
  ctx.closePath();
}

/** One stroke of the gouge: in, along, and out again. */
export function gouge(ctx: Ctx, x: number, y: number, a: number, len: number, w: number, bend = 0): void {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const [bx, by] = [x + c * len, y + s * len];
  const [mx, my] = [x + c * len * 0.55 - s * bend, y + s * len * 0.55 + c * bend];
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx - s * w, my + c * w, bx, by);
  ctx.quadraticCurveTo(mx + s * w, my - c * w, x, y);
}

// --- ink -----------------------------------------------------------------------------------------------------

function tile(size: number, paint: (px: Uint8ClampedArray, at: (x: number, y: number) => number) => void): HTMLCanvasElement {
  const [c, ctx] = sheet(size, size);
  const img = ctx.createImageData(size, size);
  paint(img.data, (x, y) => (((y + size) % size) * size + ((x + size) % size)) * 4);
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Noise that repeats every \`size\`, in lumps of \`cell\`. */
function lumps(size: number, cell: number, seed: number): (x: number, y: number) => number {
  const n = Math.round(size / cell);
  const r = rng(seed);
  const v = Float32Array.from({ length: n * n }, r);
  return (x, y) => {
    const gx = (x / size) * n;
    const gy = (y / size) * n;
    const i = Math.floor(gx);
    const j = Math.floor(gy);
    const u = gx - i;
    const w = gy - j;
    const q = (a: number, b: number) => v[((j + b) % n) * n + ((i + a) % n)];
    const s = u * u * (3 - 2 * u);
    const t = w * w * (3 - 2 * w);
    return (q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t;
  };
}

/** Where the ink took too well, and where it hardly took at all. */
function tooth(size: number, light: boolean, seed: number): HTMLCanvasElement {
  const r = rng(seed);
  const big = lumps(size, 96, seed + 1);
  const mid = lumps(size, 16, seed + 2);
  const small = lumps(size, 2.4, seed + 3);
  const long = lumps(size, 6, seed + 4);
  return tile(size, (px, at) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Specks gather where the block was low, and scuffs run the way it was wiped.
        const low = big(x, y) * 0.62 + mid(x, y) * 0.38;
        const speck = Math.max(0, small(x, y) * 0.8 + r() * 0.2 - (0.93 - low * 0.42)) * 4.2;
        const scuff = Math.max(0, long(x / 4, y * 2) - (1.08 - low * 0.42)) * 2.2;
        const a = Math.min(0.85, speck + scuff) + (low - 0.4) * 0.2 + (r() - 0.5) * 0.09;
        const i = at(x, y);
        px[i] = px[i + 1] = px[i + 2] = light ? 255 : 0;
        px[i + 3] = Math.max(0, Math.min(1, a)) * 255;
      }
    }
  });
}

/** Lines cut across the block, close together, each one a little drunk. */
function lines(size: number, gap: number, light: boolean, seed: number): HTMLCanvasElement {
  const [c, ctx] = sheet(size, size);
  const r = rng(seed);
  ctx.fillStyle = light ? "#fff" : "#000";
  ctx.beginPath();
  for (let k = -size; k < size * 2; k += gap) {
    for (let t = -r() * 40; t < size; ) {
      const len = 26 + r() * 60;
      const w = 0.9 + r() * 1.3;
      for (const dx of [0, size, -size]) gouge(ctx, k + t + dx + (r() - 0.5) * 1.6, size - t, -Math.PI / 4, len, w, (r() - 0.5) * 3);
      t += len * 0.72 + 5 + r() * 12;
    }
  }
  ctx.fill();
  return c;
}

/** Dragged sideways with a dry brush. */
function drag(size: number, light: boolean, seed: number): HTMLCanvasElement {
  const r = rng(seed);
  const rows = Float32Array.from({ length: size }, r);
  const long = lumps(size, 64, seed + 1);
  return tile(size, (px, at) => {
    for (let y = 0; y < size; y++) {
      const row = (rows[y] + rows[(y + 1) % size] + rows[(y + 2) % size]) / 3;
      for (let x = 0; x < size; x++) {
        const a = Math.max(0, row * 0.75 + long(x, (y * 6) % size) * 0.5 - 0.66) * 1.7;
        const i = at(x, y);
        px[i] = px[i + 1] = px[i + 2] = light ? 255 : 0;
        px[i + 3] = Math.min(1, a) * 255;
      }
    }
  });
}

type Kind = "worn" | "bare" | "shade" | "shine" | "drag" | "gleam";
const made = new Map<Kind, CanvasPattern>();
const RECIPE: Record<Kind, () => HTMLCanvasElement> = {
  /** Dark specks. */
  worn: () => tooth(512, false, 3),
  /** Pale ones. */
  bare: () => tooth(512, true, 8),
  /** Hatching. */
  shade: () => lines(256, 11, false, 5),
  shine: () => lines(256, 13, true, 6),
  drag: () => drag(256, false, 12),
  gleam: () => drag(256, true, 14),
};

/** Something to fill a shape with, over the top of its colour. */
export function print(ctx: Ctx, kind: Kind): CanvasPattern {
  let p = made.get(kind);
  if (!p) {
    p = ctx.createPattern(RECIPE[kind](), "repeat")!;
    made.set(kind, p);
  }
  return p;
}

/** Fill the current path with a colour, and then with how unevenly it went on. */
export function ink(ctx: Ctx, color: RGB, wear = 0.3, kind: Kind = "worn"): void {
  ctx.fillStyle = css(color);
  ctx.fill();
  if (wear <= 0) return;
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * wear;
  ctx.fillStyle = print(ctx, kind);
  ctx.fill();
  ctx.globalAlpha = a;
}

/** Over whatever has just been filled, without the colour. */
export function over(ctx: Ctx, kind: Kind, alpha: number): void {
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * alpha;
  ctx.fillStyle = print(ctx, kind);
  ctx.fill();
  ctx.globalAlpha = a;
}

// --- light ---------------------------------------------------------------------------------------------------

const halos = new Map<string, HTMLCanvasElement>();

/** Light coming off something. Soft, but with a grain to it, like chalk rubbed in with a thumb. */
export function halo(ctx: Ctx, x: number, y: number, r: number, color: RGB, alpha: number): void {
  if (alpha <= 0.004) return;
  const key = color.map((v) => v >> 3).join();
  let c = halos.get(key);
  if (!c) {
    const [made, q] = sheet(128, 128);
    const g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, css(color, (1 - i / 8) ** 2.1 * 0.96));
    q.fillStyle = g;
    q.fillRect(0, 0, 128, 128);
    const img = q.getImageData(0, 0, 128, 128);
    const n = rng(21);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] *= 0.72 + n() * 0.42;
    q.putImageData(img, 0, 0);
    if (halos.size > 40) halos.clear();
    halos.set(key, (c = made));
  }
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * Math.min(1, alpha);
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = a;
}
`,"src/game/render/instruments.ts":`import type { Organ } from "../game";
import { BONE, INK, css, mix, type RGB, type Theme } from "../palette";
import { FLOOR, L, R, SIZE, T } from "../tuning";
import { HEART } from "../ward";
import { blob, box, cut, gouge, halo, ink, over, wander } from "./ink";
import { isDay } from "./scenery";
import { TAU, clamp, disc, overshoot, type Ctx } from "./pen";

/**
 * The thing in the scene that fills up as you play. Ten of them, each with its own way of arriving, of
 * waiting, and of being lit. They hang between the scenery and the fight, and never get in front of it.
 */
interface Piece {
  i: number;
  n: number;
  x: number;
  y: number;
  /** 0 dark, 1 lit; and how recently it was struck. */
  on: number;
  hit: number;
  /** Knocked about. */
  jolt: number;
  /** 0 not here yet, 1 in place. */
  t: number;
}
interface Kit {
  ctx: Ctx;
  th: Theme;
  hue: RGB;
  time: number;
  /** Card nobody has lit, its light side and its dark side. */
  body: RGB;
  lit: RGB;
  dim: RGB;
  glow: number;
  /** How hard the hatching is cut. */
  hatch: number;
}

/** Seconds since it was struck: \`hit\` dies away at a known rate, so it is also a clock. */
const since = (p: Piece): number => (p.hit > 1e-12 ? -Math.log(Math.min(1, p.hit)) / 7 : 9);
/** To and fro since then, \`beats\` radians a second, dying away. Never starts with a jump. */
const ring = (p: Piece, beats: number, fade: number): number => {
  const t = since(p);
  return t > 6 / fade ? 0 : Math.sin(t * beats) * Math.exp(-t * fade);
};

const paint = (k: Kit, p: Piece, base = k.body): RGB => mix(mix(base, k.hue, p.on * 0.52), BONE, p.hit * 0.34);

/** Laid on what is behind it. */
function shadow(ctx: Ctx, trace: () => void, alpha: number, dx = 7, dy = 11): void {
  ctx.save();
  ctx.translate(dx, dy);
  ctx.beginPath();
  trace();
  ctx.fillStyle = \`rgb(0 0 0 / \${alpha})\`;
  ctx.fill();
  ctx.restore();
}

function part(k: Kit, trace: () => void, color: RGB, wear = 0.42): void {
  const { ctx } = k;
  shadow(ctx, trace, isDay(k.th) ? 0.09 : 0.26);
  ctx.beginPath();
  trace();
  ink(ctx, color, isDay(k.th) ? wear * 0.5 : wear);
}

/** What a pipe has to say for itself: three rings of paper steam, one after another. */
function puffs(k: Kit, p: Piece, top: number): void {
  const { ctx } = k;
  const t = since(p);
  if (t > 1.7) return;
  for (let i = 0; i < 3; i++) {
    const u = (t - i * 0.13) / 1.2;
    if (u <= 0 || u >= 1) continue;
    const y = top - 14 - (1 - (1 - u) ** 2) * (150 - i * 30);
    const r = 20 + u * 38 - i * 3;
    ctx.beginPath();
    ctx.ellipse(p.x + wander(i * 5 + u * 2 + p.i) * 16, y, r, r * 0.42, wander(p.i + i * 3 + u) * 0.3, 0, TAU);
    ctx.strokeStyle = css(mix(k.hue, BONE, 0.3), (1 - u) * 0.75);
    ctx.lineWidth = 11 * (1 - u) + 2;
    ctx.stroke();
  }
}

/** The light down one side of something round: a few long strokes, not a stripe. */
function shine(ctx: Ctx, x: number, y: number, h: number, w: number, color: RGB, seed: number): void {
  ctx.fillStyle = css(color, 0.62);
  ctx.beginPath();
  for (let i = 0, at = y; at < y + h; i++) {
    const len = Math.min(y + h - at, 90 + (wander(seed * 7 + i * 2.7) + 1) * 90);
    gouge(ctx, x + wander(seed * 3 + i) * w * 0.4, at, Math.PI / 2, len, w * (0.8 + wander(i * 5 + seed) * 0.3), 1);
    at += len + 12;
  }
  ctx.fill();
}

type Draw = (k: Kit, p: Piece[]) => void;

const SHAPES: Record<Organ["ward"]["shape"], Draw> = {
  /** Organ pipes, as tall as they sound. */
  pipes(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const w = Math.min(118, (R - L) / p.n - 12);
      const x = p.x - w / 2;
      const top = p.y - ring(p, 19, 4.5) * 40 + p.jolt + (1 - p.t) * (SIZE - p.y + 60);
      puffs(k, p, top);
      const c = paint(k, p);
      part(k, () => cut(ctx, box(x, top, w, SIZE - top + 40), 2, p.i * 5 + 3), c);
      // Round: light down one side, and shade down the other.
      shine(ctx, x + w * 0.15, top + 22, SIZE - top, w * 0.055, mix(c, BONE, 0.34), p.i);
      ctx.beginPath();
      ctx.rect(x + w * 0.58, top, w * 0.42, SIZE);
      over(ctx, "shade", 0.5 * k.hatch);
      // The lip, and the mouth it speaks out of.
      ctx.beginPath();
      cut(ctx, box(x - 5, top - 4, w + 10, 15), 1.4, p.i + 9);
      ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.hit * 0.6), 0.25);
      ctx.fillStyle = css(mix(k.dim, k.hue, p.on * 0.24 + p.hit * 0.4));
      ctx.beginPath();
      ctx.moveTo(x + w * 0.24, 812);
      ctx.quadraticCurveTo(p.x, 824, x + w * 0.76, 812);
      ctx.lineTo(x + w * 0.64, 770);
      ctx.quadraticCurveTo(p.x, 758, x + w * 0.36, 770);
      ctx.fill();
      halo(ctx, p.x, top + 10, 130 + p.hit * 60, k.hue, (p.on * 0.32 + p.hit * 0.4) * k.glow);
    }
  },

  /** They wax. */
  moons(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const r = Math.min(62, 340 / p.n) * (0.4 + 0.6 * p.t) * (1 + p.hit * 0.12);
      const y = p.y + p.jolt * 0.6 + Math.sin(k.time * 0.7 + p.i * 1.3) * 4 + ring(p, 14, 3.4) * 16;
      // Struck, it goes round twice on its thread, and slows.
      const spin = Math.cos((1 - Math.exp(-since(p) * 2.6)) * TAU * 2) * 0.98 + 0.02;
      ctx.globalAlpha = clamp(p.t * 1.4);
      halo(ctx, p.x, y, r * 3.1, k.hue, (p.on * 0.42 + p.hit * 0.35) * k.glow);
      ctx.strokeStyle = css(k.lit, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, y - r);
      ctx.lineTo(p.x, y - r - 700);
      ctx.stroke();
      ctx.save();
      ctx.translate(p.x, 0);
      ctx.scale(spin, 1);
      ctx.translate(-p.x, 0);
      part(k, () => blob(ctx, p.x, y, r, 2, p.i + 4), k.body);
      ctx.beginPath();
      blob(ctx, p.x, y, r, 2, p.i + 4);
      ctx.clip();
      // The bright side, coming round.
      const bright = mix(mix(k.lit, k.hue, 0.2 + p.on * 0.5), BONE, p.on * 0.22 + p.hit * 0.4);
      const phase = 0.2 + 0.8 * p.on;
      ctx.beginPath();
      ctx.arc(p.x, y, r + 3, Math.PI / 2, -Math.PI / 2);
      ctx.ellipse(p.x, y, Math.abs(1 - phase * 2) * (r + 3), r + 3, 0, -Math.PI / 2, Math.PI / 2, phase < 0.5);
      ink(ctx, bright, 0.5);
      ctx.fillStyle = css(k.dim, 0.24);
      for (const [a, d, s] of [[2.6, 0.5, 0.2], [3.7, 0.36, 0.13], [0.6, 0.44, 0.24], [5.2, 0.62, 0.12]] as const) {
        disc(ctx, p.x + Math.cos(a + p.i) * r * d, y + Math.sin(a + p.i) * r * d, r * s);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  },

  /** Paper, on strings. */
  lanterns(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const s = Math.min(1, 6.4 / p.n);
      const len = p.y - T;
      const a = Math.sin(k.time * 0.9 + p.i * 1.7) * 0.025 + p.jolt * 0.006 + ring(p, 5.4, 1.1) * 0.24 * (p.i % 2 ? 1 : -1);
      ctx.save();
      ctx.translate(p.x, T - (1 - p.t) * (len + 120));
      ctx.rotate(a);
      ctx.strokeStyle = css(k.dim, 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, len - 40 * s);
      ctx.stroke();
      ctx.translate(0, len);
      ctx.scale(s * (1 + p.hit * 0.1), s * (1 - p.hit * 0.06));
      halo(ctx, 0, 0, 170, k.hue, (p.on * 0.44 + p.hit * 0.36) * k.glow);
      if (p.on > 0.02) {
        // What it throws on whatever is behind it, which swings when it does.
        ctx.fillStyle = css(k.hue, p.on * (0.09 + 0.02 * Math.sin(k.time * 7 + p.i * 3)) * k.glow);
        for (const w of [150, 105]) {
          ctx.beginPath();
          ctx.moveTo(-18, 40);
          ctx.lineTo(-w, 330);
          ctx.quadraticCurveTo(0, 370, w, 330);
          ctx.lineTo(18, 40);
          ctx.fill();
        }
      }
      const c = paint(k, p);
      part(k, () => blob(ctx, 0, 0, 50, 1.4, p.i + 2, 0.92), c, 0.36);
      ctx.save();
      ctx.beginPath();
      blob(ctx, 0, 0, 50, 1.4, p.i + 2, 0.92);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(8, -60, 60, 120);
      over(ctx, "shade", 0.4 * k.hatch);
      ctx.strokeStyle = css(mix(c, k.dim, 0.6), 0.7);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let r = -3; r <= 3; r++) ctx.ellipse(0, 0, Math.abs(r) * 16 + 1, 47, 0, r < 0 ? Math.PI / 2 : -Math.PI / 2, r < 0 ? Math.PI * 1.5 : Math.PI / 2);
      ctx.stroke();
      ctx.restore();
      for (const y of [-50, 42]) {
        ctx.beginPath();
        cut(ctx, box(-20, y, 40, 9), 1, y + p.i);
        ink(ctx, k.dim, 0.2);
      }
      ctx.fillStyle = css(k.dim);
      ctx.fillRect(-1.5, 50, 3, 26);
      ctx.restore();
    }
  },

  /** Somebody has come home. */
  windows(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const w = Math.min(122, ((R - L) / p.n) * 0.86);
      const y = p.y + p.jolt * 0.5 + (1 - p.t) * (SIZE - p.y + 160);
      const top = y - w * 0.62;
      const wall = mix(k.body, k.dim, 0.35);
      part(k, () => cut(ctx, [[p.x - w / 2, top], [p.x, top - w * 0.72], [p.x + w / 2, top], [p.x + w / 2, SIZE + 40], [p.x - w / 2, SIZE + 40]], 2, p.i * 3 + 1), wall);
      ctx.beginPath();
      ctx.rect(p.x, top, w / 2, SIZE);
      over(ctx, "shade", 0.45 * k.hatch);
      // Tiles on the roof of it.
      ctx.beginPath();
      cut(ctx, [[p.x - w * 0.6, top + 4], [p.x, top - w * 0.8], [p.x + w * 0.6, top + 4]], 1.6, p.i + 20);
      ink(ctx, k.dim, 0.2);
      halo(ctx, p.x, y, w * 1.7, k.hue, (p.on * 0.4 + p.hit * 0.4) * k.glow);
      const a = w * 0.21;
      const h = w * 0.36;
      const arch = (q: number) => {
        ctx.moveTo(p.x - a - q, y + h + q);
        ctx.lineTo(p.x - a - q, y - h * 0.3);
        ctx.quadraticCurveTo(p.x - a - q, y - h - q, p.x, y - h - q * 1.6);
        ctx.quadraticCurveTo(p.x + a + q, y - h - q, p.x + a + q, y - h * 0.3);
        ctx.lineTo(p.x + a + q, y + h + q);
        ctx.closePath();
      };
      ctx.beginPath();
      arch(7);
      ink(ctx, mix(k.lit, k.hue, p.on * 0.3), 0.3);
      ctx.beginPath();
      arch(0);
      ink(ctx, mix(mix(k.dim, k.hue, p.on * 0.86), BONE, p.hit * 0.6 + p.on * 0.16), 0.3);
      if (p.on > 0.02) {
        // Whoever it is comes to look, and jumps when you ring.
        const s = a * (0.62 + (p.i % 3) * 0.16);
        const t = since(p);
        const hop = t < 1.6 ? Math.abs(Math.sin(t * 5.9)) * Math.exp(-t * 1.5) * h * 0.7 : 0;
        const x = p.x + Math.sin(k.time * 0.6 + p.i * 2.3) * a * 0.62;
        ctx.save();
        ctx.beginPath();
        arch(0);
        ctx.clip();
        ctx.translate(x, y + h - s / 2 - hop + (1 - p.on) * h);
        ctx.rotate(Math.sin(k.time * 1.2 + p.i * 2.3) * 0.05);
        ctx.fillStyle = css(k.dim, 0.7);
        ctx.fillRect(-s / 2, -s / 2, s, s * 1.2);
        ctx.restore();
      }
      ctx.fillStyle = css(k.dim, 0.85);
      ctx.fillRect(p.x - 2, y - h, 4, h * 2);
      ctx.fillRect(p.x - a, y - 4, a * 2, 4);
    }
  },

  /** A harp with one string to a note. */
  harp(k, ps) {
    const { ctx } = k;
    const t = ps[0].t;
    const neck = (x: number) => 196 + 74 * Math.sin((x - 90) * 0.0052) - (1 - t) * 420;
    const board = (x: number) => 640 + (x - 60) * 0.3 + (1 - t) * 520;
    ctx.save();
    const bow = (dy: number) => {
      for (let x = -240; x <= 1240; x += 40) ctx.lineTo(x, neck(x) - 22 + dy);
      for (let x = 1240; x >= -240; x -= 40) ctx.lineTo(x, neck(x) + 20 + dy + wander(x) * 2);
      ctx.closePath();
    };
    part(k, () => bow(0), k.body);
    const sound = () => {
      for (let x = -252; x <= 1252; x += 47) ctx.lineTo(x, board(x) + wander(x * 0.7) * 2);
      ctx.lineTo(1252, board(1252) + 80);
      ctx.lineTo(-252, board(-252) + 40);
      ctx.closePath();
    };
    part(k, sound, k.body);
    ctx.beginPath();
    sound();
    over(ctx, "shade", 0.45 * k.hatch);
    ctx.lineCap = "round";
    for (const p of ps) {
      const y0 = neck(p.x) + 6;
      const y1 = board(p.x) + 12;
      // Pulled to one side and let go: how wide it is swinging, and where it is just now.
      const wide = 30 * Math.exp(-since(p) * 1.9) + p.on * 1.6;
      const hum = wide * Math.sin(k.time * 74 + p.i);
      const swell = (q: number) => Math.sin(q * Math.PI) + 0.34 * Math.sin(q * TAU) * Math.sin(k.time * 31);
      halo(ctx, p.x, p.y, 120 + p.hit * 50, k.hue, (p.on * 0.4 + p.hit * 0.4) * k.glow * t);
      if (wide > 2.4) {
        // Too quick to see: only the shape it makes in the air.
        ctx.fillStyle = css(mix(k.hue, BONE, 0.2), 0.12 + 0.2 * clamp(wide / 30));
        ctx.beginPath();
        for (const way of [1, -1]) for (let q = 0; q <= 12; q++) {
          const u = way > 0 ? q / 12 : 1 - q / 12;
          ctx.lineTo(p.x + way * wide * swell(u), y0 + (y1 - y0) * u);
        }
        ctx.fill();
      }
      for (const [w, c, a] of [[9, k.dim, 0.35], [2.5 + p.on * 4, mix(mix(k.lit, k.hue, p.on), BONE, p.hit * 0.6), 0.75 + p.on * 0.25]] as const) {
        ctx.strokeStyle = css(c, a);
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p.x, y0);
        for (let q = 1; q < 14; q++) ctx.lineTo(p.x + hum * swell(q / 14), y0 + ((y1 - y0) * q) / 14);
        ctx.lineTo(p.x, y1);
        ctx.stroke();
      }
      for (const y of [y0, y1]) {
        disc(ctx, p.x, y, 7);
        ctx.fillStyle = css(mix(k.lit, k.hue, p.on));
        ctx.fill();
      }
      const b = (9 + p.on * 9 + p.hit * 10) * t;
      ctx.beginPath();
      blob(ctx, p.x + hum * 0.6, p.y, b, 1.2, p.i);
      ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.on * 0.3 + p.hit * 0.4), 0.25);
    }
    ctx.restore();
  },

  /** Shut until they are sung to. */
  blooms(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const s = Math.min(1.15, 7 / p.n);
      const y = p.y + (1 - p.t) * (SIZE - p.y + 120);
      const lean = Math.sin(k.time * 0.8 + p.i * 2.1) * 9 + p.jolt * 0.7;
      const x = p.x + lean;
      const root = p.x + wander(p.i * 3.3) * 40;
      const stem = mix(k.body, k.dim, 0.3);
      ctx.strokeStyle = css(stem);
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(root, SIZE + 20);
      ctx.quadraticCurveTo(root + (root - p.x), (SIZE + y) / 2 + 60, x, y);
      ctx.stroke();
      ctx.fillStyle = css(mix(k.body, k.lit, 0.3));
      for (const [f, d] of [[0.35, 1], [0.6, -1]] as const) {
        ctx.beginPath();
        gouge(ctx, p.x + (root - p.x) * f, y + (SIZE - y) * f, -Math.PI / 2 + d * 0.9, 96 * s, 17 * s, d * 12);
        ctx.fill();
      }
      halo(ctx, x, y, 170 * s, k.hue, (p.on * 0.42 + p.hit * 0.4) * k.glow);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(lean * 0.008);
      ctx.scale(s, s);
      // All at once, and then a little too far.
      const open = Math.max(0.1, 0.16 + 0.84 * p.on + ring(p, 13, 3) * 0.42);
      const c = paint(k, p);
      for (const [n, len, wide, tone] of [[7, 74, 25, mix(c, k.dim, 0.22)], [6, 52, 21, c], [5, 32, 15, mix(c, BONE, 0.16 + p.on * 0.2)]] as const) {
        for (let q = 0; q < n; q++) {
          // Folded up to a bud, or all the way out.
          const u = (q / (n - 1) - 0.5) * 2;
          const a = -Math.PI / 2 + Math.sin(k.time * 1.6 + q * 1.3 + p.i) * 0.03 + u * (0.34 + open * (n === 7 ? 2.5 : n === 6 ? 2.25 : 1.9)) * 0.98;
          ctx.beginPath();
          gouge(ctx, 0, 0, a, len * (0.86 + open * 0.24), wide * (0.7 + open * 0.3), 0);
          ink(ctx, tone, 0.4);
          ctx.strokeStyle = css(k.dim, 0.35);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      disc(ctx, 0, 0, 9 + p.on * 5);
      ctx.fillStyle = css(mix(k.dim, BONE, p.on * 0.7));
      ctx.fill();
      const t = since(p);
      if (t < 1.5) {
        ctx.fillStyle = css(mix(k.hue, BONE, 0.5), 1 - t / 1.5);
        for (let q = 0; q < 7; q++) {
          const [a, far] = [-Math.PI / 2 + (q - 3) * 0.36, (1 - Math.exp(-t * 3)) * (90 + wander(q * 3 + p.i) * 40)];
          disc(ctx, Math.cos(a) * far, Math.sin(a) * far + t * t * 26, 3.6 - t * 1.6);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  },

  /** A round window, a petal to a note. */
  rose(k, ps) {
    const { ctx } = k;
    const t = ps[0].t;
    ctx.save();
    ctx.globalAlpha = clamp(t * 1.3);
    ctx.translate(HEART.x, HEART.y);
    ctx.scale(0.8 + 0.2 * t, 0.8 + 0.2 * t);
    ctx.rotate((1 - t) * 0.5 + ps[0].jolt * 0.0016);
    part(k, () => blob(ctx, 0, 0, 330, 3, 6), mix(k.body, k.dim, 0.5));
    ctx.beginPath();
    blob(ctx, 0, 0, 330, 3, 6);
    over(ctx, "shade", 0.3 * k.hatch);
    const { n } = ps[0];
    for (const p of ps) {
      const a = ((p.i + 0.5) / n) * TAU;
      const half = Math.PI / n;
      const c = mix(mix(k.body, mix(k.hue, k.th.tint, p.i % 2 ? 0.34 : 0), p.on * 0.66), BONE, p.hit * 0.4 + p.on * 0.06);
      const out = ring(p, 15, 3.6) * 26;
      const petal = (g: number) => {
        const [r0, r1] = [92 + g, 262 - g + out];
        const w = half * 0.9 - g / 220;
        ctx.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
        ctx.quadraticCurveTo(Math.sin(a - w * 0.9) * 170, -Math.cos(a - w * 0.9) * 170, Math.sin(a - w) * r1, -Math.cos(a - w) * r1);
        ctx.quadraticCurveTo(Math.sin(a) * (r1 + 56), -Math.cos(a) * (r1 + 56), Math.sin(a + w) * r1, -Math.cos(a + w) * r1);
        ctx.quadraticCurveTo(Math.sin(a + w * 0.9) * 170, -Math.cos(a + w * 0.9) * 170, Math.sin(a) * r0, -Math.cos(a) * r0);
        ctx.closePath();
      };
      halo(ctx, Math.sin(a) * 205, -Math.cos(a) * 205, 150, k.hue, (p.on * 0.3 + p.hit * 0.4) * k.glow);
      ctx.beginPath();
      petal(0);
      ink(ctx, k.lit, 0.3);
      ctx.beginPath();
      petal(9);
      ink(ctx, c, 0.45);
      // Leading.
      ctx.strokeStyle = css(k.dim, 0.7);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const q of [150, 206]) ctx.arc(0, 0, q, a - Math.PI / 2 - half * 0.7, a - Math.PI / 2 + half * 0.7);
      ctx.stroke();
      disc(ctx, Math.sin(a + half) * 292, -Math.cos(a + half) * 292, 13);
      ctx.fillStyle = css(mix(k.body, k.hue, p.on * 0.6));
      ctx.fill();
    }
    ctx.beginPath();
    blob(ctx, 0, 0, 74, 2, 3);
    ink(ctx, k.lit, 0.3);
    ctx.beginPath();
    blob(ctx, 0, 0, 60, 2, 5);
    ink(ctx, mix(k.dim, k.hue, 0.5 * (ps.reduce((s, p) => s + p.on, 0) / n)), 0.4);
    ctx.restore();
  },

  /** Tubes on a rail. */
  chimes(k, ps) {
    const { ctx } = k;
    const drop = (1 - ps[0].t) * 700;
    ctx.beginPath();
    part(k, () => cut(ctx, box(L - 20, 108 - drop, R - L + 40, 24), 2.4, 6), k.body);
    ctx.beginPath();
    ctx.rect(L, 120 - drop, R - L, 12);
    over(ctx, "shade", 0.6 * k.hatch);
    for (const p of ps) {
      const w = Math.min(58, ((R - L) / p.n) * 0.52);
      const len = p.y - 110;
      ctx.save();
      ctx.translate(p.x, 132 - (1 - p.t) * 760);
      ctx.rotate(Math.sin(k.time * 0.8 + p.i) * 0.008 + p.jolt * 0.004 + ring(p, 7.5, 1.2) * 0.075 * (p.i % 2 ? 1 : -1));
      ctx.strokeStyle = css(k.lit, 0.8);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, 0);
      ctx.lineTo(-w * 0.3, 36);
      ctx.moveTo(w * 0.3, 0);
      ctx.lineTo(w * 0.3, 36);
      ctx.stroke();
      const c = paint(k, p);
      halo(ctx, 0, len, 130, k.hue, (p.on * 0.44 + p.hit * 0.4) * k.glow);
      const tube = () => {
        cut(ctx, [[-w / 2, 34], [w / 2, 34], [w / 2, len + 24], [w * 0.3, len + 42], [-w * 0.3, len + 42], [-w / 2, len + 24]], 1.6, p.i * 4 + 2);
      };
      part(k, tube, c);
      ctx.save();
      ctx.beginPath();
      tube();
      ctx.clip();
      shine(ctx, -w * 0.28, 66, len - 60, w * 0.075, mix(c, BONE, 0.42), p.i);
      ctx.beginPath();
      ctx.rect(w * 0.08, 30, w, len + 20);
      over(ctx, "shade", 0.5 * k.hatch);
      for (const y of [48, len - 4]) {
        ctx.fillStyle = css(mix(k.dim, k.hue, p.on * 0.7), 0.8);
        ctx.fillRect(-w, y, w * 2, 7);
      }
      ctx.restore();
      ctx.restore();
    }
  },

  /** You join them up. It turns out to be him. */
  stars(k, ps) {
    const { ctx } = k;
    const { n } = ps[0];
    ctx.lineCap = "round";
    ps.forEach((p, i) => {
      const q = ps[(i + 1) % n];
      ctx.globalAlpha = clamp(p.t * 1.3);
      // Where the line is going to be, in dashes, and then the line.
      ctx.strokeStyle = css(k.lit, 0.32);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 13]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const u = Math.min(p.on, q.on);
      if (u < 0.02) return;
      for (const [w, a] of [[12, 0.14], [3.5, 0.8]] as const) {
        ctx.strokeStyle = css(mix(k.hue, BONE, p.hit * 0.5), a * u);
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        const reach = i === n - 1 ? 1 : u;
        const [mx, my] = [(p.x + q.x) / 2 + wander(i * 3) * 9, (p.y + q.y) / 2 + wander(i * 5 + 2) * 9];
        ctx.quadraticCurveTo(mx, my, p.x + (q.x - p.x) * reach, p.y + (q.y - p.y) * reach);
        ctx.stroke();
      }
    });
    for (const p of ps) {
      const s = (13 + p.on * 15 + p.hit * 14) * (0.3 + 0.7 * p.t) * (1 + Math.sin(k.time * 3 + p.i * 2) * 0.07);
      const y = p.y + p.jolt * 0.5;
      const turn = (1 - Math.exp(-since(p) * 3)) * Math.PI;
      ctx.globalAlpha = clamp(p.t * 1.3);
      halo(ctx, p.x, y, s * 5, k.hue, (0.1 + p.on * 0.5 + p.hit * 0.3) * k.glow);
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * TAU + 0.2 * p.i + turn;
        const d = j % 2 ? s * 0.34 : s * (j % 4 ? 0.8 : 1.15);
        ctx.lineTo(p.x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      ctx.closePath();
      ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.on * 0.3 + p.hit * 0.4), 0.2);
    }
    ctx.globalAlpha = 1;
  },

  /** Four sides. That is all it ever was. */
  square(k, ps) {
    const { ctx } = k;
    const w = 40;
    for (const p of ps) {
      ctx.save();
      ctx.globalAlpha = clamp(p.t);
      ctx.translate(500, 480);
      ctx.rotate((p.i * Math.PI) / 2);
      const s = 232 + p.hit * 10 - p.jolt * 0.4 + (1 - p.t) * 80;
      halo(ctx, 0, -s, 190, k.hue, p.on * 0.3 + p.hit * 0.3);
      part(k, () => cut(ctx, [[-s, -s], [s, -s], [s - w, -s + w], [-s + w, -s + w]], 2.4, p.i * 9 + 4), paint(k, p));
      ctx.restore();
    }
  },
};

export function drawOrgan(ctx: Ctx, o: Organ, th: Theme, time: number, pulse: readonly number[], jolt: readonly number[], x = 0, y = 0): void {
  const { ward: w } = o;
  if (o.in <= 0.01) return;
  const day = isDay(th);
  const kit: Kit = {
    ctx,
    th,
    hue: day ? mix(w.hue, th.lit, w.shape === "pipes" ? 0.55 : 0.16) : w.hue,
    time,
    body: day ? mix(th.pipe, th.slab, 0.26) : th.pipe,
    lit: day ? mix(th.slab, BONE, 0.3) : mix(th.pipe, th.haze, 0.5),
    dim: day ? mix(th.slab, INK, 0.16) : mix(th.pipe, th.wall, 0.72),
    glow: day ? 0.5 : 1,
    hatch: day ? 0.34 : 0.8,
  };
  const pieces = o.spots.map(([x, y], i): Piece => {
    const t = clamp(o.in * 1.75 - (i / w.n) * 0.7);
    return { i, n: w.n, x, y, on: o.glow[i], hit: pulse[i], jolt: jolt[i], t: o.in > 0.985 ? 1 : overshoot(t) };
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(-x, -y, SIZE, FLOOR + 140);
  ctx.clip();
  SHAPES[w.shape](kit, pieces);
  ctx.restore();
}
`,"src/game/render/kin.ts":`import type { Game } from "../game";
import { HALF, OPENING, type Little } from "../kin";
import { BONE, INK, RED, css, mix, type RGB } from "../palette";
import { SHEETS, SIZES, pose, unfolding } from "./court";
import { eyes } from "./hero";
import { halo, ink } from "./ink";
import { clamp, easeOut, lerp, type Ctx } from "./pen";
import { isDay } from "./scenery";

/** Little squares, just let out of whatever they had been folded into. Drawn in front of the king. */
export function kin(ctx: Ctx, g: Game, alpha: number): void {
  const gap = mix(g.theme.field, g.theme.wall, 0.6);
  // The late one is the last to be drawn, and the first of them is in front.
  for (let i = g.kin.all.length; i--; ) {
    const k = g.kin.all[i];
    if (k.doing === "opening") opening(ctx, k, alpha, gap);
    else square(ctx, g, k, alpha, gap);
  }
}

/** Undoing itself, and with every fold it is a little freer. */
function opening(ctx: Ctx, k: Little, alpha: number, gap: RGB): void {
  const u = clamp(k.t / OPENING);
  const s = SHEETS[k.kind];
  const [x, y] = [lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha)];
  // As big as it was, until the last of it is flat; then it lets its breath out.
  const size = lerp(SIZES[k.kind] * (1 - 0.3 * easeOut(clamp(u / 0.6))), HALF, easeOut(clamp((u - 0.78) / 0.22)));
  halo(ctx, x, y, 60, mix(RED, BONE, u), 0.24 * (1 - u * 0.5));
  const spin = (1 - easeOut(clamp(u / 0.85))) * Math.PI * 2 * (k.was!.way || 1);
  unfolding(ctx, s, pose(k.was!, 1), x, y, { u, size, spin, gap, scared: false, look: [0, 0] });
}

/** One of them, and the creases it will always have. */
function square(ctx: Ctx, g: Game, k: Little, alpha: number, gap: RGB): void {
  const day = isDay(g.theme);
  const back = k.doing === "walking" && k.place % 2 === 1;
  const h = HALF * (back ? 0.88 : 1);
  ctx.save();
  // It stands on its lower edge, whatever else it is doing.
  ctx.translate(lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha) + HALF - (back ? 3 : 0));
  if (k.doing === "sitting" && k.seat?.slab) feet(ctx, k, gap);
  ctx.scale(1 + k.sq * 0.7, 1 - k.sq);
  ctx.translate(0, -h);
  ctx.rotate(k.a);
  ctx.fillStyle = "rgb(0 0 0 / 0.25)";
  ctx.fillRect(-h + 3, -h + 4, h * 2, h * 2);
  ctx.beginPath();
  ctx.rect(-h, -h, h * 2, h * 2);
  ctx.strokeStyle = css(day ? mix(BONE, INK, 0.62) : gap);
  ctx.lineWidth = day ? 2.6 : 4;
  ctx.stroke();
  ink(ctx, day ? mix(BONE, [255, 255, 255], 0.5) : BONE, 0.2);
  const s = SHEETS[k.kind];
  ctx.strokeStyle = css(RED, 0.27);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const f of s.faces) {
    f.forEach((i, j) => (j ? ctx.lineTo(s.flat[i][0] * h, s.flat[i][1] * h) : ctx.moveTo(s.flat[i][0] * h, s.flat[i][1] * h)));
    ctx.closePath();
  }
  ctx.stroke();
  eyes(ctx, 0, 0, h / 19, k.lookX, k.lookY, k.open, INK);
  ctx.restore();
}

/** Two bits of paper over the edge, swinging. */
function feet(ctx: Ctx, k: Little, gap: RGB): void {
  for (const d of [-1, 1]) {
    ctx.save();
    ctx.translate(d * 5, -1);
    ctx.rotate(Math.sin(k.t * 4.4 + d) * 0.5);
    ctx.fillStyle = css(gap);
    ctx.fillRect(-3.4, 0, 6.8, 11.5);
    ctx.fillStyle = css(mix(BONE, INK, 0.14));
    ctx.fillRect(-2.2, 0, 4.4, 10);
    ctx.restore();
  }
}
`,"src/game/render/king.ts":`import type { Game } from "../game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix } from "../palette";
import { LIGHT, face } from "./fold";
import { eyes } from "./hero";
import { boil, halo, ink, over, wander } from "./ink";
import { TAU, clamp, disc, easeOut, lerp, stretch, type Ctx } from "./pen";
import { plate } from "./plate";

/** Him: with his points, behind his shield, asleep in the O, and with everything taken off. */

/** The ends and the valleys of him: a valley either side of every point, each point as long and as bent as its limb is. */
function corners(g: Game, r: number, inner: number, grow: number): [number, number][] {
  const { king: k } = g;
  const step = Math.PI / k.limbs.length;
  const b0 = boil(g.time);
  return k.limbs.flatMap((l, i): [number, number][] => {
    const b = k.angle(i);
    const root = r * inner;
    const tip = l.len <= 0.02 ? root * Math.cos(step) : root + (r - root) * l.len + grow * 1.5 * clamp(l.len * 2);
    // Cut out again every few frames, and never quite the same.
    const e = wander(i * 3.1 + b0) * 1.6;
    return [
      [Math.cos(b - step) * (root + grow + e), Math.sin(b - step) * (root + grow + e)],
      [Math.cos(b + l.bend) * (tip + grow - e), Math.sin(b + l.bend) * (tip + grow - e)],
    ];
  });
}
function crown(ctx: Ctx, pts: readonly [number, number][]): void {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath();
}

export function king(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k, theme: th } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const inner = [0.62, 0.67, 0.74][k.phase];
  const r = k.r * 1.2;
  const hot = k.flash > 0;

  const pts = corners(g, r, inner, 0);
  const color = hot ? BONE : RED;
  halo(ctx, x, y, r * 2.4, RED, hot ? 0.5 : 0.2);
  dangling(ctx, g);
  ctx.save();
  ctx.translate(x + 12, y + 18);
  stretch(ctx, k.axis, k.st);
  ctx.scale(k.s, k.s);
  crown(ctx, pts);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  stretch(ctx, k.axis, k.st);
  ctx.scale(k.s, k.s);
  // A gap of darkness keeps him clear of anything behind him.
  crown(ctx, corners(g, r, inner, 8));
  ctx.fillStyle = css(mix(th.field, th.wall, 0.6));
  ctx.fill();
  // One sheet of red paper, folded along every line from the middle to an edge.
  pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.closePath();
    // Which way this face leans: up out of the valley, on one side of a point or the other.
    const lean = Math.atan2(ax + bx, -(ay + by)) - Math.PI / 2 + (i % 2 ? 1 : -1) * 0.95;
    const c = hot ? color : face(color, lean);
    ctx.fillStyle = css(c);
    ctx.fill();
    ctx.strokeStyle = css(c);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });
  crown(ctx, pts);
  over(ctx, "worn", 0.42);
  if (k.warning || k.pipes.some((p) => p.t < p.warn)) {
    ctx.strokeStyle = css(AMBER);
    ctx.lineWidth = 6;
    ctx.lineJoin = "miter";
    ctx.stroke();
  }
  // It tears, the more of this he has had.
  const hurt = g.scene === "fight" ? 1 - g.hp / g.hpMax : 0;
  if (hurt > 0.04 && !hot) {
    ctx.strokeStyle = css(mix(BLOOD, INK, 0.65));
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const n = Math.ceil(hurt * 8);
    for (let i = 0; i < n; i++) {
      const [vx, vy] = pts[((i * 5) % k.limbs.length) * 2];
      ctx.lineWidth = 2.2 + hurt * 2.4;
      ctx.beginPath();
      ctx.moveTo(vx * 1.01, vy * 1.01);
      for (let q = 1; q <= 4; q++) {
        const u = 1 - q * 0.115;
        const o = (q % 2 ? 1 : -1) * r * 0.05;
        ctx.lineTo(vx * u - (vy / r) * o, vy * u + (vx / r) * o);
      }
      ctx.stroke();
    }
  }
  quilt(ctx, g, r, hot);
  // What he looks at you with is painted on, and it has slipped.
  const slip = k.gape * (g.faces.missing > 2 ? 0.62 : 0.2) * r;
  ctx.translate(-slip * 0.55, -slip);
  ctx.rotate(-k.gape * 0.5);
  glare(ctx, g, k.r * 0.38, hot);
  ctx.restore();
}

/** Which of them went first, and next. */
const GONE = [1, 4, 2, 5, 0, 3];

/**
 * What he is made of: squares, taped on one over another, and turning. Every fight one of them comes off, and he
 * mends the place himself, a little worse each time. There is something behind them, and it isn't turning.
 */
function quilt(ctx: Ctx, g: Game, r: number, hot: boolean): void {
  const { king: k, theme: th } = g;
  const n = g.faces.missing;
  const grown = clamp(k.limbs.reduce((s, l) => s + l.len, 0) / k.limbs.length);
  const at = (i: number): [number, number] => [-k.spin * 0.6 + (i / 6) * TAU, r * (0.36 + 0.08 * grown + 0.14 * k.gape)];
  const h = r * 0.245;
  const lost = (i: number) => GONE.indexOf(i) < n;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) if (lost(i)) {
    // Torn, not cut.
    const [a, d] = at(i);
    for (let q = 0; q < 9; q++) {
      const b = (q / 9) * TAU;
      const o = h * (1.02 + wander(i * 7 + q * 1.9) * 0.24);
      const [x, y] = [Math.cos(a) * d + Math.cos(b + a) * o, Math.sin(a) * d + Math.sin(b + a) * o];
      if (q) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  ctx.fillStyle = css(hot ? RED : mix(BLOOD, INK, 0.72));
  ctx.fill();
  ctx.clip();
  within(ctx, g, r, 0);
  ctx.restore();

  for (let j = 5; j >= 0; j--) {
    const i = GONE[j];
    const [a, d] = at(i);
    ctx.save();
    ctx.rotate(a);
    ctx.translate(d, 0);
    if (lost(i)) mending(ctx, h, j, hot);
    else patch(ctx, h, i, a, clamp(0.35 + 0.35 * Math.sin(g.time * 2.1 + i * 2) + Math.abs(k.spinV) * 0.06 + k.gape), hot);
    ctx.restore();
  }
  if (k.gape < 0.04) {
    disc(ctx, 0, 0, r * 0.35);
    ctx.fillStyle = css(hot ? RED : mix(BLOOD, INK, 0.3));
    ctx.fill();
    return;
  }
  ctx.save();
  disc(ctx, 0, 0, r * (0.35 + 0.1 * k.gape));
  ctx.fillStyle = css(mix(th.wall, INK, 0.5));
  ctx.fill();
  ctx.clip();
  within(ctx, g, r, n > 2 ? 1 : 0);
  ctx.restore();
}

/** One square of red paper, one of its corners never quite stuck down. */
function patch(ctx: Ctx, h: number, i: number, a: number, lift: number, hot: boolean): void {
  ctx.rotate(wander(i * 4.3) * 0.3);
  const e = h * (0.34 + 0.3 * lift);
  const c = hot ? RED : face(mix(RED, BLOOD, [0.5, 0.95, 0.72][i % 3]), a + 0.6);
  ctx.beginPath();
  ctx.rect(-h + 2, -h + 4, h * 2 + 2, h * 2 + 2);
  ctx.fillStyle = css(INK, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-h, -h);
  ctx.lineTo(h - e, -h);
  ctx.lineTo(h, -h + e);
  ctx.lineTo(h, h);
  ctx.lineTo(-h, h);
  ctx.closePath();
  ink(ctx, c, 0.4);
  ctx.strokeStyle = css(hot ? BONE : mix(c, RED, 0.6), 0.9);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // The back of it is paler.
  ctx.beginPath();
  ctx.moveTo(h - e, -h);
  ctx.lineTo(h, -h + e);
  ctx.lineTo(h - e * 0.94, -h + e * 0.86);
  ctx.closePath();
  ctx.fillStyle = css(mix(RED, BONE, 0.3));
  ctx.fill();
  if (i % 2) tape(ctx, h * 0.55, h * 0.86, 0.8, h * 1.05, hot);
  else {
    disc(ctx, h * 0.55, h * 0.5, 2.6);
    ctx.fillStyle = css(hot ? RED : BONE, 0.9);
    ctx.fill();
  }
}

function tape(ctx: Ctx, x: number, y: number, a: number, len: number, hot: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  const w = 4.2;
  ctx.moveTo(-len / 2, -w);
  ctx.lineTo(len / 2, -w);
  ctx.lineTo(len / 2 - 2.5, 0);
  ctx.lineTo(len / 2, w);
  ctx.lineTo(-len / 2, w);
  ctx.lineTo(-len / 2 + 2.5, 0);
  ctx.closePath();
  ctx.fillStyle = css(hot ? RED : mix(BONE, RED, 0.2), 0.78);
  ctx.fill();
  ctx.restore();
}

/** Where one was. The first is nearly neat. By the last he has run out of tape. */
function mending(ctx: Ctx, h: number, j: number, hot: boolean): void {
  ctx.strokeStyle = css(hot ? RED : mix(BONE, RED, 0.12), 0.9);
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  const n = Math.max(3, 6 - j);
  const mess = j * 0.09;
  for (let i = 0; i <= n; i++) {
    const v = (i / n - 0.5) * 1.7 * h;
    const [p, q] = [wander(j * 9 + i * 2.7) * h * mess * 2, wander(j * 5 + i * 3.1 + 8) * h * mess * 2];
    ctx.moveTo(v + p, -h * 0.82 + q);
    ctx.lineTo(v - p + h * mess, h * 0.82 - q);
  }
  ctx.stroke();
  if (j < 4) tape(ctx, 0, j % 2 ? h * 0.7 : -h * 0.6, 0.12 + j * 0.3, h * 2.2, hot);
  if (j === 1 || j === 3) tape(ctx, h * 0.1, 0, -0.8 + j * 0.2, h * 2, hot);
}

/** Him. The right way up, whatever the rest of it is doing, and keeping very still. */
function within(ctx: Ctx, g: Game, r: number, awake: number): void {
  const h = r * 0.42;
  ctx.beginPath();
  ctx.rect(-h, -h, h * 2, h * 2);
  ink(ctx, mix(RED, BONE, 0.1), 0.25);
  ctx.beginPath();
  ctx.moveTo(h, -h);
  ctx.lineTo(h, h);
  ctx.lineTo(-h, h);
  ctx.closePath();
  ctx.fillStyle = css(BLOOD, 0.3);
  ctx.fill();
  if (awake) eyes(ctx, 0, 0, h / 20, g.king.lookX * 0.8, g.king.lookY * 0.8, 1.35, BONE);
}

/** The bits of thread and tape that he trails about. Behind him, so that they only show where they stick out. */
function dangling(ctx: Ctx, g: Game): void {
  const { king: k, theme: th } = g;
  ctx.lineCap = "round";
  for (const [j, { strand: q }] of k.scraps.entries()) {
    ctx.strokeStyle = css(th.field);
    ctx.lineWidth = 5;
    ctx.beginPath();
    q.trace(ctx);
    ctx.stroke();
    ctx.strokeStyle = css(mix(RED, BONE, 0.55));
    ctx.lineWidth = 1.8;
    ctx.stroke();
    const e = q.x.length - 1;
    ctx.save();
    ctx.translate(q.x[e], q.y[e]);
    ctx.rotate(q.lean);
    ctx.beginPath();
    if (j % 2) ctx.rect(-3, -5, 15, 9);
    else {
      ctx.moveTo(-2, -5);
      ctx.lineTo(14, -7);
      ctx.lineTo(9, 6);
      ctx.lineTo(-1, 5);
    }
    ctx.closePath();
    ctx.fillStyle = css(j % 2 ? mix(BONE, RED, 0.25) : mix(RED, BLOOD, 0.3));
    ctx.fill();
    ctx.restore();
  }
}

/**
 * What is between you and him: a plate to a bell, in the shape of the thing that is lighting up behind
 * you. When there are none left there is only him.
 */
export function shield(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k, ward: w, theme: th } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const step = TAU / w.n;
  const turn = k.spin * 0.4 - Math.PI / 2;
  if (g.exposed) {
    // It is coming back. What you can see of it is how long you have left.
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(w.hue, 0.5);
    ctx.setLineDash([3, 9]);
    for (let i = g.shown; i < w.n; i++) {
      ctx.beginPath();
      ctx.arc(x, y, k.r * 1.6, turn + (i + 0.12) * step, turn + (i + 0.88) * step);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    return;
  }
  const s = g.shield;
  if (s < 0.02) return;
  /** One after another, very quickly, when he has just been made to. */
  const slam = (i: number) => clamp((g.snapped - 0.1 - (i / w.n) * 0.2) / 0.07);
  const near = k.r * lerp(3.4, 1.6, easeOut(s)) * (1 + Math.sin(g.time * 2.2) * 0.012);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp(s * 1.5);
  halo(ctx, 0, 0, near * 1.5, w.hue, 0.26);
  ctx.lineCap = "butt";
  const size = Math.min(40, (near * step) * 0.62);
  for (let i = 0; i < w.n; i++) {
    const a = turn + (i + 0.5) * step;
    if (g.alight(i)) {
      // Off. The place where it was.
      ctx.strokeStyle = css(w.hue, 0.24);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, near, a - step * 0.3, a + step * 0.3);
      ctx.stroke();
      continue;
    }
    // The last one standing knows it.
    const home = slam(i);
    if (home <= 0) continue;
    const last = g.lit === w.n - 1 ? 0.5 + 0.5 * Math.sin(g.time * 9) : 0;
    const fresh = clamp(1 - (g.snapped - 0.17 - (i / w.n) * 0.2) / 0.16);
    const c = mix(face(w.hue, a), BONE, Math.max(last * 0.4, fresh));
    const R = near * lerp(2.3, 1, home * home) * (1 + fresh * home * 0.05);
    const arc = (from: number, wide: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.arc(0, 0, from, a - step * 0.41, a + step * 0.41);
      ctx.stroke();
    };
    arc(R, 15, css(mix(th.field, th.wall, 0.6)));
    arc(R, 8, css(mix(c, mix(th.wall, w.hue, 0.4), Math.cos(a - LIGHT) > 0 ? 0 : 0.28)));
    arc(R - 2.4, 2, css(BONE, 0.5));
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.translate(0, -R);
    plate(ctx, w.shape, size + 9);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.6));
    ctx.fill();
    plate(ctx, w.shape, size);
    ink(ctx, c, 0.34);
    ctx.restore();
  }
  ctx.restore();
}

/** One eye with a square in it. The lid does all the acting. */
function glare(ctx: Ctx, g: Game, r: number, hot: boolean): void {
  const { king: k } = g;
  if (k.lid > 0.86) {
    // Shut tight.
    ctx.save();
    ctx.rotate(k.tilt);
    ctx.fillStyle = css(hot ? BONE : INK);
    ctx.fillRect(-r * 0.95, -r * 0.02, r * 1.9, r * 0.2);
    ctx.restore();
    return;
  }
  ctx.save();
  disc(ctx, 0, 0, r);
  ctx.fillStyle = css(hot ? RED : BONE);
  ctx.fill();
  ctx.clip();
  const p = r * 0.92 * k.pupil;
  ctx.fillStyle = css(hot ? BONE : INK);
  ctx.fillRect(k.lookX * r * 0.36 - p / 2, k.lookY * r * 0.36 - p / 2, p, p);
  ctx.rotate(k.tilt);
  ctx.fillStyle = css(hot ? RED : BLOOD);
  const lid = clamp(k.lid);
  ctx.fillRect(-r * 1.5, -r * 1.6, r * 3, r * 0.6 + r * 1.75 * lid);
  if (lid > 0.4) ctx.fillRect(-r * 1.5, r * (1.05 - (lid - 0.4) * 0.5), r * 3, r);
  ctx.restore();
  // Trim the hairline of white the lid would leave round its edge.
  ctx.strokeStyle = css(hot ? RED : BLOOD);
  ctx.lineWidth = 2;
  disc(ctx, 0, 0, r);
  ctx.stroke();
}

/** The eye in the O, before there is anyone around it. */
export function sleeper(ctx: Ctx, size: number, open: number, lookX: number, lookY: number, met: boolean): void {
  if (open < 0.03) return;
  const d = Math.hypot(lookX, lookY) || 1;
  const p = size * 0.44;
  const w = p * (1 + (1 - open) * 0.5);
  const h = p * open;
  const x = (lookX / d) * size * 0.16;
  const y = (lookY / d) * size * 0.16;
  ctx.fillStyle = css(RED);
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  // Once you have met him, you know what this is.
  if (met) eyes(ctx, x, y, p / 40, lookX / d, lookY / d, open, BONE);
}

/** What is left of him: the same size as you, with the same eyes. */
export function core(ctx: Ctx, g: Game, alpha: number): void {
  const c = g.core!;
  const w = c.size * (1 + (1 - c.sq) * 0.8);
  const h = c.size * c.sq;
  ctx.save();
  ctx.translate(lerp(c.px, c.x, alpha), lerp(c.py, c.y, alpha) + 20);
  ctx.fillStyle = "rgb(0 0 0 / 0.16)";
  ctx.fillRect(-w / 2 + 6, -h + 9, w, h);
  ctx.beginPath();
  ctx.rect(-w / 2, -h, w, h);
  ink(ctx, mix(RED, INK, c.calm * 0.12), 0.34);
  // Folded the way you are.
  ctx.beginPath();
  ctx.moveTo(w / 2, -h);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(-w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = css(BLOOD, 0.3);
  ctx.fill();
  eyes(ctx, 0, -h / 2, (c.sq * c.size) / 40, c.lookX, c.lookY, c.open, g.theme.field);
  ctx.restore();
}
`,"src/game/render/pen.ts":`export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** Past the mark, then back to it. */
export const overshoot = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

export function polygon(ctx: Ctx, r: number, n: number, a = 0): void {
  ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.lineTo(Math.cos(a + (i / n) * TAU) * r, Math.sin(a + (i / n) * TAU) * r);
  ctx.closePath();
}

export function disc(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
}

/** Stretch along an axis without changing how much of it there is. */
export function stretch(ctx: Ctx, axis: number, k: number): void {
  ctx.rotate(axis);
  ctx.scale(1 + k, 1 / (1 + k * 0.85));
  ctx.rotate(-axis);
}
`,"src/game/render/places.ts":`import { THEMES, css, mix, type Theme } from "../palette";
import { SIZE, SUN } from "../tuning";
import {
  beam, briar, brokenPipe, card, cloud, column, crown, drape, flats, frame, greatBell, growth, house, inside, lancet, marks, net, points, reeds, ridge, round, shard, shears, taken, tally, tree, vine,
  type Paint, type Pt, type Rand, type Tones,
} from "./cutouts";
import { blob, box, cut, gouge, wander } from "./ink";
import { TAU, type Ctx } from "./pen";
import type { Depth } from "./scenery";

/** Something there is only one of, somewhere along a road. */
export interface Mark {
  depth: "far" | "mid";
  /** How far along, from 0 to 1, you have come when it is where it says it is. */
  at: number;
  x: number;
  y: number;
  w: number;
  h: number;
  paint: Paint;
}
/**
 * What is on each sheet. The middle of the window belongs to the bells, so from the middle distance forward
 * things keep to the edges and the foot of it, and in the far distance they keep quiet.
 */
export interface Place extends Record<Depth, Paint> {
  /** Which way it goes by. */
  wrap: "x" | "y" | null;
  /** Anything the wind is taking along by itself, in units a second. */
  drift?: Partial<Record<Depth, number>>;
  /** Turned to and fro about the middle, by this much. */
  rock?: Partial<Record<Depth, number>>;
  marks?: readonly Mark[];
}

export const nothing: Paint = () => {};
const LEVEL = () => 0;
const DROP = () => Math.PI / 2;

/** The same card, with more air in front of it. */
const paler = (c: Tones, t: number): Tones => ({ ...c, body: mix(c.body, c.th.haze, t), lit: mix(c.lit, c.th.haze, t * 0.6), dim: mix(c.dim, c.th.haze, t) });

const clouds = (...at: readonly (readonly [number, number, number, number])[]): Paint => (q, c, r) => {
  for (const [x, y, w, h] of at) cloud(q, r, c, x, y, w, h);
};
/** Weather a very long way off, going by on its own. */
const HIGH = clouds([-60, 210, 420, 90], [470, 120, 380, 80], [300, 470, 460, 90], [-40, 700, 360, 80], [560, 800, 420, 90]);

/** Out of focus, in the corners, and nothing but dark. */
const corner = (q: Ctx, c: Tones, x: number, y: number, w: number, h: number): void => {
  q.fillStyle = css(c.body);
  q.beginPath();
  q.moveTo(x, y);
  q.lineTo(x + w, y);
  q.quadraticCurveTo(x + w * 0.3, y + h * 0.24, x, y + h);
  q.fill();
};

/** Where it starts and where it ends. Hills, and houses with four sides, and trees that match. */
const meadow: Place = {
  wrap: "x",
  deep(q, c, r) {
    ridge(q, r, c, 560, 44, 3.3, 8);
  },
  far(q, c, r) {
    const f = ridge(q, r, c, 640, 60, 1.4, 10);
    for (const [x, s] of [[610, 40], [668, 52], [742, 36], [120, 34]] as const) house(q, r, c, x, f(x) + 6, s, 0.5);
    for (const x of [560, 806, 850, 180, 216]) tree(q, r, c, x, f(x) + 6, 52 + r() * 26);
  },
  mid(q, c, r) {
    const f = ridge(q, r, c, 735, 46, 4.2, 14);
    for (const x of [60, 118, 330, 900, 948]) tree(q, r, c, x, f(x) + 8, 88 + r() * 46);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 838, 26, 2.2, 16);
    for (let i = 0; i < 26; i++) {
      const x = r() * SIZE;
      reeds(q, r, c, x, x + 26, f(x) + 8, 30);
    }
  },
  front: nothing,
  close: nothing,
  marks: [
    {
      // The door he left by, and how many sides he had when he did.
      depth: "mid",
      at: 0.5,
      x: 330,
      y: 480,
      w: 330,
      h: 330,
      paint(q, c, r) {
        house(q, r, c, 80, 300, 160, 0.5);
        const door = () => cut(q, box(124, 214, 62, 96), 1.2, 4);
        card(q, door, c.dim, 4);
        card(q, () => cut(q, [[124, 214], [96, 222], [96, 318], [124, 310]], 1, 5), mix(c.body, c.lit, 0.5), 5);
        growth(q, { ...c, lit: mix(c.dim, c.th.edge, 0.4) }, 188, 262, 20, 4, 18);
      },
    },
  ],
};

/** The first corner: the hall he built, with home still to be seen out of the windows. */
const hall: Place = {
  wrap: null,
  deep(q, c, r) {
    const f = ridge(q, r, c, 470, 40, 1.2, 8);
    for (const [x, s] of [[520, 30], [640, 38], [866, 34]] as const) house(q, r, c, x, f(x) + 5, s, 0.9);
    for (const x of [560, 690, 770, 906]) tree(q, r, c, x, f(x) + 5, 44 + r() * 18);
  },
  far(q, c, r) {
    const wall = () => {
      cut(q, box(-40, -40, 1080, 1120), 0, 1);
      blob(q, SUN.x, SUN.y, 196, 3, 5);
      for (let i = 0; i < 4; i++) lancet(q, 488 + i * 122, 130 + (i % 2) * 34, 74, 390 - (i % 2) * 34);
      taken(q, 892, 640, 44, 0.05);
    };
    card(q, wall, c.body, 26);
    inside(q, wall, () => {
      // Courses of stone.
      for (let y = 20; y < 1020; y += 44) {
        q.fillStyle = css(c.dim, 0.42);
        q.beginPath();
        for (let x = -r() * 60; x < SIZE; x += 70 + r() * 60) {
          gouge(q, x, y, 0, 64 + r() * 40, 2.2, 1.5);
          gouge(q, x, y, Math.PI / 2, 40, 2, 1);
        }
        q.fill();
      }
      marks(q, r, [0, 0, 1000, 1000], 200, c.lit, 0.2, (x, y) => Math.atan2(y - SUN.y, x - SUN.x) + Math.PI / 2, 30, 2);
    });
    tally(q, c, 268, 600, 5, 34);
    // The bars of the round window.
    q.strokeStyle = css(c.body);
    q.lineWidth = 12;
    q.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      q.moveTo(SUN.x + Math.cos(a) * 200, SUN.y + Math.sin(a) * 200);
      q.lineTo(SUN.x - Math.cos(a) * 200, SUN.y - Math.sin(a) * 200);
    }
    q.stroke();
    q.lineWidth = 16;
    q.beginPath();
    q.arc(SUN.x, SUN.y, 204, 0, TAU);
    q.stroke();
    for (let i = 0; i < 4; i++) {
      q.lineWidth = 8;
      q.beginPath();
      q.moveTo(525 + i * 122, 130);
      q.lineTo(525 + i * 122, 540);
      q.moveTo(484 + i * 122, 300);
      q.lineTo(566 + i * 122, 300);
      q.stroke();
    }
  },
  mid(q, c, r) {
    for (const [x, w] of [[26, 74], [900, 74]] as const) column(q, r, c, x, 110, w, 900);
    // A gallery, for looking down on people from.
    const base = () => {
      cut(q, box(-30, 806, 1060, 240), 2.4, 8);
      for (let x = 116; x < 890; x += 97) lancet(q, x, 836, 58, 60);
    };
    card(q, base, c.body, 16);
    inside(q, base, () => marks(q, r, [0, 808, 1000, 10], 60, c.lit, 0.6, LEVEL, 50, 2));
  },
  near(q, c, r) {
    drape(q, r, c, 0, 0, 128, 1040, 1);
    drape(q, r, c, 1000, 0, 128, 1040, -1);
  },
  front(q, c, r) {
    // A scalloped edge across the top, and what is left of the curtains.
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 120;
      const scallop = () => {
        q.moveTo(x, -20);
        q.lineTo(x + 122, -20);
        q.lineTo(x + 122, 48);
        q.quadraticCurveTo(x + 61, 92, x, 48);
        q.closePath();
      };
      card(q, scallop, c.body, 16);
      inside(q, scallop, () => marks(q, r, [x, 0, 120, 80], 14, i % 2 ? c.lit : c.dim, 0.5, DROP, 50, 4));
    }
    drape(q, r, c, 0, 40, 74, 520, 1);
    drape(q, r, c, 1000, 40, 74, 520, -1);
  },
  close(q, c) {
    corner(q, c, 0, 0, 170, 280);
    corner(q, c, 1000, 0, -170, 280);
  },
};

/** A tower with nobody's feet on the ground. */
function tower(q: Ctx, c: Tones, r: Rand, x: number, w: number, k: number, square: boolean): void {
  const trace = () => cut(q, box(x, -30, w, 1060), 2.4, x);
  card(q, trace, c.body, 16);
  inside(q, trace, () => {
    round(q, r, c, x, 0, w, SIZE);
    for (let y = 40 + k * 30; y < 1000; y += 200) {
      q.fillStyle = css(c.dim, 0.7);
      q.fillRect(x, y, w, 7);
      q.fillStyle = css(c.lit, 0.6);
      q.fillRect(x, y - 4, w, 4);
      q.fillStyle = css(r() < 0.6 ? c.glow : c.dim, 0.5);
      q.beginPath();
      if (square) q.rect(x + w / 2 - 11, y + 60, 22, 26);
      else lancet(q, x + w / 2 - 10, y + 56, 20, 52);
      q.fill();
    }
  });
}
const balcony = (q: Ctx, c: Tones, x: number, w: number, y: number): void => card(q, () => cut(q, [[x - 18, y], [x + w + 18, y], [x + w + 4, y + 26], [x - 4, y + 26]], 1.6, y), mix(c.body, c.lit, 0.4), 10);

/** Bits of weather in the corners, near enough to touch. */
const WISPS = clouds([-150, 420, 210, 90], [946, 900, 210, 100]);
const PUFFS: Paint = (q, c) => {
  q.fillStyle = css(c.body);
  for (const [x, y, s] of [[-40, 300, 110], [1040, 760, 120]] as const) {
    q.beginPath();
    blob(q, x, y, s, 8, x);
    blob(q, x, y + s * 0.8, s * 0.7, 6, y);
    q.fill();
  }
};
/** All the weather that hangs in the way. It is pale, because you have to see through it. */
const banks = (...at: readonly (readonly [number, number, number, number])[]): Paint => (q, c, r) => {
  const pale = paler(c, 0.34);
  for (const [x, y, w, h] of at) {
    q.strokeStyle = css(pale.lit, 0.5);
    q.lineWidth = 1.6;
    q.beginPath();
    // It is held up like everything else.
    for (const u of [0.3, 0.7]) {
      q.moveTo(x + w * u, y - h * 0.2);
      q.lineTo(x + w * u, y - 340);
    }
    q.stroke();
    cloud(q, r, pale, x, y, w, h);
  }
};

/** The first road: a town built on top of itself, with weather in it. */
const climb: Place = {
  wrap: "y",
  drift: { deep: 5, mid: -7 },
  deep: HIGH,
  far(q, c, r) {
    for (const [x, w, k] of [[110, 100, 0], [560, 74, 1], [790, 120, 2]] as const) {
      tower(q, c, r, x, w, k, true);
      for (const y of [240 + k * 90, 720 + k * 60]) balcony(q, c, x, w, y);
    }
    // One bridge between them, and one that didn't make it.
    const bridge = () => {
      q.moveTo(210, 420);
      q.lineTo(564, 420);
      q.lineTo(564, 446);
      q.quadraticCurveTo(388, 446, 214, 520);
      q.closePath();
    };
    card(q, bridge, c.body, 14);
    card(q, () => cut(q, [[632, 890], [752, 890], [730, 912], [700, 906], [634, 930]], 2, 4), c.body, 12);
  },
  mid: banks([80, 260, 260, 80], [610, 640, 300, 90]),
  near(q, c, r) {
    // The backs of two houses, close enough to climb.
    for (const way of [1, -1]) {
      const at = (x: number) => (way > 0 ? x : SIZE - x);
      const wall = () => {
        cut(q, [[at(-40), -30], [at(92), -30], [at(92), 1030], [at(-40), 1030]], 3, way + 4, 40);
        for (const y of [220, 610]) taken(q, at(62), y + way * 60, 26);
      };
      card(q, wall, c.body, 20);
      for (const y of [120, 480, 820]) card(q, () => cut(q, [[at(80), y + way * 40], [at(116), y + way * 40], [at(110), y + way * 40 + 16], [at(80), y + way * 40 + 16]], 1.4, y), c.body, 8);
    }
    void r;
  },
  front: WISPS,
  close: PUFFS,
  marks: [
    {
      // Somebody up here sells crowns. They come with as many points as you like.
      depth: "far",
      at: 0.24,
      x: 250,
      y: 330,
      w: 300,
      h: 300,
      paint(q, c, r) {
        const shop = () => cut(q, box(46, 80, 208, 190), 2, 3);
        card(q, shop, mix(c.body, c.dim, 0.35), 14);
        inside(q, shop, () => round(q, r, c, 46, 80, 208, 190));
        card(q, () => cut(q, [[30, 84], [60, 30], [240, 30], [270, 84]], 2, 6), c.dim, 8);
        q.fillStyle = css(c.glow, 0.34);
        q.fillRect(66, 132, 116, 78);
        q.fillStyle = css(c.dim);
        for (const [i, n] of [3, 5, 7].entries()) {
          q.beginPath();
          crown(q, 88 + i * 36, 208, 26, n);
          q.fill();
        }
        q.fillRect(200, 142, 36, 128);
        for (let i = 0; i < 7; i++) card(q, () => cut(q, [[56 + i * 27, 100], [83 + i * 27, 100], [83 + i * 27, 122], [69 + i * 27, 130], [56 + i * 27, 122]], 0.8, i), i % 2 ? c.lit : c.body, 4);
      },
    },
  ],
};

/** Higher: bell towers, and the poles they were put up with. */
const steeples: Place = {
  wrap: "y",
  drift: { deep: 6, mid: 8 },
  deep: HIGH,
  far(q, c, r) {
    for (const [x, w, y] of [[96, 150, 330], [690, 170, 760]] as const) {
      // A belfry, open on both sides, on a stalk.
      tower(q, c, r, x + w * 0.2, w * 0.6, x % 3, false);
      const room = () => {
        cut(q, [[x, y], [x + w / 2, y - w * 1.3], [x + w, y], [x + w, y + w * 1.1], [x, y + w * 1.1]], 2, x);
        lancet(q, x + w * 0.18, y + w * 0.12, w * 0.64, w * 0.82);
      };
      card(q, room, mix(c.body, c.lit, 0.16), 14);
      inside(q, room, () => round(q, r, c, x, y - w, w, w * 2.2));
      greatBell(q, r, paler(c, 0.12), x + w / 2, y + w * 0.26, w * 0.4, 0);
      balcony(q, c, x, w, y + w * 1.08);
    }
    tower(q, paler(c, 0.12), r, 470, 56, 1, false);
  },
  mid: banks([560, 260, 280, 80], [120, 700, 260, 80]),
  near(q, c, r) {
    for (const x of [44, 956]) {
      beam(q, r, c, x, -40, x, 1040, 26);
      const way = x < 500 ? 1 : -1;
      for (const y of [140, 640]) {
        beam(q, r, c, x - way * 60, y, x + way * 62, y, 18);
        beam(q, r, c, x - way * 50, y + 330, x + way * 40, y + 20, 14);
      }
    }
  },
  front: WISPS,
  close: PUFFS,
};

/** And at the top there is no more sky, only what the sky was hanging from. */
const flies: Place = {
  wrap: "y",
  deep: HIGH,
  drift: { deep: 4 },
  far(q, c, r) {
    // Pieces of weather, let down on ropes.
    for (const [x, y, w, h] of [[90, 330, 300, 90], [600, 820, 320, 90]] as const) {
      q.strokeStyle = css(c.lit, 0.6);
      q.lineWidth = 3;
      q.beginPath();
      for (const u of [0.24, 0.76]) {
        q.moveTo(x + w * u, y);
        q.lineTo(x + w * u, y - 1000);
      }
      q.stroke();
      cloud(q, r, c, x, y, w, h);
    }
    // The back of a flat: a square, with a brace across it.
    frame(q, r, c, 730, 330, 250, 0);
    beam(q, r, c, 640, 420, 820, 240, 16);
  },
  mid(q, c, r) {
    const pale = paler(c, 0.12);
    for (const y of [180, 680]) {
      beam(q, r, pale, -40, y, 1040, y, 18);
      for (const x of [240, 760]) {
        q.fillStyle = css(pale.body);
        q.fillRect(x - 2, y - 520, 4, 520);
      }
    }
  },
  near(q, c, r) {
    for (const x of [40, 960]) {
      beam(q, r, c, x, -40, x, 1040, 60);
      const way = x < 500 ? 1 : -1;
      for (const y of [90, 340, 590, 840]) {
        // Cleats, with the ropes made fast.
        card(q, () => cut(q, box(x + way * 26 - (way < 0 ? 34 : 0), y, 34, 12), 1.2, y), mix(c.body, c.lit, 0.3), 6);
        card(q, () => blob(q, x + way * 44, y + 28, 17, 2, y, 1.5), c.body, 5);
      }
    }
  },
  front: WISPS,
  close: PUFFS,
};

/** The second corner: the workshop. This is where points are made. */
const loft: Place = {
  wrap: null,
  drift: { deep: 3 },
  deep: HIGH,
  far(q, c, r) {
    // Boards, with the light coming between them.
    for (let i = 0; i < 15; i++) {
      const x = -10 + i * 70;
      const gap = 6 + (i % 3) * 3;
      const board = () => cut(q, box(x, -30, 70 - gap, 1090), 1.8, i * 7);
      card(q, board, mix(c.body, c.dim, (i % 4) * 0.1), 8);
      inside(q, board, () => {
        marks(q, r, [x, 0, 66, 1000], 26, c.dim, 0.4, DROP, 90, 2.4);
        marks(q, r, [x, 0, 14, 1000], 12, c.lit, 0.4, DROP, 80, 2);
      });
    }
    // What he has in mind, pinned up in order.
    for (const [i, n] of [4, 5, 7, 11].entries()) {
      const [x, y] = [206 + i * 196, 440 + wander(i * 4) * 16];
      const paper = () => cut(q, [[x - 46, y - 52], [x + 46, y - 54 + i], [x + 44, y + 54], [x - 47, y + 50]], 1.4, i);
      card(q, paper, mix(c.body, c.lit, 0.55), 6, 0.2);
      q.strokeStyle = css(c.dim, 0.75);
      q.lineWidth = 2.4;
      q.beginPath();
      points(q, x, y, 32, n);
      q.stroke();
      q.lineWidth = 1;
      q.beginPath();
      q.arc(x, y, 32, 0, TAU);
      q.moveTo(x - 40, y);
      q.lineTo(x + 40, y);
      q.stroke();
    }
  },
  mid(q, c, r) {
    beam(q, r, c, -40, 330, 420, -60, 40);
    beam(q, r, c, 1040, 330, 580, -60, 40);
    // The bench, and what he left on it.
    const bench = () => cut(q, box(-30, 812, 1060, 40), 2.4, 4);
    for (const x of [300, 470, 660]) beam(q, r, c, x, 830, x, 1040, 34);
    card(q, bench, c.body, 14);
    inside(q, bench, () => marks(q, r, [0, 812, 1000, 9], 60, c.lit, 0.7, LEVEL, 50, 2));
    shears(q, c, 352, 806, 62, 1.35);
    for (const [x, n, s] of [[620, 5, 30], [690, 7, 34]] as const) card(q, () => points(q, x, 812 - s * 0.7, s, n, 0.3 + x), mix(c.body, c.lit, 0.3), 5);
    // A square sheet, with one of those cut out of it.
    card(q, () => {
      cut(q, [[428, 812], [436, 738], [512, 744], [506, 812]], 1.4, 9);
      points(q, 471, 778, 25, 5);
    }, mix(c.body, c.lit, 0.4), 7);
  },
  near(q, c, r) {
    beam(q, r, c, 34, -40, 34, 1050, 96);
    beam(q, r, c, 966, -40, 966, 1050, 96);
    beam(q, r, c, -40, 58, 1040, 58, 46);
    growth(q, { ...c, lit: mix(c.lit, c.th.haze, 0.5) }, 50, 760, 74, 7, 34);
  },
  front(q, c, r) {
    beam(q, r, c, -30, 210, 190, -20, 40);
    beam(q, r, c, 1030, 210, 810, -20, 40);
  },
  close(q, c) {
    corner(q, c, 0, 0, 200, 260);
    corner(q, c, 1000, 0, -200, 260);
  },
};

/** The same corner with the room tipped over: out on the roofs, and everybody at home. */
const roofs: Place = {
  wrap: null,
  drift: { deep: 4 },
  deep: HIGH,
  far(q, c, r) {
    for (const [x, y, w] of [[-20, 600, 130], [96, 520, 104], [330, 610, 120], [470, 540, 96], [580, 480, 110], [712, 560, 120], [850, 420, 170]] as const) {
      const block = () => cut(q, [[x, y], [x + w / 2, y - w * 0.7], [x + w, y], [x + w, 1060], [x, 1060]], 2, x);
      card(q, block, c.body, 12);
      inside(q, block, () => {
        round(q, r, c, x, y - w, w, 700);
        for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) if (r() < 0.5) {
          q.fillStyle = css(r() < 0.6 ? c.glow : c.dim, 0.25 + r() * 0.3);
          q.fillRect(x + w * (0.16 + i * 0.27), y + 26 + j * 48, w * 0.14, 18);
        }
      });
    }
  },
  mid(q, c, r) {
    const roof = (pts: Pt[], seed: number) => {
      const trace = () => cut(q, pts, 3, seed);
      card(q, trace, c.body, 20);
      inside(q, trace, () => {
        // Tiles.
        for (let y = 560; y < 1040; y += 30) {
          q.strokeStyle = css(y % 90 ? c.dim : c.lit, 0.3);
          q.lineWidth = 2.6;
          q.beginPath();
          for (let x = ((y / 30) % 2) * 20 - 40; x < 1040; x += 40) {
            q.moveTo(x, y);
            q.quadraticCurveTo(x + 20, y + 17 + r() * 3, x + 40, y);
          }
          q.stroke();
        }
      });
    };
    for (const [x, y, w, h] of [[66, 640, 54, 180], [872, 560, 58, 160]] as const) {
      const stack = () => cut(q, box(x, y, w, h), 2, x);
      card(q, stack, c.body, 14);
      inside(q, stack, () => round(q, r, c, x, y, w, h));
      card(q, () => cut(q, box(x - 8, y - 10, w + 16, 18), 1.6, x + 3), mix(c.body, c.lit, 0.3), 8);
    }
    roof([[-60, 800], [220, 720], [520, 1060], [-60, 1060]], 3);
    roof([[360, 1060], [680, 800], [1060, 660], [1060, 1060]], 9);
    // Put out by the chimney, as you would.
    flats(q, c, 128, 752, 74, 3, 1);
  },
  near(q, c, r) {
    const eave = (x: number, way: number) => {
      const trace = () => cut(q, [[x, 560], [x + way * 150, 1060], [x, 1060]], 3, x + 2);
      card(q, trace, c.body, 20);
      inside(q, trace, () => marks(q, r, [way > 0 ? x : x - 200, 560, 200, 500], 70, c.lit, 0.35, () => (way > 0 ? 1.2 : 1.94), 50, 3));
    };
    eave(-10, 1);
    eave(1010, -1);
  },
  front: nothing,
  close(q, c) {
    corner(q, c, 1000, 0, -120, 120);
    corner(q, c, 0, 0, 160, 150);
  },
};

/** Arches, going on a good deal longer than they need to. */
const arches: Paint = (q, c, r) => {
  const trace = () => {
    cut(q, box(-60, 470, 1120, 600), 0, 2);
    for (let i = -1; i < 9; i++) lancet(q, i * 125 + 22, 530, 82, 600);
    // Somebody has been taking the squares out of it.
    for (let i = -1; i < 17; i++) if ((i + 34) % 8 < 5) taken(q, i * 62.5 + 31, 500, 20, wander(((i + 16) % 16) * 5) * 0.1);
  };
  card(q, trace, c.body, 14);
  inside(q, trace, () => {
    marks(q, r, [0, 470, 1000, 14], 60, c.lit, 0.6, LEVEL, 46, 2.4);
    marks(q, r, [0, 510, 1000, 500], 130, c.dim, 0.45, DROP, 60, 2.6);
  });
};
const PLINTH = 360;

/** The second road: a long way across, past what was put up in his honour. */
const ruins: Place = {
  wrap: "x",
  drift: { deep: 4 },
  deep: HIGH,
  far: arches,
  mid(q, c, r) {
    const f = ridge(q, r, c, 800, 30, 3.1, 14);
    column(q, r, c, 120, 640, 50, 300, true);
    column(q, r, c, 196, 716, 46, 200, true);
    column(q, r, c, 760, 590, 56, 360, true);
    shard(q, c, 850, f(850) - 6, 40, 0.3);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 884, 20, 5.1, 18);
    brokenPipe(q, r, c, 560, f(560) - 10, 50, 220, 1.4);
    for (let i = 0; i < 7; i++) {
      const x = r() * SIZE;
      shard(q, c, x, f(x) - 4, 18 + r() * 18, r() * 3);
    }
  },
  front(q, c, r) {
    for (const [x, l] of [[60, 60], [110, 100], [780, 50], [830, 90]] as const) vine(q, r, c, x, 24, l, 26);
  },
  close(q, c, r) {
    for (const [x, l] of [[240, 90], [310, 130], [380, 80]] as const) vine(q, r, { ...c, lit: c.body }, x, 0, l, 60);
  },
  marks: [
    {
      // They had got as far as the ninth point.
      depth: "mid",
      at: 0.17,
      x: 380,
      y: 400,
      w: 420,
      h: 440,
      paint(q, c, r) {
        const [x, y, R] = [200, 170, 112];
        const body = () => {
          const n = 11;
          for (let i = 0; i < n * 2; i++) {
            const a = -Math.PI / 2 + (i / (n * 2)) * TAU;
            // The rest is still only the block it was coming out of.
            const rough = i > 11 && i < 18;
            const s = rough ? R * (0.96 + wander(i * 3) * 0.05) : i % 2 ? R * 0.7 : R;
            const [px, py] = [x + Math.cos(a) * s, y + Math.sin(a) * s];
            if (i) q.lineTo(px, py);
            else q.moveTo(px, py);
          }
          q.closePath();
        };
        card(q, () => cut(q, [[x - 26, y + 80], [x + 26, y + 80], [x + 36, PLINTH], [x - 36, PLINTH]], 2, 3), c.body, 8);
        card(q, body, c.body, 14);
        inside(q, body, () => round(q, r, c, x - R, y - R, R * 2, R * 2));
        q.fillStyle = css(c.dim);
        q.beginPath();
        blob(q, x, y, 30, 1, 5);
        q.fill();
        const base = () => cut(q, box(x - 90, 330, 180, 120), 2, 6);
        card(q, base, c.body, 12);
        tally(q, c, x - 62, 356, 9, 28);
        // And the poles for the ones who were doing it.
        for (const px of [44, 330]) beam(q, r, c, px, 30, px, 440, 10);
        for (const py of [92, 226]) beam(q, r, c, 20, py, 356, py, 9);
        beam(q, r, c, 44, 330, 330, 226, 7);
      },
    },
    {
      // Notices. He has improved since the last one.
      depth: "mid",
      at: 0.84,
      x: 420,
      y: 520,
      w: 380,
      h: 300,
      paint(q, c, r) {
        const wall = () => cut(q, [[10, 300], [16, 70], [90, 52], [150, 84], [260, 40], [362, 66], [370, 300]], 3, 7);
        card(q, wall, c.body, 14);
        inside(q, wall, () => marks(q, r, [0, 40, 380, 260], 60, c.dim, 0.5, LEVEL, 40, 3));
        for (const [i, n] of [5, 7, 11].entries()) {
          const x = 84 + i * 104;
          card(q, () => cut(q, [[x - 36, 118], [x + 36, 116 + i * 2], [x + 35, 204], [x - 34 + i * 8, 208]], 1.2, i), mix(c.body, c.lit, 0.24 + i * 0.16), 5);
          q.fillStyle = css(c.dim, 0.7);
          q.beginPath();
          points(q, x, 160, 25, n);
          q.fill();
        }
        flats(q, c, 330, 292, 70, 3, 1);
      },
    },
  ],
};

/** Farther along the same road: a street with the lights off. */
const street: Place = {
  ...ruins,
  mid(q, c, r) {
    const f = ridge(q, r, c, 800, 24, 1.1, 14);
    // They were all home once.
    for (const [x, s] of [[60, 84], [176, 70], [560, 92], [690, 74], [800, 84]] as const) house(q, r, c, x, f(x) + 8, s, 0);
    for (const x of [320, 480]) tree(q, r, c, x, f(x) + 8, 84);
  },
  marks: [
    {
      // The only one with anything in the window.
      depth: "mid",
      at: 0.52,
      x: 300,
      y: 470,
      w: 360,
      h: 360,
      paint(q, c, r) {
        const shop = () => cut(q, box(50, 110, 250, 240), 2, 3);
        card(q, shop, c.body, 14);
        inside(q, shop, () => round(q, r, c, 50, 110, 250, 240));
        card(q, () => cut(q, [[26, 114], [66, 50], [284, 50], [324, 114]], 2, 6), c.dim, 8);
        q.fillStyle = css(c.glow, 0.24);
        q.fillRect(74, 170, 136, 92);
        q.fillStyle = css(c.dim);
        for (const [i, n] of [4, 7, 11].entries()) {
          q.beginPath();
          crown(q, 98 + i * 44, 260, 32, n);
          q.fill();
        }
        q.fillRect(236, 186, 44, 164);
        for (let i = 0; i < 9; i++) card(q, () => cut(q, [[60 + i * 26, 130], [86 + i * 26, 130], [86 + i * 26, 154], [73 + i * 26, 164], [60 + i * 26, 154]], 0.8, i), mix(c.body, c.lit, i % 2 ? 0.7 : 0.1), 4);
      },
    },
  ],
};

/** The third corner: a hedge nobody has been able to get the better of. */
const thicket: Place = {
  wrap: null,
  drift: { deep: 3 },
  deep(q, c, r) {
    ridge(q, r, c, 560, 30, 0.7, 10);
  },
  far(q, c, r) {
    // Trees that gave up.
    for (const [x, s] of [[70, 1.1], [250, 0.7], [770, 0.8], [940, 1.15]] as const) {
      for (let i = 0; i < 6; i++) briar(q, r, c, x + (i - 3) * 6, 860, -Math.PI / 2 + (i - 2.5) * 0.22, 520 * s * (0.7 + r() * 0.4), 18 * s, (r() - 0.5) * 1.6);
    }
    ridge(q, r, c, 760, 26, 2.6, 12);
    house(q, r, c, 470, 756, 56, 0);
  },
  mid(q, c, r) {
    // A way in, and no way through.
    briar(q, r, c, -20, 1010, -1.35, 1500, 54, 2.5);
    briar(q, r, c, 1020, 1010, -1.8, 1500, 54, -2.5);
    briar(q, r, c, 40, 1040, -1.1, 420, 30, 3.4);
    briar(q, r, c, 960, 1040, -2.05, 420, 30, -3.4);
    ridge(q, r, c, 900, 16, 4.4, 10);
  },
  near(q, c, r) {
    briar(q, r, c, -26, 1010, -1.72, 760, 62, 1.3);
    briar(q, r, c, 1026, 1010, -1.42, 760, 62, -1.3);
    briar(q, r, c, -30, 120, 0.2, 420, 40, -3.2);
    briar(q, r, c, 1030, 90, 2.9, 420, 40, 3.4);
  },
  front(q, c, r) {
    // No farther in than where nobody has any business: these are in front of his warnings.
    briar(q, r, c, -34, 300, -1.02, 270, 40, 3);
    briar(q, r, c, 1034, 300, -2.12, 270, 40, -3);
  },
  close(q, c) {
    corner(q, c, 0, 0, 200, 220);
    corner(q, c, 1000, 0, -200, 220);
  },
};

/** The same corner, pulled apart. There was a bridge. */
const gorge: Place = {
  wrap: null,
  deep(q, c, r) {
    cliffs(q, c, r, [[400, 1.3]], 0);
  },
  far(q, c, r) {
    cliffs(q, c, r, [[300, 1.4]], 0);
    house(q, r, c, 214, 470, 50, 0);
  },
  mid(q, c, r) {
    cliffs(q, c, r, [[176, 1]], 0);
    for (const x of [196, 804]) {
      beam(q, r, c, x, 380, x, 480, 16);
      beam(q, r, c, x + (x < 500 ? -120 : 120), 470, x + (x < 500 ? 24 : -24), 470, 14);
    }
    flats(q, c, 836, 464, 50, 3, 1);
  },
  near: (q, c, r) => cliffs(q, c, r, [[92, 0.6]], 0),
  front: (q, c, r) => cliffs(q, c, r, [[36, 0.4]], 0),
  close(q, c) {
    corner(q, c, 0, 0, 170, 300);
    corner(q, c, 1000, 0, -170, 300);
  },
};

/** Two sides of a drop, each layer farther in than the one in front of it. */
function cliffs(q: Ctx, c: Tones, r: Rand, reaches: readonly (readonly [number, number])[], pale: number): void {
  reaches.forEach(([reach, rough], k) => {
    const tone = paler(c, pale * (1 - k / reaches.length));
    for (const way of [1, -1]) {
      const at = (x: number) => (way > 0 ? x : SIZE - x);
      const pts: Pt[] = [[at(-60), -40]];
      const n = 13;
      for (let i = 0; i <= n; i++) pts.push([at(Math.max(30, reach + wander(i * 0.9 + reach + way * 3) * 74 * rough + (i % 2 ? 14 : -12))), -40 + (i / n) * 1120]);
      pts.push([at(-60), 1080]);
      const trace = () => cut(q, pts, 4, reach + way);
      card(q, trace, tone.body, 24);
      inside(q, trace, () => {
        // Strata.
        for (let y = 0; y < 1040; y += 34) {
          q.fillStyle = css((y / 34) % 3 < 1 ? tone.lit : tone.dim, 0.42);
          q.beginPath();
          for (let i = 0; i < 6; i++) gouge(q, at(r() * reach), y + r() * 20, way * 0.12, way * (50 + r() * 70), 3, 4);
          q.fill();
        }
      });
    }
  });
}

/** A sheet with a hole in it the shape of him. */
const holed = (n: number, R: number, a: number, worn = 90): Paint => (q, c, r) => {
  const [x, y] = [500, 440];
  const trace = () => {
    cut(q, box(-60, -60, 1120, 1160), 0, 1);
    points(q, x, y, R, n, a);
  };
  card(q, trace, c.body, 26);
  inside(q, trace, () => marks(q, r, [0, 0, 1000, 1030], worn, c.lit, 0.3, (px, py) => Math.atan2(py - y, px - x), 40, 2));
  // The knife went over twice.
  q.strokeStyle = css(c.lit, 0.5);
  q.lineWidth = 2;
  q.beginPath();
  points(q, x, y, R + 13, n, a);
  q.stroke();
};

/** And the same again with nothing left in it: only him, and him, and him, all the way in. */
const nowhere: Place = {
  wrap: null,
  rock: { deep: 0.03, far: -0.026, mid: 0.018 },
  deep: holed(22, 236, 0.1),
  far(q, c, r) {
    holed(11, 370, -Math.PI / 2)(q, c, r);
    net(q, { ...c, lit: c.body }, 216, 806, 40, 0.24);
  },
  mid: holed(7, 520, -Math.PI / 2 + 0.2, 60),
  near: holed(5, 700, -Math.PI / 2, 40),
  front: nothing,
  close(q, c) {
    corner(q, c, 0, 0, 170, 190);
    corner(q, c, 1000, 0, -170, 190);
  },
};

/** The third road: everything that was up there, on its way down with you. */
const tumbling: Place = {
  wrap: "y",
  drift: { deep: 6 },
  deep: HIGH,
  far(q, c, r) {
    const pale = paler(c, c.day ? 0 : 0.1);
    brokenPipe(q, r, pale, 170, 200, 70, 330, 0.5);
    frame(q, r, pale, 720, 170, 190, 0.5);
    greatBell(q, r, pale, 860, 460, 110, 0.7);
    frame(q, r, pale, 270, 640, 150, -0.34);
    brokenPipe(q, r, pale, 640, 720, 60, 290, -0.7);
    net(q, pale, 420, 420, 44, 0.6);
    for (let i = 0; i < 9; i++) shard(q, pale, r() * SIZE, r() * SIZE, 12 + r() * 16, r() * 6);
  },
  mid: clouds([-170, 300, 330, 110], [860, 640, 330, 120]),
  near: clouds([-230, 780, 310, 120], [930, 160, 300, 110]),
  front: WISPS,
  close: PUFFS,
};

export const PLACES = new Map<Theme, Place>([
  [THEMES.light, meadow],
  [THEMES.one, hall],
  [THEMES.up, climb],
  [THEMES.upB, steeples],
  [THEMES.upC, flies],
  [THEMES.two, loft],
  [THEMES.twoB, roofs],
  [THEMES.right, ruins],
  [THEMES.rightB, street],
  [THEMES.three, thicket],
  [THEMES.threeB, gorge],
  [THEMES.threeC, nowhere],
  [THEMES.down, tumbling],
  [THEMES.downB, tumbling],
  [THEMES.morning, tumbling],
]);
`,"src/game/render/plate.ts":`import { TAU, type Ctx } from "./pen";
import { gouge } from "./ink";
import type { Shape } from "../ward";

/** What part of the world the window is showing. */
export interface View {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export const seen = (v: View, x: number, y: number, w: number, h: number): boolean => x < v.x1 && x + w > v.x0 && y < v.y1 && y + h > v.y0;
export const hash = (i: number): number => Math.abs(Math.sin(i * 91.7 + 3.1) * 43758.5453) % 1;

/** One plate, in the shape of whatever is being filled up behind it. Its outside is towards -y. */
export function plate(ctx: Ctx, shape: Shape, s: number): void {
  ctx.beginPath();
  if (shape === "moons") {
    ctx.arc(0, 0, s * 0.5, 0.1, Math.PI - 0.1, true);
    ctx.quadraticCurveTo(0, -s * 0.36, s * 0.5, s * 0.05);
  } else if (shape === "lanterns") ctx.ellipse(0, 0, s * 0.4, s * 0.5, 0, 0, TAU);
  else if (shape === "windows") {
    ctx.moveTo(-s * 0.34, s * 0.46);
    ctx.lineTo(-s * 0.34, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.32, -s * 0.44, 0, -s * 0.6);
    ctx.quadraticCurveTo(s * 0.32, -s * 0.44, s * 0.34, -s * 0.1);
    ctx.lineTo(s * 0.34, s * 0.46);
  } else if (shape === "harp") gouge(ctx, 0, s * 0.62, -Math.PI / 2, s * 1.24, s * 0.26);
  else if (shape === "blooms" || shape === "rose") {
    ctx.moveTo(0, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.05, -s * 0.24, -s * 0.5);
    ctx.quadraticCurveTo(0, -s * 0.3, s * 0.24, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.05, 0, s * 0.5);
  } else if (shape === "stars") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2;
      const d = i % 2 ? s * 0.2 : s * 0.62;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
  } else if (shape === "square") {
    ctx.moveTo(-s * 0.6, -s * 0.2);
    ctx.lineTo(s * 0.6, -s * 0.2);
    ctx.lineTo(s * 0.4, s * 0.2);
    ctx.lineTo(-s * 0.4, s * 0.2);
  } else {
    const w = shape === "pipes" ? 0.24 : 0.17;
    ctx.moveTo(-s * w, s * 0.5);
    ctx.lineTo(-s * w, -s * 0.44);
    ctx.lineTo(0, -s * 0.58);
    ctx.lineTo(s * w, -s * 0.44);
    ctx.lineTo(s * w, s * 0.5);
  }
  ctx.closePath();
}
`,"src/game/render/rig.ts":`import type { Slab } from "../arena";
import type { Game } from "../game";
import { BONE, INK, css, mix, type RGB, type Theme } from "../palette";
import { cast } from "./fold";
import { ink } from "./ink";
import { TAU, disc, type Ctx } from "./pen";
import { seen, type View } from "./plate";

/** What the ledges hang from: rope, and the wheels it goes over. The ledges themselves are in stage.ts. */

/** How far below the top of the window the wheels are. */
const LOFT = 34;
const WHEEL = 15;

const hemp = (th: Theme): RGB => mix(th.slab, th.text, 0.42);

/** Rope is a dark line with a paler one twisted round it. */
function rope(ctx: Ctx, th: Theme, pts: readonly (readonly [number, number])[]): void {
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.85);
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = css(hemp(th));
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 3.5]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function knot(ctx: Ctx, th: Theme, x: number, y: number): void {
  disc(ctx, x, y, 6.5);
  ink(ctx, hemp(th), 0.4);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.8);
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function wheel(ctx: Ctx, th: Theme, x: number, y: number, turn: number): void {
  const color = mix(th.slab, BONE, 0.24);
  cast(ctx, () => disc(ctx, 0, 0, WHEEL + 3), x, y, 5, 8);
  // The strap that holds it up.
  ctx.fillStyle = css(mix(th.slab, INK, 0.3));
  ctx.fillRect(x - 4, y - LOFT - 8, 8, LOFT + 8);
  disc(ctx, x, y, WHEEL + 3);
  ink(ctx, color, 0.4);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = css(mix(color, INK, 0.5));
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = turn + (i / 4) * TAU;
    ctx.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
    ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
  }
  ctx.stroke();
}

/** What goes up when you go down. */
function weight(ctx: Ctx, th: Theme, x: number, y: number): void {
  const half = (side: number) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(side * 11, 0);
    ctx.lineTo(side * 21, 44);
    ctx.lineTo(0, 44);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = css(hemp(th));
  ctx.lineWidth = 4;
  disc(ctx, 0, -5, 6);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(6, 10);
    half(side);
    ctx.fillStyle = "rgb(0 0 0 / .28)";
    ctx.fill();
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    half(side);
    ink(ctx, side < 0 ? mix(th.slab, BONE, 0.3) : mix(th.slab, INK, 0.35), 0.45);
  }
  ctx.restore();
}

/** Up from both ends of a ledge to one place over the middle of it. */
function sling(ctx: Ctx, th: Theme, s: Slab, y: number): [number, number] {
  const x = s.x + s.w / 2;
  const half = s.w / 2 - 9;
  rope(ctx, th, [[x - half, y + 4], [x, y - 66], [x + half, y + 4]]);
  for (const d of [-1, 1]) knot(ctx, th, x + half * d, y + 7);
  return [x, y - 66];
}

export function rigs(ctx: Ctx, g: Game, v: View): void {
  const { theme: th } = g;
  let first: Slab | null = null;
  let last: Slab | null = null;
  let mate: Slab | null = null;
  for (const s of g.arena.slabs) {
    if (!s.rig || s.leaving || s.w < 24 || !seen(v, s.x - 300, s.y - 1000, s.w + 600, 1400)) continue;
    const y = s.y + s.dip;
    if (s.rig === "swing") {
      const out = s.w / 2 - 14;
      const home = s.tx + s.tw / 2;
      for (const d of [-1, 1]) {
        rope(ctx, th, [[home + d * out, s.loft - 10], [s.x + s.w / 2 + d * out, y + s.h + 5]]);
        knot(ctx, th, s.x + s.w / 2 + d * out, y + s.h + 6);
      }
    } else if (s.rig === "slat") {
      first ??= s;
      last = s;
    } else {
      const [x, up] = sling(ctx, th, s, y);
      const side = x < 500 ? 1 : -1;
      const loft = s.loft + LOFT;
      if (s.rig === "pulley") {
        const [far, low] = [x + side * WHEEL * 2, loft + 260 - s.sunk];
        rope(ctx, th, [[x, up], [x, loft]]);
        rope(ctx, th, [[far, loft], [far, low - 8]]);
        weight(ctx, th, far, low);
        wheel(ctx, th, x + side * WHEEL, loft, (side * -s.sunk) / WHEEL);
      } else {
        // One rope, from this ledge to that one, over the top.
        rope(ctx, th, [[x, up], [x, loft]]);
        if (mate) {
          rope(ctx, th, [[mate.x + mate.w / 2 + WHEEL, loft - WHEEL], [x - WHEEL, loft - WHEEL]]);
          wheel(ctx, th, mate.x + mate.w / 2 + WHEEL, loft, -mate.sunk / WHEEL);
          wheel(ctx, th, x - WHEEL, loft, -mate.sunk / WHEEL);
        }
        mate = s;
      }
    }
  }
  if (first && last && first !== last) {
    const [a, b] = [first.y + first.dip + 7, last.y + last.dip + 7];
    rope(ctx, th, [[first.x + 5, first.loft - 10], [first.x + 5, a]]);
    rope(ctx, th, [[last.x + last.w - 5, last.loft - 10], [last.x + last.w - 5, b]]);
    // Laced through every one of them.
    ctx.strokeStyle = css(hemp(th));
    ctx.lineWidth = 3;
    ctx.beginPath();
    let was: Slab | null = null;
    for (const s of g.arena.slabs) {
      if (s.rig !== "slat" || s.leaving) continue;
      if (was) {
        ctx.moveTo(was.x + was.w - 7, was.y + was.dip + 8);
        ctx.quadraticCurveTo((was.x + was.w + s.x) / 2, Math.max(was.y + was.dip, s.y + s.dip) + 15, s.x + 7, s.y + s.dip + 8);
      }
      was = s;
    }
    ctx.stroke();
    knot(ctx, th, first.x + 5, a);
    knot(ctx, th, last.x + last.w - 5, b);
  }
}
`,"src/game/render/scenery.ts":`import { BONE, INK, THEMES, css, mix, type RGB, type Theme } from "../palette";
import { FAR, SIZE, SUN } from "../tuning";
import { pressAt, type Tones } from "./cutouts";
import { blob, gouge, halo, ink, over, rng, sheet } from "./ink";
import { TAU, clamp, overshoot, type Ctx } from "./pen";
import { PLACES, nothing, type Mark, type Place } from "./places";

/**
 * Every place is a pop-up book: a sky with the sun in it, and then sheets of card standing one behind another,
 * from something a very long way off to the edges of whatever you are looking through. Each is printed once
 * and kept. They go by at different speeds, so the world has a depth to it even though the window never moves
 * in or out. What is on each of them is in places.ts.
 *
 * Pale things are far away and dark things are close, by a good step from each sheet to the next, because the
 * air between them is what you are really looking at. What you play on is brighter than any of it.
 */

/** How fast each sheet goes by. */
export const SPEED = { deep: 0.12, far: FAR, mid: 0.5, near: 0.75, front: 1.25, close: 1.6 } as const;
export type Depth = keyof typeof SPEED;
/** How much each of them stirs in the draught. */
const DRIFT: Record<Depth, number> = { deep: 0, far: 2, mid: 4, near: 6, front: 11, close: 14 };
/** And how far it slides as you cross the room, when the window can't. */
const LEAN: Record<Depth, number> = { deep: 1, far: 3, mid: 6, near: 10, front: 15, close: 21 };
/** Seconds after the page is turned that each begins to stand up, and how long it takes. */
const RISE: Record<Depth, number> = { deep: 0.06, far: 0.13, mid: 0.23, near: 0.33, front: 0.4, close: 0.42 };
const UNFOLD = 0.6;
/** The farthest and the closest are out of focus, and so don't need printing very finely. */
const GRAIN: Record<Depth, number> = { deep: 0.6, far: 1, mid: 1, near: 1, front: 1, close: 0.17 };
/** Printed a little below the bottom of the window, for when it shakes. */
const BLEED = 30;

export const isDay = (th: Theme) => th.field[1] > 170;
const BLACK: RGB = [0, 0, 0];

/** How much light there still is in the air. Less at every corner, and it comes back on the way down. */
const AIR = new Map<Theme, number>([
  [THEMES.one, 0.9],
  [THEMES.up, 0.74],
  [THEMES.upB, 0.66],
  [THEMES.upC, 0.58],
  [THEMES.two, 0.7],
  [THEMES.twoB, 0.7],
  [THEMES.right, 0.62],
  [THEMES.rightB, 0.6],
  [THEMES.three, 0.7],
  [THEMES.threeB, 0.7],
  [THEMES.threeC, 1.6],
  [THEMES.down, 0.46],
  [THEMES.downB, 0.4],
]);
const airOf = (th: Theme) => AIR.get(th) ?? 1;

// --- printing ----------------------------------------------------------------------------------------------------

export function tones(th: Theme, depth: Depth): Tones {
  const day = isDay(th);
  const air = airOf(th);
  const body = day
    ? mix(mix(th.field, th.slab, { deep: 0.12, far: 0.24, mid: 0.42, near: 0.62, front: 0.95, close: 1 }[depth]), th.tint, { deep: 0.34, far: 0.24, mid: 0.1, near: 0, front: 0, close: 0 }[depth])
    : {
        deep: mix(mix(th.field, th.haze, 0.5 * air), th.tint, 0.1),
        far: mix(mix(th.field, th.haze, 0.22 * air), th.tint, 0.09),
        mid: mix(th.field, th.wall, 0.4),
        near: mix(th.wall, th.field, 0.14),
        front: mix(th.wall, BLACK, 0.36),
        close: mix(th.wall, BLACK, 0.66),
      }[depth];
  // The farther away, the less there is to choose between its light side and its dark.
  return {
    th,
    day,
    body,
    lit: day ? mix(body, th.haze, 0.55) : mix(body, mix(th.haze, th.tint, 0.3), { deep: 0.2, far: 0.3, mid: 0.3, near: 0.2, front: 0.1, close: 0 }[depth]),
    dim: day ? mix(body, mix(th.slab, INK, 0.3), 0.26) : mix(body, BLACK, { deep: 0.1, far: 0.22, mid: 0.36, near: 0.4, front: 0.4, close: 0 }[depth]),
    glow: day ? th.haze : mix(th.haze, BONE, 0.3),
    tint: th.tint,
  };
}

/** Rings of card round the sun, each a little darker than the last, and worked over with a gouge. */
function sky(th: Theme): HTMLCanvasElement {
  const [c, q] = sheet(SIZE * scale, SIZE * scale);
  q.scale(scale, scale);
  const r = rng(41);
  const day = isDay(th);
  const deep = day ? mix(th.field, th.tint, 0.3) : mix(th.field, th.haze, 0.62 * airOf(th));
  q.fillStyle = css(deep);
  q.fillRect(0, 0, SIZE, SIZE);
  const rings = 8;
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1);
    const R = 1120 * (1 - u) ** 1.25 + 214;
    const tone = mix(deep, day ? th.haze : mix(th.haze, BONE, 0.24 * airOf(th)), u ** 1.3);
    q.save();
    q.shadowColor = \`rgb(0 0 0 / \${day ? 0.1 : 0.24})\`;
    q.shadowBlur = 22 * scale;
    q.beginPath();
    blob(q, SUN.x, SUN.y, R, 13, i * 3 + 1);
    q.fillStyle = css(tone);
    q.fill();
    q.restore();
    // Strokes that go round with it.
    for (const [color, n, a] of [[mix(tone, day ? th.tint : BLACK, 0.3), R / 7, 0.4], [mix(tone, day ? BONE : th.haze, 0.5), R / 12, 0.42]] as const) {
      q.fillStyle = css(color, a);
      q.beginPath();
      for (let k = 0; k < n; k++) {
        const t = r() * TAU;
        const d = R - 12 - r() ** 1.6 * 110;
        gouge(q, SUN.x + Math.cos(t) * d, SUN.y + Math.sin(t) * d, t + Math.PI / 2, 26 + r() * 56, 1.6 + r() * 2, d * 0.02);
      }
      q.fill();
    }
  }
  // Down the middle, where the two pages meet.
  for (const [x, w, color] of [[486, 14, BLACK], [500, 5, day ? BONE : th.haze]] as const) {
    const g = q.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, css(color, 0));
    g.addColorStop(1, css(color, day ? 0.05 : 0.22));
    q.fillStyle = g;
    q.fillRect(x, 0, w, SIZE);
  }
  q.beginPath();
  q.rect(0, 0, SIZE, SIZE);
  over(q, "worn", day ? 0.1 : 0.32);
  over(q, "bare", day ? 0.4 : 0.05);
  return c;
}

/** Mist: every sheet is paler towards its foot, so that the one in front of it always has something to stand against. */
const MIST: Record<Depth, number> = { deep: 0.55, far: 0.5, mid: 0.34, near: 0, front: 0, close: 0 };
/** How strongly the edges that face the sun catch it. */
const RIM: Record<Depth, number> = { deep: 0.22, far: 0.4, mid: 0.6, near: 0.55, front: 0.4, close: 0 };

/** A thin line of light along every edge on the side the sun is. Worked out at half the size: it is soft anyway. */
function rim(c: HTMLCanvasElement, q: Ctx, th: Theme, depth: Depth, k: number, tiles: readonly (readonly [number, number])[]): void {
  const [w, h] = [Math.round(c.width / 2), Math.round(c.height / 2)];
  const [solid, s] = sheet(w, h);
  s.drawImage(c, 0, 0, w, h);
  // Only what is card, and not the shadows it throws: anything half there is soon gone if you multiply it by itself.
  s.globalCompositeOperation = "destination-in";
  for (let i = 0; i < 3; i++) s.drawImage(solid, 0, 0);
  const [edge, e] = sheet(w, h);
  e.drawImage(solid, 0, 0);
  e.globalCompositeOperation = "destination-out";
  for (const [x, y] of tiles) e.drawImage(solid, 1.2 * k + x * w, 1.5 * k + y * h);
  e.globalCompositeOperation = "source-in";
  const [sx, sy] = [(SUN.x * k) / 2, (SUN.y * k) / 2];
  const g = e.createRadialGradient(sx, sy, 0, sx, sy, 550 * k);
  const color = isDay(th) ? BONE : mix(th.haze, BONE, 0.45);
  g.addColorStop(0, css(color));
  g.addColorStop(1, css(color, PLACES.get(th)!.wrap ? 0.7 : 0.25));
  e.fillStyle = g;
  e.fillRect(0, 0, w, h);
  q.globalAlpha = RIM[depth] * (isDay(th) ? 1 : 0.4 + Math.min(1, airOf(th)) * 0.6);
  q.drawImage(edge, 0, 0, c.width, c.height);
  q.globalAlpha = 1;
}

/** Does it come round again, and which way? */
const joins = (place: Place, depth: Depth): [boolean, boolean] => [place.wrap === "x" || !!place.drift?.[depth], place.wrap === "y"];

/** One sheet, with everything on it that sticks out over an edge coming back in at the other. */
function press(th: Theme, place: Place, depth: Depth): HTMLCanvasElement {
  const paint = place[depth];
  const [across, down] = joins(place, depth);
  const k = scale * GRAIN[depth];
  const tall = down ? SIZE : SIZE + BLEED;
  const [c, q] = sheet(SIZE * k, tall * k);
  if (paint === nothing) return c;
  pressAt(k);
  q.scale(k, k);
  for (const ox of across ? [-SIZE, 0, SIZE] : [0]) {
    for (const oy of down ? [-SIZE, 0, SIZE] : [0]) {
      q.save();
      q.translate(ox, oy);
      paint(q, tones(th, depth), rng(depth.length * 31 + 7));
      q.restore();
    }
  }
  q.setTransform(1, 0, 0, 1, 0, 0);
  const tiles = [0, -1].flatMap((x) => [0, -1].map((y) => [x, y] as const)).filter(([x, y]) => (across || !x) && (down || !y));
  finish(c, q, th, depth, k, down ? 0 : MIST[depth], tiles);
  return c;
}

/** The light on it, and the air in front of it. */
function finish(c: HTMLCanvasElement, q: Ctx, th: Theme, depth: Depth, k: number, mist: number, tiles: readonly (readonly [number, number])[] = [[0, 0]]): void {
  if (RIM[depth]) rim(c, q, th, depth, k, tiles);
  if (!mist) return;
  const g = q.createLinearGradient(0, 380 * k, 0, 960 * k);
  const color = isDay(th) ? th.haze : mix(th.field, th.haze, 0.62 * airOf(th));
  g.addColorStop(0, css(color, 0));
  g.addColorStop(1, css(color, isDay(th) ? mist * 0.4 : mist));
  q.globalCompositeOperation = "source-atop";
  q.fillStyle = g;
  q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = "source-over";
}

/** Something there is only one of, on a sheet of its own. */
function mint(th: Theme, m: Mark): HTMLCanvasElement {
  const [c, q] = sheet(m.w * scale, m.h * scale);
  pressAt(scale);
  q.scale(scale, scale);
  m.paint(q, tones(th, m.depth), rng(m.w));
  q.setTransform(1, 0, 0, 1, 0, 0);
  finish(c, q, th, m.depth, scale, 0);
  return c;
}

type Key = "sky" | Depth | number;
const SHEETS: readonly Key[] = ["sky", "deep", "far", "mid", "near", "front", "close"];
const keysOf = (th: Theme): Key[] => [...SHEETS, ...(PLACES.get(th)!.marks ?? []).map((_, i) => i)];

/** One sheet, and the pieces of it that have anything on them, in its own pixels. */
interface Print {
  img: HTMLCanvasElement;
  parts: [number, number, number, number][];
  /** The same, cut only where there is nothing, for when it is stretched or leaning and a join would show. */
  isles: [number, number, number, number][];
}
const prints = new Map<Theme, Partial<Record<Key, Print>>>();
type Job = [Theme, Key];
let queue: Job[] = [];
/** The wrong size, now, and to be done again. */
let stale: Job[] = [];

/** Most of a sheet is holes. Laying down only the rest of it is a good deal less work. */
function pieces(img: HTMLCanvasElement): Print["parts"] {
  const step = 8;
  const cell = 8;
  const [c, q] = sheet(Math.ceil(img.width / step), Math.ceil(img.height / step));
  q.drawImage(img, 0, 0, img.width / step, img.height / step);
  const { data } = q.getImageData(0, 0, c.width, c.height);
  const inked = (x0: number, y0: number) => {
    // Looks a little past its own edges, in case something fell between the samples.
    for (let y = Math.max(0, y0 - 2); y < Math.min(c.height, y0 + cell + 2); y++) for (let x = Math.max(0, x0 - 2); x < Math.min(c.width, x0 + cell + 2); x++) if (data[(y * c.width + x) * 4 + 3]) return true;
    return false;
  };
  const size = step * cell;
  const parts: Print["parts"] = [];
  for (let y = 0; y < c.height; y += cell) {
    for (let x = 0; x < c.width; x += cell) {
      if (!inked(x, y)) continue;
      const from = x;
      while (x + cell < c.width && inked(x + cell, y)) x += cell;
      const [px, w] = [from * step, Math.min(img.width, (x + cell) * step) - from * step];
      const h = Math.min(size, img.height - y * step);
      // The same run as the row above is one taller piece.
      const above = parts.find((p) => p[0] === px && p[2] === w && p[1] + p[3] === y * step);
      if (above) above[3] += h;
      else parts.push([px, y * step, w, h]);
    }
  }
  return parts;
}

function isles(img: HTMLCanvasElement): Print["isles"] {
  const step = Math.max(1, Math.round(img.width / 110));
  const [c, q] = sheet(Math.ceil(img.width / step), Math.ceil(img.height / step));
  q.drawImage(img, 0, 0, img.width / step, img.height / step);
  const { data } = q.getImageData(0, 0, c.width, c.height);
  let boxes: Print["isles"] = [];
  // Every run in every row, with some room round it; and then any that touch are one.
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (!data[(y * c.width + x) * 4 + 3]) continue;
      const from = x;
      while (x + 1 < c.width && data[(y * c.width + x + 1) * 4 + 3]) x++;
      let run: [number, number, number, number] = [from - 2, y - 2, x + 3, y + 3];
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b[0] > run[2] || b[2] < run[0] || b[1] > run[3] || b[3] < run[1]) continue;
        run = [Math.min(b[0], run[0]), Math.min(b[1], run[1]), Math.max(b[2], run[2]), Math.max(b[3], run[3])];
        boxes.splice(i, 1);
        i = -1;
      }
      boxes.push(run);
    }
  }
  // A great many little ones is no better than all of it.
  if (boxes.length > 12) boxes = [[0, 0, c.width, c.height]];
  return boxes.map(([x0, y0, x1, y1]) => {
    const [x, y] = [Math.max(0, x0 * step), Math.max(0, y0 * step)];
    return [x, y, Math.min(img.width, x1 * step) - x, Math.min(img.height, y1 * step) - y];
  });
}

const whole = (img: HTMLCanvasElement): Print => ({ img, parts: [[0, 0, img.width, img.height]], isles: [[0, 0, img.width, img.height]] });

function make([th, key]: Job): Print {
  if (key === "sky") return whole(sky(th));
  const place = PLACES.get(th)!;
  if (typeof key === "number") return whole(mint(th, place.marks![key]));
  if (place[key] === nothing) return { img: sheet(1, 1)[0], parts: [], isles: [] };
  const img = press(th, place, key);
  // A coarse one is laid all in one go: it is stretched, and joins in it would show.
  const apart = isles(img);
  return { img, parts: GRAIN[key] < 1 ? apart : pieces(img), isles: apart };
}

/**
 * Sheets are printed at exactly the size they will be seen, up to a point: that is sharpest, and laying
 * one down is then a copy and not a sum. While the window is being dragged about they are only stretched.
 */
let scale = 1;
let wanted = 0;
let settled = 0;
export function fit(to: number, here: Theme): void {
  if (to !== wanted) {
    wanted = to;
    settled = prints.size ? 0 : 99;
  }
  const next = Math.min(1.5, Math.max(0.4, to));
  if (next === scale || ++settled < 20) return;
  scale = next;
  for (const th of prints.keys()) if (th !== here) prints.delete(th);
  const had = prints.get(here) ?? {};
  stale = keysOf(here).filter((k) => had[k]).map((k): Job => [here, k]);
}

function get(th: Theme, key: Key): Print {
  let set = prints.get(th);
  if (!set) {
    set = {};
    prints.set(th, set);
    // Two places at a time is as many as you can see, and there are one or two to come.
    for (const old of prints.keys()) {
      if (prints.size <= (scale > 1.25 ? 3 : 4)) break;
      prints.delete(old);
    }
  }
  return (set[key] ??= make([th, key]));
}

/** Somewhere we are about to be. Printed a sheet at a time, while nobody is looking. */
export function prepare(...themes: readonly Theme[]): void {
  queue = themes.flatMap((th) => keysOf(th).filter((k) => !prints.get(th)?.[k]).map((k): Job => [th, k]));
}
export function printNext(): void {
  const job = queue.shift();
  if (job) get(...job);
}
/** Anything on the wall that is the wrong size. */
export function reprint(): boolean {
  const job = stale.shift();
  const set = job && prints.get(job[0]);
  if (set) set[job[1]] = make(job);
  return !!job;
}

// --- laying them down --------------------------------------------------------------------------------------------

/** Whole pixels only. */
export const snap = (v: number) => Math.round(v * wanted) / wanted;

export interface Look {
  cx: number;
  cy: number;
  /** And how far we had come before that. */
  ox: number;
  oy: number;
  time: number;
  /** The frame is being shaken: what is far away hardly notices. */
  sx: number;
  sy: number;
  /** Which side of the room you are on, from -1 to 1 each way. */
  nx: number;
  ny: number;
  /** Seconds since the page was turned to this place, or, if it is the one being left, away from it. */
  up: number;
  leaving: boolean;
  /** How long the road is, if this is one: less than nothing, if it goes up or back. */
  long: number;
}

/** How far a sheet has got with standing up: 0 flat on the page, 1 upright, and a little over on the way. */
function upright(th: Theme, depth: Depth, v: Look): number {
  // At home there is nothing left to show anybody.
  if (isDay(th) && !v.leaving && PLACES.get(th)!.wrap === "x") return 1;
  if (v.leaving) return 1 - clamp((v.up - 0.1 + RISE[depth] * 0.5) / 0.9) ** 2;
  const t = (v.up - RISE[depth]) / UNFOLD;
  // Slow to leave the page, and then all at once.
  return t >= 1 ? 1 : t <= 0 ? 0 : overshoot(t ** 1.7);
}

/** Go to where this sheet is: whatever belongs to it is drawn in its own place on it. False while it is still flat. */
export function onto(ctx: Ctx, th: Theme, depth: Depth, v: Look): boolean {
  const still = 1 - Math.min(1, SPEED[depth]);
  const [across] = joins(PLACES.get(th)!, depth);
  const sway = across ? 0 : Math.sin(v.time * 0.37 + SPEED[depth] * 9) * DRIFT[depth];
  const s = upright(th, depth, v);
  if (s <= 0.01) return false;
  if (s !== 1) {
    // Hinged along the bottom of the page, or the top if it is what you are looking through; and nearer to you
    // the flatter it lies.
    const hinge = SPEED[depth] > 1 ? 0 : SIZE;
    ctx.translate(500, hinge);
    ctx.scale(1 + (1 - s) * 0.22, s);
    ctx.translate(-500, -hinge);
  }
  const rock = PLACES.get(th)!.rock?.[depth];
  if (rock) {
    ctx.translate(500, 440);
    ctx.rotate(Math.sin(v.time * 0.31 + SPEED[depth] * 4) * rock);
    ctx.translate(-500, -440);
  }
  ctx.translate(snap(sway - v.sx * still - v.nx * LEAN[depth]), snap(-v.sy * still - v.ny * LEAN[depth] * 0.4));
  return true;
}

function stamp(ctx: Ctx, { img, parts, isles }: Print, x: number, y: number, bent: boolean): void {
  const k = SIZE / img.width;
  for (const [px, py, w, h] of bent || Math.abs(img.width - SIZE * wanted) > 0.5 ? isles : parts) {
    const [dx, dy] = [x + px * k, y + py * k];
    if (dx < SIZE + BLEED && dx + w * k > -BLEED && dy < SIZE + BLEED && dy + h * k > -BLEED) ctx.drawImage(img, px, py, w, h, dx, dy, w * k, h * k);
  }
}

/** Where in its thousand units a sheet has got to, as a place at or just before the edge of the window. */
const round = (o: number) => -(snap(((-o % SIZE) + SIZE) % SIZE) % SIZE);
/** How far it has gone by. */
export function along(th: Theme, depth: Depth, v: Look): [number, number] {
  const { wrap } = PLACES.get(th)!;
  return [wrap === "x" ? round(-(v.cx + v.ox) * SPEED[depth]) : 0, wrap === "y" ? round(-(v.cy + v.oy) * SPEED[depth]) : 0];
}

export function drawSheet(ctx: Ctx, th: Theme, depth: Depth, v: Look): void {
  const place = PLACES.get(th)!;
  if (place[depth] === nothing && !place.marks) return;
  ctx.save();
  if (onto(ctx, th, depth, v)) {
    const s = upright(th, depth, v);
    const bent = !!place.rock || s !== 1;
    if (s < 1 && SPEED[depth] < 1) {
      // Its shadow, on whatever is already standing behind it.
      const g = ctx.createLinearGradient(0, SIZE, 0, -200);
      g.addColorStop(0, \`rgb(0 0 0 / \${(1 - s) * (isDay(th) ? 0.24 : 0.6)})\`);
      g.addColorStop(1, "rgb(0 0 0 / 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-100, -200, SIZE + 200, SIZE + 240);
    }
    const print = get(th, depth);
    const [across, down] = joins(place, depth);
    const [gx, gy] = along(th, depth, v);
    const x = across ? round(gx - (place.drift?.[depth] ?? 0) * v.time) : 0;
    const y = down ? round(gy) : 0;
    for (const dx of across ? [x, x + SIZE] : [x]) for (const dy of down ? [y, y + SIZE] : [y]) stamp(ctx, print, dx, dy, bent);
    if (v.long) landmarks(ctx, th, place, depth, v);
  }
  ctx.restore();
}

/** What there is only one of, all the way along. */
function landmarks(ctx: Ctx, th: Theme, place: Place, depth: Depth, v: Look): void {
  place.marks?.forEach((m, i) => {
    if (m.depth !== depth) return;
    const gone = snap((m.at * v.long - (place.wrap === "x" ? v.cx : v.cy)) * SPEED[depth]);
    const [x, y] = place.wrap === "x" ? [m.x + gone, m.y] : [m.x, m.y + gone];
    if (x > SIZE || y > SIZE || x + m.w < 0 || y + m.h < 0) return;
    ctx.drawImage(get(th, i).img, x, y, m.w, m.h);
  });
}

/** What he has been getting farther away from. */
function sun(ctx: Ctx, th: Theme, r: number): void {
  // By day it is paper; by night it is only a paler piece of the dark.
  const day = isDay(th);
  const glow: RGB = day ? [255, 251, 242] : mix(mix(th.slab, th.haze, 0.5), BONE, 0.2);
  halo(ctx, SUN.x, SUN.y, r * 2.4 + 120, glow, day ? 0.8 : 0.5);
  ctx.beginPath();
  blob(ctx, SUN.x, SUN.y, r, 2.4, 2);
  ink(ctx, glow, day ? 0.1 : 0.34);
  if (day) return;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, r - 2, -0.5, 1.9);
  ctx.quadraticCurveTo(SUN.x + r * 0.4, SUN.y + r * 0.4, SUN.x + Math.cos(-0.5) * r, SUN.y + Math.sin(-0.5) * r);
  over(ctx, "shade", 0.26);
}

/** The last couple of skies with the sun in them. It hardly ever moves. */
const skies: { of: HTMLCanvasElement; r: number; img: HTMLCanvasElement; q: Ctx }[] = [];
export function drawSky(ctx: Ctx, th: Theme, r: number): void {
  const of = get(th, "sky").img;
  let s = skies.find((k) => k.of === of);
  if (!s) {
    const [img, q] = sheet(of.width, of.height);
    s = { of, r: -1, img, q };
    if (skies.push(s) > 2) skies.shift();
  }
  if (Math.abs(s.r - r) > 0.7) {
    s.r = r;
    s.q.setTransform(1, 0, 0, 1, 0, 0);
    s.q.drawImage(of, 0, 0);
    s.q.scale(of.width / SIZE, of.width / SIZE);
    sun(s.q, th, r);
  }
  ctx.drawImage(s.img, 0, 0, SIZE, SIZE);
}
`,"src/game/render/scraps.ts":`import type { Game } from "../game";
import { BLOOD, BONE, css, mix } from "../palette";
import { wander } from "./ink";
import { TAU, easeOut, lerp, type Ctx } from "./pen";

/** Torn paper: a ring of it going outwards when he comes apart, and what flutters down afterwards. */
export function scraps(ctx: Ctx, g: Game): void {
  for (const s of g.fx.shocks) {
    const r = lerp(s.from, s.to, easeOut(s.t));
    const thick = 58 * (1 - s.t) ** 1.3;
    const n = 20;
    for (const [grow, color] of [[1.35, BLOOD], [1, BONE]] as const) {
      ctx.fillStyle = css(color);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        // It tears as it goes: every piece is a smaller share of the circle than the last time you looked.
        const mid = ((i + wander(i * 3.7 + s.seed) * 0.3) / n) * TAU;
        const half = (TAU / n) * lerp(0.56, 0.2, s.t) * (0.8 + 0.4 * Math.abs(wander(i * 5.1 + s.seed)));
        const q = r + wander(i * 2.3 + s.seed) * 46 * s.t;
        const rough = (k: number) => 1 + wander(i * 9 + k * 1.7 + s.seed) * 0.5;
        for (let k = 0; k <= 4; k++) {
          const a = mid + (k / 2 - 1) * half;
          const o = q + thick * 0.5 * grow * rough(k) * (k % 4 ? 1 : 0.3);
          if (k) ctx.lineTo(s.x + Math.cos(a) * o, s.y + Math.sin(a) * o);
          else ctx.moveTo(s.x + Math.cos(a) * o, s.y + Math.sin(a) * o);
        }
        for (let k = 4; k >= 0; k--) {
          const a = mid + (k / 2 - 1) * half;
          const o = q - thick * 0.5 * grow * rough(k + 6) * (k % 4 ? 1 : 0.3);
          ctx.lineTo(s.x + Math.cos(a) * o, s.y + Math.sin(a) * o);
        }
        ctx.closePath();
      }
      ctx.fill();
    }
  }
  for (const s of g.fx.scraps) {
    const face = Math.sin(s.turn);
    const q = s.size * Math.min(1, s.life * 3);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.a);
    ctx.scale(1, Math.abs(face) * 0.85 + 0.15);
    ctx.fillStyle = css(face > 0 ? s.color : mix(s.color, BLOOD, 0.45));
    ctx.beginPath();
    ctx.moveTo(-q * 0.5, -q * 0.4);
    ctx.lineTo(q * 0.45, -q * 0.5);
    ctx.lineTo(q * 0.55, q * 0.25);
    ctx.lineTo(q * 0.1, q * 0.5);
    ctx.lineTo(-q * 0.42, q * 0.38);
    ctx.fill();
    ctx.restore();
  }
}
`,"src/game/render/shots.ts":`import type { Game } from "../game";
import { BLOOD, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { STUCK } from "../shots";
import { FLOOR } from "../tuning";
import { folded } from "./fold";
import { halo, ink } from "./ink";
import { TAU, clamp, lerp, overshoot, polygon, type Ctx } from "./pen";

/** What he throws. */

export function shots(ctx: Ctx, g: Game, alpha: number): void {
  if (!g.shots.length) return;
  const { theme: th } = g;
  const pass = (grow: number, color: RGB, waves: boolean) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (const s of g.shots) {
      if (s.kind === "point") continue;
      const x = lerp(s.px, s.x, alpha);
      const y = lerp(s.py, s.y, alpha);
      if (s.kind === "wave") {
        if (!waves) continue;
        // Three crests, the first the tallest, the others hurrying after it.
        const d = Math.sign(s.vx);
        for (let i = 0; i < 3; i++) {
          const born = clamp(s.age / 0.1 - i * 0.7);
          const h = (50 - i * 15 + Math.sin(s.age * 30 + i * 2) * 5) * born;
          const cx = x - d * i * 23;
          if (h <= 0 || g.arena.groundAt(cx) === null) continue;
          ctx.moveTo(cx + d * 17, FLOOR);
          ctx.lineTo(cx + d * 9, FLOOR - h);
          ctx.lineTo(cx - d * 21, FLOOR);
          ctx.closePath();
        }
      } else {
        const born = Math.min(1, s.age / 0.08 + 0.3);
        const r = Math.max(0, s.r * born + grow);
        const a = Math.atan2(s.vy, s.vx);
        const k = 1.06 + Math.min(0.2, Math.hypot(s.vx, s.vy) / 2600) + (1 - born) * 0.5;
        ctx.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
        ctx.ellipse(x, y, r * k, r / k, a, 0, TAU);
      }
    }
    ctx.fill();
  };
  pass(4, th.field, false);
  pass(0, RED, true);
  pass(-5.5, BONE, false);
}

export function points(ctx: Ctx, g: Game, alpha: number): void {
  for (const s of g.shots) {
    if (s.kind !== "point") continue;
    const x = lerp(s.px, s.x, alpha);
    const y = lerp(s.py, s.y, alpha);
    const yours = s.mode === "struck";
    // Stuck in the floor it has gone the colour of everything else that is safe; and it comes back to him red.
    const spent = s.mode === "stuck" ? clamp(s.age / 0.25) * (1 - clamp((s.age - STUCK + 0.6) / 0.5)) : 0;
    const v = Math.hypot(s.vx, s.vy);
    ctx.save();
    ctx.translate(x, y);
    if (s.mode !== "orbit" && v > 200) {
      ctx.save();
      ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.fillStyle = css(yours ? g.theme.player : RED, 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -s.r * 0.7);
      ctx.lineTo(-Math.min(120, v * 0.1), 0);
      ctx.lineTo(0, s.r * 0.7);
      ctx.fill();
      ctx.restore();
    }
    const size = (s.mode === "stuck" ? 1.22 : overshoot(clamp(s.age / 0.16))) * s.r;
    halo(ctx, 0, 0, size * 3, yours ? g.theme.player : mix(RED, BONE, spent), 0.3);
    ctx.rotate(s.a);
    polygon(ctx, size * 1.42 + 5, 3);
    ctx.fillStyle = css(mix(g.theme.field, g.theme.wall, 0.5));
    ctx.fill();
    if (yours) {
      polygon(ctx, size * 1.42, 3);
      ink(ctx, g.theme.player, 0.3);
    } else folded(ctx, size * 1.42, 3, mix(RED, BONE, spent * 0.92), s.a);
    polygon(ctx, size * 0.72, 3, Math.PI);
    ink(ctx, yours ? BONE : mix(BLOOD, mix(BONE, INK, 0.45), spent), 0.3);
    ctx.restore();
  }
}
`,"src/game/render/stage.ts":`import type { Slab } from "../arena";
import type { Game } from "../game";
import { BONE, INK, css, mix, type RGB, type Theme } from "../palette";
import { way } from "../path";
import { L, R, SIZE } from "../tuning";
import { LEFT, type Ward } from "../ward";
import { box, cut, gouge, halo, ink, over, wander } from "./ink";
import { TAU, clamp, disc, lerp, type Ctx } from "./pen";
import { hash, plate, seen, type View } from "./plate";
import { isDay } from "./scenery";

/** Everything you stand on, or open. */

/** What is left to do, hung on the thing it will open. They go out as the scene fills up. */
function ring(ctx: Ctx, g: Game, x: number, y: number, w: Ward, r: number): void {
  const { theme: th } = g;
  halo(ctx, x, y, r * 2.6, w.hue, 0.26 + 0.05 * Math.sin(g.time * 2.4));
  const size = Math.min(26, (r * 5.4) / w.n);
  for (let i = 0; i < w.n; i++) {
    const a = ((i + 0.5) / w.n) * TAU;
    ctx.save();
    ctx.translate(x + Math.sin(a) * r, y - Math.cos(a) * r);
    ctx.rotate(a);
    const on = !g.alight(i);
    plate(ctx, w.shape, size * (on ? 1 : 0.8));
    if (on) ink(ctx, w.hue, 0.3);
    else {
      ctx.strokeStyle = css(mix(th.slab, w.hue, 0.5), 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Card, thick enough to stand on, with its shadow on whatever is behind it. */
function board(ctx: Ctx, th: Theme, x: number, y: number, w: number, h: number, tone: RGB, seed: number, v: View): void {
  if (w < 2) return;
  // Only the part in the window: some of these are very big.
  const x0 = Math.max(x, v.x0 - 60);
  const x1 = Math.min(x + w, v.x1 + 60);
  const y0 = Math.max(y, v.y0 - 60);
  const y1 = Math.min(y + h, v.y1 + 90);
  ctx.fillStyle = \`rgb(0 0 0 / \${isDay(th) ? 0.12 : 0.3})\`;
  ctx.fillRect(x0 + 8, y0 + 13, x1 - x0, y1 - y0);
  const amp = h < 40 ? 1.1 : 2;
  const path = () => {
    // The wobble belongs to the place and not to the piece that happens to be showing.
    const s = 24;
    const e = (q: number, k: number) => wander(q / s + seed + k * 17) * amp;
    for (let q = x0; q < x1; q += s) ctx.lineTo(q, y0 + (y0 === y ? 0 : e(q, 0)));
    ctx.lineTo(x1, y0);
    for (let q = y0; q < y1; q += s) ctx.lineTo(x1 + (q > y0 ? e(q, 1) : 0), q);
    for (let q = x1; q > x0; q -= s) ctx.lineTo(q, y1 + e(q, 2));
    for (let q = y1; q > y0; q -= s) ctx.lineTo(x0 + e(q, 3), q);
    ctx.closePath();
  };
  ctx.beginPath();
  path();
  ink(ctx, tone, isDay(th) ? 0.26 : 0.5);
}

/** The bright line that means you can stand on it, laid on by hand. */
function lip(ctx: Ctx, color: RGB, x: number, y: number, w: number): void {
  if (w < 4) return;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(x - 1, y);
  ctx.lineTo(x + w + 1, y);
  const n = Math.max(2, Math.round(w / 34));
  for (let i = n; i >= 0; i--) ctx.lineTo(x + (i * w) / n, y + 4.6 + wander(x * 0.031 + i * 1.7) * 1.5);
  ctx.closePath();
  ctx.fill();
}

function block(ctx: Ctx, th: Theme, s: Slab, y: number, v: View): void {
  board(ctx, th, s.x, y, s.w, s.h, th.slab, s.w * 0.013 + s.h, v);
  if (s.w < 60 || s.h < 60) return;
  // The case of the organ: panels, so you can see how fast it goes by.
  const n = Math.max(1, Math.round(s.w / 92));
  const m = Math.max(1, Math.round(s.h / 170));
  const [pw, ph] = [s.w / n, s.h / m];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const x = s.x + i * pw + 12;
      const t = y + j * ph + 14;
      const [w, h] = [pw - 24, ph - 28];
      if (!seen(v, x, t, w, h)) continue;
      ctx.beginPath();
      cut(ctx, box(x, t, w, h), 1.2, i * 7 + j * 3);
      ctx.fillStyle = css(mix(th.slab, th.wall, 0.34));
      ctx.fill();
      over(ctx, "shade", 0.34);
      // Lit on the two edges that face the sun, and a slot down the middle.
      ctx.fillStyle = css(mix(th.slab, th.haze, 0.55), 0.7);
      ctx.fillRect(x, t + h - 2, w, 3);
      ctx.fillRect(x + w - 2, t, 3, h);
      ctx.fillStyle = css(mix(th.slab, INK, 0.62), 0.8);
      ctx.beginPath();
      gouge(ctx, x + w / 2, t + h * 0.16, Math.PI / 2, h * 0.68, 5.5);
      ctx.fill();
    }
  }
}

/** Where something is going to be. */
function promise(ctx: Ctx, th: Theme, hue: RGB, x: number, y: number, w: number, h: number, time: number): void {
  ctx.strokeStyle = css(mix(hue, th.text, 0.2), 0.62);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([9, 9]);
  ctx.lineDashOffset = -time * 12;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = css(hue, 0.07);
  ctx.fillRect(x, y, w, h);
}

/** A skin stretched over a hole, and how much more of this it will take. */
function drum(ctx: Ctx, g: Game, s: Slab, y: number, v: View): void {
  const { theme: th } = g;
  const hue = LEFT[s.hits - 1];
  // One more layer hanging under it for each strike after the next, with a scalloped edge.
  for (let i = s.hits - 1; i > 0; i--) {
    const drop = s.h + i * 13;
    const w = 38;
    const edge = (dy: number) => {
      ctx.beginPath();
      ctx.moveTo(s.x + 3, y + 8);
      const n = Math.round((s.w - 6) / w);
      const each = (s.w - 6) / n;
      ctx.lineTo(s.x + 3, y + drop - 7 + dy);
      for (let k = 0; k < n; k++) ctx.quadraticCurveTo(s.x + 3 + (k + 0.5) * each, y + drop + 9 + dy, s.x + 3 + (k + 1) * each, y + drop - 7 + dy);
      ctx.lineTo(s.x + s.w - 3, y + 8);
      ctx.closePath();
    };
    edge(6);
    ctx.fillStyle = "rgb(0 0 0 / .26)";
    ctx.fill();
    edge(0);
    ink(ctx, mix(LEFT[i], th.slab, 0.12), 0.34);
  }
  halo(ctx, s.x + s.w / 2, y + s.h, s.w * 0.42, hue, 0.2 + 0.06 * Math.sin(g.time * 3.4));
  board(ctx, th, s.x, y, s.w, s.h, mix(th.slab, hue, 0.42), 5, v);
  ctx.beginPath();
  ctx.rect(s.x, y + 5, s.w, s.h - 5);
  over(ctx, "shine", 0.24);
  const hurt = 1 - s.hits / s.whole;
  // Cracks, from the middle out, more of them each time.
  ctx.strokeStyle = css(mix(th.slab, INK, 0.75));
  ctx.lineCap = "round";
  const n = 2 + Math.round(hurt * 9);
  for (let i = 0; i < n; i++) {
    const at = s.x + s.w * (0.16 + 0.68 * hash(i * 1.7 + s.x));
    let [x, q] = [at, y + (i % 2 ? 2 : s.h)];
    ctx.lineWidth = 2 + hurt * 2.6;
    ctx.beginPath();
    ctx.moveTo(x, q);
    for (let k = 0; k < 4; k++) {
      x += (hash(i * 5 + k) - 0.5) * 34;
      q += ((i % 2 ? 1 : -1) * (s.h * (0.5 + hurt * 0.5))) / 4;
      ctx.lineTo(x, q);
    }
    ctx.stroke();
  }
  lip(ctx, th.edge, s.x, y, s.w);
  for (let i = 0; i < s.whole; i++) {
    const x = s.x + s.w / 2 + (i - (s.whole - 1) / 2) * 30;
    ctx.save();
    ctx.translate(x, y + s.h / 2 + 3);
    plate(ctx, g.ward.shape, 24);
    if (i < s.hits) ink(ctx, LEFT[i], 0.25);
    else {
      ctx.strokeStyle = css(INK, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** A floor of paper, off a roll: thin, pale, and with holes down the edge for something to pull it along by. */
function sheet(ctx: Ctx, th: Theme, s: Slab, y: number, v: View): void {
  board(ctx, th, s.x, y, s.w, s.h, mix(BONE, th.slab, 0.3), 5, v);
  ctx.fillStyle = css(mix(th.slab, th.wall, 0.5));
  ctx.beginPath();
  for (let x = Math.ceil((s.x + 12) / 34) * 34; x < s.x + s.w - 10; x += 34) ctx.ellipse(x, y + s.h * 0.6, 7, 4, 0, 0, TAU);
  ctx.fill("evenodd");
  lip(ctx, th.edge, s.x, y, s.w);
  // Curled a little where something has been through it.
  for (const [x, d] of [[s.x, 1], [s.x + s.w, -1]] as const) {
    if (x < L + 4 || x > R - 4) continue;
    ctx.beginPath();
    ctx.moveTo(x + d * 16, y + 3);
    ctx.quadraticCurveTo(x, y + 4, x - d * 4, y + s.h + 13);
    ctx.lineTo(x + d * 14, y + s.h);
    ink(ctx, mix(BONE, th.slab, 0.12), 0.3);
  }
}

export function slabs(ctx: Ctx, g: Game, v: View): void {
  const { theme: th, lock } = g;
  for (const s of g.arena.slabs) {
    // Drawn with what turns it.
    if (s.id === "page") continue;
    const y = s.y + s.dip;
    if (s.needs && s.span && !g.arena.opened.has(s.needs)) {
      const x = s.x - s.span / 2;
      if (seen(v, x, y, s.span, s.h)) promise(ctx, th, g.ward.hue, x, y, s.span, s.h, g.time);
      continue;
    }
    if (!seen(v, s.x - 80, y - 10, s.w + 160, s.h + (s.sinks ? SIZE : 20))) continue;
    if (s.glide && !s.leaving) {
      // The rail it runs on.
      const home = s.tx + s.tw / 2;
      const reach = Math.abs(s.glide) + s.tw / 2;
      ctx.fillStyle = css(th.wall, 0.5);
      ctx.fillRect(home - reach, y + 3, reach * 2, 8);
      ctx.fillStyle = css(th.text, 0.2);
      ctx.fillRect(home - reach, y + 6, reach * 2, 2);
      for (const d of [-1, 1]) {
        disc(ctx, home + d * reach, y + 7, 6);
        ctx.fill();
      }
    }
    if (s.sinks && !s.leaving) {
      // A piston: anything on a post like this is going down.
      board(ctx, th, s.x + s.w / 2 - 8, y + s.h, 16, SIZE, mix(th.slab, th.wall, 0.45), 3, v);
      ctx.fillStyle = css(th.edge, 0.4 + 0.5 * clamp(s.sunk / 60));
      ctx.beginPath();
      ctx.moveTo(s.x + s.w / 2 - 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2 + 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2, y + s.h + 19);
      ctx.fill();
    }
    if (s.id === "sheet") {
      sheet(ctx, th, s, y, v);
      continue;
    }
    if (s.id === "drum") {
      drum(ctx, g, s, y, v);
      continue;
    }
    if (s.id === "block" || s.id === "door") {
      block(ctx, th, s, y, v);
      if (s.id === "door") {
        const shut = !g.arena.opened.has(s.needs!);
        ctx.beginPath();
        ctx.rect(s.x, y, s.w, s.h);
        ctx.strokeStyle = css(mix(th.slab, g.ward.hue, shut ? 0.62 : 0.3));
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      if (s.bare) continue;
    } else {
      board(ctx, th, s.x, y, s.w, s.h, th.slab, s.id.charCodeAt(0), v);
      if (s.solid && s.w > 60) {
        // Ground: something under it.
        ctx.beginPath();
        ctx.rect(s.x, y + 26, s.w, s.h - 26);
        over(ctx, "shade", isDay(th) ? 0.07 : 0.32);
        ctx.fillStyle = css(mix(th.slab, INK, 0.5), isDay(th) ? 0.2 : 0.5);
        ctx.beginPath();
        for (let i = 0; i < s.w / 30; i++) gouge(ctx, s.x + 8 + hash(i + s.id.charCodeAt(0)) * (s.w - 60), y + 14 + hash(i * 2.3) * 30, 0, 26 + hash(i * 3.1) * 34, 2.2, 2);
        ctx.fill();
      } else if (s.w > 30) {
        ctx.beginPath();
        ctx.rect(s.x, y + s.h * 0.62, s.w, s.h * 0.4);
        over(ctx, "shade", 0.7);
      }
    }
    lip(ctx, th.edge, s.x, y, s.w);
  }
  if (lock?.opens && lock.at && !g.arena.opened.has(lock.opens) && seen(v, lock.at.x - 90, lock.at.y - 90, 180, 180)) ring(ctx, g, lock.at.x, lock.at.y, lock.ward, 42);
}

/** Stuck? This is the way: your own arc from one thing to the next, in your colour. */
export function trail(ctx: Ctx, g: Game, v: View): void {
  const { path, leg } = g.road!;
  if (path.dy > 0) return;
  const stops = way(path, leg);
  ctx.fillStyle = css(g.theme.lit, 0.5);
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [stops[i - 1], stops[i]];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 330 || !seen(v, Math.min(a.x, b.x), b.y - 200, Math.abs(b.x - a.x), 400)) continue;
    const rise = Math.max(40, 120 - Math.max(0, a.y - b.y) / 2);
    for (let k = 1; k < 9; k++) {
      const t = k / 9;
      // They run along it, so you can see which way.
      const near = 1 - Math.abs((((g.time * 1.1 - i - t) % 3) + 3) % 3 - 0.5);
      disc(ctx, lerp(a.x, b.x, t), lerp(a.y, b.y, t) - 58 - 4 * rise * t * (1 - t), 3 + 2.5 * Math.max(0, near));
      ctx.fill();
    }
  }
}
`,"src/game/render/strings.ts":`import type { Game } from "../game";
import { BONE, INK, css, mix, type RGB, type Theme } from "../palette";
import type { Bowstring } from "../strings";
import { L, R } from "../tuning";
import { halo, ink, over } from "./ink";
import { TAU, clamp, disc, lerp, type Ctx } from "./pen";
import { seen, type View } from "./plate";

/** Bowstrings: the string itself, the pegs it is tied to, and where it is about to send you. */

/** How far off its line it is, \`u\` along it, for a string that has been let go of. */
function shiver(s: Bowstring, u: number, late = 0): number {
  const t = Math.max(0, s.since - late);
  const k = s.hum * Math.exp(-2.6 * t) * Math.min(30, s.len * 0.14);
  return k * (Math.sin(u * Math.PI) * Math.cos(t * 62) + 0.34 * Math.sin(u * TAU) * Math.sin(t * 131));
}

/** Adds the string to the path. */
function trace(ctx: Ctx, s: Bowstring, late = 0): void {
  ctx.beginPath();
  if (s.on) {
    // Pulled straight from each peg to where they are standing.
    const wide = 19 / s.len;
    ctx.moveTo(...s.at(0));
    ctx.lineTo(...s.at(Math.max(0, s.u - wide), s.sag - 1));
    ctx.lineTo(...s.at(Math.min(1, s.u + wide), s.sag - 1));
    ctx.lineTo(...s.at(1));
    return;
  }
  const loose = (1 - s.taut) * Math.min(60, s.len * 0.24);
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const [x, y] = s.at(u, shiver(s, u, late));
    // Slack, it hangs the way anything does: straight down.
    ctx.lineTo(x, y + loose * 4 * u * (1 - u));
  }
}

/** A tuning peg in a cut-out bracket, leaning the way it is pulled. */
function peg(ctx: Ctx, g: Game, s: Bowstring, end: 0 | 1, hue: RGB): void {
  const { theme: th } = g;
  const [x, y] = s.at(end);
  const wall = x < L + 90 ? -1 : x > R - 90 && x < R + 60 ? 1 : 0;
  const pull = s.on ? s.sag / 74 : s.hum * Math.exp(-4 * s.since) * Math.cos(s.since * 62) * 0.5;
  // Pale, and with a dark line round it, like everything you can use.
  const body = mix(th.slab, BONE, 0.5);
  const line = css(mix(th.wall, INK, 0.3));
  ctx.save();
  ctx.translate(x, y);
  if (wall) {
    ctx.beginPath();
    ctx.moveTo(wall * (wall < 0 ? x - L + 4 : R - x + 4), -26);
    ctx.quadraticCurveTo(wall * 14, -20, -wall * 6, -12);
    ctx.lineTo(-wall * 6, 12);
    ctx.quadraticCurveTo(wall * 14, 20, wall * (wall < 0 ? x - L + 4 : R - x + 4), 40);
    ink(ctx, mix(th.slab, th.wall, 0.25), 0.4);
  } else {
    // Hung from somewhere out of sight, like everything else here.
    ctx.strokeStyle = css(mix(th.slab, BONE, 0.25), 0.5);
    ctx.lineWidth = 2;
    const lean = Math.max(-16, Math.min(16, g.air.at(x, y - 50)[0] * 0.05)) + pull * (end ? 5 : -5);
    ctx.beginPath();
    for (const d of [-7, 7]) {
      ctx.moveTo(d, -8);
      ctx.quadraticCurveTo(d * 0.7 + lean, -50, d * 0.4, -96);
    }
    ctx.stroke();
  }
  // Inwards and down, by as much as it is being asked to hold.
  const along = Math.atan2(s.y1 - s.y, s.x1 - s.x);
  ctx.rotate(along + (end ? -1 : 1) * pull * 0.5);
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fillRect(-7, -14, 24, 44);
  // The handle, the post and the hole the string goes through.
  ctx.beginPath();
  ctx.moveTo(-6, -20);
  ctx.lineTo(6, -20);
  ctx.lineTo(8, 14);
  ctx.lineTo(-8, 14);
  ctx.closePath();
  ctx.ellipse(0, 25, 15, 11, 0, 0, TAU);
  ctx.strokeStyle = line;
  ctx.lineWidth = 6;
  ctx.stroke();
  ink(ctx, body, 0.35);
  ctx.beginPath();
  ctx.ellipse(0, 25, 15, 11, 0, 0, TAU);
  ink(ctx, mix(body, th.slab, 0.45), 0.4);
  over(ctx, "shade", 0.3);
  disc(ctx, 0, 0, 6);
  ink(ctx, mix(BONE, hue, 0.2), 0.2);
  disc(ctx, 0, 0, 2.2);
  ctx.fillStyle = css(INK);
  ctx.fill();
  ctx.restore();
}

/** Your own arc, in your colour, with you at the end of it. */
function aim(ctx: Ctx, th: Theme, dots: readonly [number, number][], k: number, time: number): void {
  if (dots.length < 2) return;
  dots.forEach(([x, y], i) => {
    const u = i / dots.length;
    // It runs along, so there is no doubt which way.
    const run = 1 - Math.abs((((time * 2.2 - i * 0.16) % 1) + 1) % 1 - 0.5) * 2;
    ctx.fillStyle = css(th.lit, k * (0.95 - u * 0.35));
    disc(ctx, x, y, (4.6 - u * 1.8) * (0.8 + 0.45 * run));
    ctx.fill();
  });
  const [x, y] = dots[dots.length - 1];
  ctx.strokeStyle = css(th.lit, k * 0.9);
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 15, y - 15, 30, 30);
}

function one(ctx: Ctx, g: Game, s: Bowstring): void {
  const { theme: th, player: p } = g;
  const { hue } = g.ward;
  const lively = s.hum * Math.exp(-2.2 * s.since);
  const tight = s.on ? s.draw : 0;
  ctx.lineCap = ctx.lineJoin = "round";
  // Thinner the harder it is pulled.
  const w = lerp(5.4, 2.6, tight);
  ctx.save();
  ctx.translate(7, 12);
  trace(ctx, s);
  ctx.strokeStyle = "rgb(0 0 0 / .26)";
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
  if (lively > 0.05 && !s.on) {
    // It is in more than one place at once.
    for (const late of [0.017, 0.034]) {
      trace(ctx, s, late);
      ctx.strokeStyle = css(hue, 0.5 * clamp(lively * 1.4));
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  trace(ctx, s);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.9);
  ctx.lineWidth = w + 5;
  ctx.stroke();
  const color = s.taut < 1 ? mix(th.slab, BONE, 0.35 + 0.65 * s.taut) : mix(mix(BONE, hue, clamp(lively * 1.3) * 0.8), th.lit, tight * 0.55);
  ctx.strokeStyle = css(color);
  ctx.lineWidth = w;
  ctx.stroke();
  peg(ctx, g, s, 0, hue);
  peg(ctx, g, s, 1, hue);
  if (s.on) {
    const [x, y] = s.at(s.u, s.sag);
    halo(ctx, x, y, 60 + 50 * tight, th.lit, 0.2 + 0.4 * tight);
    aim(ctx, th, s.flight(p), 0.4 + 0.6 * tight, g.time);
  } else if (s.taut === 1 && !p.string && !p.ground && s.cool <= 0 && p.vy > -200) {
    // Coming down on it: where it goes, if you let it have all of it.
    const { mid } = s;
    const d = (p.x - mid.x) * s.nx + (p.y - mid.y) * s.ny;
    const k = clamp(1.5 - d / 150) * clamp(2.2 - Math.abs(p.x - mid.x) / (s.len / 2));
    if (d > 0 && k > 0.02) aim(ctx, th, s.flight({ x: mid.x + s.nx * (21 - s.deep), y: mid.y + s.ny * (21 - s.deep) }, s.power), k * 0.5, g.time);
  }
}

export function strings(ctx: Ctx, g: Game, v: View): void {
  for (const s of g.hazards.strings) {
    if (s.after > 0) continue;
    if (seen(v, s.x - 60, Math.min(s.y, s.y1) - 110, s.x1 - s.x + 120, Math.abs(s.y1 - s.y) + 220)) one(ctx, g, s);
  }
}
`,"src/game/render/warnings.ts":`import type { Game } from "../game";
import type { Way } from "../king";
import { AMBER, BONE, INK, RED, css, mix } from "../palette";
import { LANE_W, SIZE, SPIKE_Y, T, laneX } from "../tuning";
import { halo, ink, over, wander } from "./ink";
import { clamp, disc, easeOut, lerp, type Ctx } from "./pen";

/** What is about to happen. */

/** His chords: a lane fills with amber from the floor, and when it is full it speaks. */
export function pipesOfWar(ctx: Ctx, g: Game): void {
  for (const p of g.king.pipes) {
    const x = laneX(p.lane) + 5;
    const w = LANE_W - 10;
    if (p.t < p.warn) {
      const t = p.t / p.warn;
      const h = (SIZE - T) * easeOut(t);
      ctx.fillStyle = css(AMBER, t > 0.86 ? 0.5 : 0.13);
      ctx.fillRect(x, SIZE - h, w, h);
      ctx.fillStyle = css(AMBER);
      ctx.fillRect(x, T, 3, SIZE);
      ctx.fillRect(x + w - 3, T, 3, SIZE);
      ctx.fillRect(x, SIZE - h, w, 8);
    } else {
      const t = (p.t - p.warn) / (p.fire + 0.16);
      const k = t < 0.62 ? 1 : 1 - (t - 0.62) / 0.38;
      const ww = w * k;
      // Laid on so hard and fast that it has barely stayed inside the lines.
      const bar = (wide: number, rough: number, k0: number) => {
        const m = x + w / 2;
        const s = Math.floor(p.t * 24) * 3.7 + p.lane * 11 + k0;
        ctx.beginPath();
        for (let y = T - 10; y <= SIZE + 10; y += 30) ctx.lineTo(m - wide / 2 + wander(y / 34 + s) * rough, y);
        for (let y = SIZE + 10; y >= T - 10; y -= 30) ctx.lineTo(m + wide / 2 + wander(y / 34 + s + 50) * rough, y);
        ctx.closePath();
      };
      halo(ctx, x + w / 2, SIZE / 2, SIZE * 0.62, RED, 0.3 * k);
      bar(ww, 3 * k, 0);
      ink(ctx, RED, 0.4);
      over(ctx, "shine", 0.1);
      bar(ww * 0.42 * (1 - t * 0.6), 5 * k, 7);
      ink(ctx, BONE, 0.3);
    }
  }
}

/** What he is swinging on. It is only thread, and he is not light. */
export function thread(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  if (!k.thread) return;
  const [x, y] = [lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha)];
  const give = clamp(Math.abs(k.vx) / 900) * 26 * -Math.sign(k.vx);
  for (const [w, c, a] of [[8, INK, 0.3], [3.5, g.theme.text, 0.85]] as const) {
    ctx.strokeStyle = css(c, a);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(k.thread.x, k.thread.y);
    ctx.quadraticCurveTo((k.thread.x + x) / 2 + give, (k.thread.y + y) / 2, x, y);
    ctx.stroke();
  }
  ctx.fillStyle = css(g.theme.text);
  disc(ctx, k.thread.x, k.thread.y + 5, 9);
  ctx.fill();
}

/**
 * Where he is about to go: all of it, as wide as he is. It fills from his end, with arrows running along the
 * part that is full. When it clicks it has stopped moving, and when it is full he goes.
 */
export function warnings(ctx: Ctx, g: Game): void {
  const w = g.king.warning;
  if (w) for (const way of w.ways) lane(ctx, g, way, w.t, w.locked);
  for (const s of g.shots) {
    if (s.mode !== "hang") continue;
    const t = clamp(s.age / s.wait);
    lane(ctx, g, { pts: [[s.x, T], [s.x, g.arena.groundAt(s.x) ?? SPIKE_Y]], w: 58 }, t, t > 0.7);
  }
}

export function lane(ctx: Ctx, g: Game, { pts, w }: Way, t: number, locked: boolean): void {
  const n = pts.length;
  const at: number[] = [0];
  for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const long = at[n - 1];
  if (long < 2) return;
  const loop = Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 2;
  /** So far along it, and which way it is going there. */
  const point = (d: number): [number, number, number] => {
    let i = 1;
    while (i < n - 1 && at[i] < d) i++;
    const u = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
    const [a, b] = [pts[i - 1], pts[i]];
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  const trace = (to: number) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => at[i] <= to && ctx.lineTo(x, y));
    const [x, y] = point(to);
    ctx.lineTo(x, y);
  };
  const kick = locked ? Math.exp(-Math.max(0, t - 0.62) * 9) : 0;
  const flash = t > 0.88 ? 0.5 + 0.5 * Math.sin(g.time * 70) : 0;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = loop ? "butt" : "round";
  trace(long);
  ctx.strokeStyle = css(AMBER, locked ? 0.2 : 0.11);
  ctx.lineWidth = w;
  ctx.stroke();
  trace(long * easeOut(clamp(t / 0.94)));
  ctx.strokeStyle = css(mix(AMBER, BONE, flash * 0.7), (locked ? 0.34 : 0.2) + flash * 0.25);
  ctx.lineWidth = w - 8;
  ctx.stroke();
  // Both sides of it, drawn by hand.
  ctx.strokeStyle = css(mix(AMBER, BONE, kick * 0.6));
  ctx.lineWidth = (locked ? 6 : 3) + kick * 7;
  ctx.lineCap = "round";
  const steps = Math.max(2, Math.ceil(long / 26));
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const [x, y, a] = point((i / steps) * long);
      const o = side * (w / 2 + wander(i * 1.7 + side) * 1.6 + kick * 9);
      ctx.lineTo(x - Math.sin(a) * o, y + Math.cos(a) * o);
    }
    ctx.stroke();
  }
  if (!loop) {
    // This is where he stops.
    const [x, y, a] = point(long);
    ctx.beginPath();
    ctx.arc(x, y, w / 2 + kick * 9, a - Math.PI / 2, a + Math.PI / 2);
    ctx.stroke();
  }
  // Arrows, hurrying.
  const size = Math.min(17, w * 0.24);
  ctx.lineWidth = Math.max(4, size * 0.42);
  ctx.lineJoin = "miter";
  const gap = Math.max(58, size * 5);
  for (let d = (g.time * (locked ? 420 : 150)) % gap; d < long * easeOut(clamp(t / 0.94)) - size; d += gap) {
    const [x, y, a] = point(d);
    const [c, q] = [Math.cos(a), Math.sin(a)];
    ctx.strokeStyle = css(mix(AMBER, BONE, 0.35), locked ? 0.95 : 0.7);
    ctx.beginPath();
    ctx.moveTo(x - c * size - q * size, y - q * size + c * size);
    ctx.lineTo(x + c * size * 0.4, y + q * size * 0.4);
    ctx.lineTo(x - c * size + q * size, y - q * size - c * size);
    ctx.stroke();
  }
  ctx.restore();
}
`,"src/game/render/wordmark.ts":`/**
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
`,"src/game/render/words.ts":`import type { Game, Word } from "../game";
import { BONE, INK, RED, css, mix } from "../palette";
import { T } from "../tuning";
import { cut, ink, print, sheet, wander } from "./ink";
import { clamp, easeOut, type Ctx } from "./pen";
import { isDay } from "./scenery";

/** What he says, and his name. */

const FONT = '"Jost Variable", Futura, "Century Gothic", sans-serif';
const PAPER = mix(BONE, [255, 252, 244], 0.35);

/** Printed once, when he opens his mouth. */
interface Label {
  of: Word;
  scale: number;
  pic: HTMLCanvasElement;
  w: number;
  h: number;
}
let label: Label | null = null;

/** A torn strip with the letters set on it by hand, one at a time, and none of them quite level. */
function make(w: Word, scale: number): Label {
  const font = \`\${w.title ? 700 : 500} \${w.size}px \${FONT}\`;
  const [, probe] = sheet(4, 4);
  probe.font = font;
  const wide = w.title ? w.size * 0.13 : w.size * 0.012;
  // Whole words at a time to begin with, so that pairs of letters sit together as they should.
  const at = [...w.text].map((c, i) => ({ c, x: probe.measureText(w.text.slice(0, i + 1)).width - probe.measureText(c).width + i * wide }));
  const long = probe.measureText(w.text).width + (at.length - 1) * wide;
  const [pw, ph] = [long + w.size * 1.15, w.size * (w.title ? 1.42 : 1.5)];
  const [bw, bh] = [pw + 30, ph + 34];
  const [pic, q] = sheet(bw * scale, bh * scale);
  q.scale(scale, scale);
  q.translate(bw / 2, bh / 2);
  const seed = w.text.length * 7 + w.text.charCodeAt(0);
  const [x, y] = [pw / 2, ph / 2];
  // Cut along the top and bottom; torn off at the ends.
  const torn = (side: number): [number, number][] => [0, 1, 2, 3, 4, 5].map((i) => [side * (x + wander(seed + i * 2.3 + side) * 7 - 3), side * (-y + (i / 5) * ph)]);
  const strip = [...torn(1), ...torn(-1)];
  q.translate(5, 8);
  q.beginPath();
  cut(q, strip, 1.2, seed);
  q.fillStyle = css(INK, 0.36);
  q.fill();
  q.translate(-5, -8);
  q.beginPath();
  cut(q, strip, 1.2, seed);
  ink(q, PAPER, 0.2);
  q.strokeStyle = css(INK, 0.55);
  q.lineWidth = 1.5;
  q.stroke();
  if (w.title) {
    // His own idea.
    q.beginPath();
    cut(q, [[-x + 14, y - 13], [x - 16, y - 15], [x - 18, y - 9], [-x + 16, y - 7]], 1, seed);
    ink(q, RED, 0.4);
  }
  q.font = font;
  q.textBaseline = "middle";
  q.textAlign = "left";
  for (const [i, { c, x: cx }] of at.entries()) {
    q.save();
    q.translate(cx - long / 2, w.size * (w.title ? 0.0 : 0.05) + wander(seed + i * 1.7) * w.size * 0.028);
    q.rotate(wander(seed * 3 + i * 2.9) * 0.022);
    q.fillStyle = css(INK);
    q.fillText(c, 0, 0);
    q.globalAlpha = 0.24;
    q.fillStyle = print(q, "bare");
    q.fillText(c, 0, 0);
    q.restore();
  }
  // Two holes for the thread.
  for (const d of [-1, 1]) {
    q.beginPath();
    q.arc(d * (x - 13), -y + 9, 2.6, 0, 7);
    q.fillStyle = css(INK, 0.8);
    q.fill();
  }
  return { of: w, scale, pic, w: pw, h: ph };
}

export function word(ctx: Ctx, g: Game): void {
  const w = g.word!;
  // At the end he has nothing up his sleeve, and nothing to hang it from.
  if (g.scene === "ending" || g.scene === "home" || g.core) {
    plain(ctx, g, w);
    return;
  }
  const scale = ctx.getTransform().a;
  if (label?.of !== w || label.scale !== scale) label = make(w, scale);
  const { pic, w: pw, h: ph } = label;
  // Let down on its threads, and whisked away.
  const u = clamp(w.t / 0.3);
  const drop = 1 - easeOut(u) - 0.09 * Math.sin(u * Math.PI) * (u > 0.4 ? 1 : 0);
  const gone = clamp((w.t - w.life + 0.22) / 0.22);
  const y = w.y - (w.y + ph) * (drop + gone * gone) - (w.y - T + ph * 0.2) * w.up;
  // It swings from the top of the window, so it goes along as well as round.
  ctx.save();
  ctx.translate(w.x + w.a * (y - T) * 0.4, y);
  ctx.rotate(w.a * 0.42);
  const ends = [-1, 1].map((d): [number, number] => [d * (pw / 2 - 13), -ph / 2 + 9]);
  const up = y - T + 14;
  for (const [c, wide] of [[css(g.theme.field, 0.5), 4], [css(g.theme.text, 0.75), 1.4]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (const [x, e] of ends) {
      ctx.moveTo(x, e);
      ctx.lineTo(x * 0.985 - w.a * up * 0.8, -up);
    }
    ctx.stroke();
  }
  const [bw, bh] = [pic.width / scale, pic.height / scale];
  ctx.drawImage(pic, -bw / 2, -bh / 2, bw, bh);
  ctx.restore();
}

/** Only the words. */
function plain(ctx: Ctx, g: Game, w: Word): void {
  const a = Math.min(1, w.t / 0.18) * Math.min(1, (w.life - w.t) / 0.35);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = css(g.theme.text, a);
  ctx.font = \`400 \${w.size}px \${FONT}\`;
  if (g.road) {
    // Out here things go by behind the words, some of them the same colour.
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = css(g.theme.field, a);
    ctx.strokeText(w.text, w.x, w.y);
  }
  ctx.fillText(w.text, w.x, w.y);
  // Set in wood, inked once too few times.
  ctx.globalAlpha = a * 0.34;
  ctx.fillStyle = print(ctx, isDay(g.theme) ? "bare" : "worn");
  ctx.fillText(w.text, w.x, w.y);
  ctx.globalAlpha = 1;
}
`,"src/game/save.ts":`/** One profile, in localStorage: settings, bindings and the best run. */
export type Action = "left" | "right" | "up" | "down" | "jump" | "slash" | "dash";
export const ACTIONS: readonly Action[] = ["left", "right", "up", "down", "jump", "slash", "dash"];

export type Bindings = Record<Action, string[]>;

export interface Save {
  sound: number;
  music: number;
  shake: boolean;
  /** Edges never break. For seeing the ending, or just making noise. */
  unbreakable: boolean;
  bindings: Bindings;
  /** Which game the times below were set in. A best from the single fight can't be raced round the square. */
  edition: number;
  wins: number;
  bestTime: number | null;
  /** How far down each of his lists he had got, so that he goes on from there and not from the top. */
  said: Record<string, number>;
}

export const DEFAULT_BINDINGS: Bindings = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  jump: ["KeyX", "Space", "Period"],
  slash: ["KeyC", "KeyJ", "Comma"],
  dash: ["KeyZ", "ShiftLeft", "Slash"],
};

const KEY = "box-battle";
const EDITION = 3;

const fresh = (): Save => ({
  sound: 0.8,
  music: 0.6,
  shake: true,
  unbreakable: false,
  bindings: structuredClone(DEFAULT_BINDINGS),
  edition: EDITION,
  wins: 0,
  bestTime: null,
  said: {},
});

function load(): Save {
  const base = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Save>;
    const bindings = { ...base.bindings };
    for (const a of ACTIONS) {
      const keys = raw.bindings?.[a];
      if (Array.isArray(keys) && keys.length > 0 && keys.every((k) => typeof k === "string")) bindings[a] = keys;
    }
    const same = raw.edition === EDITION;
    const unit = (v: unknown, d: number) => (typeof v === "number" && v >= 0 && v <= 1 ? v : d);
    return {
      sound: unit(raw.sound, base.sound),
      music: unit(raw.music, base.music),
      shake: raw.shake ?? base.shake,
      unbreakable: raw.unbreakable ?? base.unbreakable,
      bindings,
      edition: EDITION,
      wins: same ? Number(raw.wins) || 0 : 0,
      bestTime: same && typeof raw.bestTime === "number" ? raw.bestTime : null,
      said: raw.said && typeof raw.said === "object" ? raw.said : {},
    };
  } catch {
    return base;
  }
}

export const save: Save = load();

/** The next one of these, and it is remembered that it has been. */
export function nextOf<T>(key: string, lines: readonly T[]): T {
  const n = Number(save.said[key]) || 0;
  save.said[key] = n + 1;
  persist();
  return lines[n % lines.length];
}

export function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private mode or a sandboxed iframe: play on without saving.
  }
}

const NAMES: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Space: "Space",
  Period: ".",
  Comma: ",",
  Slash: "/",
  Semicolon: ";",
  Quote: "'",
  ShiftLeft: "Shift",
  ShiftRight: "Shift",
  ControlLeft: "Ctrl",
  ControlRight: "Ctrl",
  AltLeft: "Alt",
  AltRight: "Alt",
  Enter: "Enter",
};

export const keyName = (code: string): string => NAMES[code] ?? code.replace(/^(Key|Digit|Numpad)/, "");
`,"src/game/score.ts":`/**
 * The score.
 *
 * He counts in his points: five of them is 5/4, seven is 7/8, eleven is 11/8. When he is a square again
 * the music is in four, in one plain key, for the first and only time.
 *
 * You have the bells, and nothing else you can strike has a note in it. Whichever order you ring them in
 * they go up, each higher than the last, from home to home two octaves above: so you can hear how far
 * there is to go, and the last one always sounds like the last one.
 *
 * The band has the tune: eight notes, four and then nearly the same four again. It has to wait for you to
 * let it in, which is when his shield is down. Until then you get the bones of it: the one note each bar
 * leans on, sung a long way off. So the first time it comes in you know it already.
 *
 * Those eight notes are a seed, and every place grows its own tune out of them: eight bars, a question and an
 * answer, with a top to it and somewhere to breathe; then eight more that go somewhere else. The first fight
 * has it in five, the last has it in the minor, and at the end it is let come home. On the roads somebody
 * else is playing it: a whistle on the way up and the way down, pipes on the way across.
 *
 * So that it stays a tune, a place has one home note and never leaves it. What moves is the chord and the
 * mode underneath: major to minor and back, over the same home, so the same notes keep being looked at in
 * another light. The only degrees that move are ones no bell is hung on, so no bell is ever made a liar of.
 * And under every odd bar there is an even beat that doesn't stop.
 *
 * Whatever is lighting up behind you, its pieces stand as high as the notes of the tune.
 * Where the ideas came from is in docs/MUSIC.md.
 */
export interface Mode {
  /** Pitch class of the home note, C = 0. */
  root: number;
  scale: readonly number[];
}

const [D, E, F, G, A] = [2, 4, 5, 7, 9];

const lydian = [0, 2, 4, 6, 7, 9, 11];
const ionian = [0, 2, 4, 5, 7, 9, 11];
const mixolydian = [0, 2, 4, 5, 7, 9, 10];
const mixolydianFlat6 = [0, 2, 4, 5, 7, 8, 10];
const harmonicMajor = [0, 2, 4, 5, 7, 8, 11];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const aeolian = [0, 2, 3, 5, 7, 8, 10];
const harmonicMinor = [0, 2, 3, 5, 7, 8, 11];

/** A bar: which step of which mode its chord is built on, and whether its third is being kept from you. */
export interface Bar {
  mode: Mode;
  on: number;
  hung: boolean;
}
type Chord = readonly [on: number, scale: readonly number[], hung?: "hung"];
const bars = (root: number, ...list: Chord[]): Bar[] => list.map(([on, scale, hung]) => ({ on, mode: { root, scale }, hung: !!hung }));

/** A note of a tune: when in its bar and for how long, in sixteenths, and which step of the mode. */
export interface Note {
  at: number;
  len: number;
  step: number;
  /** A flick of the note above first; that and the one below in the middle; or coming at it from underneath. */
  turn: "" | "^" | "~" | "/";
}

/** \`7:4\` is step 7 for four sixteenths, \`-:4\` is a breath, and a mark on the front is an ornament. A bar to a line. */
const tune = (...lines: string[]): Note[][] =>
  lines.map((line) => {
    let at = 0;
    const notes: Note[] = [];
    for (const word of line.split(" ")) {
      const [, turn, step, len] = /^([\\^~/]?)(-|\\d+):(\\d+)$/.exec(word)!;
      if (step !== "-") notes.push({ at, len: +len, step: +step, turn: turn as Note["turn"] });
      at += +len;
    }
    return notes;
  });

type Shape = readonly (number | null)[];

/** Eight bars or so of something. */
export interface Section {
  /** One chord to a bar. */
  bars: readonly Bar[];
  tune?: readonly (readonly Note[])[];
  /** Bars where, if the tune hasn't been let in, somebody is humming it to themselves all the same. */
  overheard?: readonly number[];
  /**
   * The second guitar, one bar in eighths, or two: which note of the chord, low to high, or a rest. The same
   * shape every time. The gaps are where the player goes.
   */
  tap: Shape;
  /** And a third, whose shape isn't as long as a bar, so it is somewhere else each time and comes round in the end. */
  weave?: Shape;
  /** A line for the bass, in eighths, when there is no drum for it to stand on. */
  walk?: Shape;
  /**
   * The drums, a bar to a string, in turn. Kick, snare, ghost, rim, open hat, crash; high, middle and low toms;
   * and the low and high of a skin played with a stick.
   */
  kit: readonly string[];
  /** The last bar, likewise. */
  fill?: readonly string[];
  /** Keeping time on the big cymbal, not the small ones. */
  ride?: boolean;
}

export interface Zone {
  bpm: number;
  /** One bar in sixteenths, cut where the accents fall. */
  groups: readonly number[];
  /** How far apart the steady beats are, in sixteenths. */
  foot: number;
  /** The tune as it is written over the door: eight notes, in steps of the mode from the home note. */
  riff: readonly number[];
  /** Your bells, in the same steps: always up, and always from home to home. */
  climb: readonly number[];
  /** What is played, in order, and round again. */
  form: readonly Section[];
  /** What is played instead if nothing much is happening. No drums: a lot of room, and something slow in it. */
  calm?: Section;
  /** Who has the tune, and whether they have to wait for you to let it in. On a road they don't. */
  lead: "guitar" | "harp" | "whistle" | "pipes";
  waits?: boolean;
  /** Bars the drums sit out at the very beginning. */
  alone?: number;
}

const _ = null;
const THEME = [4, 7, 9, 8, 4, 7, 11, 9] as const;
/** Root, third, fifth, and round again with a ninth in it. */
const PLAIN = [0, 2, 4, 7, 8, 9, 11, 14] as const;
// The rest have no two bells next door to each other, nor next door to what the tune in that place is fond of.
/** Bright: one, two, three, five. */
const CLEAR = [0, 1, 2, 4, 7, 8, 11, 14] as const;
/** For where the third can't make up its mind. There isn't one, only a fourth, and only low down. */
const OPEN = [0, 1, 3, 4, 7, 8, 11, 14] as const;
/** For the dark places: one, two, four, five. The tune can have its third and its second to itself. */
const BARE = [0, 1, 3, 4, 7, 10, 11, 14] as const;

/** The band as it is at either end of the story: one shape, and room round it. */
const TITLE: Zone = {
  bpm: 126,
  groups: [6, 6, 4],
  foot: 4,
  riff: THEME,
  climb: PLAIN,
  form: [{ bars: bars(F, [0, lydian], [6, mixolydian], [5, lydian], [3, ionian]), tap: [0, 1, 3, 4, 3, 1, 5, 3], kit: ["k..g..kgs..gk.g."] }],
  lead: "guitar",
};

/**
 * Five: a bar of four that takes one more step. Home is F and stays bright; what goes past underneath it is
 * borrowed, one flat at a time, until the fourth goes minor under a note that hasn't moved.
 */
const ONE: Zone = {
  bpm: 148,
  groups: [6, 6, 4, 4],
  foot: 4,
  riff: THEME,
  climb: PLAIN,
  lead: "guitar",
  waits: true,
  form: [
    {
      bars: bars(F, [0, lydian], [5, lydian], [6, mixolydian], [3, ionian], [0, lydian], [4, mixolydian], [3, ionian], [3, mixolydianFlat6]),
      tune: tune(
        "4:6 7:6 9:4 8:4",
        "4:6 7:6 11:4 9:4",
        "8:10 ^7:2 6:4 4:4",
        "5:12 -:4 4:2 5:2",
        "4:6 7:6 9:4 8:4",
        "4:6 8:6 11:4 12:4",
        "/14:10 12:6 11:4",
        "11:6 8:10 -:4",
      ),
      tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, _],
      weave: [5, 3, _, 6, 4, _, 3],
      kit: ["k..gs.kg.gk.s.g.k.gg", "k..gs.kg.gk..sg.k.so"],
      fill: ["k..gs.kghhgmmgllk.ss", "kgshgkmgshgkmglks.s."],
    },
    {
      bars: bars(F, [1, lydian], [5, lydian], [6, mixolydian], [3, ionian], [1, lydian], [4, mixolydian], [3, ionian], [4, ionian, "hung"]),
      tune: tune(
        "8:2 9:2 /12:6 9:2 8:4 -:4",
        "9:2 8:2 7:6 5:2 4:4 -:4",
        "6:2 7:2 8:6 9:2 11:4 -:4",
        "/12:8 9:4 7:4 -:4",
        "8:2 9:2 /12:6 11:2 12:4 -:4",
        "13:6 11:6 8:4 -:4",
        "12:4 11:4 9:4 7:4 8:4",
        "8:12 -:8",
      ),
      tap: [0, 3, 1, _, 4, 3, 5, 1, _, 3],
      weave: [6, _, 4],
      kit: ["k.g..gs..gk.k.g.s..g", "k.g..gs.kg..k.gks.og"],
      fill: ["k.g..gs.hhmm..llk.ss", "s.k.gs.k.gs.kgsgs.ss"],
      ride: true,
    },
  ],
};

/**
 * Five again, and every one of them a skip: a bar of slip jig and a bar of jig. The third of the scale can't
 * make up its mind which it is, and the way out is up two steps from somewhere much darker.
 */
const UP: Zone = {
  bpm: 176,
  groups: [6, 6, 6, 6, 6],
  foot: 6,
  riff: [2, 4, 7, 4, 2, 4, 8, 9],
  climb: OPEN,
  lead: "whistle",
  form: [
    {
      bars: bars(G, [0, mixolydian], [6, mixolydian], [0, mixolydian], [3, ionian], [5, ionian], [2, aeolian], [3, dorian], [4, mixolydian, "hung"]),
      tune: tune(
        "9:4 11:2 ^14:6 11:4 9:2 11:4 15:2 ~16:6",
        "15:6 14:4 13:2 ^11:8 -:4 10:2 11:4",
        "9:4 11:2 ^14:6 11:4 14:2 15:4 16:2 ~18:6",
        "19:6 18:4 16:2 /15:12 -:6",
        "14:4 16:2 18:6 16:4 18:2 ^19:6 18:6",
        "18:4 17:2 15:6 16:4 15:2 ^14:6 -:6",
        "14:4 15:2 17:6 18:4 19:2 /21:12",
        "18:6 15:4 17:2 ~15:12 -:6",
      ),
      tap: [0, 3, 4, 1, _, 3, 5, 4, 3, 0, _, 3, 1, 4, 3],
      weave: [5, _, 4, 3],
      kit: ["b.d.ddb.d.r.b.d.ddb.d.r.b.d.dd", "b.d.ddb.d.r.k.d.ddb.r.d.b.d.dr"],
      fill: ["b.d.hhb.h.m.k.m.mmb.l.l.k.s.ss", "b.dddrb.dddrb.d.hhm.l.l.k.l.ss"],
    },
    {
      bars: bars(G, [5, aeolian], [6, aeolian], [0, ionian], [0, ionian], [5, aeolian], [6, aeolian], [1, ionian], [4, ionian, "hung"]),
      tune: tune(
        "16:4 15:2 14:6 16:4 15:2 14:6 ~15:6",
        "17:4 16:2 15:6 17:4 16:2 15:6 ~18:6",
        "16:4 18:2 /21:6 18:4 16:2 ^18:12",
        "-:6 14:4 15:2 ~16:6 15:4 14:2 11:6",
        "16:4 15:2 14:6 16:4 15:2 14:6 ~15:6",
        "17:4 16:2 15:6 ^18:4 17:2 15:6 13:6",
        "17:4 16:2 15:6 16:4 15:2 14:6 ^11:6",
        "/15:18 -:12",
      ),
      tap: [0, _, 3, 4, 3, 1, 0, _, 3, 5, 4, 3, 1, _, 3],
      weave: [6, 4, _, 5, _],
      kit: ["k.g.ggs.g.k.k.g.ggs.k.g.k.g.sg", "k.g.ggs.g.k.b.d.ddk.s.g.k.s.go"],
      fill: ["k.g.hhs.h.m.k.m.mms.l.l.k.s.ss", "s.gs.gk.gs.gs.kh.hm.ml.ls.s.ss"],
      ride: true,
    },
  ],
  calm: {
    bars: bars(G, [3, ionian], [5, aeolian], [2, aeolian], [4, dorian, "hung"]),
    tune: tune("/11:18 9:6 8:6", "7:24 -:6", "8:12 10:6 ^11:12", "10:12 8:18"),
    tap: [0, 1, 3, 4, 5, 6, 5, 4, 3, 4, 5, 4, 3, 1, 3],
    walk: [0, _, _, _, 1, _, 2, _, _, _, _, 3, 2, _, _],
    kit: [],
  },
};

/** Seven, in Dorian: four and a bit less than four. A fourth down and up again, then the third made to wait. */
const TWO: Zone = {
  bpm: 152,
  groups: [4, 6, 4],
  foot: 4,
  alone: 2,
  riff: [7, 4, 5, 3, 7, 4, 9, 8],
  climb: BARE,
  lead: "guitar",
  waits: true,
  form: [
    {
      bars: bars(D, [0, dorian], [3, dorian], [6, dorian], [5, aeolian], [0, dorian], [2, dorian], [3, dorian], [4, dorian, "hung"]),
      tune: tune(
        "7:4 4:6 5:4",
        "3:6 7:4 4:4",
        "9:4 8:6 -:4",
        "7:2 8:2 9:2 7:6 -:2",
        "7:4 4:6 5:4",
        "6:2 7:2 9:6 8:4",
        "/11:6 10:4 9:4",
        "8:8 -:6",
      ),
      overheard: [2, 3, 6, 7],
      // Two bars of it: the second starts out the same and then goes over the top.
      tap: [0, 3, 1, 4, _, 3, 5, 0, 3, 6, 5, _, 4, 3],
      weave: [5, 3, _, 6],
      kit: ["k..gs..gk.s.gg", "k..gs.gk..s.k.", "k..gs..gk.s.gg", "k.sg..s.kg.sgo"],
      fill: ["k.hhs.mmk.llss", "kgshgkmglkgs.s"],
    },
    {
      bars: bars(D, [5, aeolian], [6, aeolian], [0, dorian], [0, dorian], [5, aeolian], [6, dorian], [1, dorian], [4, dorian]),
      tune: tune(
        "7:2 7:2 9:6 8:4",
        "6:2 6:2 10:6 9:4",
        "7:2 7:2 11:6 10:4",
        "11:2 13:2 /14:6 -:4",
        "14:4 9:4 8:2 -:4",
        "11:4 8:4 10:2 -:4",
        "9:4 8:2 7:2 5:6",
        "4:8 -:6",
      ),
      tap: [0, 1, 3, _, 4, 3, 1],
      weave: [6, _, 5, 4, _],
      kit: ["k.g.o.sg.kg.s.", "k.g.k.sg.gk.sg"],
      fill: ["k.g.s.hhmmllss", "s.kgs.kgs.hmls"],
      ride: true,
    },
  ],
};

/** The same room at night. It starts from the chord the other one was afraid of, and somebody has a harp. */
const TWO_B: Zone = {
  ...TWO,
  riff: [4, 5, 7, 4, 4, 5, 9, 8],
  climb: BARE,
  lead: "harp",
  form: [
    {
      ...TWO.form[0],
      bars: bars(D, [5, aeolian], [6, dorian], [0, dorian], [3, dorian], [5, aeolian], [6, dorian], [2, dorian], [3, aeolian]),
      tune: tune("4:2 5:2 7:6 4:4", "4:2 5:2 9:6 8:4", "7:6 8:4 9:4", "5:8 -:6", "4:2 7:2 8:6 9:4", "/11:6 10:4 8:4", "9:2 8:2 7:4 4:6", "3:4 4:8 -:2"),
      tap: [5, 3, 4, 1, _, 3, 0],
      weave: [6, 4, _],
    },
    {
      ...TWO.form[1],
      bars: bars(D, [2, dorian], [6, dorian], [3, dorian], [0, dorian], [2, dorian], [6, dorian], [5, aeolian], [4, aeolian, "hung"]),
      tune: tune(
        "11:4 9:6 -:4",
        "13:4 11:6 10:4",
        "12:4 10:4 8:2 -:4",
        "9:2 8:2 7:6 -:4",
        "11:4 9:6 11:4",
        "13:4 /14:6 13:4",
        "13:4 11:2 9:2 8:2 7:4",
        "8:8 -:6",
      ),
      tap: [0, 3, 5, _, 4, 1, 3],
      weave: [5, _, 6, 3, _],
    },
  ],
};

/** Seven, at a run: a reel with the last step missing. Home, down a step, home; and a cloud over it, once. */
const RIGHT: Zone = {
  bpm: 148,
  groups: [4, 4, 6],
  foot: 4,
  riff: [4, 5, 7, 4, 4, 5, 9, 7],
  climb: CLEAR,
  lead: "pipes",
  form: [
    {
      bars: bars(A, [0, mixolydian], [6, mixolydian], [3, mixolydian], [0, mixolydian], [0, mixolydian], [6, mixolydian], [3, mixolydianFlat6], [4, mixolydian, "hung"]),
      tune: tune(
        "4:2 5:2 ~7:4 4:2 5:2 4:2",
        "4:2 5:2 ^9:4 8:2 7:2 5:2",
        "7:2 9:2 10:2 ^11:4 8:4",
        "9:2 7:2 5:2 ~4:8",
        "4:2 5:2 ~7:4 4:2 5:2 4:2",
        "6:2 8:2 ^10:4 9:2 8:2 6:2",
        "/10:4 9:2 8:2 10:2 7:4",
        "4:2 6:2 ^8:4 -:6",
      ),
      tap: [0, 1, 3, 1, 4, 3, 1],
      weave: [5, 4, _],
      kit: ["k.g.s.k.k.s.g.", "k.g.s.kgk.sg.o"],
      fill: ["k.s.hhmms.llss", "kgshgkshmmllss"],
    },
    {
      bars: bars(A, [3, mixolydian], [0, mixolydian], [6, mixolydian], [3, mixolydian], [3, mixolydian], [0, mixolydian], [1, mixolydian], [4, mixolydian]),
      tune: tune(
        "10:4 9:2 10:2 ^11:4 14:2",
        "11:4 9:2 8:2 ~9:6",
        "13:4 12:2 10:2 ^8:6",
        "10:4 9:2 8:2 ~7:6",
        "10:4 9:2 10:2 ^11:4 14:2",
        "/16:6 14:4 ^11:4",
        "15:4 13:2 12:2 ^11:4 8:2",
        "8:4 6:4 -:6",
      ),
      tap: [0, 3, 1, 4, 3, _, 5],
      weave: [6, _, 4, 5, _],
      kit: ["k.s.k.s.kks.sg", "k.s.k.s.k.sgkg"],
      fill: ["k.s.k.shhmmlss", "s.gks.gkshmlss"],
      ride: true,
    },
  ],
  calm: {
    bars: bars(A, [3, mixolydian], [1, mixolydian], [6, mixolydian], [4, mixolydian], [3, mixolydian], [1, mixolydian], [3, mixolydianFlat6], [4, mixolydian, "hung"]),
    tune: tune("/11:14", "10:8 8:6", "9:14", "8:8 -:6", "7:8 9:6", "/12:14", "14:8 10:6", "11:10 -:4"),
    tap: [0, 1, 3, 4, 5, 4, 3],
    walk: [0, _, _, 1, _, 2, _],
    kit: [],
  },
};

/**
 * Eleven: four, four and three. Two bare fifths, one on top of the other. Now and then there is a light on
 * in the third, and it is no happier.
 */
const THREE: Zone = {
  bpm: 154,
  groups: [4, 4, 4, 4, 6],
  foot: 4,
  riff: [0, 4, 8, 7, 0, 4, 9, 8],
  climb: BARE,
  lead: "guitar",
  waits: true,
  form: [
    {
      bars: bars(E, [0, aeolian], [5, aeolian], [3, aeolian], [0, mixolydianFlat6], [0, aeolian], [2, aeolian], [6, aeolian], [4, harmonicMinor]),
      tune: tune(
        "0:6 4:2 8:6 7:2 4:6",
        "0:6 4:2 9:6 8:4 -:4",
        "10:6 9:2 8:4 7:6 -:4",
        "8:2 /11:14 -:6",
        "0:6 4:2 8:6 7:2 11:6",
        "11:6 9:2 8:4 9:6 -:4",
        "/13:6 11:2 10:6 8:2 7:6",
        "4:2 8:2 11:10 -:8",
      ),
      tap: [0, 1, 3, 4, _, 3, 1, 5, 4, 3, 1],
      weave: [5, _, 3, 6],
      kit: ["k..gs.kg.gk.s.g.k.gs.g", "k..gs..gk.k.s.gk..s.gg"],
      fill: ["k..gs.kghhgmmgllk.s.ss", "kgshgkmgshgkmglkgshmls"],
    },
    {
      bars: bars(E, [5, aeolian], [6, aeolian], [0, aeolian], [0, aeolian], [5, aeolian], [6, aeolian], [3, dorian], [4, harmonicMinor]),
      tune: tune(
        "7:4 9:2 11:6 9:6 -:4",
        "8:4 10:2 13:6 10:6 -:4",
        "/14:10 13:2 11:4 9:6",
        "8:4 7:2 8:2 4:8 -:6",
        "7:4 9:2 11:6 14:6 -:4",
        "13:6 10:6 8:6 -:4",
        "7:4 10:2 12:6 /14:10",
        "15:6 13:2 11:8 -:6",
      ),
      tap: [0, 3, 1, 4, 3, _, 5, 3, 1, _, 4],
      weave: [6, 4, _, 5, _, 3, _],
      kit: ["k.g.o.g.s.gkk.g.s.k.sg", "k.gks.g.k.g.s.gkk.s.og"],
      fill: ["k.g.s.g.hh.mm.ll.k.s.s", "s..s..k.s..s..k.shhmls"],
      ride: true,
    },
  ],
  /** One guitar in the cold, and a D sharp that shouldn't be there. */
  calm: {
    bars: bars(E, [0, aeolian], [0, aeolian], [5, harmonicMinor], [4, harmonicMinor], [3, aeolian], [0, aeolian], [5, harmonicMinor], [4, aeolian, "hung"]),
    tune: tune("0:4 4:4 8:6 7:8", "0:4 4:4 9:6 8:8", "7:4 9:4 20:10 -:4", "4:4 8:4 11:6 -:8", "3:4 7:4 9:6 10:8", "9:4 8:4 4:14", "9:4 7:4 20:14", "4:14 -:8"),
    tap: [0, _, 1, _, 3, _, 5, _, _, 1, _],
    kit: [],
  },
};
/** The same shape, upside down: it starts at the top and lets go. */
const THREE_B: Zone = {
  ...THREE,
  riff: [9, 8, 4, 7, 9, 8, 4, 0],
  form: [
    {
      ...THREE.form[0],
      bars: bars(E, [5, aeolian], [2, aeolian], [0, aeolian], [3, dorian], [5, aeolian], [2, aeolian], [3, aeolian], [4, aeolian, "hung"]),
      tune: tune(
        "-:2 9:2 8:4 4:4 7:6 -:4",
        "-:2 9:2 8:4 4:4 0:10",
        "-:2 7:2 8:4 9:4 11:10",
        "/12:8 10:2 9:2 7:4 -:6",
        "-:2 14:2 13:4 9:4 11:6 -:4",
        "-:2 11:2 10:4 8:4 9:10",
        "-:2 10:2 9:4 7:4 8:4 9:2 8:4",
        "4:14 -:8",
      ),
      tap: [5, 4, 3, 1, _, 4, 3, 0, 1, 3, 4],
      weave: [3, 5, _, 6, _],
    },
    {
      ...THREE.form[1],
      bars: bars(E, [3, dorian], [0, dorian], [6, aeolian], [4, dorian], [5, aeolian], [2, aeolian], [3, aeolian], [4, harmonicMinor]),
      tune: tune(
        "3:4 7:4 10:4 12:10",
        "11:4 9:2 7:6 4:6 -:4",
        "6:4 8:4 10:4 13:10",
        "11:4 8:2 4:8 -:8",
        "7:4 9:4 11:4 14:10",
        "13:4 11:2 9:6 8:6 -:4",
        "7:2 8:2 9:4 /14:8 10:2 8:4",
        "11:4 8:4 4:6 -:8",
      ),
      tap: [4, 3, _, 1, 5, 3, 0, _, 4, 1, 3],
      weave: [6, _, 4],
    },
  ],
  calm: undefined,
};
/** The tune from the title, in the minor, as fast as he can stand. */
const THREE_C: Zone = {
  ...THREE_B,
  bpm: 164,
  riff: THEME,
  form: [
    {
      ...THREE.form[0],
      bars: bars(E, [0, dorian], [5, aeolian], [3, dorian], [4, harmonicMinor], [0, dorian], [2, aeolian], [6, aeolian], [5, aeolian]),
      tune: tune(
        "4:2 4:2 7:4 9:4 8:6 -:4",
        "4:2 4:2 7:4 11:4 9:6 -:4",
        "10:2 10:2 9:4 8:4 7:6 9:4",
        "8:4 10:4 4:8 -:6",
        "4:2 4:2 7:4 9:4 8:4 9:2 8:4",
        "4:2 4:2 7:4 11:4 /14:10",
        "13:2 13:2 11:4 10:4 8:6 10:4",
        "9:4 8:4 7:6 -:8",
      ),
      tap: [0, 1, 3, 4, 3, 1, 5, 3, 4, 3, _],
      weave: [5, 3, _, 6, 4],
      kit: ["k.kgs.kg.gk.s.gkk.gs.g", "k.kgs.kgk.k.s.gkk.s.sg"],
    },
    {
      ...THREE.form[1],
      bars: bars(E, [3, aeolian], [0, aeolian], [6, aeolian], [2, aeolian], [5, aeolian], [3, aeolian], [4, harmonicMinor], [4, harmonicMinor, "hung"]),
      tune: tune(
        "10:2 11:2 13:4 /14:10 -:4",
        "11:2 11:2 9:4 7:8 -:6",
        "8:2 10:2 13:4 15:10 -:4",
        "/16:6 14:2 11:8 -:6",
        "14:2 14:2 11:4 9:4 11:6 -:4",
        "11:2 11:2 10:4 7:4 10:10",
        "11:4 15:4 /18:6 15:8",
        "11:8 8:2 4:4 -:8",
      ),
      tap: [0, 3, 1, 5, 3, 4, 1, 3, _, 5, 4],
    },
  ],
};

/**
 * Eleven, and the bass goes down the stairs, one to a bar, until there is only the minor fourth left and then
 * the floor. It is the brightest place there is, and it is all falling.
 */
const DOWN: Zone = {
  bpm: 148,
  groups: [4, 4, 4, 4, 6],
  foot: 4,
  riff: [11, 9, 8, 7, 9, 8, 7, 4],
  climb: CLEAR,
  lead: "whistle",
  form: [
    {
      bars: bars(E, [0, ionian], [5, ionian], [4, ionian], [3, ionian], [2, ionian], [1, ionian], [3, harmonicMajor], [4, ionian, "hung"]),
      tune: tune(
        "^11:6 9:2 8:4 ~7:6 -:4",
        "^9:6 8:2 7:4 ~4:10",
        "8:4 9:2 8:2 11:4 ^4:6 -:4",
        "/7:10 5:2 4:6 -:4",
        "^11:4 15:4 11:2 9:2 ~9:10",
        "^10:4 12:4 10:2 8:2 ~8:10",
        "9:4 10:4 /14:8 -:6",
        "11:6 10:2 ~8:8 -:6",
      ),
      tap: [5, 4, 3, 1, _, 5, 4, 3, _, 1, 0],
      weave: [6, 4, 3],
      kit: ["b..dd.b.b..dr.b.b.ddrd", "b..dd.b.k..dr.b.k.dr.d"],
      fill: ["b..dd.b.hh.mm.ll.k.s.s", "b.d.b.d.hhmmll.kgsgs.s"],
    },
    {
      bars: bars(E, [3, ionian], [0, ionian], [1, lydian], [4, ionian], [3, ionian], [2, ionian], [3, harmonicMajor], [4, ionian, "hung"]),
      tune: tune(
        "/14:8 12:2 11:6 ~9:6",
        "^11:8 8:4 9:2 7:4 -:4",
        "8:4 12:4 15:4 ~12:10",
        "/11:14 -:8",
        "/14:8 15:2 14:6 ^12:6",
        "11:4 14:4 /16:6 15:8",
        "14:6 12:2 10:4 ~9:6 -:4",
        "/8:14 -:8",
      ),
      tap: [0, 1, 3, 4, 5, _, 4, 3, 1, 3, _],
      weave: [5, _, 6, 4, _],
      kit: ["k..gs.g.k.k.s.g.k.gs.g", "k..gs.g.k.g.s.gkk.s.og"],
      fill: ["k..gs.g.hhhmm.mll.k.ss", "s.s.k.s.s.k.hhmmllk.ss"],
      ride: true,
    },
  ],
  calm: {
    bars: bars(E, [3, ionian], [2, ionian], [5, ionian], [3, harmonicMajor]),
    tune: tune("/9:22", "8:12 4:10", "7:22", "10:12 8:10"),
    tap: [6, 5, 4, 3, 1, 0, 1, 3, 4, 5, 4],
    walk: [0, _, _, 1, _, _, 2, _, _, 3, _],
    kit: [],
  },
};

/** Four. F, and nothing but F. */
const HOME: Zone = {
  ...TITLE,
  bpm: 100,
  riff: [4, 7, 9, 8, 4, 7, 11, 14],
  form: [{ bars: bars(F, [0, ionian], [5, ionian], [3, ionian], [0, ionian]), tap: [0, 1, 3, 4, 3, 1, 5, 4], kit: ["k.......s..g..g."] }],
};

export const SCORE = {
  title: TITLE,
  one: ONE,
  up: UP,
  two: TWO,
  twoB: TWO_B,
  right: RIGHT,
  three: THREE,
  threeB: THREE_B,
  threeC: THREE_C,
  down: DOWN,
  home: HOME,
} as const;

export type Mood = keyof typeof SCORE;

/** The longest note in a bar, which is the one it was about. */
export const bone = (bar: readonly Note[]): Note | undefined => bar.reduce<Note | undefined>((a, b) => (a && a.len >= b.len ? a : b), undefined);

/** Where the \`k\`th bell of \`n\` comes in that. The first is always home, and so is the last. */
export const climb = (m: Mood, k: number, n: number): number => SCORE[m].climb[n < 2 ? 7 : Math.round((7 * Math.min(k, n - 1)) / (n - 1))];

export const barLength = (z: Zone): number => z.groups.reduce((a, b) => a + b, 0);

/** The \`step\`th note of a mode, counting from the first home note at or above \`anchor\` (a MIDI number). */
export function tone(m: Mode, anchor: number, step: number): number {
  const n = m.scale.length;
  const home = m.root + 12 * Math.ceil((anchor - m.root) / 12);
  return home + m.scale[((step % n) + n) % n] + 12 * Math.floor(step / n);
}

/** Root, fifth, octave, ninth, tenth, twelfth, seventh over the top: wide apart, no two next to each other low down. */
const VOICE = [0, 4, 7, 8, 9, 11, 13] as const;
/** The same with a fourth where the third was going to be. */
const HELD = [0, 4, 7, 8, 10, 11, 14] as const;

/** Note \`i\` of a bar's chord, its root within an octave of \`anchor\`. */
export function voice(b: Bar, anchor: number, i: number): number {
  const root = tone(b.mode, anchor, b.on);
  return tone(b.mode, anchor, b.on + (b.hung ? HELD : VOICE)[i]) - (root >= anchor + 12 ? 12 : 0);
}
`,"src/game/shots.ts":`import { audio } from "./audio";
import type { Game } from "./game";
import { FLOOR, L, R, SUN, T } from "./tuning";

/**
 * orb:   flies straight.
 * wave:  runs along the ground from a slam, and ends where the ground does.
 * point: one of the king's own points. It goes out, it comes home, and it can be sent home early.
 *        Or he drops it from the ceiling and it sticks in the floor, or in the thorns. Then he has no hold on it: it has gone
 *        pale, it can't hurt, and it is a step, and a strike sends it back to him.
 *        On the way down he has let go of them, and they hang where he left them.
 */
export interface Shot {
  kind: "orb" | "wave" | "point";
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  age: number;
  alive: boolean;
  /** Which of his points this is. */
  index: number;
  mode: "out" | "orbit" | "home" | "struck" | "loose" | "hang" | "drop" | "stuck";
  /** For one that hangs, how long before it drops. */
  wait: number;
}

/** How long one stays in the floor before he gets it back. */
export const STUCK = 3.6;

const shot = (kind: Shot["kind"], x: number, y: number, a: number, v: number, r: number): Shot => ({
  kind,
  x,
  y,
  px: x,
  py: y,
  vx: Math.cos(a) * v,
  vy: Math.sin(a) * v,
  r,
  a,
  age: 0,
  alive: true,
  index: -1,
  mode: "out",
  wait: 0,
});

export const orb = (x: number, y: number, a: number, v: number): Shot => shot("orb", x, y, a, v, 10);
export const wave = (x: number, dir: number): Shot => shot("wave", x, FLOOR - 15, dir > 0 ? 0 : Math.PI, 430, 15);
export const stake = (x: number, wait: number, index: number): Shot => ({ ...shot("point", x, T - 30, Math.PI / 2, 0, 21), a: Math.PI / 6, index, mode: "hang", wait });
export const point = (x: number, y: number, a: number, v: number, index: number, mode: Shot["mode"]): Shot => ({ ...shot("point", x, y, a, v, 21), index, mode });

export function stepShot(g: Game, s: Shot, dt: number): void {
  s.age += dt;
  if (s.mode === "orbit") {
    // The king carries these himself; see King.halo.
    s.a += 5 * dt;
    return;
  }
  s.px = s.x;
  s.py = s.y;
  if (s.mode === "loose") {
    s.y += Math.sin(s.age * 2.2 + s.index) * 12 * dt;
    s.a += 1.6 * dt;
    return;
  }
  if (s.mode === "hang" || s.mode === "drop" || s.mode === "stuck") return stepStake(g, s, dt);
  if (s.kind === "point") return stepPoint(g, s, dt);
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.kind === "wave") {
    if (g.arena.groundAt(s.x) === null) s.alive = false;
    else s.y = FLOOR - s.r;
  }
  const { l, r, t, bed } = g.bounds;
  if (s.x < l + s.r || s.x > r - s.r || s.y < t + s.r || s.y > bed || (g.road && g.arena.within(s.x, s.y))) {
    s.alive = false;
    if (s.kind === "orb") g.fx.burst(s.x, s.y, 3, g.red, 160);
  } else if (s.kind === "orb" && s.vy > 0) {
    const top = g.arena.groundAt(s.x);
    if (top !== null && s.y + s.r > top) {
      s.alive = false;
      g.fx.burst(s.x, top, 3, g.red, 160);
    }
  }
}

/** It looks out of the ceiling, and shakes, and falls, and stays there. */
function stepStake(g: Game, s: Shot, dt: number): void {
  if (s.mode === "hang") {
    const t = Math.min(1, s.age / s.wait);
    s.y = T - 30 + 62 * (1 - (1 - Math.min(1, t * 3)) ** 3) - 16 * Math.max(0, t - 0.75) * 4;
    s.a = Math.PI / 6 + (t > 0.4 ? Math.sin(s.age * 62) * 0.09 * t : 0);
    if (s.age < s.wait) return;
    s.mode = "drop";
    s.age = 0.2;
    s.vy = 420;
    s.a = Math.PI / 6;
  } else if (s.mode === "drop") {
    s.vy = Math.min(1700, s.vy + 7600 * dt);
    s.y += s.vy * dt;
    // Thorns will do as well as a floor. It makes a way across them.
    const floor = g.arena.groundAt(s.x) ?? FLOOR + 14;
    if (s.y < floor - 20) return;
    s.y = floor - 20;
    s.vy = 0;
    s.mode = "stuck";
    s.age = 0;
    g.dust(s.x, floor, 7);
    g.quake(s.x, 0.45);
    g.fx.shake(5, 0, 1);
    audio.stake(s.x);
  } else {
    // It goes on shivering for a while.
    s.a = Math.PI / 6 + Math.sin(s.age * 46) * 0.32 * Math.exp(-s.age * 6) + (s.age > STUCK - 0.6 ? Math.sin(s.age * 60) * 0.07 : 0);
    if (s.age > STUCK) [s.mode, s.age, s.vy] = ["home", 0.2, -420];
  }
}

function stepPoint(g: Game, s: Shot, dt: number): void {
  // With nobody left to give it back to, it goes to the sun.
  const k = g.king.live ? g.king : { x: SUN.x + g.cam.x, y: SUN.y + g.cam.y, r: 60 };
  const dx = k.x - s.x;
  const dy = k.y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  if (s.mode === "out") {
    // Thrown hard, slowing, hanging for a moment at the far end of its arc.
    const drag = Math.exp(-2.9 * dt);
    s.vx *= drag;
    s.vy *= drag;
    if (s.age > 1.05) s.mode = "home";
    if (s.x < L + s.r || s.x > R - s.r) s.vx *= -0.6;
    if (s.y < T + s.r || s.y > FLOOR + 20) s.vy *= -0.6;
  } else {
    const v = s.mode === "struck" ? 1350 : 620;
    const grip = s.mode === "struck" ? 14 : 4;
    s.vx += ((dx / d) * v - s.vx) * Math.min(1, grip * dt);
    s.vy += ((dy / d) * v - s.vy) * Math.min(1, grip * dt);
    if (d < k.r * 0.75) {
      s.alive = false;
      if (g.king.live) g.king.regain(s.index, s.mode === "struck");
      if (s.mode === "struck") g.returned(s);
    }
  }
  s.x = clampX(g, s.x + s.vx * dt, s.r);
  s.y = Math.max(g.bounds.t + s.r, s.y + s.vy * dt);
  s.a += (s.mode === "struck" ? 30 : 15) * dt;
}

/** Kept inside whatever can be reached. */
export const clampX = (g: Game, x: number, pad: number) => Math.max(g.bounds.l + pad, Math.min(g.bounds.r - pad, x));
`,"src/game/strand.ts":`/** Whatever is blowing: \`Air\`, or a part of it. */
export interface Breeze {
  at(x: number, y: number): readonly [number, number];
}

/**
 * Something that hangs: a thread, a ribbon, a tail, a row of flags. A few points a fixed way apart, the first
 * of them tied to something. It falls, it is blown about, and it is always a little behind.
 */
export class Strand {
  /** x and y of each, from where it is tied to its loose end. */
  readonly x: number[];
  readonly y: number[];
  private readonly px: number[];
  private readonly py: number[];

  constructor(
    x: number,
    y: number,
    n: number,
    /** Between one point and the next. */
    private readonly gap: number,
    /** How much of its speed it keeps from one tick to the next: heavy things more than paper. */
    private readonly keep = 0.96,
  ) {
    this.x = Array.from({ length: n }, () => x);
    this.y = Array.from({ length: n }, (_, i) => y + i * gap);
    this.px = [...this.x];
    this.py = [...this.y];
  }

  /** One tick. \`end\`, if the other end is tied as well. */
  step(x: number, y: number, dt: number, air: Breeze | null, gravity = 1500, end?: readonly [number, number]): void {
    const n = this.x.length;
    const [ax, ay] = air ? air.at(this.x[n >> 1], this.y[n >> 1]) : [0, 0];
    for (let i = 1; i < n; i++) {
      const [vx, vy] = [(this.x[i] - this.px[i]) * this.keep, (this.y[i] - this.py[i]) * this.keep];
      this.px[i] = this.x[i];
      this.py[i] = this.y[i];
      this.x[i] += vx + ax * dt * dt;
      this.y[i] += vy + (gravity + ay) * dt * dt;
    }
    for (let k = 0; k < 4; k++) {
      this.x[0] = this.px[0] = x;
      this.y[0] = this.py[0] = y;
      if (end) [this.x[n - 1], this.y[n - 1]] = end;
      for (let i = 1; i < n; i++) {
        const [dx, dy] = [this.x[i] - this.x[i - 1], this.y[i] - this.y[i - 1]];
        const d = Math.hypot(dx, dy) || 1;
        const pull = (d - this.gap) / d / (i === 1 ? 1 : 2);
        this.x[i] -= dx * pull;
        this.y[i] -= dy * pull;
        if (i === 1) continue;
        this.x[i - 1] += dx * pull;
        this.y[i - 1] += dy * pull;
      }
    }
  }

  shift(dx: number, dy: number): void {
    for (let i = 0; i < this.x.length; i++) {
      this.x[i] += dx;
      this.px[i] += dx;
      this.y[i] += dy;
      this.py[i] += dy;
    }
  }

  /** Adds itself to the path, from the tied end, as one smooth line. */
  trace(ctx: CanvasRenderingContext2D): void {
    const n = this.x.length;
    ctx.moveTo(this.x[0], this.y[0]);
    for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(this.x[i], this.y[i], (this.x[i] + this.x[i + 1]) / 2, (this.y[i] + this.y[i + 1]) / 2);
    ctx.lineTo(this.x[n - 1], this.y[n - 1]);
  }

  /** Which way the loose end is pointing. */
  get lean(): number {
    const n = this.x.length;
    return Math.atan2(this.y[n - 1] - this.y[n - 2], this.x[n - 1] - this.x[n - 2]);
  }
}
`,"src/game/strings.ts":`import { audio } from "./audio";
import type { Game } from "./game";
import type { Box, Dir } from "./player";
import { DT, L, PLAYER, R, STRING as S } from "./tuning";

/**
 * A string between two pegs. Land on it and it gives, and goes on giving for as long as you stand there; then
 * it wants to be straight again, and you are in the way. It throws you square to itself, so the way it leans
 * is the way you go, and how far it was drawn is how far. It never hurts, and it always lets go.
 */
export interface StringDef {
  kind: "string";
  x: number;
  y: number;
  x1: number;
  y1: number;
  /** How fast you leave it, fully drawn. */
  power?: number;
  /** Strung tight: it throws you almost as soon as you touch it. */
  quick?: boolean;
  /** Hangs slack until this opens. */
  needs?: string;
  /** And this many seconds later than that. Until then it isn't there at all. */
  after?: number;
}

export class Bowstring {
  /** Square to it, upwards. */
  readonly nx: number;
  readonly ny: number;
  readonly len: number;
  readonly power: number;
  readonly quick: boolean;
  readonly needs: string | null;
  x: number;
  y: number;
  x1: number;
  y1: number;
  /** Somebody is on it. */
  on = false;
  /** Seconds they have been. */
  t = 0;
  /** How far drawn, 0 to 1. Everything about where you will go comes from this. */
  draw = 0;
  /** Where along it, and how far down it that is. */
  u = 0.5;
  sag = 0;
  /** How hard they landed. */
  private dent = 0;
  /** Seconds at the end of its reach. */
  private brim = 0;
  /** Seconds before it will take them again. */
  cool = 0;
  /** Shivering, and for how long. */
  hum = 0;
  since = 9;
  /** 0 hanging loose, 1 pulled straight. */
  taut: number;
  /** Seconds before it so much as appears, once it may. */
  after: number;

  constructor(
    private readonly g: Game,
    def: StringDef,
    dx: number,
    dy: number,
  ) {
    this.x = def.x + dx;
    this.y = def.y + dy;
    this.x1 = def.x1 + dx;
    this.y1 = def.y1 + dy;
    this.len = Math.hypot(def.x1 - def.x, def.y1 - def.y);
    this.nx = (def.y1 - def.y) / this.len;
    this.ny = -(def.x1 - def.x) / this.len;
    this.power = def.power ?? S.power;
    this.quick = !!def.quick;
    this.needs = def.needs ?? null;
    this.taut = this.needs ? 0 : 1;
    this.after = def.after ?? 0;
  }

  get deep(): number {
    return Math.min(S.deep, this.len * 0.3);
  }

  get mid(): { x: number; y: number } {
    return { x: (this.x + this.x1) / 2, y: (this.y + this.y1) / 2 };
  }

  /** The point \`u\` along it, and \`d\` below where it lies. */
  at(u: number, d = 0): [number, number] {
    return [this.x + (this.x1 - this.x) * u - this.nx * d, this.y + (this.y1 - this.y) * u - this.ny * d];
  }

  /** How fast it would throw them now. */
  get speed(): number {
    return S.least + (this.power - S.least) * this.draw;
  }

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.x1 += dx;
    this.y += dy;
    this.y1 += dy;
  }

  /** How far above it this is, and how far along. */
  private over(x: number, y: number): [number, number] {
    const [dx, dy] = [x - this.x, y - this.y];
    return [dx * this.nx + dy * this.ny, (dx * -this.ny + dy * this.nx) / this.len];
  }

  update(dt: number): void {
    this.since += dt;
    this.cool = Math.max(0, this.cool - dt);
    if (this.taut < 1) {
      if (!this.g.arena.opened.has(this.needs!)) return;
      this.after -= dt;
      if (this.after > 0) return;
      if (!this.taut) {
        this.shiver(1);
        audio.twang(0.3, this.mid.x - this.g.cam.x);
      }
      this.taut = Math.min(1, this.taut + dt * 7);
      return;
    }
    const { player: p } = this.g;
    if (this.on) {
      // Knocked off it, or put back on a ledge.
      if (p.string !== this) this.on = false;
      return;
    }
    if (this.cool > 0 || p.dead || p.string || p.ground) return;
    const [was] = this.over(p.px, p.py);
    const [now, u] = this.over(p.x, p.y);
    const slip = 16 / this.len;
    if (u < -slip || u > 1 + slip) return;
    const into = -(p.vx * this.nx + p.vy * this.ny);
    if (into < 0) {
      // Up through it from underneath: it only strums.
      if (was < 0 && now >= 0) this.shiver(0.4);
      return;
    }
    if (was > 0 && now < S.touch) this.take(u, into);
  }

  private take(u: number, into: number): void {
    const { player: p } = this.g;
    const hard = Math.min(1, into / PLAYER.maxFall);
    p.nock(this);
    this.on = true;
    this.t = 0;
    this.u = Math.max(0.06, Math.min(0.94, u));
    this.draw = hard * S.landing;
    this.dent = hard;
    this.brim = 0;
    p.squash(1 + 0.4 * hard, 1 - 0.36 * hard);
    this.g.fx.shake(2 + 3 * hard, 0, 1);
    audio.land(0.4 + hard * 0.4);
  }

  /** One tick of standing on it. It has you: all you can do is lean, press down, or go. */
  hold(dt: number): void {
    const { player: p, input } = this.g;
    this.t += dt;
    this.draw = Math.min(1, this.draw + (dt / (this.quick ? S.quick : S.slow)) * (input.held.down ? S.press : 1));
    if (this.draw === 1) this.brim += dt;
    this.u += (0.5 + input.x * 0.16 - this.u) * (1 - Math.exp(-8 * dt));
    const e = 1 - (1 - this.draw) ** 2;
    this.sag = this.deep * (0.16 + 0.84 * e) + this.dent * 24 * Math.exp(-8 * this.t) * Math.sin(25 * this.t);
    const [x, y] = this.at(this.u, this.sag);
    [p.x, p.y] = [x + this.nx * 21, y + this.ny * 21];
    p.lean = Math.atan2(this.nx, -this.ny) * Math.min(1, this.t * 9);
    if (Math.round(this.t * 60) % 4 === 0) audio.strain(this.draw, x - this.g.cam.x);
    const now = input.take("slash");
    if (now) this.draw = 1;
    // A press that was meant for the landing still counts, but let them see it give first.
    if (now || (this.t > 0.05 && (input.take("jump") || input.take("dash"))) || this.brim > S.brim) this.loose();
  }

  /** Let go of. */
  loose(): void {
    const { g, nx, ny, draw } = this;
    const { player: p, fx } = g;
    const v = this.speed;
    this.on = false;
    this.cool = 0.4;
    this.shiver(0.45 + 0.55 * draw);
    p.fling(nx * v, ny * v);
    const [x, y] = this.at(this.u, this.sag);
    fx.burst(x, y, 4 + Math.round(draw * 6), g.theme.text, 420, Math.atan2(ny, nx), 0.5);
    fx.ring(x, y, 10, 60 + 70 * draw, g.theme.lit, 5, 0.3);
    fx.shake(4 + 7 * draw, nx, ny);
    g.freeze(0.035 + 0.045 * draw);
    g.air.push(p.x, p.y, nx * 1000, ny * 1000, 260);
    audio.twang(draw, x - g.cam.x);
    g.mutter("strung", 4);
    // The ones beside it feel it too.
    for (const s of g.hazards.strings) {
      const d = Math.hypot(s.mid.x - x, s.mid.y - y);
      if (s !== this && d < 420 && s.taut) s.shiver(0.5 * draw * (1 - d / 420));
    }
  }

  private shiver(k: number): void {
    if (this.on || k < this.hum * Math.exp(-S.fade * this.since)) return;
    this.hum = k;
    this.since = 0;
  }

  /** Does the blade reach it? */
  meets(b: Box): boolean {
    if (this.taut < 1 || this.on) return false;
    for (let i = 0; i <= 16; i++) {
      const [x, y] = this.at(i / 16);
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true;
    }
    return false;
  }

  /** Struck from above it is drawn all at once, by the blade; any other way it only shivers. */
  pluck(dir: Dir): void {
    const { player: p } = this.g;
    if (this.cool > 0 || p.string) return;
    const [d, u] = this.over(p.x, p.y);
    if (dir !== "down" || d <= 0) {
      this.cool = 0.2;
      this.shiver(0.4);
      return;
    }
    this.u = Math.max(0.06, Math.min(0.94, u));
    this.draw = 1;
    this.sag = this.deep;
    this.loose();
  }

  /** Where they would go if it let go now: every few ticks, up to where they come down on something. */
  flight(from: { x: number; y: number }, speed = this.speed): [number, number][] {
    let { x, y } = from;
    const vx = this.nx * speed;
    let vy = this.ny * speed;
    const out: [number, number][] = [];
    const last = Math.abs(vx) < 120 ? 0 : 620;
    for (let i = 1; i < 110 && vy < last; i++) {
      // The same sums as player.ts does.
      vy = Math.min(this.g.falling, vy + PLAYER.gravity * (Math.abs(vy) < PLAYER.apexSpeed ? PLAYER.apexGravity : 1) * DT);
      x += vx * DT;
      y += vy * DT;
      const { bounds: b, arena, hazards } = this.g;
      if ((b.l === L && x < L + 20) || (b.r === R && x > R - 20) || arena.within(x, y)) break;
      if (vy > 0 && hazards.strings.some((s) => s !== this && s.under(x, y))) break;
      if (i % 3 === 0) out.push([x, y]);
    }
    return out;
  }

  /** Has something here come down on this one? */
  private under(x: number, y: number): boolean {
    const [d, u] = this.over(x, y);
    return this.taut === 1 && u > 0 && u < 1 && d < S.touch && d > -10;
  }
}
`,"src/game/tuning.ts":`/** Every number that shapes the game lives here. World units are pixels in a fixed 1000 x 1000 square. */

export const DT = 1 / 60;
export const SIZE = 1000;

/** Interior of the arena. Everything outside it is wall, and the wall continues into the page. */
export const L = 40;
export const R = 960;
export const T = 40;
export const FLOOR = 900;
/** Feet below this line are in the spikes. */
export const SPIKE_Y = 946;

/** The arena is measured out in eight lanes, one for each degree of the scale. His pipes sound in them. */
export const LANES = 8;
export const LANE_W = (R - L) / LANES;
export const laneX = (i: number) => L + i * LANE_W;
export const laneMid = (i: number) => L + (i + 0.5) * LANE_W;
/** How much of the window's own movement the farthest scenery makes. */
export const FAR = 0.25;

/** Notes in a riff. A shield can take fewer than this, or more; the tune goes round. */
export const PHRASE = 8;
/** The most any shield or lock ever asks for. He has eleven points. */
export const MAX_NOTES = 11;

/**
 * The fight, in numbers. Bells take his shield apart, a plate to a bell. Then he is only a king, and
 * anything hurts him: from the ground a little, from the air twice as much. How much he can take, and how
 * long a bell stays rung, are in acts.ts.
 */
export const FIGHT = {
  ground: 1,
  air: 2,
  /** One of his own points, sent home. */
  point: 4,
  /** Seconds he is on his heels when a shield goes. How much longer before it has grown back is in acts.ts. */
  reel: 1.15,
  /** How much quicker he gets with every bar he loses. */
  haste: 0.05,
} as const;

/**
 * How the square moves. Measured in bodies (40 units) and set beside Celeste's released numbers, because
 * hands already know them: a full jump hangs for 0.76 s and crosses 7.5 bodies (theirs: 0.68 s, 7.7), and
 * running reaches full speed in a tenth of a second.
 */
export const PLAYER = {
  half: 20,
  /** Forgiving hurtbox: grazes don't count. */
  hurtHalf: 13,
  speed: 400,
  accel: 22,
  decel: 26,
  /** How much say you have in it while you are being thrown. */
  steer: 1300,
  jump: 860,
  double: 790,
  jumpCut: 0.4,
  gravity: 2600,
  /** Half weight at the top of an arc, where the aiming is done. */
  apexGravity: 0.5,
  apexSpeed: 130,
  maxFall: 860,
  coyote: 0.1,
  buffer: 0.13,
  /** Catch the edge of something overhead by this much and you go round it. */
  corner: 14,
  wallSlide: 110,
  wallKick: 560,
  wallCoyote: 0.1,
  dashSpeed: 1120,
  dashTime: 0.15,
  dashCooldown: 0.28,
  swingTime: 0.12,
  swingCooldown: 0.2,
  invulnerable: 1.3,
} as const;

/**
 * Air strikes hold you up, but each side strike in a row holds a little less.
 * Bouncing off something (a downward strike) resets the count.
 */
export const FLOAT = [430, 330, 215, 100, 0] as const;
/** Up and back to where you struck in 0.8 s: with the hit-stop, two beats of the road. */
export const BOUNCE = 910;
/**
 * A bell in a fight wants a moment to itself after each strike. Strike it before then and it holds you up,
 * but not so high, and it wants longer: \`least\` of a bounce, when it has had no rest at all.
 */
export const REST = { fight: 1.1, road: 0.3, letter: 0.2, most: 1.9, least: 0.45 } as const;

/**
 * What that adds up to. Every gap in the game is written against these, never by eye.
 * A bounce alone has to be enough. The second jump and the dash are for putting mistakes right,
 * except where a stretch says it is about one of them.
 */
export const REACH = {
  /** How far up a full jump, a second jump, and a bounce carry the middle of you. */
  jump: 138,
  double: 128,
  bounce: 155,
  /** How far along a level bounce carries you. */
  along: 308,
} as const;

/** Bowstrings. How far one throws you is its own business, in path.ts; the rest is the same for all of them. */
export const STRING = {
  /** Leaving speed with nothing drawn, and with all of it: 135 up, and 330. */
  least: 830,
  power: 1300,
  /** Seconds to draw it by standing there; by touching one that is strung tight; and how much quicker, pressing down. */
  slow: 0.6,
  quick: 0.09,
  press: 2.4,
  /** How much of that a hard landing does by itself. */
  landing: 0.42,
  /** Seconds it trembles there before it lets go by itself. */
  brim: 0.1,
  /** How far down it goes. */
  deep: 74,
  /** How near the middle of you has to be. */
  touch: 26,
  /** How fast it stops shivering. */
  fade: 2.6,
} as const;

export interface PhaseTuning {
  points: number;
  radius: number;
  /** Seconds he drifts within reach between attacks. */
  rest: number;
  /** Radius of the sun behind the arena. It gets farther away. */
  sun: number;
}

/** The king grows more sides at every corner. */
export const PHASES: readonly PhaseTuning[] = [
  { points: 5, radius: 70, rest: 2, sun: 132 },
  { points: 7, radius: 74, rest: 1.25, sun: 70 },
  { points: 11, radius: 80, rest: 1.1, sun: 22 },
];

/** Where the sun hangs: the empty corner above the low pipes. \`near\` is how big it is when he is home. */
export const SUN = { x: 236, y: 232, near: 176 } as const;

/** Each fall quietly slows the king a little, down to this floor. */
export const MERCY_STEP = 0.08;
export const MERCY_FLOOR = 0.6;
/** And leaves one bell already rung on every shield, up to this many. Never more than half. */
export const MERCY_NOTES = 4;
/** And after this many, bells stay rung. */
export const MERCY_HUSH = 2;
/** And after this many, breaking a shield mends all of you, and a bar he has lost stays lost. */
export const MERCY_WHOLE = 4;
`,"src/game/ward.ts":`import type { RGB } from "./palette";
import { SCORE, type Mood } from "./score";
import { L, MAX_NOTES, R } from "./tuning";

/**
 * Whatever is shut opens to bells. On the roads that is a door, or a ledge that isn't there yet; at the
 * corners it is him. There is one bell for each piece of the thing in the scene behind you, and ringing it
 * lights that piece and no other. It is never the same number twice running, nor the same thing.
 *
 * This is only where the pieces are. What they look like is in render/instruments.ts.
 */
export type Shape = "pipes" | "moons" | "lanterns" | "windows" | "harp" | "blooms" | "rose" | "chimes" | "stars" | "square";

export interface Ward {
  shape: Shape;
  n: number;
  /** What it lights up in. Never one of the four words. */
  hue: RGB;
  /** In a fight, where its bells hang, from the left: one to a piece, or to as many as it takes strikes. */
  bells: readonly Kind[];
}

export type At = readonly [number, number];

/** A bell of his, and what there is to it besides hitting it. */
export interface Kind {
  at: At;
  /** Swings: how far each way along, and up and down, seconds there and back, and how far through that it begins. Both, and it goes round. */
  sway?: readonly [number, number, number, number];
  /** Wears a hat. From above you only meet the hat; from anywhere else it comes off. */
  cap?: boolean;
  /** Somebody is sitting on it. Who, and how they are got off it, is in foes.ts. */
  guard?: boolean;
  /** One of the tune, which only goes in order: first, second, third. */
  nth?: number;
  /** Strikes it takes, if that isn't one. It lights a piece for each. */
  hits?: number;
}

/** The colours light comes in. Red, amber and green mean something, so none of these is any of those. */
export const HUES = {
  ice: [132, 214, 255],
  lilac: [190, 164, 255],
  rose: [255, 170, 214],
  teal: [96, 224, 220],
  sky: [120, 158, 255],
  moon: [236, 232, 255],
  orchid: [226, 140, 255],
} as const satisfies Record<string, RGB>;

/**
 * How many more strikes a thing will take, by colour: white for one, like any other bell, then violet, then
 * blue. Bells and floors both wear one layer of paper for each.
 */
export const LEFT: readonly RGB[] = [HUES.moon, HUES.orchid, HUES.sky];
/** And how many petals there are to each of those layers. The one in the middle is only a bell. */
export const PETALS = [0, 6, 9] as const;

export const ward = (shape: Shape, n: number, hue: keyof typeof HUES): Ward => ({ shape, n, hue: HUES[hue], bells: [] });
/** One of his: as many pieces as there are strikes in its bells, because that is how many it takes. */
export function shield(shape: Shape, hue: keyof typeof HUES, ...set: (At | Kind)[]): Ward {
  const bells = set.map((b) => ("length" in b ? { at: b } : b));
  return { shape, n: bells.reduce((n, b) => n + (b.hits ?? 1), 0), hue: HUES[hue], bells };
}

const W = R - L;
const hash = (i: number): number => Math.abs(Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1;

/** How high note \`i\` stands: as high as it sounds. */
export const pitch = (mood: Mood, i: number): number => 640 - SCORE[mood].riff[i % 8] * 31 - (i >= 8 ? 40 : 0);

/** Around him, for the shapes that are drawn about a middle. */
export const HEART = { x: 500, y: 440 } as const;

/** Where each note goes, in the window. */
export function spots({ shape, n }: Ward, mood: Mood): [number, number][] {
  const across = (i: number) => L + ((i + 0.5) * W) / n;
  return Array.from({ length: n }, (_, i): [number, number] => {
    const u = (i + 0.5) / n;
    const y = pitch(mood, i);
    if (shape === "moons") return [across(i), 372 - Math.sin(u * Math.PI) * 170 + (hash(i) - 0.5) * 46];
    if (shape === "lanterns") return [across(i) + (hash(i + 3) - 0.5) * 26, 250 + (y - 300) * 0.62];
    if (shape === "chimes") return [across(i), 300 + (640 - y) * 0.62];
    if (shape === "rose") return [HEART.x + Math.cos(u * 2 * Math.PI - Math.PI / 2) * 205, HEART.y + Math.sin(u * 2 * Math.PI - Math.PI / 2) * 205];
    if (shape === "stars") {
      // Across and back, the way you draw a star without lifting the pen.
      const hop = n === 5 ? 2 : n === 7 ? 3 : n === 11 ? 4 : Math.max(1, Math.floor((n - 1) / 2));
      const a = ((i * hop) / n) * 2 * Math.PI - Math.PI / 2;
      return [HEART.x + Math.cos(a) * 330, HEART.y + Math.sin(a) * 300];
    }
    if (shape === "square") return ([[500, 250], [730, 480], [500, 710], [270, 480]] as [number, number][])[i % 4];
    return [across(i), y];
  });
}

/** A bell, and the piece that is its own. */
export interface Hung extends Kind {
  x: number;
  y: number;
  marks: readonly number[];
}

/** Which bell rings what. Counting from the left, both of them, so each is as near as it can be to its piece. */
export function rack(w: Ward, mood: Mood): Hung[] {
  const across = spots(w, mood)
    .map(([x, y], i) => ({ x, y, i }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
  let k = 0;
  return w.bells.map((b) => ({ ...b, x: b.at[0], y: b.at[1], marks: across.slice(k, (k += b.hits ?? 1)).map((q) => q.i) }));
}

/** One number for each note, for anything that is kept per note. */
export const perNote = (): number[] => new Array<number>(MAX_NOTES).fill(0);

/** He counts out loud. It is the only thing he has ever been good at. */
export const NUMBER = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven"] as const;
`,"src/game/words.ts":`/**
 * Everything the king says. He is the only one who speaks, never for long, and never while you need to
 * be looking at something else.
 *
 * He was a square. He added a side to be more than that, then another, and each one took him farther
 * from the light; an aphelion is the farthest a thing gets from its sun. He is proud of how far he has
 * come. He does not remember why he started. He counts things: he is always right about how many, and
 * wrong about what it means.
 */
export const ARRIVES = ["Four sides? How plain.", "I have seven.", "Eleven. ELEVEN."] as const;

/** For somebody who has already stood next to him, by how many times. The last goes on for ever, and he puts the number in. */
export const RETURNS: readonly (readonly [string, string, string])[] = [
  ["Once more, then?", "You remember seven.", "And this. Show me again."],
  ["Twice, now. I kept count.", "Seven. They still fit.", "I know how this goes. Go on."],
  ["Three times. One more is square.", "Seven. It never felt like seven.", "Eleven, and I looked for you."],
  ["Four. Of course, four.", "Mind the third one. It's loose.", "It's darker when you're late."],
  ["{n} times. I keep a list.", "Still seven. I checked.", "Take your time. I would."],
];

/** Beaten, he stops where he is. One for each act. */
export const LISTENS = ["I know that song.", "Don't play that here.", "Then farther.", "How does it end?", "Stand less straight. Please.", "No. No, no."] as const;

/** After each fall, as the shutters open. By corner, in order, carrying on from wherever he had got to last time. */
export const AFTER_FALL = [
  [
    "Count your sides. Four.",
    "You lack a point.",
    "Plain things break plainly.",
    "Grow a side. It only hurts once.",
    "Four corners. All of them sharp, once.",
    "I had a bell. I had it moved.",
    "You fold very neatly.",
    "I stopped counting. No, I didn't.",
    "Up again. It takes me longer.",
  ],
  [
    "Seven, and you brought four.",
    "It stopped hurting after five.",
    "The room was brighter, before.",
    "Why do you keep standing up?",
    "I tried six. Six was unlucky.",
    "Sit down. I would sit, if I could.",
    "Nobody told me it would turn.",
    "You always come back with the same four.",
    "I used to lie flat. I miss that.",
  ],
  [
    "Nothing can reach me here.",
    "I can hardly see it now.",
    "Eleven, and still so cold.",
    "What is there to stand on?",
    "I don't lose them. I put them down.",
    "Nine was enough. I didn't stop.",
    "You could go home. It's one corner on.",
    "Which of these was the first?",
    "It's quiet when you're not up.",
    "I was going to stop at five.",
    "Go on. I'll hold the light.",
    "I forget what they were for.",
  ],
] as const;

export const FOUR = "Four.";
export const HAD_FOUR = "I had four.";
/** On the last side, walking. */
export const WALK = ["Is it always this bright?", "I came a long way to be here.", "It was one corner back."] as const;
export const SO_IT_ENDS = "So that's how it ends.";

/** The rule, once, in plain words, and then the other half of it when it comes true. */
export const RULE = "Ring all three bells, and his shield will break.";
export const NOW = "Now hit him. Anywhere will do.";
/** And the first time it comes back. */
export const AGAIN = "Count again. Four.";
/** From the second corner on. */
export const HUSH = "Here, they fall quiet while you stand.";

/** Said as you reach each ledge, road by road: up, right, down, left. Silence is good too. */
export const ON_THE_ROAD: readonly (readonly (string | null)[])[] = [
  ["You can't follow me up here.", null, "I said you can't.", "Most squares stop at three.", null, "Six ledges. I counted on five."],
  ["There is always farther.", "Why are you still in tune?", null, "The light's behind us. Good."],
  ["I thought more would be warmer.", "It wasn't.", "I had a reason. I had it here."],
  [],
];

/** And for somebody who has been this way before. */
export const ROAD_AGAIN: typeof ON_THE_ROAD = [
  ["You do follow me up here.", null, "I left the ledges where they were.", null, "Mind that one. I tripped.", "Six. Still six."],
  ["Farther is only that way.", null, "I listened for you.", "It isn't getting any lighter."],
  ["This is the quick way home.", "They never stay on.", "I remember this part."],
  [],
];

/**
 * Under his breath. Small, up out of the way, once each at the most in a run, and only when nothing is about to
 * happen. \`{points}\` is how many he has just now, and \`{less}\` one fewer. He goes through each list in order and picks it up again next time.
 */
export const MUTTERS = {
  /** Somewhere to float for a moment, with nothing in mind. */
  settles: ["I'm resting. It's not the same.", "Seven o'clock. Or five.", "I don't float. I decline to land.", "Do I look round to you?", "One of these squeaks.", "I had them all counted."],
  /** The shield is whole again. */
  shut: ["There. Whole.", "Nobody needs a door.", "It closes from the inside.", "Every piece where I left it.", "It's a good shield. It's lonely."],
  /** He came at you, and you were somewhere else entirely. */
  missed: ["I meant that wall.", "You were there a moment ago.", "The floor moved.", "I was only passing.", "That was a warning. To the wall."],
  /** One of his points is stuck fast in the floor. */
  stuck: ["I'll want that back.", "It's comfortable there.", "That one always sulks.", "{less} will do. For now."],
  /** One of his court has been let out of what he folded it into. */
  turned: ["I gave him three sides.", "They all do that, in the end.", "He was taller, with me.", "Fold it back.", "It looks happier. It isn't."],
  /** Every bell, and your feet never touched the ground. */
  aloft: ["You didn't come down once.", "I counted no feet.", "Does it not get lonely up there?", "I used to do that. Lower."],
  /** Standing about. */
  still: ["Are you admiring me?", "Take your time. I have {points}.", "It's rude to stand so straight.", "You've stopped. Is it the song?", "I can wait. I've had practice."],
  /** One of his own points, sent home. */
  returned: ["That was mine.", "I know. I threw it.", "It's sharper than I remember."],
  /** Bounced on. */
  drummed: ["I am not a step.", "Kindly use the floor.", "Always on the same place."],
  /** Thrown by a string. */
  strung: ["Put that down. It's tuned.", "Nobody plays it like that.", "It does throw rather well."],
} as const satisfies Record<string, readonly string[]>;
export type Mutter = keyof typeof MUTTERS;
`,"src/main.tsx":`import { createRoot } from "react-dom/client";
import "@fontsource-variable/jost";
import "./ui/styles.css";
import { App } from "./ui/App";

createRoot(document.getElementById("root")!).render(<App />);
`,"src/ui/App.tsx":`import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { audio } from "@/game/audio";
import { Game } from "@/game/game";
import { run } from "@/game/loop";
import { exposeForTests } from "@/game/qa";
import { keyName, save } from "@/game/save";
import { Credits } from "./Credits";
import { Pause } from "./Pause";
import { Results } from "./Results";
import { Touch } from "./Touch";

const Source = lazy(() => import("./Source"));

const game = new Game();
exposeForTests(game);

type Panel = "none" | "pause" | "credits" | "source";
const coarse = window.matchMedia("(pointer: coarse)").matches;

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useSyncExternalStore(game.subscribe, () => game.scene);
  const [panel, setPanel] = useState<Panel>("none");

  useEffect(() => run(game, canvas.current!), []);

  const open = useCallback((p: Panel) => {
    game.setPaused(p !== "none");
    if (p === "none") audio.resume();
    else audio.suspend();
    setPanel(p);
  }, []);

  useEffect(() => {
    const toggle = () => setPanel((p) => {
      const next: Panel = p === "none" ? "pause" : "none";
      game.setPaused(next !== "none");
      if (next === "none") audio.resume();
      else audio.suspend();
      return next;
    });
    const key = (e: KeyboardEvent) => {
      audio.unlock();
      if (e.code === "Escape" || (e.code === "KeyP" && !game.paused)) {
        e.preventDefault();
        if (game.scene !== "done") toggle();
      } else if (e.code === "Enter" && !game.paused && !(e.target as Element).closest?.("button, a")) {
        if (game.scene === "title" || game.scene === "done") game.begin();
      }
    };
    const away = () => {
      if ((game.scene === "fight" || game.scene === "path") && !game.paused) open("pause");
      else audio.suspend();
    };
    const back = () => !game.paused && audio.resume();
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", audio.unlock);
    window.addEventListener("blur", away);
    window.addEventListener("focus", back);
    game.input.onStart = () => {
      audio.unlock();
      if (game.scene === "title" || game.scene === "done") game.begin();
      else toggle();
    };
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", audio.unlock);
      window.removeEventListener("blur", away);
      window.removeEventListener("focus", back);
    };
  }, [open]);

  return (
    <main className={\`\${coarse ? "touch" : ""} scene-\${scene}\`}>
      <div className="stage">
        <canvas ref={canvas} />
        {scene === "title" && panel === "none" && <Title />}
        {scene === "done" && game.result && <Results result={game.result} onAgain={() => game.begin()} onTitle={() => game.toTitle()} />}
        {panel === "pause" && (
          <Pause
            inRun={scene !== "title"}
            onClose={() => open("none")}
            onQuit={() => {
              open("none");
              game.toTitle();
            }}
          />
        )}
        {panel === "credits" && <Credits onClose={() => open("none")} />}
      </div>
      {coarse && panel === "none" && scene !== "done" && <Touch input={game.input} />}
      {(scene === "title" || scene === "done") && panel === "none" && (
        <nav className="links">
          <button onClick={() => open("pause")}>Options</button>
          <button onClick={() => open("credits")}>Credits</button>
          <button onClick={() => open("source")}>Source</button>
        </nav>
      )}
      {scene !== "title" && scene !== "done" && coarse && panel === "none" && (
        <button className="pause-button" aria-label="Pause" onClick={() => open("pause")}>
          <i />
          <i />
        </button>
      )}
      {panel === "source" && (
        <Suspense fallback={null}>
          <Source onClose={() => open("none")} />
        </Suspense>
      )}
    </main>
  );
}

function Title() {
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState(game.input.device);
  useEffect(() => {
    const t = window.setInterval(() => {
      setReady(game.eye > 0.5 || game.time > 14);
      setDevice(game.input.device);
    }, 120);
    return () => window.clearInterval(t);
  }, []);
  const pad = device === "pad";
  const k = (a: "jump" | "slash" | "dash") => <kbd>{pad ? { jump: "A", slash: "X", dash: "B" }[a] : keyName(save.bindings[a][0])}</kbd>;
  return (
    <>
      <p className="premise">
        Ring the bells, and each is the next note.
        <br />
        Touch the floor, and the music stops.
      </p>
      <p className={\`begin \${ready ? "on" : ""}\`}>Strike the eye to begin</p>
      {(!coarse || pad) && (
        <p className="keys">
          <span>
            {pad ? (
              <kbd>Stick</kbd>
            ) : (
              <>
                <kbd>{keyName(save.bindings.left[0])}</kbd>
                <kbd>{keyName(save.bindings.right[0])}</kbd>
              </>
            )}{" "}
            move
          </span>
          <span>{k("jump")} jump, twice</span>
          <span>{k("slash")} strike</span>
          <span>{k("dash")} dash</span>
        </p>
      )}
    </>
  );
}
`,"src/ui/Credits.tsx":`import { useEffect, useRef } from "react";

export function Credits({ onClose }: { onClose: () => void }) {
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => done.current?.focus(), []);
  return (
    <section className="panel credits">
      <h2>Box Battle</h2>
      <p>
        A game by Steven Casteel.
        <br />
        <a href="https://www.stevencasteel.com" target="_blank" rel="noopener noreferrer">
          stevencasteel.com
        </a>
      </p>
      <p>AI co-pilots: Gemini 2.5 Pro, Gemini 3.5 Flash, Claude.</p>
      <p>Every shape is drawn and every sound is synthesised as you play. The type is Jost, by Owen Earl.</p>
      <button ref={done} className="line lead" onClick={onClose}>
        <span>Done</span>
      </button>
    </section>
  );
}
`,"src/ui/Pause.tsx":`import { useEffect, useRef, useState, type KeyboardEvent as ReactKey } from "react";
import { audio } from "@/game/audio";
import { ACTIONS, DEFAULT_BINDINGS, keyName, persist, save, type Action } from "@/game/save";

const LABEL: Record<Action, string> = { left: "Left", right: "Right", up: "Up", down: "Down", jump: "Jump", slash: "Strike", dash: "Dash" };

/** Pause and options are the same screen: everything there is to change, in one place. */
export function Pause({ inRun, onClose, onQuit }: { inRun: boolean; onClose: () => void; onQuit: () => void }) {
  const panel = useRef<HTMLElement>(null);
  const [, redraw] = useState(0);
  const [asking, setAsking] = useState<Action | null>(null);
  const change = (fn: () => void) => {
    fn();
    persist();
    audio.volumes();
    redraw((n) => n + 1);
  };

  useEffect(() => panel.current?.querySelector<HTMLElement>("button")?.focus(), []);

  useEffect(() => {
    if (!asking) return;
    const listen = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code !== "Escape") {
        change(() => {
          // A key does one thing. Whoever had it gives it up, unless it was their last.
          for (const a of ACTIONS) {
            const rest = save.bindings[a].filter((k) => k !== e.code);
            if (a !== asking && rest.length) save.bindings[a] = rest;
          }
          save.bindings[asking] = [e.code, ...save.bindings[asking].filter((k) => k !== e.code)].slice(0, 3);
        });
      }
      setAsking(null);
    };
    window.addEventListener("keydown", listen, true);
    return () => window.removeEventListener("keydown", listen, true);
  }, [asking]);

  const walk = (e: ReactKey) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step || asking) return;
    e.preventDefault();
    const all = [...panel.current!.querySelectorAll<HTMLElement>("button, input")];
    all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]?.focus();
  };

  const slider = (label: string, key: "sound" | "music") => (
    <label className="line">
      <span>{label}</span>
      <input type="range" min={0} max={1} step={0.1} value={save[key]} style={{ "--v": save[key] } as React.CSSProperties} onChange={(e) => change(() => (save[key] = Number(e.target.value)))} />
    </label>
  );
  const toggle = (label: string, key: "shake" | "unbreakable", note?: string) => (
    <button className="line" role="switch" aria-checked={save[key]} onClick={() => change(() => (save[key] = !save[key]))}>
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      <b>{save[key] ? "On" : "Off"}</b>
    </button>
  );

  return (
    <section className="panel" ref={panel} onKeyDown={walk}>
      <h2>{inRun ? "Paused" : "Options"}</h2>
      <button className="line lead" onClick={onClose}>
        <span>{inRun ? "Keep going" : "Done"}</span>
      </button>
      {slider("Sound", "sound")}
      {slider("Music", "music")}
      {toggle("Screen shake", "shake")}
      {toggle("Unbreakable", "unbreakable", "Edges never break. Best times aren’t kept.")}
      <div className="binds">
        {ACTIONS.map((a) => (
          <button key={a} className={asking === a ? "asking" : ""} onClick={() => setAsking(a)}>
            <span>{LABEL[a]}</span>
            <kbd>{asking === a ? "…" : keyName(save.bindings[a][0])}</kbd>
          </button>
        ))}
        <button onClick={() => change(() => (save.bindings = structuredClone(DEFAULT_BINDINGS)))}>
          <span>Reset keys</span>
        </button>
      </div>
      {inRun && (
        <button className="line" onClick={onQuit}>
          <span>Quit to title</span>
        </button>
      )}
    </section>
  );
}
`,"src/ui/Results.tsx":`import { useEffect, useRef } from "react";
import type { Result } from "@/game/game";

export const clock = (s: number): string => {
  const m = Math.floor(s / 60);
  return \`\${m}:\${(s - m * 60).toFixed(1).padStart(4, "0")}\`;
};

export function Results({ result: r, onAgain, onTitle }: { result: Result; onAgain: () => void; onTitle: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  const falls = r.deaths === 0 ? "You never fell" : r.deaths === 1 ? "You fell once" : \`You fell \${r.deaths} times\`;
  return (
    <section className="results">
      <h1>{clock(r.time)}</h1>
      <p>
        {r.notes} notes. {falls}.
        {!r.first && (
          <>
            <br />
            {r.record ? "Your best yet." : \`Your best is \${clock(r.best)}.\`}
          </>
        )}
      </p>
      <div className="row">
        <button ref={first} onClick={onAgain}>
          Again
        </button>
        <button onClick={onTitle}>Title</button>
      </div>
    </section>
  );
}
`,"src/ui/Source.tsx":`import { useEffect, useMemo, useState } from "react";
import { sourceCodeManifest } from "@/core/sourceCodeManifest";

const TOKEN = /(\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*|#!.*)|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(const|let|function|return|if|else|for|while|class|export|import|from|new|this|yield|type|interface|readonly|private|extends|null|true|false|of|in|as|break|continue|default|void)\\b/g;

/** Comments, strings and keywords are all the colour that code needs. */
function paint(code: string) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    out.push(code.slice(at, m.index));
    const kind = m[1] ? "c" : m[2] ? "s" : "k";
    out.push(
      <span key={m.index} className={kind}>
        {m[0]}
      </span>,
    );
    at = m.index + m[0].length;
  }
  out.push(code.slice(at));
  return out;
}

/** The whole game, readable inside itself. */
export default function Source({ onClose }: { onClose: () => void }) {
  const files = useMemo(() => Object.keys(sourceCodeManifest).sort((a, b) => Number(b.startsWith("src/game")) - Number(a.startsWith("src/game")) || a.localeCompare(b)), []);
  const [file, setFile] = useState(files.includes("src/game/king.ts") ? "src/game/king.ts" : files[0]);
  const code = sourceCodeManifest[file] ?? "";
  const body = useMemo(() => paint(code), [code]);

  useEffect(() => {
    document.querySelector<HTMLElement>(".source .on")?.focus();
  }, []);

  return (
    <section className="source">
      <header>
        <h2>Source</h2>
        <a href="https://github.com/stevencasteel/boxbattle" target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        <a href="./boxbattle_source_code.txt" download>
          Download as one file
        </a>
        <button onClick={onClose}>Close</button>
      </header>
      <nav>
        {files.map((f) => (
          <button key={f} className={f === file ? "on" : ""} onClick={() => setFile(f)}>
            {f}
          </button>
        ))}
      </nav>
      <pre key={file} tabIndex={0}>
        {body}
      </pre>
    </section>
  );
}
`,"src/ui/Touch.tsx":`import { useRef, useState, type PointerEvent } from "react";
import type { Input } from "@/game/input";
import type { Action } from "@/game/save";

const DEAD = 14;

/** Left thumb: a stick that appears wherever it lands. Right thumb: three buttons. */
export function Touch({ input }: { input: Input }) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);

  const steer = (dx: number, dy: number) => {
    const set = (a: Action, on: boolean) => {
      if (input.touch[a] !== on) input.press(a, on);
    };
    const flat = Math.abs(dx) > Math.abs(dy) * 0.45;
    set("left", flat && dx < -DEAD);
    set("right", flat && dx > DEAD);
    set("up", dy < -DEAD * 1.8);
    set("down", dy > DEAD * 1.8);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    origin.current = { x: e.clientX, y: e.clientY };
    setStick({ x: e.clientX - box.left, y: e.clientY - box.top, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent) => {
    if (!origin.current) return;
    const dx = e.clientX - origin.current.x;
    const dy = e.clientY - origin.current.y;
    const k = Math.min(1, 46 / (Math.hypot(dx, dy) || 1));
    setStick((s) => s && { ...s, dx: dx * k, dy: dy * k });
    steer(dx, dy);
  };
  const up = () => {
    origin.current = null;
    setStick(null);
    steer(0, 0);
  };

  const button = (a: Action, label: string) => (
    <button
      className={\`pad-\${a}\`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.press(a, true);
      }}
      onPointerUp={() => input.press(a, false)}
      onPointerCancel={() => input.press(a, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );

  return (
    <div className="pad">
      <div className="stick" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {stick ? (
          <i style={{ left: stick.x, top: stick.y }}>
            <b style={{ transform: \`translate(\${stick.dx}px, \${stick.dy}px)\` }} />
          </i>
        ) : (
          <span>Move</span>
        )}
      </div>
      <div className="buttons">
        {button("dash", "Dash")}
        {button("slash", "Strike")}
        {button("jump", "Jump")}
      </div>
    </div>
  );
}
`,"src/ui/styles.css":`:root {
  --wall: #e9dfc9;
  --ink: #191a28;
  --bone: #f4ead6;
  --green: #3fe086;
  --red: #f2433f;
  --side: min(100vw, 100dvh);
}

* {
  box-sizing: border-box;
  margin: 0;
}

html,
body,
#root {
  height: 100%;
}

body {
  background: var(--wall);
  color: var(--ink);
  font: 400 17px/1.4 "Jost Variable", Futura, "Century Gothic", sans-serif;
  overflow: hidden;
  overscroll-behavior: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

button,
input {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}

a {
  color: inherit;
  text-underline-offset: 0.2em;
}

:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 3px;
}

main {
  height: 100%;
  display: grid;
  place-items: center;
  position: relative;
}

.stage {
  width: var(--side);
  height: var(--side);
  position: relative;
  container-type: size;
}

canvas {
  width: 100%;
  height: 100%;
  display: block;
}

kbd {
  font: inherit;
  font-weight: 600;
  display: inline-block;
  min-width: 1.7em;
  padding: 0 0.45em;
  margin-right: 0.35em;
  text-align: center;
  color: var(--bone);
  background: var(--ink);
  /* Cut out one at a time. */
  clip-path: polygon(2% 4%, 97% 0, 100% 94%, 4% 100%);
}
kbd:nth-of-type(even) {
  clip-path: polygon(0 0, 100% 5%, 96% 100%, 2% 95%);
}

/* --- title ------------------------------------------------------------------------------------------ */

.premise,
.begin,
.keys {
  position: absolute;
  left: 0;
  right: 0;
  text-align: center;
  pointer-events: none;
}

.premise {
  top: 19cqh;
  font-size: max(15px, 2.9cqw);
  line-height: 1.45;
}

.begin {
  top: 72cqh;
  font-size: max(14px, 2.4cqw);
  opacity: 0;
  transition: opacity 0.5s;
}

.begin.on {
  opacity: 1;
}

.keys {
  top: 93cqh;
  font-size: max(13px, 2cqw);
  display: flex;
  justify-content: center;
  gap: 3.2cqw;
}

.links {
  position: absolute;
  right: max(18px, env(safe-area-inset-right));
  bottom: max(14px, env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  font-size: 16px;
}

.links button {
  padding: 3px 4px;
  opacity: 0.65;
}

.links button:hover,
.links button:focus-visible {
  opacity: 1;
}

/* When the window is close to square there is no margin to put the links in. */
@media (max-aspect-ratio: 118/100) and (min-aspect-ratio: 88/100) {
  :root {
    --side: min(100vw, 100dvh - 44px);
  }
  main {
    align-items: start;
  }
  .links {
    flex-direction: row;
    gap: 16px;
    left: 0;
    right: 0;
    bottom: 8px;
    justify-content: center;
  }
}

/* --- panels ----------------------------------------------------------------------------------------- */

.panel {
  position: absolute;
  inset: 0;
  margin: auto;
  width: min(92cqw, 460px);
  height: fit-content;
  padding: 34px 34px 34px;
  color: var(--ink);
  display: flex;
  flex-direction: column;
  gap: 2px;
  isolation: isolate;
  transform-origin: 50% -30cqh;
  filter: drop-shadow(8px 13px 0 rgb(25 26 40 / 0.3));
  animation: let-down 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.15) both;
}

/* A sheet torn off a pad, let down on two threads like everything else. */
.panel::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(100deg, rgb(255 252 244 / 0.7), transparent 40%, rgb(150 128 118 / 0.13)), var(--bone);
  clip-path: polygon(0.6% 0.9%, 24% 0, 52% 0.7%, 78% 0.1%, 99.3% 0.8%, 100% 31%, 99.1% 64%, 99.8% 98%, 95% 99.4%, 90% 98.3%, 84% 99.8%, 77% 98.5%, 70% 99.5%, 62% 98.2%, 55% 99.9%, 47% 98.7%, 39% 99.6%, 31% 98.3%, 24% 99.7%, 16% 98.6%, 9% 99.9%, 4% 98.6%, 0.2% 99.5%, 0.9% 66%, 0 34%);
}
.panel::after {
  content: "";
  position: absolute;
  left: 22px;
  right: 22px;
  bottom: calc(100% - 14px);
  height: 100cqh;
  border: solid color-mix(in srgb, var(--ink) 55%, var(--bone));
  border-width: 0 2px;
  pointer-events: none;
}
.stage:has(.panel) {
  overflow: hidden;
}

@keyframes let-down {
  from {
    transform: translateY(-70cqh) rotate(-3deg);
  }
  60% {
    transform: rotate(1deg);
  }
}

/* No room to hang it. */
@media (max-height: 580px) {
  .panel {
    padding: 16px 34px;
    max-height: 100%;
    overflow: auto;
    background: var(--bone);
    filter: none;
  }
  .panel::before,
  .panel::after {
    display: none;
  }
}

.panel h2 {
  font-size: 32px;
  font-weight: 600;
  line-height: 1.2;
  margin-bottom: 10px;
}

.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 7px 0;
  text-align: left;
  font-size: 19px;
}

.line small {
  display: block;
  font-size: 14px;
  opacity: 0.7;
}

.line b {
  font-weight: 600;
}

button.line:hover span,
button.line:focus-visible span {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.lead {
  font-weight: 600;
}

input[type="range"] {
  appearance: none;
  width: 190px;
  height: 22px;
  background: linear-gradient(var(--ink), var(--ink)) left center / calc(var(--v) * 100%) 8px no-repeat, linear-gradient(#d6c9ad, #d6c9ad) center / 100% 8px no-repeat;
}

input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 20px;
  height: 20px;
  background: #1fae62;
  box-shadow: inset 0 0 0 2.5px #0b5a35;
}

input[type="range"]::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 0;
  background: #1fae62;
  box-shadow: inset 0 0 0 2.5px #0b5a35;
}

.binds {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 28px;
  margin: 10px 0 6px;
  padding-top: 14px;
  border-top: 2px solid var(--ink);
}

.binds button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  text-align: left;
}

.binds button:hover span {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.binds kbd {
  margin: 0;
}

.binds .asking kbd {
  background: #1fae62;
}

.credits {
  gap: 14px;
  font-size: 19px;
}

.credits h2 {
  margin: 0;
}

/* --- results ---------------------------------------------------------------------------------------- */

/* Set around the name, which is standing again. */
.results {
  position: absolute;
  inset: 0;
  text-align: center;
  color: var(--ink);
  pointer-events: none;
  animation: arrive 0.7s both;
}

.results h1 {
  position: absolute;
  top: 8.5cqh;
  width: 100%;
  font-size: 13cqw;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.results p {
  position: absolute;
  top: 23cqh;
  width: 100%;
  font-size: max(15px, 2.7cqw);
  line-height: 1.4;
}

.results .row {
  position: absolute;
  top: 69cqh;
  width: 100%;
  display: flex;
  justify-content: center;
  gap: 12px;
}

.results .row button {
  pointer-events: auto;
}

.results .row button {
  font-size: max(15px, 2.4cqw);
  font-weight: 600;
  padding: 0.3em 1.1em;
  color: var(--bone);
  background: var(--ink);
}

/* Two tickets. */
.results .row button {
  clip-path: polygon(1% 4%, 99% 0, 97.5% 26%, 100% 50%, 98% 74%, 99.5% 97%, 0 100%, 2% 73%, 0.5% 50%, 2.5% 25%);
  transition: transform 0.12s;
}
.results .row button:hover,
.results .row button:focus-visible {
  transform: translateY(-3px) rotate(-1deg);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.results .row button + button {
  color: inherit;
  background: #d8ccb2;
}

@keyframes arrive {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

/* --- source ----------------------------------------------------------------------------------------- */

.source {
  position: absolute;
  inset: 0;
  color: var(--ink);
  background: var(--bone);
  display: grid;
  grid: auto minmax(0, 1fr) / minmax(200px, 270px) minmax(0, 1fr);
}

.source header {
  grid-column: 1 / -1;
  display: flex;
  align-items: baseline;
  gap: 24px;
  padding: 14px 24px;
  border-bottom: 2px solid var(--ink);
}

.source h2 {
  font-size: 26px;
  font-weight: 600;
  margin-right: auto;
}

.source header button {
  font-weight: 600;
}

.source nav {
  overflow: auto;
  padding: 12px 0;
  font-size: 15px;
}

.source nav button {
  display: block;
  width: 100%;
  text-align: left;
  padding: 3px 24px;
}

.source nav button:hover {
  text-decoration: underline;
}

.source nav .on {
  color: var(--bone);
  background: var(--ink);
}

.source pre {
  overflow: auto;
  padding: 18px 24px 40px;
  font: 13.5px/1.6 ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  background: #fbf5e8;
  tab-size: 2;
  user-select: text;
  -webkit-user-select: text;
}

.source .c {
  color: #6e6650;
}

.source .s {
  color: #14713f;
}

.source .k {
  color: #b3202f;
}

@media (max-width: 700px) {
  .source {
    grid: auto minmax(0, 26%) minmax(0, 1fr) / minmax(0, 1fr);
  }
  .source nav {
    border-bottom: 2px solid var(--ink);
  }
  .source header a {
    font-size: 14px;
  }
}

/* --- touch ------------------------------------------------------------------------------------------- */

.pad {
  position: absolute;
  inset: 0;
  pointer-events: none;
  touch-action: none;
  color: var(--bone);
}

.scene-title .pad,
.scene-ending .pad {
  color: var(--ink);
}

.stick {
  position: absolute;
  left: 0;
  bottom: 0;
  pointer-events: auto;
  touch-action: none;
  display: grid;
  place-items: center;
  opacity: 0.8;
}

.stick span {
  opacity: 0.6;
}

.stick i {
  position: absolute;
  width: 116px;
  height: 116px;
  margin: -58px;
  border: 3px solid currentColor;
  border-radius: 50%;
  display: grid;
  place-items: center;
}

.stick b {
  width: 46px;
  height: 46px;
  background: currentColor;
  border-radius: 50%;
}

.buttons {
  position: absolute;
  right: 0;
  bottom: 0;
}

.buttons button {
  position: absolute;
  pointer-events: auto;
  touch-action: none;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  border: 3px solid currentColor;
  font-weight: 600;
  font-size: 16px;
}

.buttons button:active {
  background: currentColor;
}

.pause-button {
  position: absolute;
  top: max(10px, env(safe-area-inset-top));
  right: max(10px, env(safe-area-inset-right));
  padding: 12px;
  display: flex;
  gap: 6px;
  color: var(--bone);
}

.pause-button i {
  width: 5px;
  height: 18px;
  background: currentColor;
}

/* A phone has no keys to choose between. */
@media (max-width: 600px), (max-height: 580px) {
  .touch .binds {
    display: none;
  }
}

/* Upright: the square on top, thumbs below. */
@media (max-aspect-ratio: 88/100) {
  main.touch {
    align-items: start;
    padding-top: env(safe-area-inset-top);
  }
  .touch .stick {
    width: 50vw;
    height: calc(100dvh - 100vw - 10px);
  }
  .touch .buttons {
    width: 50vw;
    height: calc(100dvh - 100vw - 10px);
  }
  .touch .pad-jump {
    right: 20px;
    top: 42%;
  }
  .touch .pad-slash {
    right: 100px;
    top: 14%;
  }
  .touch .pad-dash {
    right: 112px;
    top: 58%;
  }
  .touch .links {
    flex-direction: row;
    top: calc(100vw + env(safe-area-inset-top) + 2px);
    bottom: auto;
    left: 14px;
    right: auto;
    gap: 18px;
  }
  .touch .pause-button {
    top: calc(100vw + env(safe-area-inset-top) + 4px);
    color: var(--bone);
  }
}

/* Taller than the window it hangs in, but there is all this room underneath. */
@media (max-aspect-ratio: 88/100) and (max-width: 600px) {
  .stage:has(.panel) {
    overflow: visible;
    z-index: 3;
  }
  .panel {
    inset: 12px 0 auto;
    max-height: calc(100dvh - 24px);
  }
}

/* On its side: thumbs in the margins. */
@media (min-aspect-ratio: 88/100) {
  .touch .stick {
    width: max(150px, calc((100vw - 100dvh) / 2));
    height: 70dvh;
  }
  .touch .pad-jump {
    right: 22px;
    bottom: 26px;
  }
  .touch .pad-slash {
    right: 40px;
    bottom: 124px;
  }
  .touch .pad-dash {
    right: 122px;
    bottom: 64px;
  }
  .touch .links {
    left: 18px;
    right: auto;
    top: 14px;
    bottom: auto;
    align-items: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .panel,
  .results {
    animation: none;
  }
}
`,"src/vite-env.d.ts":`/// <reference types="vite/client" />
`},i=t(),a=/(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#!.*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(const|let|function|return|if|else|for|while|class|export|import|from|new|this|yield|type|interface|readonly|private|extends|null|true|false|of|in|as|break|continue|default|void)\b/g;function o(e){let t=[],n=0;for(let r of e.matchAll(a)){t.push(e.slice(n,r.index));let a=r[1]?`c`:r[2]?`s`:`k`;t.push((0,i.jsx)(`span`,{className:a,children:r[0]},r.index)),n=r.index+r[0].length}return t.push(e.slice(n)),t}function s({onClose:e}){let t=(0,n.useMemo)(()=>Object.keys(r).sort((e,t)=>Number(t.startsWith(`src/game`))-Number(e.startsWith(`src/game`))||e.localeCompare(t)),[]),[a,s]=(0,n.useState)(t.includes(`src/game/king.ts`)?`src/game/king.ts`:t[0]),c=r[a]??``,l=(0,n.useMemo)(()=>o(c),[c]);return(0,n.useEffect)(()=>{document.querySelector(`.source .on`)?.focus()},[]),(0,i.jsxs)(`section`,{className:`source`,children:[(0,i.jsxs)(`header`,{children:[(0,i.jsx)(`h2`,{children:`Source`}),(0,i.jsx)(`a`,{href:`https://github.com/stevencasteel/boxbattle`,target:`_blank`,rel:`noopener noreferrer`,children:`GitHub`}),(0,i.jsx)(`a`,{href:`./boxbattle_source_code.txt`,download:!0,children:`Download as one file`}),(0,i.jsx)(`button`,{onClick:e,children:`Close`})]}),(0,i.jsx)(`nav`,{children:t.map(e=>(0,i.jsx)(`button`,{className:e===a?`on`:``,onClick:()=>s(e),children:e},e))}),(0,i.jsx)(`pre`,{tabIndex:0,children:l},a)]})}export{s as default};