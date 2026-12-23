/**
 * Somebody playing a fight. Runs in the page against `window.__BOX__` and returns, each tick, the buttons it
 * would hold. It goes round the bells to break the shield, goes for him when it is down, and dodges with
 * lapses.
 *
 * `skill` is about how often it notices, how quickly it swings, how well it aims, and how long ago everything
 * it can see really was: 0.12 has only just put a hand on the keys, 0.25 is somebody on their first evening with it, 0.5 has the hang of it, 1 is
 * comfortable, 2 is good. It is a model, not a person.
 */
window.makeBot = (skill = 1) => {
  const g = window.__BOX__.game;
  const LATE = { 0.12: 26, 0.25: 19, 0.5: 14, 1: 9, 2: 5 }[skill] ?? 9;
  const OFF = { 0.12: 36, 0.25: 26, 0.5: 18, 1: 11, 2: 6 }[skill] ?? 11;
  // Nobody dozes off, or gives up swinging, however new they are.
  skill = Math.max(skill, 0.2);
  let swing = 0;
  let jump = 0;
  let dash = 0;
  let aim = 0;
  let last = 0;
  let nap = 0;
  let missed = new Set();
  const seen = [];
  // How often they go for the top of a hat, or the wrong one of a tune, before it dawns on them.
  let slow = Math.round(Math.random() * ({ 0.2: 5, 0.25: 3, 0.5: 1.4 }[skill] ?? 0));
  const off = () => (Math.random() + Math.random() + Math.random() - 1.5) * OFF * 1.4;
  return () => {
    const { player: p, king: k, arena } = g;
    // Everybody else, as they were a moment ago.
    const folded = g.solids.all.filter((s) => ["resting", "telling", "moving"].includes(s.mode));
    seen.push({
      bells: new Map(arena.bells.map((b) => [b, b.x])),
      king: { x: k.x, y: k.y, vx: k.vx, r: k.r, live: k.live },
      hanging: g.shots
        .filter((s) => s.mode === "hang" && s.age > 0.2)
        .map((s) => ({
          pts: [
            [s.x, 40],
            [s.x, 900],
          ],
          w: 58,
        })),
      warning: k.warning && { ...k.warning },
      pipes: k.pipes.filter((q) => q.t < q.warn + q.fire).map((q) => q.lane),
      foes: [
        ...g.court.minions.filter((f) => f.age > 1).map((f) => ({ x: f.x, y: f.y, r: f.r, kind: f.kind })),
        ...folded.map((s) => ({ x: s.x, y: s.y - 32, r: 33, kind: s.kind })),
      ],
      // Where the things he folds are about to go; and round each of them, always.
      going: folded.filter((s) => s.tell > 0.25 || s.mode === "moving").map((s) => ({ pts: s.path.map(([x, y]) => [x, y - 32]), w: 74 })),
      shots: g.shots
        .filter((s) => s.mode !== "hang" && s.mode !== "stuck")
        .map((s) => ({ x: s.x + s.vx * LATE * 0.014, y: s.y + s.vy * LATE * 0.014, s })),
    });
    if (seen.length > LATE + 1) seen.shift();
    const now = seen[0];
    const held = [];
    let flee = 0;
    let hop = false;
    let dodge = false;
    if (nap > 0) nap--;
    else if (Math.random() < 0.004 / skill) nap = 12 / skill;

    // Pipes: step to the nearest lane that is not about to sound.
    const busy = new Set(now.pipes);
    for (const lane of busy) {
      const x = 40 + lane * 115;
      if (p.x < x - 14 || p.x > x + 129) continue;
      const free = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !busy.has(i)).map((i) => 97 + i * 115);
      flee = Math.sign(free.sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0] - p.x);
    }
    // Wherever he is about to go: off it, the shorter way.
    const ways = [...(now.warning?.t > 0.25 ? now.warning.ways : []), ...now.hanging, ...now.going];
    for (const { pts, w } of ways) {
      if (flee || hop) break;
      let [near, nx, ny, dirX] = [1e9, 0, 0, 0];
      for (let i = 1; i < pts.length; i++) {
        const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
        const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
        const u = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / l2));
        const d = Math.hypot(ax + (bx - ax) * u - p.x, ay + (by - ay) * u - p.y);
        if (d < near) [near, nx, ny, dirX] = [d, p.x - ax - (bx - ax) * u, p.y - ay - (by - ay) * u, Math.abs(bx - ax) / Math.sqrt(l2)];
      }
      if (near > w / 2 + 34) continue;
      if (dirX > 0.7) hop = true;
      else flee = p.x < 140 ? 1 : p.x > 860 ? -1 : Math.sign(nx) || 1;
      dodge = Math.random() < 0.05 * skill;
    }
    // And him, on his way: over the top.
    if (
      !flee &&
      now.king.live &&
      p.ground &&
      Math.abs(now.king.y - p.y) < 130 &&
      Math.abs(now.king.x - p.x) < 260 &&
      (now.king.x - p.x) * now.king.vx < -50
    )
      hop = true;
    // Something coming. They see each one, or they don't.
    for (const { x, y, s } of now.shots) {
      if (missed.has(s) || Math.hypot(x - p.x, y - p.y) > 120) continue;
      if (Math.random() < 0.02 / skill) missed.add(s);
      else if (!flee && !p.ground) flee = Math.sign(p.x - x - s.vx * 0.1) || 1;
      else if (p.ground && Math.random() < 0.12) hop = true;
      dodge ||= Math.random() < 0.05 * skill;
    }
    if (missed.size > 200) missed = new Set();

    // Where to go: him, when there is nothing round him; otherwise the nearest bell that has yet to be rung.
    const open = g.shield.open > 0;
    const hung = arena.bells.filter((b) => !b.letter && !b.going && b.born >= 1);
    const paired = hung.some((b) => b.marks);
    const left = paired ? hung.filter((b) => b.marks.some((i) => !g.melody.lit.includes(i))) : hung;
    // Of a tune, only the next: which they know because they were listening, or because it is waving at them.
    const next = left.filter((b) => b.nth).sort((a, b) => a.nth - b.nth)[0];
    const knows = !next || slow <= 0 || next.tag > 0.6;
    const due = left.filter((b) => !b.held && (!b.nth || b === next || !knows));
    let t = null;
    let best = Infinity;
    const consider = (c, d) => d < best && ([best, t] = [d, c]);
    if (now.king.live && (open || !paired)) consider(now.king, Math.hypot(now.king.x - p.x, now.king.y - p.y) - (open ? 420 : 90));
    if (!open || !now.king.live)
      for (const b of due)
        consider(
          { x: now.bells.get(b) ?? b.x, y: b.y, r: 22, bell: b },
          Math.hypot(b.x - p.x, b.y - p.y) + (paired ? 0 : 160) + (b.rest > 0 ? 90 : 0)
        );
    if (!open)
      for (const f of now.foes)
        consider(
          f,
          Math.hypot(f.x - p.x, f.y - p.y) +
            (paired ? 120 : 0) -
            (hung.some((b) => b.held && Math.hypot(b.x - f.x, b.y - f.y) < 90) ? 160 : 0)
        );

    const pit = arena.groundAt(p.x) === null;
    if (nap > 0) t = null;
    if (t) {
      const r = t.r || 22;
      const dx = t.x + aim - p.x;
      const dy = t.y - p.y;
      const above = p.y < t.y - r - 10;
      let want = above
        ? Math.abs(dx) > 12
          ? Math.sign(dx)
          : 0
        : Math.abs(dx) > r + 62
          ? Math.sign(dx)
          : Math.abs(dx) < r + 34 && !t.bell
            ? -Math.sign(dx || 1)
            : 0;
      // A hat comes off from the side: level with it, and a blade's length away.
      const hat = t.bell?.hat?.on && slow <= 0;
      if (hat) {
        const side = Math.sign(p.x - t.x) || 1;
        want = Math.abs(dx) < 58 ? side : Math.abs(dx) > 92 || p.face === side ? -side : 0;
      }
      // Him, in the way: round him, unless he is what they came for.
      const body = now.king;
      if (!open && body.live && Math.hypot(body.x - p.x, body.y - p.y) < body.r + 62 && t !== body) want = Math.sign(p.x - body.x) || 1;
      if (flee) want = flee;
      else if (pit && p.vy > 0 && p.y > 760) {
        const c = arena.slabs.filter((s) => s.y > p.y - 10).map((s) => Math.max(s.x + 20, Math.min(s.x + s.w - 20, p.x)));
        if (c.length) want = Math.sign(c.sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0] - p.x);
      }
      if (want > 0) held.push("right");
      if (want < 0) held.push("left");
      if (jump > 0) {
        if (jump > 6) held.push("jump");
      } else if (
        hop ||
        (p.ground ? p.y - t.y > 40 || pit : p.vy > 60 && (p.y - t.y > 70 || (pit && p.y > 780))) ||
        (p.onWall && p.vy > 0)
      ) {
        jump = 24;
        held.push("jump");
      }
      if (hat && swing <= 0 && Math.abs(dy) < 62 && Math.abs(dx) < 120 && p.face === Math.sign(dx)) {
        swing = Math.round(13 + (7 * Math.random()) / skill);
        held.push("slash");
      }
      // The blade goes to whatever is in reach; down if it is underneath.
      const near = [
        t,
        now.king.live ? now.king : null,
        ...now.foes,
        ...hung.filter((b) => b.rest <= 0.3 && !(hat && b === t.bell && p.y > b.y - 60)).map((b) => ({ x: b.x, y: b.y, r: 22, bell: b })),
      ].filter(Boolean);
      const hit = near.map((q) => ({ q, d: Math.hypot(q.x - p.x, q.y - p.y) - (q.r || 22) })).sort((a, b) => a.d - b.d)[0];
      const [hx, hy, hr] = [hit.q.x - p.x, hit.q.y - p.y, hit.q.r || 22];
      const below = hy > 10 && Math.abs(hx) < hr + 30;
      const save = pit && p.y > 880;
      if (swing <= 0 && ((hit.d < 84 && (!p.ground || open || hit.q.kind)) || (p.vy > 0 && below && hy < hr + 90) || save)) {
        swing = Math.round(13 + (7 * Math.random()) / skill);
        held.push("slash");
        const daft = below && hit.q.bell && (hit.q.bell.hat?.on || (hit.q.bell.nth && hit.q.bell !== next && left.includes(hit.q.bell)));
        if (daft) slow--;
        if (below || save) held.push("down");
        else if (hy < -hr) held.push("up");
      }
    }
    if (g.run.notes + g.melody.chain !== last) {
      last = g.run.notes + g.melody.chain;
      aim = off();
    }
    if (dodge && dash <= 0) {
      dash = 40;
      held.push("dash");
    }
    swing--;
    jump--;
    dash--;
    return held;
  };
};
