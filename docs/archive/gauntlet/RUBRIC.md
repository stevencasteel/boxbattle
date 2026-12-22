# Box Battle — Gauntlet Rubric (100 pts)

The Blind Critic scores ONLY what is visible in the round's screenshots and what `telemetry.json`
reports. Code that exists but did not render, or state that telemetry contradicts, earns nothing.

## Reference benchmarks (what "best-in-class" means here)

1. **Hollow Knight — boss encounters (Hornet, Radiance)**
   Crisp, dark-on-light / light-on-dark silhouettes against a muted world; every attack has an
   unmistakable wind-up (pause, glint, pose); every hit lands with hit-stop, white flash and
   knockback; the final phase escalates into a screen-filling set piece (light beams, collapsing
   arena, platforms vanishing). HUD is minimal, iconic and never overlaps play.
2. **Celeste — movement juice**
   Dash reads instantly (freeze-frame, afterimage trail, burst particles, state colour change);
   squash/stretch on jump/land; restrained but punchy screen shake; death is a stylised burst/wipe.
   Every input produces visible, satisfying feedback within a frame or two.
3. **Furi / Just Shapes & Beats — geometric boss bullet-hell**
   Pure geometric shape language; saturated threat colour against a dark field; bullet patterns
   that read as *designed shapes* (rings with a gap, spirals, walls, lanes) rather than noise;
   phase transitions are spectacle (flash, shockwave, arena reconfiguration, big phase callout);
   additive glow and bloom make projectiles pop; a climax that feels like a climax.

## Project laws (violations cost points in the relevant dimension)

- Fixed arcade-cabinet framing: no camera panning, no auto-zoom (screen shake only).
- Limited chromatic hierarchy: arena mostly desaturated; **green = player agency only**,
  **red = boss / lethal**, **yellow = telegraph/warning only (gone on commit)**, **violet = heal/resolve**,
  **cyan/blue = minion logic**. Decorative use of signal colours dilutes the grammar.
- The player is the only perfect square in the world.

## Dimensions

### 1. Silhouette & Colour Readability — /20
- Player, boss, every minion type and every projectile family separable at a glance (shape AND value).
- Entities pop off the arena (figure-ground contrast); nothing camouflaged in background art.
- Boss has presence: size, mass and a distinctive silhouette fitting a final boss.
- Chromatic roles obeyed; projectile colours instantly say "lethal".
- Anchors: 18–20 = every entity identifiable in a 48px greyscale thumbnail, boss iconic; 12–14 = readable but
  small/flat, some ambiguity; ≤8 = entities blend into the stage or each other.

### 2. Telegraph Clarity & Combat Fairness — /15
- Wind-ups are unmistakable before commit (yellow geometry showing *where* and *when*: lanes, rings, gap).
- Danger zones/hazards clearly marked; the safe answer is visually legible (e.g. the ring's gap).
- Hit feedback is unambiguous: hit-stop, flash, knockback, damage numbers or impact marks.
- Anchors: 13–15 = could dodge on first sight; 9–10 = telegraph exists but is faint/small; ≤6 = surprise damage.

### 3. Juice, VFX & Kinetic Energy — /20
- Slash arcs, dash trails/afterimages, impact bursts, shockwaves, sparks with additive glow.
- Projectiles have trails/glow; explosions have layered rings, flashes, debris.
- Reactive environment (platform springs, arena pulses, background reacting to combat).
- Boss death is a spectacle (multi-stage explosion, shockwaves, light, debris, slow-mo flash).
- Anchors: 18–20 = AAA-indie punch in every action frame; 12–14 = present but thin/small; ≤8 = static, flat shapes.

### 4. World / UI Cohesion & HUD — /15
- HUD framing clean; zero overlap, clipping or truncated text (dialogue lines must fit).
- HUD state honest and synced with telemetry (boss HP bar, phase banner number, player pips).
- Arena art direction is cohesive with the cabinet/CRT frame; menus and result screens on-brand.
- No placeholder/debug text, no "[ NO SIGNAL ]" emptiness during key moments unless intentional and styled.
- Anchors: 13–15 = polished shippable product; 9–10 = mostly clean, some rough edges; ≤6 = overlap/desync/broken.

### 5. Pacing, Escalation & Climax Spectacle — /15
- Clear progression across shots 01 → 06: opening → combat → phase break → climax.
- Each phase visibly different (arena layout, palette intensity, pattern density, boss form).
- Phase break is a moment (flash, wipe, banner, arena morph); phase 3 feels like a finale.
- Victory moment feels earned and celebratory.
- Anchors: 13–15 = unmistakable rising arc and payoff; 9–10 = some change but flat; ≤6 = every shot looks the same.

### 6. Technical Stability & Polish — /15
- `0` console errors, `0` page errors, `0` failed requests (hard requirement for a pass).
- Telemetry healthy and consistent with the frame (e.g. boss HP vs HUD, phase vs banner, minions present when shown).
- Real-time frame pacing healthy (avg frame time ≈16.7ms in headless). Each shot's `frameTimeMs` is sampled while that exact scene runs live for 1.2s after the capture.
- Clean typography, no visual glitches, no deduplicated-log spam (warnings tolerated but noted).
- Anchors: 13–15 = clean; ≤7 if any error or desync.

## Pass bar

**Total ≥ 85/100 AND every dimension ≥ 70% of its max (≥14/20, ≥10.5/15) AND 0 console/page errors.**

## Screenshot suite (captured by `scripts/qa/capture.mjs`)

| File | Intent |
|---|---|
| `00_title.png` | Title / main menu inside the cabinet |
| `01_opening.png` | Arena opening, first-wave spawn cages |
| `02_combat.png` | Minion wave, player mid-slash |
| `02b_boss_hit.png` | Player slash connecting with the boss (hit feedback) |
| `03_telegraph.png` | Boss wind-up, attack not yet committed |
| `04_attack_peak.png` | Attack committed, projectiles mid-flight, player dashing |
| `05_phase_break.png` | Phase 1→2 break, arena mid-morph |
| `05b_phase2_combat.png` | Phase 2 in actual play (layout, roster, column attack) |
| `06_climax.png` | Phase 3 finale, densest pattern |
| `07_boss_death.png` | Boss death cinematic at peak |
| `08_victory.png` | Victory result overlay |
