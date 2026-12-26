/**
 * Photographs every scene of the production build. The same build gives the same pictures, to the pixel, so that what has
 * changed is what has changed.
 *
 *   npm run build && npm run qa:capture -- --out shots      [--only 12,12b,28-punch]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const solver = path.join(path.dirname(fileURLToPath(import.meta.url)), "solver.js");

const out = path.resolve(arg("out", "shots"));
fs.mkdirSync(out, { recursive: true });
const { page, errors, close } = await open();

/** What is only for show is left to chance in the game, and the clock starts as soon as there is a page. Not in here. */
const settle = () => {
  let seed = 1;
  window.dice = (n) => (seed = n);
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // The moment there is a game, its clock is stopped.
  let box;
  Object.defineProperty(window, "__BOX__", {
    get: () => box,
    set(v) {
      box = v;
      box.game.manual = true;
    },
  });
};
/** Every sheet is printed at the size of the window, and then one more picture is painted that owes nothing to how long that took. */
const develop = () => {
  const { game: g } = window.__BOX__;
  for (let i = 0; i < 48; i++) g.redraw();
  window.dice(5);
  g.redraw();
};

const SCENES = {
  "01-title": () => window.__BOX__.step(80),
  "02-first-notes": () => {
    const { step, game: g } = window.__BOX__;
    step(80);
    g.player.place(330, 700);
    step(3);
    step(2, ["up", "slash"]);
    step(14);
    step(2, ["up", "slash"]);
    step(3);
  },
  "03-he-unfolds": () => {
    const { step, game: g } = window.__BOX__;
    step(80);
    g.begin();
    step(108);
  },
  "03b-and-one-more": () => {
    const { step, game: g } = window.__BOX__;
    step(80);
    g.begin();
    step(355);
  },
  "04-five": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(11);
    g.debugFight(0);
    step(110);
    window.qa.rung(2);
    g.player.edges = [true, true, true, false];
    g.king.quiet();
    g.player.place(g.king.x - 125, g.king.y - 10);
    g.player.face = 1;
    step(5, ["slash"]);
  },
  "05-one-to-go": () => window.qa.holding(1, 40),
  "06-the-shield-goes": () => {
    window.qa.holding(0, 30);
    window.qa.finish();
    // A frame at a time: what flies out of it is drawn from when it was seen to go.
    for (let i = 0; i < 26; i++) window.__BOX__.step(1);
  },
  "06b-now-hit-him": () => {
    window.qa.holding(3, 30);
    window.qa.finish();
    const { step, game: g } = window.__BOX__;
    for (let i = 0; i < 130; i++) {
      g.player.place(g.king.x + (g.king.x < 500 ? 150 : -150), Math.min(690, g.king.y + 30));
      g.player.face = g.king.x < 500 ? -1 : 1;
      step(1, i % 26 < 2 ? ["slash"] : [], false);
    }
    step(1);
  },
  "07-bowstrings": () => window.qa.along(0, 1, 6),
  "08-saw-ladder": () => window.qa.along(0, 2, 4),
  "08b-trying-things-on": () => {
    const { step, game: g } = window.__BOX__;
    step(1, [], false);
    g.debugRoad(0, 3);
    step(100);
  },
  "09-both": () => window.qa.along(0, 3, 4),
  "10-chords": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(11);
    g.debugFight(1);
    for (let i = 0; i < 400 && !g.king.pipes.some((p) => p.t > p.warn + 0.04); i++) step(1, [], false);
    const hot = new Set(g.king.pipes.map((p) => p.lane));
    g.player.place(97 + 115 * [2, 3, 4, 5, 1, 6].find((i) => !hot.has(i)), 520);
    window.qa.rung(3);
    step(3);
  },
  "11-the-room-tips": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(2);
    g.debugFight(2);
    for (let i = 0; i < 300 && !g.shots.length; i++) step(1, [], false);
    step(22);
  },
  "12-gates": () => window.qa.along(1, 2, 4),
  "12b-shears": () => window.qa.along(1, 3, 8),
  "12c-at-the-stone": () => {
    const { step, game: g } = window.__BOX__;
    step(1, [], false);
    g.debugRoad(1, 3);
    step(121);
  },
  "13-in-the-stream": () => window.qa.along(1, 4, 5),
  "14-eleven": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(3);
    g.debugFight(3);
    // Down the middle, under the arch, with a ring about him: when it is nearly full.
    const about = () => g.king.x > 480 && g.king.x < 520 && g.king.y > 425;
    for (let i = 0; i < 900 && !(i > 400 && about()); i++) {
      g.player.place(215, 640);
      g.player.invuln = 1;
      step(1, [], false);
    }
    g.player.invuln = 0;
    step(1);
  },
  "15-nothing-to-stand-on": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(4);
    g.debugFight(5);
    for (let i = 0; i < 400 && !g.shots.some((s) => s.kind === "point" && s.age > 0.3); i++) {
      g.player.place(250, 560);
      step(1, [], false);
    }
    const s = g.shots.find((q) => q.kind === "point");
    window.qa.rung(3);
    g.player.place(s.x - 70, s.y);
    g.player.face = 1;
    step(2, ["slash"]);
    step(9);
  },
  "16-in-pieces": () => {
    const { step, game: g } = window.__BOX__;
    g.debugFight(1);
    step(60);
    // On the swing in the middle of the room, with nothing under it.
    for (let i = 0; i < 30; i++) {
      g.player.place(500, 700);
      step(1, [], false);
    }
    g.player.edges = [false, false, true, false];
    g.player.invuln = 0;
    g.player.hurt(g.player.x + 50, g.player.y);
    for (let i = 0; i < 34; i++) step(1);
  },
  "17-down": () => window.qa.along(2, 0, 9),
  "17b-the-punch": () => window.qa.along(2, 1, 8),
  "18-daylight": () => window.qa.along(2, 3, 3),
  "19-four": () => {
    window.qa.landed();
    const { step, game: g } = window.__BOX__;
    for (let i = 0; i < 900 && !(g.scene === "ending" && g.speech.word?.text.startsWith("I had")); i++) step(1, window.qa.beside(), false);
    step(40);
  },
  "20-the-walk": () => {
    window.qa.landed();
    const { step, game: g } = window.__BOX__;
    for (let i = 0; i < 1500 && g.scene !== "home"; i++) step(1, window.qa.beside(), false);
    for (let i = 0; i < 1500 && g.player.x > -1480; i++) step(1, i % 80 < 60 ? ["left"] : ["left", "jump"], false);
    step(1, ["left"]);
  },
  "21-results": () => {
    window.qa.landed();
    const { step, game: g } = window.__BOX__;
    g.run.time = 291.4;
    g.run.falls = 3;
    g.run.notes = 164;
    for (let i = 0; i < 6000 && g.scene !== "done"; i++) step(1, g.scene === "home" ? (g.road ? ["left"] : []) : window.qa.beside(), false);
    step(1);
  },
};

