import { Player } from "@/entities/Player";
import { Boss } from "@/entities/Boss";
import type { IEventBus, IAudioManager, IEntity } from "@/core/Interfaces";
import { HealthComponent } from "@/entities/components/HealthComponent";
import { UNITS } from "@/core/Units";
import { CinematicSystem } from "@/core/CinematicSystem";
import { bossDeathAnchor, CinematicDeathRenderer, DEATH_CENTRE_X, DEATH_CENTRE_Y } from "@/core/effects/CinematicDeathRenderer";

interface DialogueLine {
    speaker: "player" | "boss";
    text: string;
}

const BOSS_RED = "hsl(352, 95%, 60%)";
const MINION_CYAN = "hsl(190, 95%, 62%)";
const PLAYER_GREEN = "hsl(142, 80%, 58%)";

/**
 * Explosion offsets in body units; must match CinematicDeathRenderer's staggered explosions. The kill
 * pop at the corpse and the mid-flight pop stay compact; the core breach at the arena centre is the
 * big one (its rings have the whole room).
 */
const BOSS_EXPLOSIONS: ReadonlyArray<{ t: number; ox: number; oy: number; scale: number; shake: number }> = [
    { t: 0.0, ox: 0.0, oy: 0.0, scale: 0.6, shake: 30 },
    { t: 0.13, ox: -0.24, oy: -0.26, scale: 0.8, shake: 34 },
    { t: 0.25, ox: 0.26, oy: 0.18, scale: 1.6, shake: 38 },
];
/** Must match CinematicDeathRenderer's T_SHATTER. */
const BOSS_SHATTER_TIME = 1.4;

export class BattleDirector {
    private events: IEventBus;
    private audio: IAudioManager;
    private hasTriggeredFirstHit = false;
    private hasTriggeredPhase2 = false;
    private hasTriggeredPhase3 = false;
    private cinematic: CinematicSystem;
    private onBattleEnd: () => void;

    private dialogueQueue: DialogueLine[] = [];
    private dialogueTimer = 0;

    private lastPlayer: Player | null = null;
    private lastBoss: Boss | null = null;
    private readonly deathVisuals: { timer: number; pos: { x: number; y: number } | null } = { timer: -1, pos: null };
    private readonly anchorScratch = { x: 0, y: 0 };
    private readonly shellScratch = { x: 0, y: 0 };
    /** True once the boss death cinematic owns the boss body (its position follows the dying shell). */
    private bossDeathRunning = false;

    constructor(events: IEventBus, audio: IAudioManager, onBattleEnd: () => void) {
        this.events = events; this.audio = audio; this.onBattleEnd = onBattleEnd;
        this.cinematic = new CinematicSystem(events, audio);
        CinematicDeathRenderer.prewarm();
    }
    public isCinematicActive(): boolean { return this.cinematic.isActive(); }

    /**
     * Death cinematic clock and anchor. Between the killing blow and the first cinematic tick the
     * simulation sits in hit-stop; report t = 0 at the corpse so the dying form is already on screen
     * (the live renderers stop drawing a dead boss immediately).
     */
    public getDeathVisuals(): { timer: number; pos: { x: number; y: number } | null } {
        const out = this.deathVisuals;
        const timer = this.cinematic.getDeathTimer();
        if (timer >= 0) {
            out.timer = timer;
            out.pos = this.cinematic.getDeathPos();
            return out;
        }
        const pending = this.lastPlayer?.isDead ? this.lastPlayer : this.lastBoss?.isDead ? this.lastBoss : null;
        out.timer = pending ? 0 : -1;
        out.pos = pending ? pending.position : null;
        return out;
    }

    /** Phase announcements outrank pending banter (e.g. a first-hit line queued on the same tick). */
    private interruptDialogues(lines: DialogueLine[]) {
        this.dialogueQueue = [];
        this.dialogueTimer = 0;
        this.queueDialogues(lines);
    }

    private queueDialogues(lines: DialogueLine[]) {
        this.dialogueQueue.push(...lines);
        if (this.dialogueTimer <= 0) {
            this.triggerNextDialogue();
        }
    }

    private triggerNextDialogue() {
        if (this.dialogueQueue.length === 0) return;
        const line = this.dialogueQueue.shift()!;
        this.events.publish("DIALOGUE_TRIGGERED", { speaker: line.speaker, text: line.text });
        this.dialogueTimer = 5.5;
    }

