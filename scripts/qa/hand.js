/**
 * A pair of hands. Unlike the solver, which proves a stretch can be done, this asks how often somebody
 * would do it: it sees late, aims off, presses early or late, and knows nothing it couldn't see.
 *
 * It is a model, not a person. It is only worth anything next to what people actually do.
 *
 * Runs in the page against `window.__BOX__`.
 */
window.HANDS = {
  // Seconds of reaction, spread of a press in seconds, spread of aim in world units.
  first: { delay: 0.24, press: 0.065, aim: 30 },
  warm: { delay: 0.18, press: 0.042, aim: 20 },
  good: { delay: 0.13, press: 0.024, aim: 11 },
};

/**
 * `route` is what a person would mean to do: bells and saws to bounce on, points to go round, orbs to pick
 * from, floors to break, a ledge to finish on. Anything with `needs` is shut to begin with, so they stay on
 * whatever they are on until it isn't, and the same with `go`, which says whether now is a good moment for
 * something that moves. A string is somewhere to land and wait. Returns how many of `tries` got there, and where the rest came to grief.
 */
window.hand = ({ side, leg, route, tries = 60, skill = "first", seed = 1, limit = 40 }) => {
  const { game: g } = window.__BOX__;
  const H = window.HANDS[skill];
  let s = seed * 7919 + leg * 101 + side * 13;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
  const bell = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const ACTIONS = ["left", "right", "up", "down", "jump", "slash", "dash"];
  const floorAt = (q) => g.arena.slabs.find((b) => b.hits > 0 && Math.abs(b.y - q.y) < 30);
  const bellAt = (q) => g.arena.bells.find((b) => Math.hypot(b.x - q.x, b.y - q.y) < 40);
  const lost = {};
  let won = 0;
  let ticks = 0;
  let bounces = 0;

  for (let n = 0; n < tries; n++) {
    g.debugRoad(side, leg);
    g.manual = true;
    const p = g.player;
    const { plan: path } = g.road;
    // Nobody arrives at the same moment of a saw's swing twice.
    for (let i = Math.floor(rnd() * 150); i > 0; i--) tick([]);
    const seen = [];
    let at = 0;
    let aim = 0;
    let slip = 0;
    let press = null;
    let jumpFor = 0;
    let downFor = 0;
    let waited = 0;
    let doubled = false;
    let idle = 10 + rnd() * 20;
    let orb = null;
    const next = () => {
      aim = bell() * H.aim;
      slip = bell() * H.press;
      waited = 0;
    };
    next();
    const edges = p.edges.filter(Boolean).length;
    let done = false;
    let t = 0;
    for (; t < limit * 60 && !done; t++) {
      if (g.scene !== "road" || p.edges.filter(Boolean).length < edges || p.dead) break;
      if (g.road.leg !== leg) {
        done = true;
        break;
      }
      const goal = route[Math.min(at, route.length - 1)];
      if (goal.orbs && (path.dy ? (goal.until - p.y) * path.dy <= 0 : (goal.until - p.x) * path.dx <= 0)) {
        at++;
        next();
        continue;
      }
      if (p.string) {
        // It does the rest by itself. They only have to know where they are going next.
        if (goal.string) at++;
        next();
        press = null;
        jumpFor = downFor = 0;
        doubled = false;
        tick([]);
        continue;
      }
      if (goal.lands && p.ground && Math.abs(p.y + 20 - goal.y) < 20 && Math.abs(p.x - goal.x) < goal.lands) {
        at++;
        next();
        idle = 6 + rnd() * 14;
        continue;
      }
      if (goal.lure !== undefined) {
        // Stand there until it has made up its mind, get out from under it, and then it is a way down.
        const it = g.hazards.ofKind("punch")[goal.lure];
        if (p.y > goal.y + 30) {
          at++;
          next();
          continue;
        }
        seen.push([p.x, p.vx, it.mode, it.x]);
        const [x, vx, mode, px] = seen[Math.max(0, seen.length - 1 - Math.round(H.delay * 60))];
        const hole =
          !g.arena.slabs.some((b) => b.id === "sheet" && Math.abs(b.y - goal.y) < 5 && b.x < px && b.x + b.w > px) && it.mode !== "down";
        const side = x < 240 ? 1 : x > goal.x + 150 ? -1 : x + vx * 0.1 < px ? -1 : 1;
        const to = (hole ? px : mode === "warn" || mode === "down" ? px + side * 140 : goal.x) + aim * 0.5;
        const off = to - x - vx * H.delay;
        // Far enough is far enough.
        const clear = !hole && (mode === "warn" || mode === "down") && Math.abs(x - px) > 95;
        tick(p.ground && !clear && Math.abs(off) > (hole ? 12 : 40) ? [off > 0 ? "right" : "left"] : []);
        continue;
      }
      let spot = goal.wheel !== undefined ? g.arena.saws[goal.wheel] : goal;
      if (goal.back !== undefined) {
        // Wherever the upper of the two blades is now.
        const it = g.hazards.ofKind("shears")[goal.back];
        const tips = [it.tip(-1), it.tip(1)].map(([x, y]) => it.at.y + ((y - it.at.y) * (goal.x - it.at.x)) / (x - it.at.x));
        spot = { x: goal.x, y: Math.min(...tips) };
      }
      if (goal.orbs) {
        // Pick one that will be a bit further on by the time they come down, and stay with it.
        if (!orb?.alive || (orb.x - p.x) * path.dx < -90) {
          const land = p.ground ? 0.75 : 0.6;
          const ahead = (o) => (o.x + o.vx * land - p.x) * path.dx;
          orb = g.shots.filter((o) => ahead(o) > 10 && ahead(o) < 260).sort((a, b) => ahead(b) - ahead(a))[0];
        }
        // Lead it: aim where it is going to be.
        spot = orb
          ? { x: orb.x + orb.vx * Math.min(0.5, Math.max(0, (p.vy < 0 ? -p.vy / 2600 : 0) + 0.3)), y: orb.y }
          : { x: p.x, y: p.y + 60 };
      }
      seen.push([p.x, p.vx]);
      const [ox, ovx] = seen[Math.max(0, seen.length - 1 - Math.round(H.delay * 60))];
      const hold = [];

      // Steering, from where they last saw themselves and a guess at how far they have gone since.
      const believed = ox + ovx * H.delay * 0.85;
      const round = goal.via ? 0 : aim;
      const gap = spot.x + round - believed;
      const brake = Math.abs(p.vx) * 0.06;
      if (goal.via && (goal.up ? p.y < goal.y : goal.down ? p.y > goal.y : Math.abs(p.x - goal.x) < 40)) {
        at++;
        continue;
      }
      if (idle > 0) idle--;
      else if (Math.abs(gap) > 12 + brake) hold.push(gap > 0 ? "right" : "left");

      const top = goal.ledge || goal.string ? spot.y - 48 : spot.y - 62;
      const lift = (v) => (v * v) / (2 * 2600);
      if (goal.drum && !floorAt(goal)) {
        at++;
        next();
        continue;
      }
      if (goal.drop && p.y > spot.y - 30) {
        at++;
        next();
        continue;
      }
      if (path.dy > 0 && goal.wheel === undefined && !goal.drop && !goal.drum && !goal.ledge && p.y > spot.y + 40) {
        // Past it. There is no going back up.
        at++;
        next();
        continue;
      }
      const lip = goal.jumpAt === undefined || Math.abs(p.x - goal.jumpAt) < 26 || (goal.drum && p.ground?.id === "drum");
      if (p.ground && idle <= 0 && jumpFor <= 0 && !press && lip && (!goal.drop || goal.jumpAt !== undefined)) {
        press = { a: "jump", in: Math.abs(bell()) * H.press * 60 };
        doubled = false;
      }
      if (!p.ground) {
        // At the top of the arc, and not going to make it, up or along: jump again.
        const fall = Math.sqrt((2 * Math.max(0, top - p.y)) / 2600) + 0.08;
        const short = !goal.drop && !p.flung && (p.y - (p.vy < 0 ? lift(p.vy) : 0) > top + 24 || Math.abs(spot.x - p.x) - 50 > 400 * fall);
        if (!doubled && short && p.vy > -90 && p.vy < 260 && !press && !goal.hop) {
          press = { a: "jump", in: Math.abs(bell()) * H.press * 60 };
          doubled = true;
        }
        const bouncy = !goal.ledge && !goal.string && !goal.via && !goal.drop;
        const under = spot.y - p.y;
        // They swing when the end of the blade gets there.
        const when = 88 + p.vy * slip;
        if (bouncy && p.vy > 0 && under < when && under > -30 && Math.abs(spot.x - p.x) < 110) {
          downFor = 7;
          if (!press) press = { a: "slash", in: 1 };
        }
      }
      if (press && --press.in <= 0) {
        if (press.a === "jump") jumpFor = 24;
        else hold.push("slash");
        press = null;
      }
      if (jumpFor > 0) {
        hold.push("jump");
        jumpFor--;
      }
      if (downFor > 0) {
        if (!p.ground) hold.push("down");
        downFor--;
      }
      const { chain } = g.melody;
      tick(hold);
      if (g.melody.chain > chain) {
        bounces++;
        jumpFor = 0;
        press = null;
        doubled = false;
        if (goal.orbs) {
          orb = null;
          next();
          continue;
        }
        const hop = route[at + 1];
        // Still shut, and there is one back there that is still bright.
        const missed =
          hop?.needs && !g.arena.opened.has(hop.needs)
            ? route.findIndex((q, i) => i < at && bellAt(q)?.marks.some((m) => !g.melody.lit.includes(m)))
            : -1;
        if (missed >= 0) {
          at = missed;
          next();
          continue;
        }
        if ((hop?.needs && !g.arena.opened.has(hop.needs)) || (goal.drum && floorAt(goal)) || (goal.beads && bellAt(goal)?.beads > 0)) {
          next();
          continue;
        }
        if (hop?.go && waited < 9 && !hop.go(g)) {
          waited++;
          continue;
        }
        // Something in the way of the next one: stay on this one and let it pass.
        const saw = hop?.mind !== undefined ? g.arena.saws[hop.mind] : null;
        if (saw && waited < 4 && Math.abs(saw.x + (saw.x - saw.px) * 60 * (hop.lead ?? 0.35) - hop.x) < 75 + H.aim) waited++;
        else {
          at = Math.min(route.length - 1, at + 1);
          next();
        }
      }
    }
    ticks += t;
    if (done || (g.scene !== "road" && g.scene !== "dead")) won++;
    else {
      const k = g.scene === "road" && t >= limit * 60 ? `lost at ${at}` : `${at}`;
      lost[k] = (lost[k] ?? 0) + 1;
    }
  }

  function tick(hold) {
    for (const a of ACTIONS) g.input.script(a, hold.includes(a));
    g.input.poll();
    g.tick();
    g.clock.hold = 0;
  }
  return {
    won,
    tries,
    rate: Math.round((100 * won) / tries),
    seconds: +(ticks / 60 / tries).toFixed(1),
    bounces: +(bounces / tries).toFixed(1),
    lost,
  };
};