/** Things several of the scenes need. Runs in the page. */
const helpers = () => {
  const { step, game: g } = window.__BOX__;
  window.qa = {
    /** So many of them, from the left. */
    rung(n) {
      g.melody.chain = n;
      g.melody.lit = g.arena.bells
        .filter((b) => b.marks.length && !b.letter)
        .sort((a, b) => a.x - b.x)
        .slice(0, n)
        .flatMap((b) => b.marks);
      g.shield.set(g.melody.lit);
    },
    /** One plate left on him, `ticks` after getting there. */
    holding(act, ticks) {
      g.reseed(11);
      g.debugFight(act);
      step(60);
      g.king.quiet();
      for (let i = 0; i < ticks; i++) {
        g.player.place(g.king.x < 500 ? 760 : 240, 470);
        window.qa.rung(g.melody.ward.n - 1);
        step(1, [], false);
      }
      step(1);
    },
    finish() {
      const last = g.arena.bells.find((b) => b.marks.length && !g.melody.lit.includes(b.marks[0]));
      g.player.place(last.x - 6, last.y - 66);
      g.player.vy = 60;
      g.player.invuln = 1;
      step(2, ["down", "slash"], false);
    },
    /** `n` moves into a way through one stretch of road. */
    along(side, leg, n) {
      step(1, [], false);
      g.debugRoad(side, leg);
      step(30, [], false);
      window.replay(window.solve({ hold: 9, beam: 60 }).keys.slice(0, n));
      step(1);
    },
    /** At the bottom, with what is left of him. */
    landed() {
      g.debugRoad(2, 3);
      step(30, [], false);
      window.replay(window.solve({ hold: 9, beam: 60 }).keys);
    },
    beside: () => (g.core && Math.abs(g.core.x - g.player.x) > 60 ? [g.core.x > g.player.x ? "right" : "left"] : []),
  };
};

let shot = 0;
try {
  // A few at a time: all of them at once is more than a small machine can paint.
  const only = arg("only", null)?.split(",");
  const queue = Object.entries(SCENES).filter(([name]) => !only || only.some((o) => name === o || name.startsWith(`${o}-`)));
  shot = queue.length;
  const photograph = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, stage] = next;
      const p = await page(undefined, settle);
      await p.addScriptTag({ path: solver });
      await p.evaluate(helpers);
      // Once it has been laid out, so that nothing is the wrong size.
      await p.waitForTimeout(80);
      await p.evaluate(() => window.dice(1));
      await p.evaluate(stage);
      await p.evaluate(develop);
      await p.waitForTimeout(name === "21-results" ? 900 : 150);
      await p.screenshot({ path: path.join(out, `${name}.png`), animations: "disabled" });
      await p.close();
    }
  };
  await Promise.all(Array.from({ length: 4 }, photograph));
} finally {
  await close();
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${shot} scenes in ${out}, no errors.`);