    public update(dt: number, player: Player, boss: Boss) {
        this.lastPlayer = player;
        this.lastBoss = boss;
        this.cinematic.update(dt);
        if (this.bossDeathRunning) this.followDeathShell(boss);
        if (this.dialogueTimer > 0) {
            this.dialogueTimer -= dt;
            if (this.dialogueTimer <= 0) {
                this.triggerNextDialogue();
            }
        }

        if (this.cinematic.isActive()) return;
        const bHealth = boss.getComponent(HealthComponent);
        if (bHealth) {
            const maxHp = bHealth.maxHealth;
            const phase2Threshold = Math.floor(maxHp * UNITS.BOSS_PHASE_2_HP_PCT);
            const phase3Threshold = Math.floor(maxHp * UNITS.BOSS_PHASE_3_HP_PCT);

            if (bHealth.currentHealth < maxHp && !this.hasTriggeredFirstHit) {
                this.hasTriggeredFirstHit = true;
                this.queueDialogues([
                    { speaker: "boss", text: "A perfect square returns to the Sovereign Crucible. Let us see if your edges still hold." },
                    { speaker: "player", text: "They're sharp enough to slice right through your equations." }
                ]);
            }
            if (bHealth.currentHealth <= phase2Threshold && !this.hasTriggeredPhase2) {
                this.hasTriggeredPhase2 = true;
                this.interruptDialogues([
                    { speaker: "boss", text: "You cling to your rigid symmetry, but the Aphelion demands fluidity! Bend or break!" },
                    { speaker: "player", text: "Fluidity is just another word for lacking a foundation." }
                ]);
                this.events.publish("BOSS_PHASE_SHIFT", undefined);
            }
            if (bHealth.currentHealth <= phase3Threshold && !this.hasTriggeredPhase3) {
                this.hasTriggeredPhase3 = true;
                this.interruptDialogues([
                    { speaker: "boss", text: "My geometry... fractures! The purity of the constant... burns!" },
                    { speaker: "player", text: "Your variables are collapsing. I am the absolute value." }
                ]);
                this.events.publish("BOSS_PHASE_SHIFT", undefined);
            }
        }

        if (player.isDead && !this.cinematic.isActive()) {
            this.dialogueQueue = [];
            this.dialogueTimer = 0;
            const px = player.position.x;
            const py = player.position.y;
            this.cinematic.startSequence(player.position, () => {
                this.audio.playPlayerExplosion();
                this.events.publishFx("burst", px, py, 0, PLAYER_GREEN, 1.0);
            }, [
                { triggerTime: 0.12, action: () => { this.events.publishFx("embers", px, py, 0, PLAYER_GREEN, 1); } },
                { triggerTime: 1.0, action: () => { this.events.publishFx("debris", px, py, -Math.PI / 2, PLAYER_GREEN, 1); } },
                { triggerTime: 2.0, action: () => { this.events.publish("RECORD_LOSS", undefined); } },
                { triggerTime: 2.5, action: () => { this.events.publish("DIALOGUE_TRIGGERED", { speaker: "player", text: "My shape... is breaking..." }); } },
                { triggerTime: 3.8, action: () => { this.events.publish("DIALOGUE_TRIGGERED", { speaker: "boss", text: "Purity is a myth. The Crucible remains sovereign." }); } },
                { triggerTime: 7.2, action: () => { this.events.publish("CLEAR_DIALOGUES", undefined); this.events.publish("GAME_OVER", undefined); this.onBattleEnd(); } },
            ]);
        } else if (boss.isDead && !this.cinematic.isActive()) {
            this.dialogueQueue = [];
            this.dialogueTimer = 0;
            // The corpse stays where it fell; telemetry and logic read DEAD from here on.
            boss.stateMachine.changeState(boss.deadState);
            this.startBossDeath(boss);
        }
    }

    /**
     * The boss body rides the dying shell: it rises from the corpse to the arena centre on exactly the
     * path the cinematic draws (bossDeathAnchor), so boss.position (telemetry, audio panning, anything
     * that reads the entity) is always the rendered shell's centre rather than the floor it fell on.
     */
    private followDeathShell(boss: Boss) {
        const timer = this.cinematic.getDeathTimer();
        const from = this.cinematic.getDeathPos();
        if (timer < 0 || !from || !boss.isDead) return;
        const p = bossDeathAnchor(timer, from.x, from.y, this.shellScratch);
        boss.position.x = p.x;
        boss.position.y = p.y;
        boss.previousPosition.x = p.x;
        boss.previousPosition.y = p.y;
        boss.velocity.x = 0;
        boss.velocity.y = 0;
    }

