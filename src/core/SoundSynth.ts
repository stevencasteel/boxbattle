import { AudioContextManager } from "./audio/AudioContextManager";
import { SFXManager } from "./audio/SFXManager";
import { MusicSequencer } from "./audio/MusicSequencer";
import { DroneManager } from "./audio/DroneManager";
import { eventBroker } from "@/core/eventBroker";
import { useGameplayStore } from "@/store/useGameStore";

class SoundSynth {
  private ctxManager: AudioContextManager;
  private sfx: SFXManager;
  private music: MusicSequencer;
  private drones: DroneManager;

  private getPlayerXFn?: () => number;
  private getBossXFn?: () => number;
  private getMinionXFn?: (id: string) => number;

  constructor() {
    this.ctxManager = new AudioContextManager();
    this.sfx = new SFXManager(
      this.ctxManager,
      eventBroker,
      () => useGameplayStore.getState().comboCounter,
      () => this.getPlayerXFn?.(),
      () => this.getBossXFn?.(),
      (id) => this.getMinionXFn?.(id)
    );
    this.music = new MusicSequencer(this.ctxManager);
    this.drones = new DroneManager(this.ctxManager, this.music);

    this.setupDroneEventSubscriptions();
    this.setupCombatMusicSubscriptions();
  }

  /** Combat score follows the fight: escalates on phase breaks, fades on victory/defeat, resets on retry. */
  private setupCombatMusicSubscriptions() {
    eventBroker.subscribe("BOSS_PHASE_SHIFT", () => {
      const level = this.music.getCombatLevel();
      if (level >= 1 && level < 3) this.music.setCombatLevel((level + 1) as 2 | 3);
    });
    const fade = () => {
      if (this.music.getCombatLevel() >= 1) this.music.fadeOutMusic(2.0);
    };
    eventBroker.subscribe("RECORD_WIN", fade);
    eventBroker.subscribe("RECORD_LOSS", fade);
    eventBroker.subscribe("SESSION_RESET", () => {
      if (this.music.getCombatLevel() >= 1) this.startCombatMusic();
    });
  }

  /** Starts (or restarts) the boss-fight score at phase 1. */
  public startCombatMusic(): void {
    this.music.cancelFade();
    this.music.setCombatLevel(1);
    if (this.ctxManager.hasUserGestured) {
      if (this.music.isMusicPlaying) {
        this.music.fadeInMusic(0.6);
      } else {
        this.music.startMusic();
      }
    }
  }

  /** Returns to the cabinet/menu loop. */
  public startMenuMusic(): void {
    this.music.cancelFade();
    this.music.setCombatLevel(0);
    if (this.ctxManager.hasUserGestured) {
      if (this.music.isMusicPlaying) {
        this.music.fadeInMusic(0.6);
      } else {
        this.music.startMusic();
      }
    }
  }

  private setupDroneEventSubscriptions() {
    eventBroker.subscribe("HEAL_UPDATE", ({ timer }: { timer: number }) => {
      this.drones.updateHealTimer(timer);
    });

    eventBroker.subscribe("HEAL_START", () => {
      this.drones.playHealStart(this.getPlayerX());
    });

    eventBroker.subscribe("HEAL_CANCEL", () => {
      this.drones.stopHealDrone();
    });

    eventBroker.subscribe("HEAL_COMPLETE", () => {
      this.drones.playHealComplete();
    });

    eventBroker.subscribe("CHARGE_START", () => {
      this.drones.playChargeStart(this.getPlayerX());
    });

    eventBroker.subscribe("CHARGE_UPDATE", ({ timer }: { timer: number }) => {
      this.drones.updateChargeTimer(timer);
    });

    eventBroker.subscribe("CHARGE_STOP", () => {
      this.drones.stopChargeDrone();
    });
  }

  public registerCoordinateProviders(
    playerX: () => number,
    bossX: () => number,
    minionX: (id: string) => number
  ) {
    this.getPlayerXFn = playerX;
    this.getBossXFn = bossX;
    this.getMinionXFn = minionX;
  }

  public getPlayerX(): number | undefined {
    return this.getPlayerXFn?.();
  }

  public getBossX(): number | undefined {
    return this.getBossXFn?.();
  }

  public getMinionX(id: string): number | undefined {
    return this.getMinionXFn?.(id);
  }

  public get hasUserGestured(): boolean {
    return this.ctxManager.hasUserGestured;
  }

