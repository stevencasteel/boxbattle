/**
 * Finds a way along each stretch of each road, by looking. A beam of possible futures is stepped through
 * the real game; anything that gets hurt is dropped, and what gets farthest is kept. If this finds a
 * route the stretch can be finished; the route is then a list of buttons that will do it.
 *
 * With `hold` long and `dash` off it plays like somebody unhurried: five decisions a second, and none of
 * the clever moves. A stretch that can be done that way is fair.
 *
 * Runs in the page against `window.__BOX__`, from wherever the player is standing.
 */
window.solve = ({ beam = 70, hold = 7, limit = 260, dash = true } = {}) => {
  const { game: g } = window.__BOX__;
  const { player: p, input } = g;
  const ACTIONS = ["left", "right", "up", "down", "jump", "slash", "dash"];
  /** What the player is made of, each with a state of its own. */
  const PARTS = ["blade", "dash", "pose"];

  // Everything a tick can change, copied by hand.
  const copy = (o) => Object.assign(Object.create(Object.getPrototypeOf(o)), o);
  const save = () => {
    const q = {};
    for (const k of Object.keys(p)) if (k !== "g" && typeof p[k] !== "function") q[k] = p[k];
    q.edges = [...p.edges];
    q.mend = [...p.mend];
    q.ground = p.ground;
    return {
      q,
      parts: PARTS.map((k) => copy(p[k])),
      swing: p.blade.swing && copy(p.blade.swing),
      t: g.arena.t,
      saws: g.arena.saws.map((w) => [w, copy(w)]),
      bells: g.arena.bells.map((b) => [b, copy(b)]),
      slabs: g.arena.slabs.map((b) => [b, copy(b)]),
      opened: [...g.arena.opened],
      shots: g.shots.map(copy),
      cam: [g.cam.x, g.cam.y, g.cam.px, g.cam.py, g.cam.foot],
      bed: g.bounds.bed,
      leg: g.road.leg,
      shed: g.road.shed,
      hazards: g.hazards.snapshot(),
      gone: copy(g.cam.gone),
      king: [g.king.x, g.king.y, g.king.vx, g.king.vy],
      here: g.king.here,
      act: g.king.fight,
      form: [g.king.body.form, g.king.body.formerly],
      limbs: g.king.body.limbs.map(copy),
      peels: g.transformation.peels.map(copy),
      core: g.core && copy(g.core),
      chain: g.melody.chain,
      rung: [...g.melody.lit],
      instrument: g.instruments.now,
      time: g.time,
      run: copy(g.run),
      sparks: g.backdrop.sparks,
      buffer: copy(input.buffer),
      held: copy(input.held),
      latched: copy(input.latched),
      scripted: copy(input.scripted),
    };
  };
  const load = (s) => {
    for (const k of Object.keys(s.q)) p[k] = s.q[k];
    p.edges = [...s.q.edges];
    p.mend = [...s.q.mend];
    PARTS.forEach((k, i) => Object.assign(p[k], s.parts[i]));
    p.blade.swing = s.swing && copy(s.swing);
    g.arena.t = s.t;
    // Floors break and saws go with them, so it is the lists that are put back, and then what is in them.
    for (const k of ["saws", "bells", "slabs"]) g.arena[k] = s[k].map(([it, was]) => Object.assign(it, was));
    g.arena.opened.clear();
    for (const id of s.opened) g.arena.opened.add(id);
    g.shots = s.shots.map(copy);
    [g.cam.x, g.cam.y, g.cam.px, g.cam.py, g.cam.foot] = s.cam;
    g.bounds.bed = s.bed;
    g.road.leg = s.leg;
    g.road.shed = s.shed;
    g.hazards.restore(s.hazards);
    Object.assign(g.cam.gone, s.gone);
    [g.king.x, g.king.y, g.king.vx, g.king.vy] = s.king;
    g.king.here = s.here;
    g.king.fight = s.act;
    [g.king.body.form, g.king.body.formerly] = s.form;
    g.king.body.limbs = s.limbs.map(copy);
    g.transformation.peels = s.peels.map(copy);
    g.core = s.core && copy(s.core);
    g.melody.chain = s.chain;
    g.melody.lit = [...s.rung];
    g.instruments.now = s.instrument;
    g.time = s.time;
    Object.assign(g.run, s.run);
    g.backdrop.sparks = s.sparks;
    for (const k of ["buffer", "held", "latched", "scripted"]) Object.assign(input[k], s[k]);
    g.clock.hold = 0;
    g.fx.clear();
    g.lights.clear();
    g.speech.word = g.backdrop.wipe = null;
  };

  const { plan: path } = g.road;
  const along = () => p.x * path.dx + p.y * path.dy;
  // There is nothing to be had from standing at a shut door: what counts is being where the notes are.
  // Nor from being a long way past one that hasn't been rung, or hanging about over it: come down as far as you would strike it from.
  const ABOVE = path.dy < 0 ? 75 : 130;
  const near = () => {
    const { lock } = g.road;
    if (!lock?.at || g.road.unlocked) return along();
    const shut = lock.at.x * path.dx + lock.at.y * path.dy - 260;
    let far = path.dy < 0 ? Infinity : shut;
    let next = null;
    for (const b of g.arena.bells) {
      if (b.of !== "road" || !b.marks.some((i) => !g.melody.lit.includes(i)) || (b.needs && !g.arena.opened.has(b.needs))) continue;
      const to = b.x * path.dx + b.y * path.dy + ABOVE;
      if (to < far) [far, next] = [to, b];
    }
    if (!next) far = shut;
    // Once it is level with the next one, being in line with it counts as well.
    const off = next && along() > far - ABOVE ? Math.abs((next.x - p.x) * path.dy) + Math.abs((next.y - p.y) * path.dx) : 0;
    return Math.min(along(), far) - off * 0.35 - (path.dy < 0 && next ? Math.max(0, along() - far) * 0.35 : 0);
  };
  const MOVES = [];
  for (const x of [[], ["left"], ["right"]])
    for (const y of [
      [],
      ["jump"],
      ["down", "slash"],
      ["slash"],
      ["up", "slash"],
      ...(dash ? [["dash"]] : []),
      ...(dash && path.dy ? [[path.dy < 0 ? "up" : "down", "dash"]] : []),
    ])
      MOVES.push([...x, ...y]);

  let hurt = false;
  let done = false;
  p.hurt = function (...a) {
    if (this.invuln > 0 || this.dashT > 0) return false;
    hurt = true;
    return !!a;
  };
  const { road } = g;
  road.arrive = road.reach = () => (done = true);
  const start = save();
  let states = [{ s: start, keys: [], score: along() }];
  let answer = null;
  let farthest = -Infinity;
  try {
    for (let depth = 0; depth < limit && !answer && states.length; depth++) {
      const next = new Map();
      for (const from of states) {
        for (const move of MOVES) {
          load(from.s);
          hurt = done = false;
          let n = 0;
          for (; n < hold && !hurt && !done; n++) {
            // Buttons are pressed on the first tick and let go of at the end, except for jump and direction.
            for (const a of ACTIONS) input.script(a, move.includes(a) && (n < hold - 1 || a === "left" || a === "right"));
            g.input.poll();
            g.tick();
            g.clock.hold = 0;
          }
          if (hurt) continue;
          const keys = [...from.keys, [move, n, hold]];
          if (done) {
            answer = keys;
            break;
          }
          const best = along();
          farthest = Math.max(farthest, best);
          // A little credit for height and for having a jump in hand, and more for a bell than for getting past it;
          // otherwise simply how far.
          const score =
            near() +
            g.melody.lit.length * 140 +
            (path.dx ? -Math.max(0, p.y - 640) * 0.5 : 0) +
            (p.hasDouble ? 60 : 0) +
            (p.dash.ready ? 30 : 0) -
            (p.ground ? 0 : p.vy * 0.06 * (path.dy > 0 ? 0 : 1));
          const key = [
            Math.round(p.x / 34),
            Math.round(p.y / 34),
            Math.round(p.vy / 260),
            p.hasDouble,
            p.dash.ready,
            p.blade.cooldown > 0.05,
            [...g.melody.lit].sort(),
          ].join();
          const seen = next.get(key);
          if (!seen || seen.score < score) next.set(key, { s: save(), keys, score });
        }
        if (answer) break;
      }
      states = [...next.values()].sort((a, b) => b.score - a.score).slice(0, beam);
    }
  } finally {
    delete p.hurt;
    delete road.arrive;
    delete road.reach;
    load(start);
  }
  return {
    ok: !!answer,
    farthest: Math.round(farthest),
    seconds: answer ? +(answer.reduce((a, [, n]) => a + n, 0) / 60).toFixed(1) : null,
    pogos: answer ? answer.filter(([m]) => m.includes("slash")).length : null,
    keys: answer,
  };
};

/** Press the buttons the solver found. */
window.replay = (keys) => {
  const { game: g } = window.__BOX__;
  g.manual = true;
  for (const [move, n, hold] of keys) {
    for (let i = 0; i < n; i++) {
      for (const a of ["left", "right", "up", "down", "jump", "slash", "dash"])
        g.input.script(a, move.includes(a) && (i < hold - 1 || a === "left" || a === "right"));
      g.input.poll();
      g.tick();
      g.clock.hold = 0;
    }
  }
};
