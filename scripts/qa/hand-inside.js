/**
 * Somebody fighting in the box. Runs in the page against `window.__BOX__` and returns, each tick, the buttons it would hold.
 * It keeps out from under anything amber on its side of the page, going through if that is nearer, and goes for them when it can.
 *
 * `skill` is how long ago everything it can see really was, and how well it aims: 0.5 has the hang of it, 1 is comfortable, 2 is good.
 */
window.makeHand = (skill = 1) => {
  const { game: g } = window.__BOX__;
  const LATE = { 0.25: 22, 0.5: 16, 1: 11, 2: 6 }[skill] ?? 11;
  const OFF = { 0.25: 44, 0.5: 30, 1: 18, 2: 8 }[skill] ?? 18;
  const seen = [];
  let [swing, jump, dash, aim, seat] = [0, 0, 0, 0, 0];

  /** How far inside one of these somebody here would be; less than nothing is that far outside. */
  const into = (s, x, y) => {
    const pad = 24;
    if (s.kind === "disc") return s.r + pad - Math.hypot(x - s.x, y - s.y);
    if (s.kind === "box") return Math.min(x - s.x + pad, s.x + s.w + pad - x, y - s.y + pad, s.y + s.h + pad - y);
    if (s.kind === "arc") {
      const d = Math.hypot(x - s.x, y - s.y);
      const deep = Math.min(d - s.r0 + pad, s.r1 + pad - d);
      const mid = (s.a0 + s.a1) / 2;
      const off = Math.abs(((Math.atan2(y - s.y, x - s.x) - mid + Math.PI * 9) % (Math.PI * 2)) - Math.PI);
      return Math.min(deep, (Math.abs(s.a1 - s.a0) / 2 - off) * d + pad);
    }
    if (s.kind === "cut") {
      const inside = s.pts.reduce((odd, [ax, ay], i) => {
        const [bx, by] = s.pts[(i + 1) % s.pts.length];
        return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
      }, false);
      const d = Math.min(...s.pts.map((q, i) => from(q, s.pts[(i + 1) % s.pts.length], x, y)));
      return inside ? pad + d : pad - d;
    }
    let best = -1e9;
    for (let i = 1; i < s.pts.length; i++) best = Math.max(best, s.w / 2 + pad - from(s.pts[i - 1], s.pts[i], x, y));
    return best;
  };
  const from = ([ax, ay], [bx, by], x, y) => {
    const long = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long));
    return Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u);
  };
  const on = (w, s) => w === "both" || w === s;

  return () => {
    const { player: p, inside } = g;
    const b = inside.boss;
    const { page } = inside;
    if (!b) return [];
    seen.push({
      omens: b.omens.map((o) => ({ ...o })),
      x: b.x,
      y: b.y,
      side: b.pose.side,
      body: ["front", "back"].map((s) => b.body(s).map((q) => ({ ...q }))),
      edges: ["front", "back"].map((s) => (b.reeling ? [] : b.edges(s).map((q) => ({ ...q })))),
      reeling: b.reeling,
      steel: b.steel ?? 0,
      things: page.things.filter((t) => t.touch).map((t) => ({ t, x: t.x, y: t.y, r: t.r ?? 30, side: t.side })),
    });
    if (seen.length > LATE + 1) seen.shift();
    const now = seen[0];
    const held = [];
    const mine = page.side === "back" ? 1 : 0;
    const danger = (x, y, side) => {
      let worst = 0;
      for (const o of now.omens) if (on(o.side, side)) worst = Math.max(worst, into(o.shape, x, y) * (0.5 + o.t));
      for (const q of now.edges[side === "back" ? 1 : 0]) {
        const d = from([q.x, q.y], [q.x2 ?? q.x, q.y2 ?? q.y], x, y);
        worst = Math.max(worst, (q.r + 60 - d) * 2);
      }
      for (const t of now.things)
        if (on(t.side, side) && t.x !== undefined) worst = Math.max(worst, t.r + 44 - Math.hypot(t.x - x, t.y - y));
      // Nothing to stand on is as bad as anything.
      const slabs = page.leaves.filter((s) => on(s.side, side));
      if (!slabs.some((s) => x > s.x - 14 && x < s.x + s.w + 14 && s.y > y - 10)) worst = Math.max(worst, 40);
      return worst;
    };
    if (p.ground) seat = 0;
    swing--;
    jump--;
    dash--;
    const here = danger(p.x + p.vx * 0.08, p.y, page.side);
    const there = danger(p.x, p.y, mine ? "front" : "back");
    const [body] = now.body[mine];
    const reach = on(now.side, page.side) && body;
    if (here > 0) {
      const left = danger(p.x - 150, p.y, page.side);
      const right = danger(p.x + 150, p.y, page.side);
      if (p.dash.ready && dash <= 0 && there < here * 0.4 && here > 30) {
        held.push("dash");
        dash = 20;
      }
      held.push(left < right || (left === right && p.x > 500) ? "left" : "right");
      if (left > 0 && right > 0 && jump <= 0) jump = 16;
    } else if (reach) {
      if (swing === -1 || Math.random() < 0.02) aim = (Math.random() + Math.random() - 1) * OFF;
      // Somebody who is steel in front has to be got round behind, and then it is the near end of the soft of them that is wanted.
      const { steel } = now;
      const behind = !steel || (p.x - body.x) * steel < 0;
      const dx = (steel && !behind ? body.x - steel * 90 : body.x) + aim - p.x;
      const gap = steel && !behind ? 10 : body.r + 26;
      const way = Math.sign(dx);
      if (Math.abs(dx) > gap) {
        if (danger(p.x + way * 90, p.y, page.side) <= 0) held.push(way > 0 ? "right" : "left");
        // No floor that way. There may be some on the other side.
        else if (p.dash.ready && dash <= 0 && [60, 168].every((d) => danger(p.x + way * d, p.y, mine ? "front" : "back") <= 0)) {
          held.push(way > 0 ? "right" : "left", "dash");
          dash = 24;
        }
      }
      if (body.y < p.y - 120 && Math.abs(dx) < 220 && jump <= 0) jump = 18;
      // And nobody likes to be bounced on, over and over.
      const above = body.y > p.y + 60;
      if (steel && above && seat >= 2) held.push(p.x < 500 ? "right" : "left");
      else if (swing <= 0 && (behind || above) && Math.hypot(body.x - p.x, body.y - p.y) < body.r + 92) {
        if (body.y < p.y - 70) held.push("up");
        else if (above) {
          held.push("down");
          seat++;
        } else if (Math.abs(dx) > 8 && !held.includes("left") && !held.includes("right")) held.push(dx > 0 ? "right" : "left");
        held.push("slash");
        swing = Math.round(16 + 10 / skill);
      }
    } else if (
      now.side !== page.side &&
      now.side !== "both" &&
      p.dash.ready &&
      dash <= 0 &&
      there <= 0 &&
      Math.random() < 0.04 * Math.sqrt(skill)
    ) {
      const lands = (d) => danger(p.x + d * 168, p.y, mine ? "front" : "back") <= 0;
      const way = p.x < 500 ? 1 : -1;
      const to = [way, -way].find(lands);
      if (to) {
        held.push(to > 0 ? "right" : "left", "dash");
        dash = 30;
      }
    } else if (now.side !== page.side && body === undefined) {
      // They are on the other side, with their back to somewhere, and there is all of this side to get there by.
      const [it] = now.body[1 - mine];
      const dx = it ? it.x - (now.steel ?? 0) * 200 - p.x : 0;
      if (Math.abs(dx) > 40 && danger(p.x + Math.sign(dx) * 90, p.y, page.side) <= 0) held.push(dx > 0 ? "right" : "left");
    }
    if (p.y > 850 && !p.ground && jump <= 0) jump = 14;
    if (jump > 0) held.push("jump");
    return held;
  };
};