  public get initialized(): boolean {
    return this.ctxManager.initialized;
  }

  public resumeContext(force = false): void {
    this.ctxManager.resumeContext(force);
  }

  public suspendContext(): void {
    this.ctxManager.suspendContext();
  }

  public updateVolumes(): void {
    this.ctxManager.updateVolumes();
  }

  public setCabinetMuffle(active: boolean): void {
    this.ctxManager.setCabinetMuffle(active);
  }

  public playBossTelegraph(x?: number): void {
    this.sfx.playBossTelegraph(x);
  }

  public playBossLunge(x?: number): void {
    this.sfx.playBossLunge(x);
  }

  public playDashRecharge(x?: number): void {
    this.sfx.playDashRecharge(x);
  }

  public playBossSwipe(x?: number): void {
    this.sfx.playBossSwipe(x);
  }

  public playMinionSpawning(x?: number): void {
    this.sfx.playMinionSpawning(x);
  }

  public playMinionDeconstruct(x?: number): void {
    this.sfx.playMinionDeconstruct(x);
  }

  public playBossPhaseShift(x?: number): void {
    this.sfx.playBossPhaseShift(x);
  }

  public playBossExplosion(x?: number): void {
    this.sfx.playBossExplosion(x);
  }

  public playPlayerExplosion(x?: number): void {
    this.sfx.playPlayerExplosion(x);
  }

  public playHealCancel(x?: number): void {
    this.sfx.playHealCancel(x);
  }

  public playSpikeStrike(x?: number): void {
    this.sfx.playSpikeStrike(x);
  }

  public playLanding(x?: number): void {
    this.sfx.playLanding(x);
  }

  public playFireballLvl1(x?: number): void {
    this.sfx.playFireballLvl1(x);
  }

  public playFireballLvl2(x?: number): void {
    this.sfx.playFireballLvl2(x);
  }

  public playMenuConfirm(): void {
    this.sfx.playMenuConfirm();
  }

  public playMenuBack(): void {
    this.sfx.playMenuBack();
  }

  public playJump(x?: number): void {
    this.sfx.playJump(x);
  }

  public playDash(x?: number): void {
    this.sfx.playDash(x);
  }

  public playSlash(direction?: "side" | "up" | "down", x?: number): void {
    this.sfx.playSlash(direction, x);
  }

  public playHitConfirm(x?: number, entityId?: string): void {
    this.sfx.playHitConfirm(x, entityId);
  }

  public playPogo(x?: number): void {
    this.sfx.playPogo(x);
  }

  public playHurt(x?: number): void {
    this.sfx.playHurt(x);
  }

  public playSelectTick(): void {
    this.sfx.playSelectTick();
  }

  public playErrorTick(): void {
    this.sfx.playErrorTick();
  }

  public playDialogueTick(speaker: "player" | "boss", char: string): void {
    this.sfx.playDialogueTick(speaker, char);
  }
  public playCrowdVictory(): void {
    this.sfx.playCrowdVictory();
  }
  public playCrowdDefeat(): void {
    this.sfx.playCrowdDefeat();
  }
  public stopCrowdSounds(): void {
    this.sfx.stopCrowdSounds();
  }

  public fadeOutMusic(duration?: number): void {
    this.music.fadeOutMusic(duration);
  }

  public fadeInMusic(duration?: number): void {
    this.music.fadeInMusic(duration);
  }

  public startMusic(): void {
    this.music.startMusic();
  }

  public stopMusic(): void {
    this.music.stopMusic();
  }

  public playHealStart(x?: number): void {
    this.drones.playHealStart(x);
  }

  public updateHealTimer(timer: number): void {
    this.drones.updateHealTimer(timer);
  }

  public stopHealDrone(): void {
    this.drones.stopHealDrone();
  }

  public playChargeStart(x?: number): void {
    this.drones.playChargeStart(x);
  }

  public updateChargeTimer(timer: number): void {
    this.drones.updateChargeTimer(timer);
  }

  public stopChargeDrone(): void {
    this.drones.stopChargeDrone();
  }

  public playHealComplete(): void {
    this.drones.playHealComplete();
  }

  public setLowHPStatus(active: boolean): void {
    if (!this.initialized) return;
    this.ctxManager.setLowHPStatus(active);
    this.drones.setHeartbeat(active);
  }
}

export const soundSynth = new SoundSynth();
