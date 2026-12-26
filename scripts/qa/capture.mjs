/**
 * Photographs every scene of the production build. 01 to 21 are the first act, and 22 on is inside the box: a room of each
 * face, on both sides of the page (the other side is a b), and everybody in the middle of the best thing they do. 28 and
 * 35 are kept for the post room, and who lives in it.
 *
 * Nothing here is by the clock. A scene waits for what it is a picture of, by name, so that somebody who has been made quicker
 * or slower is still caught doing it. The same build gives the same pictures, to the pixel, so that what has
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

  "22-the-carton": () => {
    const { step, game: g } = window.__BOX__;
    g.run.finish();
    g.toTitle();
    step(80);
    // It has something in it, and has been waiting for you.
    for (let i = 0; i < 400; i++) step(1, g.player.x > 760 ? [] : ["right"], false);
    step(1);
  },
  "23-the-bottom": () => {
    window.qa.room("bottom", 330, 2850, "front", 30, [null, null]);
    window.__BOX__.step(20);
  },
  "24-corrugate": () => {
    // Somebody lives behind there. Half of the way through the page, and half of the page has gone over.
    window.qa.room("corrugate-3", 250, 916, "front", 46);
    window.qa.through("right", 7);
  },
  "24b-corrugate-behind": () => {
    // He has seen you, and he eats what you are running on.
    window.qa.room("corrugate-4", 3560, 820, "back", 10);
    window.__BOX__.step(62, ["right"]);
  },
  "25-workbasket": () => {
    // What was hanging by it is on its way down.
    window.qa.room("workbasket-1", 440, 700);
    const { step } = window.__BOX__;
    step(2, ["right", "slash"]);
    step(17);
  },
  "25b-workbasket-behind": () => window.qa.room("workbasket-3", 2470, 610, "back"),
  "26-board": () => {
    window.qa.room("board-2", 1940, 262);
    window.__BOX__.step(3);
  },
  "26b-board-behind": () => window.qa.room("board-3", 480, 1420, "back"),
  "27-spill": () => {
    window.qa.room("spill-1");
    window.__BOX__.step(16, ["right", "jump"]);
  },
  "27b-spill-behind": () => window.qa.room("spill-2", 3340, 640, "back", 70),
  "29-lid": () => {
    window.qa.room("lid-1", 420, 560);
    window.__BOX__.step(2, ["up", "jump"]);
  },
  // There is only the one room to it, so this is both sides of that at once.
  "29b-lid-turning": () => {
    window.qa.room("lid-1", 420, 560, "back");
    window.qa.turning(0.1);
  },
  "30-seam": () => window.qa.room("seam-2", 430, 1330, "front", 50),
  "30b-seam-behind": () => window.qa.room("seam-1", 500, 1560, "back"),

  // With his mouth open at the end of it, and the whole floor going in.
  "31-punch": () => {
    let since = 0;
    window.qa.bout("punch", "cloth", [470, 760], (b) => b.red !== "none" && ++since > 34, { hurt: 1 });
  },
  // One down each wall, as tall as you can jump, and a gap left between them that is where you will want to be.
  "32-shears": () => window.qa.bout("shears", "close", [500, 852], (b) => b.omens[0]?.t > 0.9, { hurt: 1 }),
  // With the page between them: half of what they are about to cut is on your side of it, and half isn't.
  "32b-shears-behind": () => {
    window.qa.bout("shears", "bite", [540, 800], (b) => b.omens[0]?.t > 0.86, { hurt: 2, args: [0.8] });
    window.qa.behind();
  },
  "33-compass": () => window.qa.bout("compass", "whirl", [860, 700], (b) => b.pose.skirt >= 1 && b.x > 440 && b.x < 560),
  // Head down, and that is how much of the floor is his. Going up is the way out of it.
  "34-blot": () => window.qa.bout("blot", "stag", [600, 560], (b) => b.omens[0]?.t > 0.9),
  "34b-blot-running": () => window.qa.bout("blot", "stag", [700, 520], (b) => b.red === "charge" && (b.x < 500 ? b.x > 400 : b.x < 560)),
  "34c-blot-skull": () => window.qa.bout("blot", "skull", [500, 700], (b) => b.omens.length && b.omens[0].t > 0.8),
  "34d-blot-skull-behind": () => {
    window.qa.bout("blot", "skull", [500, 700], (b) => b.omens.length && b.omens[0].t > 0.8);
    window.qa.behind();
  },
  "36-hand": () => window.qa.bout("hand", "slap", [620, 850], (b) => b.omens[0]?.t > 0.75),
  // On the way in, all of each of them in the window, and one of them on your side.
  "36b-both-hands": () => window.qa.bout("hand", "clap", [500, 420], (b) => b.one.sharp && b.one.x > 150, { hurt: 2 }),

  "37-top-of-the-seam": () => {
    window.qa.room("seam-top", 480, 860, "front", 1);
    const { step, game: g } = window.__BOX__;
    for (let i = 0; i < 1200 && !g.speech.word?.text.startsWith("I came"); i++) step(1, [], false);
    step(30);
  },
  // Struck, and all of them in the air.
  "38-the-stack": () => {
    const { step, game: g } = window.__BOX__;
    window.qa.room("bottom", 500, 2850, "front", 30, [null, null]);
    step(2, ["right", "slash"]);
    for (let i = 0; i < 20 && !g.inside.stack.on; i++) step(1);
    // Any longer than this and the window has begun to shut.
    step(3);
  },
  // And what that is: the next of them is already bowing to you, and what the last of them broke is still broken.
  "38b-and-the-next": () => {
    const { step, game: g } = window.__BOX__;
    window.qa.room("bottom", 500, 2850, "front", 30, [null, null]);
    g.inside.stack.begin();
    step(120, [], false);
    [1, 2].forEach((i) => (g.player.edges[i] = false));
    g.inside.stack.next();
    for (let i = 0; i < 600 && !(g.inside.boss?.id === "shears" && Math.abs(g.inside.boss.pose.blades[0].tilt) > 0.5); i++)
      step(1, [], false);
    step(1);
  },
};

/** Things several of the scenes need. Runs in the page. */
const helpers = () => {
  const { step, game: g, ...box } = window.__BOX__;
  /** Everybody that there is, already beaten. */
  const FACES = box.faces.map((f) => f.id ?? f);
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
    /** In a room, here (or where you come in), on this side of the page, for `ticks`. `worn` is what is on you, in front and behind. */
    room(id, x = null, y = 0, side = "front", ticks = 30, worn = ["corrugate", "spill"]) {
      const { page } = g.inside;
      step(1, [], false);
      g.debugInside(id, FACES, worn);
      step(30, [], false);
      if (page.side !== side) page.show(side);
      for (let i = 0; i < ticks; i++) {
        if (x !== null) g.player.place(x, y);
        g.player.invuln = 1;
        if (!i) g.cam.jump();
        step(1, [], false);
      }
      g.player.invuln = 0;
      page.since = 99;
      g.redraw();
    },
    /** A dash through it, so many ticks ago. */
    through(way, ticks) {
      step(2, [way, "dash"]);
      step(ticks);
    },
    /**
     * Somebody doing one thing, by its name, until `when`. You are standing at (x, y). `hurt` is how many sections they have lost:
     * some of it they keep until then.
     */
    bout(id, does, [x, y], when, { hurt = 0, args = [] } = {}) {
      step(1, [], false);
      g.debugInside(id, FACES, ["corrugate", "spill"]);
      const stand = () => {
        g.player.place(x, y);
        g.player.invuln = 1;
        step(1, [], false);
      };
      for (let i = 0; i < 900 && g.scene !== "bout"; i++) stand();
      const { boss: b } = g.inside;
      b.hp = b.hpWas = (b.bars - hurt) * b.each;
      // Until it has got ready for that, if it has to; and then this, and nothing else.
      for (let i = 0; hurt && i < 700 && !(b.pair || b.two?.here); i++) stand();
      if (typeof b[does] !== "function") throw new Error(`${id} doesn't ${does} any more`);
      b.omens = [];
      b.doing = b[does](...args);
      g.speech.word = null;
      for (let i = 0; i < 900; i++) {
        stand();
        if (when(b)) break;
        if (i === 899) throw new Error(`${id} never got round to it`);
      }
      g.player.invuln = 0;
      g.redraw();
    },
    /** It is being turned over from where you are, and has been for so many seconds. */
    turning(s) {
      const { page } = g.inside;
      page.show(page.side === "back" ? "front" : "back");
      Object.assign(page, { since: s, x: g.player.x, y: g.player.y });
      g.redraw();
    },
    /** The same moment, from the other side of the page. */
    behind() {
      const { page } = g.inside;
      page.show(page.side === "back" ? "front" : "back");
      page.since = 99;
      g.redraw();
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
