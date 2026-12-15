import * as Tone from "tone";
import { AudioContextManager } from "./AudioContextManager";
import { settingsManager } from "@/core/SettingsManager";

export class MusicSequencer {
  private ctxManager: AudioContextManager;

  private musicBassSynth!: Tone.MonoSynth;
  public musicArpSynth!: Tone.PolySynth;
  private bassSeq!: Tone.Sequence<string>;
  private arpSeq!: Tone.Sequence<string>;
  private pulseSynth!: Tone.MembraneSynth;
  private pulseSeq!: Tone.Sequence<string>;
  private drivingBassSeq!: Tone.Sequence<string>;

  /**
   * 0 = menu/cabinet loop, 1-3 = boss phases. Each level raises tempo and opens the bass
   * filter; phase 2 adds a pulse, phase 3 switches to driving eighth-note bass with the
   * C harmonic-minor (B natural) turnaround described in MUSIC_ARCHITECTURE.txt.
   */
  private combatLevel: 0 | 1 | 2 | 3 = 0;
  private static readonly LEVEL_BPM = [135, 132, 142, 152];
  private static readonly LEVEL_BASS_CUTOFF = [350, 380, 540, 780];

  public isMusicPlaying: boolean = false;

  constructor(ctxManager: AudioContextManager) {
    this.ctxManager = ctxManager;
    this.ctxManager.registerOnInit(() => this.init());
  }

  private init() {
    const musicGain = this.ctxManager.musicGain;

    this.musicBassSynth = new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: { type: "lowpass", frequency: 350, Q: 1.0 },
      envelope: { attack: 0.02, decay: 0.12, sustain: 0.4, release: 0.15 },
      filterEnvelope: { attack: 0.02, decay: 0.15, sustain: 0.3, release: 0.15, baseFrequency: 350, octaves: 1.5 },
    }).connect(musicGain);

    this.musicArpSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "sine" },
      envelope: { attack: 0.05, decay: 0.2, sustain: 0.1, release: 0.25 },
    }).connect(musicGain);

    const isMobile = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    if (!isMobile) {
      const delay = new Tone.FeedbackDelay("8n.", 0.35).connect(musicGain);
      this.musicArpSynth.connect(delay);
    }

    this.pulseSynth = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.28, sustain: 0, release: 0.1 },
      volume: -9,
    }).connect(musicGain);

    this.setupMusicSequences();
    this.applyCombatLevel(false);

    if (this.isMusicPlaying) {
      this.startSequences();
      Tone.getTransport().start();
      this.fadeInMusic(0.4);
    }
  }

  private setupMusicSequences() {
    const bassNotes = ["C2", "C2", "D#2", "D#2", "F2", "F2", "A#1", "A#1"];
    this.bassSeq = new Tone.Sequence<string>(
      (time, note) => {
        this.musicBassSynth.triggerAttackRelease(note, "8n", time);
      },
      bassNotes,
      "4n"
    );

    const arpProgression = ["C4", "C4", "G3", "G3", "F3", "F3", "G#3", "A#3"];
    this.arpSeq = new Tone.Sequence<string>(
      (time, baseNote) => {
        const chord =
          baseNote === "G3" || baseNote === "A#3"
            ? [baseNote, Tone.Frequency(baseNote).transpose(4).toNote(), Tone.Frequency(baseNote).transpose(7).toNote()]
            : [
                baseNote,
                Tone.Frequency(baseNote).transpose(3).toNote(),
                Tone.Frequency(baseNote).transpose(7).toNote(),
              ];

        chord.forEach((note, index) => {
          this.musicArpSynth.triggerAttackRelease(note, "8n", time + index * 0.05);
        });
      },
      arpProgression,
      "2n"
    );

    // Pulse on every beat with a ghost hit on the "and" of 4.
    this.pulseSeq = new Tone.Sequence<string>(
      (time, hit) => {
        if (hit === "x") this.pulseSynth.triggerAttackRelease("C1", "8n", time);
        else if (hit === "o") this.pulseSynth.triggerAttackRelease("C1", "16n", time, 0.35);
      },
      ["x", "-", "x", "-", "x", "-", "x", "o"],
      "8n"
    );

    const drivingBass = [
      "C2", "C3", "C2", "C3", "D#2", "D#3", "D#2", "D#3",
      "F2", "F3", "F2", "F3", "G1", "G2", "B1", "B2",
    ];
    this.drivingBassSeq = new Tone.Sequence<string>(
      (time, note) => {
        this.musicBassSynth.triggerAttackRelease(note, "16n", time);
      },
      drivingBass,
      "8n"
    );

    Tone.getTransport().bpm.value = MusicSequencer.LEVEL_BPM[this.combatLevel];
  }

  private startSequences() {
    this.bassSeq.start(0);
    this.arpSeq.start(0);
    this.pulseSeq.start(0);
    this.drivingBassSeq.start(0);
  }

  private applyCombatLevel(ramp: boolean) {
    const level = this.combatLevel;
    const transport = Tone.getTransport();
    const bpm = MusicSequencer.LEVEL_BPM[level];
    if (ramp) transport.bpm.rampTo(bpm, 2.5);
    else transport.bpm.value = bpm;

    this.musicBassSynth.filterEnvelope.baseFrequency = MusicSequencer.LEVEL_BASS_CUTOFF[level];
    this.pulseSeq.mute = level < 2;
    this.drivingBassSeq.mute = level < 3;
    this.bassSeq.mute = level >= 3;
  }

  public setCombatLevel(level: 0 | 1 | 2 | 3) {
    if (level === this.combatLevel) return;
    this.combatLevel = level;
    if (this.ctxManager.initialized) this.applyCombatLevel(true);
  }

  public getCombatLevel(): 0 | 1 | 2 | 3 {
    return this.combatLevel;
  }

  public startMusic() {
    // Never fake a gesture: the gesture listener in AudioContextManager unlocks audio first in real flows.
    this.ctxManager.resumeContext();
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;

    if (this.ctxManager.initialized) {
      this.startSequences();
      Tone.getTransport().start();
      this.fadeInMusic(0.4);
    }
  }

  public stopMusic() {
    if (this.ctxManager.initialized) {
      this.bassSeq.stop();
      this.arpSeq.stop();
      this.pulseSeq.stop();
      this.drivingBassSeq.stop();
      Tone.getTransport().stop();
    }
    this.isMusicPlaying = false;
  }

  private fadeToken = 0;

  public fadeOutMusic(duration: number = 1.5) {
    if (!this.ctxManager.initialized || !this.isMusicPlaying) return;
    this.ctxManager.musicGain.volume.rampTo(-120, duration);
    const token = ++this.fadeToken;
    setTimeout(
      () => {
        // A restart during the fade (e.g. instant retry) cancels the pending stop.
        if (token !== this.fadeToken) return;
        this.stopMusic();
        this.ctxManager.updateVolumes();
      },
      duration * 1000 + 100
    );
  }

  /** Cancels any pending fade-out stop. */
  public cancelFade() {
    this.fadeToken++;
  }

  public fadeInMusic(duration: number = 0.4) {
    if (!this.ctxManager.initialized || !this.isMusicPlaying) return;
    const config = settingsManager.getAudio();
    const targetDb = config.musicVolume <= 0 ? -120 : Tone.gainToDb(config.musicVolume * 0.3);

    this.ctxManager.musicGain.volume.setValueAtTime(-120, Tone.now());
    this.ctxManager.musicGain.volume.rampTo(targetDb, duration);
  }
}
