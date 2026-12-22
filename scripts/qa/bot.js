/**
 * A middling player. Runs in the page against `window.__BOX__` and returns, each tick, the buttons it
 * would hold. It bounces to break the shield, goes for him when it is down, and dodges with lapses; `skill` (about 0.5 to 2)
 * sets how often it reacts and how quickly it swings.
 */
window.makeBot = (skill = 1) => {
  const g = window.__BOX__.game;
  let swing = 0;
  let jump = 0;
  let dash = 0;
  return () => {
    const { player: p, king: k, arena } = g;
    const held = [];
    let flee = 0;
    let hop = false;
    let dodge = false;

    // Pipes: step to the nearest lane that is not about to sound.
    const busy = new Set(k.pipes.filter((q) => q.t < q.warn + q.fire).map((q) => q.lane));
    for (const lane of busy) {
      const x = 40 + lane * 115;
      if (p.x < x - 14 || p.x > x + 129) continue;
      const free = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !busy.has(i)).map((i) => 97 + i * 115);
      flee = Math.sign(free.sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0] - p.x);
    }
    const w = k.warning;
    if (!flee && w?.kind === "drop" && Math.abs(w.x - p.x) < w.w / 2 + 40) flee = p.x < 140 ? 1 : p.x > 860 ? -1 : p.x > w.x ? 1 : -1;
    if (!flee && w?.kind === "aim" && w.locked) {
      const nx = -Math.sin(w.a);
      const ny = Math.cos(w.a);
      const off = (p.x - k.x) * nx + (p.y - k.y) * ny;
      if (Math.abs(off) < k.r + 34) {
        if (Math.abs(ny) > 0.6) hop = true;
        else flee = Math.sign(off * nx) || 1;
        dodge = Math.random() < 0.05 * skill;
      }
    }
    if (g.shots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 110)) dodge ||= Math.random() < 0.1 * skill;

    // Whatever is nearest to strike.
    let t = k.live ? k : null;
    // With his shield down, nobody else will do. With it up, anything to stay in the air.
    const now = g.open > 0;
    let best = t ? Math.hypot(k.x - p.x, k.y - p.y) - (now ? 420 : 90) : Infinity;
    for (const c of [...g.foes.filter((f) => f.age > 1), ...arena.bells.filter((b) => !b.letter && b.rest <= 0 && b.born >= 1)]) {
      const d = Math.hypot(c.x - p.x, c.y - p.y) + ("kind" in c ? 0 : 160);
      if (d < best) [best, t] = [d, c];
    }
    const pit = arena.groundAt(p.x) === null;
    if (t) {
      const r = t.r || 22;
      const dx = t.x - p.x;
      const dy = t.y - p.y;
      let want = p.y < t.y - r - 10 ? (Math.abs(dx) > 12 ? Math.sign(dx) : 0) : Math.abs(dx) > r + 62 ? Math.sign(dx) : Math.abs(dx) < r + 34 ? -Math.sign(dx || 1) : 0;
      if (flee) want = flee;
      else if (pit && p.vy > 0 && p.y > 760) {
        const c = arena.slabs.filter((s) => s.y > p.y - 10).map((s) => Math.max(s.x + 20, Math.min(s.x + s.w - 20, p.x)));
        if (c.length) want = Math.sign(c.sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0] - p.x);
      }
      if (want > 0) held.push("right");
      if (want < 0) held.push("left");
      if (jump > 0) {
        if (jump > 6) held.push("jump");
      } else if (hop || (p.ground ? p.y - t.y > 40 || pit : p.vy > 60 && (p.y - t.y > 70 || (pit && p.y > 780))) || (p.onWall && p.vy > 0)) {
        jump = 24;
        held.push("jump");
      }
      const below = dy > 10 && Math.abs(dx) < r + 30;
      const save = pit && p.y > 880;
      if (swing <= 0 && ((Math.hypot(dx, dy) < r + 98 && (!p.ground || t !== k || now)) || (p.vy > 0 && below && dy < r + 90) || save)) {
        swing = Math.round(13 + (7 * Math.random()) / skill);
        held.push("slash");
        if (below || save) held.push("down");
        else if (dy < -r) held.push("up");
      }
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