/** And somebody who has put the thing down on the button: stands there, and swings. Nobody should be beaten by that. */
window.makeIdler = (x) => {
  const { game: g } = window.__BOX__;
  let n = 0;
  return () => {
    n++;
    const off = x - g.player.x;
    // Only as far as that place, once.
    if (n < 90 && Math.abs(off) > 14) return [off > 0 ? "right" : "left"];
    return n % 16 < 3 ? ["slash"] : [];
  };
};

/** And three who would sooner not come down: one who bounces on their heads, one who kicks up the wall, and one who sits on a brad. */
window.makePercher = (how) => {
  const { game: g } = window.__BOX__;
  let n = 0;
  return () => {
    n++;
    const { player: p, inside } = g;
    const { boss: b, page } = inside;
    if (!b) return [];
    const held = [];
    if (how === "wall") return n % 24 < 12 ? ["left", "jump"] : ["left"];
    const brad = page.brads.find((q) => q.x < 500);
    const x = how === "head" ? b.x : (brad?.x ?? 220);
    const y = how === "head" ? b.y - 60 : (brad?.y ?? 500);
    if (Math.abs(x - p.x) > 12) held.push(x > p.x ? "right" : "left");
    if (p.y < y - 20) {
      held.push("down");
      if (p.vy > 0 && y - p.y < 130 && n % 3 === 0) held.push("slash");
    } else if (n % 26 < 13) held.push("jump");
    if (how === "head" && b.pose.side !== "both" && b.pose.side !== page.side && n % 40 === 0) held.push("dash");
    return held;
  };
};

/** And one who plays as well as anybody, and has never found out what a dash does in here. */
window.makeStayer = (skill) => {
  const hand = window.makeHand(skill);
  return () => hand().filter((k) => k !== "dash");
};
