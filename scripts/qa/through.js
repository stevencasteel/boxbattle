/**
 * Finds a way through a room of the box, by looking: from where you are put back to, to the next such place that is nearer the
 * way out, and so on until it is out. As in solver.js, a beam of possible futures is stepped through the real game, and anything
 * that gets hurt is dropped. How far there is to go is measured along the way there, on both sides of the page, and not across.
 *
 * Runs in the page against `window.__BOX__`, in whatever room the player is.
 */
{
  const CELL = 40;
  const ACTIONS = ["left", "right", "up", "down", "jump", "slash", "dash"];

  /** Take down everything this is made of, a few deep, and hand back a way to put it all back where it was. */
  const PASS = new Set(["g", "plan", "room", "pose"]);
  const snap = (o, deep = 3) => {
    const list = Array.isArray(o) ? [...o] : null;
    const kept = [];
    const inner = [];
    for (const k of Object.keys(o)) {
      if (PASS.has(k)) continue;
      const v = o[k];
      if (typeof v === "function") continue;
      if (!list) kept.push([k, v]);
      if (v && typeof v === "object" && deep > 0) inner.push(snap(v, deep - 1));
    }
    return () => {
      if (list) o.splice(0, o.length, ...list);
      for (const [k, v] of kept) o[k] = v;
      for (const back of inner) back();
    };
  };

  /** Steps from everywhere to the way out, a cell at a time, on either side of the page. */
  const field = (g, to) => {
    const { room, page } = g.inside;
    const [W, H] = [room.wide / CELL, room.high / CELL];
    const shut = [0, 1].map(() => new Uint8Array(W * H));
    const own = new Set(page.things.flatMap((t) => t.leaves ?? []));
    for (const s of page.leaves) {
      if (!s.solid || own.has(s)) continue;
      for (const [k, side] of ["front", "back"].entries()) {
        if (s.side !== "both" && s.side !== side) continue;
        for (let j = Math.floor(s.y / CELL); j < (s.y + s.h) / CELL; j++)
          for (let i = Math.floor(s.x / CELL); i < (s.x + s.w) / CELL; i++) shut[k][j * W + i] = 1;
      }
    }
    const far = [0, 1].map(() => new Float32Array(W * H).fill(1e9));
    const exit = room.exits.find((e) => e.to === to);
    if (!exit) throw new Error(`No way out to ${to}.`);
    const queue = [];
    for (let j = exit.y0 / CELL; j < exit.y1 / CELL; j++)
      for (let i = exit.x0 / CELL; i < exit.x1 / CELL; i++)
        for (const k of [0, 1])
          if (!shut[k][j * W + i]) {
            far[k][j * W + i] = 0;
            queue.push([k, i, j]);
          }
    for (let n = 0; n < queue.length; n++) {
      const [k, i, j] = queue[n];
      const d = far[k][j * W + i];
      const see = (k2, i2, j2) => {
        if (i2 < 0 || j2 < 0 || i2 >= W || j2 >= H || shut[k2][j2 * W + i2] || far[k2][j2 * W + i2] < 1e9) return;
        far[k2][j2 * W + i2] = d + (k2 === k ? 1 : 0.5);
        queue.push([k2, i2, j2]);
      };
      see(1 - k, i, j);
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        see(k, i + a, j + b);
    }
    return (x, y, side) => {
      const k = side === "back" ? 1 : 0;
      const at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 1e9 : far[k][j * W + i]);
      // Between the middles of cells it is in between, or there would be nothing to be had from a small step.
      const [u, v] = [x / CELL - 0.5, y / CELL - 0.5];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      let [sum, all] = [0, 0];
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const d = at(i + a, j + b);
        if (d >= 1e9) continue;
        const w = (a ? u - i : 1 - (u - i)) * (b ? v - j : 1 - (v - j)) + 1e-6;
        sum += d * w;
        all += w;
      }
      return all ? sum / all : 1e9;
    };
  };

  const press = (g, move, n, hold, stop) => {
    for (let i = 0; i < n && !stop(); i++) {
      for (const a of ACTIONS) g.input.script(a, move.includes(a) && (i < hold - 1 || a === "left" || a === "right"));
      g.input.poll();
      g.tick();
      g.clock.hold = 0;
    }
  };

  /** From here to the next place to be put back to, or out. */
  const leg = (to, { beam, hold, limit, wary }) => {
    const { game: g } = window.__BOX__;
    const { player: p, input, inside, cam, melody, arena } = g;
    const { page, room } = inside;
    const dist = field(g, to);
    const MOVES = [];
    for (const x of [[], ["left"], ["right"]])
      for (const y of [[], ["jump"], ["down", "slash"], ["slash"], ["up", "slash"], ["dash"], ["up", "dash"], ["down", "dash"]])
        MOVES.push([...x, ...y]);
    // Whatever carries you about by itself.
    const rides = new Set(page.things.flatMap((t) => t.leaves ?? []));
    const PARTS = ["blade", "dash", "pose"];
    const save = () => {
      const all = [
        snap(p, 0),
        snap(p.edges, 0),
        ...PARTS.map((k) => snap(p[k], 1)),
        ...["buffer", "held", "latched", "scripted"].map((k) => snap(input[k], 0)),
        ...["leaves", "spines", "brads"].map((k) => snap(page[k], 0)),
        ...page.brads.map((b) => snap(b, 0)),
        ...page.things.map((t) => snap(t, 4)),
      ];
      const { side, t, since, x, y, leaves, spines, brads, things } = page;
      const [slabs, thorns] = [[...arena.slabs], [...arena.thorns]];
      const [foot, cx, cy, time, chain, sung, home] = [cam.foot, cam.x, cam.y, g.time, melody.chain, inside.sung, inside.home];
      const swing = p.blade.swing && { ...p.blade.swing };
      return () => {
        Object.assign(page, { side, t, since, x, y, leaves, spines, brads, things });
        for (const f of all) f();
        p.blade.swing = swing && { ...swing };
        arena.slabs = [...slabs];
        arena.thorns = [...thorns];
        Object.assign(cam, { foot, x: cx, y: cy, px: cx, py: cy });
        g.time = time;
        melody.chain = chain;
        inside.sung = sung;
        inside.home = home;
        g.clock.hold = 0;
        g.fx.clear();
      };
    };
    let hurt = false;
    let out = false;
    const safe = wary ?? 0;
    // Something that takes you there has to be waited for, and waiting for it is getting nearer.
    const left = () => page.things.reduce((n, t) => n + (t.left ?? 0), 0);
    p.hurt = function () {
      if (this.invuln > 0 || this.dashing) return false;
      return (hurt = true);
    };
    inside.leave = (id) => (out ||= id === to);
    const from = { ...inside.home };
    const began = dist(p.x, p.y, page.side);
    const start = save();
    let states = [{ back: start, keys: [], score: 0 }];
    let answer = null;
    let farthest = began;
    let at = [Math.round(p.x), Math.round(p.y), page.side];
    try {
      for (let depth = 0; depth < limit && !answer && states.length; depth++) {
        const next = new Map();
        for (const s of states) {
          for (const move of MOVES) {
            s.back();
            hurt = out = false;
            press(g, move, hold, hold, () => hurt || out);
            if (hurt) continue;
            const keys = [...s.keys, move];
            const d = dist(p.x, p.y, page.side);
            const { home } = inside;
            const rested = (home.x !== from.x || home.y !== from.y) && d < began - 2;
            if (out || rested) {
              answer = keys;
              break;
            }
            if (d < farthest) [farthest, at] = [d, [Math.round(p.x), Math.round(p.y), page.side]];
            if (d >= 1e8) continue;
            const score =
              -d * CELL +
              (p.hasDouble ? 40 : 0) +
              (p.dash.ready ? 34 : 0) -
              (p.ground ? 0 : Math.max(0, p.vy) * 0.05) -
              safe -
              0.7 * left();
            const key = [
              Math.round(p.x / 30),
              Math.round(p.y / 30),
              Math.round(p.vy / 240),
              page.side,
              p.hasDouble,
              p.dash.ready,
              p.blade.cooldown > 0.05,
              page.things.map((t) => t.stage ?? "").join(""),
            ].join();
            const seen = next.get(key);
            if (!seen || seen.score < score) next.set(key, { back: save(), keys, score, side: page.side, rides: rides.has(p.ground) });
          }
          if (answer) break;
        }
        // Some of the nearest, and some of everywhere else, or the only way on being back a bit would never be found.
        // And of the nearest, some on the other side of the page from most of them: going through is a step to one side.
        const all = [...next.values()].sort((a, b) => b.score - a.score);
        const top = all.slice(0, Math.round(beam * 0.5));
        const most = top.filter((s) => s.side === "front").length * 2 > top.length ? "front" : "back";
        const rare = all.slice(top.length).filter((s) => s.side !== most);
        const head = [...top, ...rare.slice(0, Math.round(beam * 0.25))];
        const kept = new Set(head);
        const rest = all.filter((s) => !kept.has(s));
        const every = Math.max(1, Math.floor(rest.length / (beam - head.length + 1)));
        // And whoever is standing on something that is on its way somewhere, or nobody would ever wait to be taken the long way round.
        const riding = rest.filter((s) => s.rides).slice(0, Math.round(beam * 0.15));
        states = [...new Set([...head, ...riding, ...rest.filter((_, i) => i % every === 0)])].slice(0, beam + riding.length);
      }
    } finally {
      delete p.hurt;
      delete inside.leave;
      start();
    }
    return { answer, hold, farthest: +farthest.toFixed(1), at, room: room.plan.id };
  };

  /** All the way through, from where the player is, to `to`. A list of legs, with the buttons for each. */
  window.through = (to, { beam = 90, hold = 7, limit = 200, replay = true, most = 40 } = {}) => {
    const { game: g } = window.__BOX__;
    g.manual = true;
    const legs = [];
    for (let i = 0; i < most; i++) {
      const r = leg(to, { beam, hold, limit });
      if (!r.answer) {
        legs.push({ ok: false, farthest: r.farthest, at: r.at.join(" ") });
        return { ok: false, legs };
      }
      legs.push({
        ok: true,
        seconds: +((r.answer.length * hold) / 60).toFixed(1),
        dashes: r.answer.filter((m) => m.includes("dash")).length,
        strikes: r.answer.filter((m) => m.includes("slash")).length,
        keys: r.answer,
      });
      if (!replay) break;
      const { room } = g.inside;
      const { leave } = g.inside;
      let gone = false;
      g.inside.leave = () => (gone = true);
      for (const m of r.answer) press(g, m, hold, hold, () => gone);
      delete g.inside.leave;
      void leave;
      if (gone || g.inside.room !== room) return { ok: true, legs };
    }
    return { ok: false, legs };
  };
}