    private startBossDeath(boss: Boss) {
        this.bossDeathRunning = true;
        const bx = boss.position.x;
        const by = boss.position.y;
        const bw = boss.size.width;
        const bh = boss.size.height;
        const events = this.events;
        // The dying shell rises from the corpse to the arena centre (see bossDeathAnchor); every burst
        // lands where the shell is at that moment, and everything after the breach happens at the centre.
        const at = (time: number) => bossDeathAnchor(time, bx, by, this.anchorScratch);
        const cx = DEATH_CENTRE_X;
        const cy = DEATH_CENTRE_Y;

        const timeline: { triggerTime: number; action: () => void }[] = [];

        // Staggered explosions on the body (the first fires with the killing blow).
        for (let i = 1; i < BOSS_EXPLOSIONS.length; i++) {
            const e = BOSS_EXPLOSIONS[i];
            timeline.push({
                triggerTime: e.t,
                action: () => {
                    const p = at(e.t);
                    events.publishFx("burst", p.x + e.ox * bw, p.y + e.oy * bh, 0, BOSS_RED, e.scale);
                    events.publish("CAMERA_SHAKE", { amplitude: e.shake, duration: 0.32 });
                },
            });
        }

        // Every living minion chain-pops with its own burst.
        const minions = boss.world.minions.slice();
        minions.forEach((m, i) => {
            timeline.push({ triggerTime: 0.05 + i * 0.05, action: () => this.popMinion(boss, m) });
        });

        // The body keeps venting embers while the cracks spread.
        for (const tt of [0.45, 0.75, 1.05, 1.25]) {
            timeline.push({
                triggerTime: tt,
                action: () => {
                    events.publishFx("embers", cx, cy - bh * 0.1, 0, BOSS_RED, 1.2);
                    events.publishSpark(cx, cy, 0, BOSS_RED, true, 14, "line");
                },
            });
        }

        // Final shatter: the last big burst, debris and a freeze-frame.
        timeline.push({
            triggerTime: BOSS_SHATTER_TIME,
            action: () => {
                events.publishFx("burst", cx, cy, 0, BOSS_RED, 2.2);
                events.publishFx("debris", cx, cy, -Math.PI / 2, BOSS_RED, 1.4);
                events.publishFx("debris", cx, cy, -Math.PI / 2, BOSS_RED, 1.0);
                events.publish("CAMERA_SHAKE", { amplitude: 44, duration: 0.45 });
                events.publish("HIT_STOP", { duration: 0.1 });
                this.audio.playBossExplosion();
            },
        });
        timeline.push({ triggerTime: BOSS_SHATTER_TIME + 0.35, action: () => { events.publishFx("embers", cx, cy, 0, BOSS_RED, 1.6); } });

        timeline.push({ triggerTime: 2.0, action: () => { events.publish("RECORD_WIN", undefined); } });
        timeline.push({ triggerTime: 2.5, action: () => {
            events.publish("DIALOGUE_TRIGGERED", { speaker: "boss", text: "Impossible... my chancel architecture..." });
        } });
        timeline.push({ triggerTime: 4.8, action: () => {
            events.publish("DIALOGUE_TRIGGERED", { speaker: "player", text: "Your corruption is just a flawed equation. I am the constant." });
        } });
        timeline.push({ triggerTime: 7.2, action: () => {
            events.publish("CLEAR_DIALOGUES", undefined);
            events.publish("VICTORY", undefined);
            this.onBattleEnd();
        } });

        const first = BOSS_EXPLOSIONS[0];
        this.cinematic.startSequence(boss.position, () => {
            this.audio.playBossExplosion();
            // A tight pop at the corpse (its ring is gone before the breach): the big rings belong to
            // the centre, where they have room.
            events.publishFx("pop", bx, by, 0, BOSS_RED, first.scale * 1.6);
            events.publishFx("debris", bx, by, -Math.PI / 2, BOSS_RED, 0.8);
        }, timeline);
    }

    private popMinion(boss: Boss, m: IEntity) {
        const list = boss.world.minions;
        const idx = list.indexOf(m);
        if (idx === -1 || m.isDead) return;
        const x = m.position.x;
        const y = m.position.y;
        // Flash, ring, streaks and debris only: no contact glint (its four-point star read as the
        // wasp's lock-on reticle hanging beside the dying boss).
        this.events.publishFx("pop", x, y, 0, MINION_CYAN, 0.75);
        m.isDead = true;
        m.teardown();
        list.splice(idx, 1);
    }

    public cleanup() {
        this.bossDeathRunning = false;
        this.cinematic.cleanup();
        this.dialogueQueue = [];
        this.dialogueTimer = 0;
        this.lastPlayer = null;
        this.lastBoss = null;
    }
}
