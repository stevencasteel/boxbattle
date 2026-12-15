export class Camera {
  public static offsetX = 0;
  public static offsetY = 0;
  public static hitStopTimer = 0;

  private static shakeTimer = 0;
  private static shakeDuration = 0;
  private static shakeAmplitude = 0;
  private static noiseTime = 0;

  private static shakeDirX = 0;
  private static shakeDirY = 0;
  private static isDirectional = false;

  /** Hard ceiling on shake displacement (px): bigger shakes cropped the arena walls off-screen. */
  public static readonly MAX_AMPLITUDE = 14;
  /** Large shakes are also shortened: trauma reads through a sharp jolt, not a long wobble. */
  private static readonly MAX_DURATION = 0.55;

  /**
   * Requested amplitudes keep their ordering but are soft-compressed under MAX_AMPLITUDE: small
   * shakes (<= 8px) pass through unchanged, 20px lands near 12px and 40px+ saturates at ~14px.
   */
  private static compress(amplitude: number): number {
    const knee = 8;
    if (amplitude <= knee) return Math.max(0, amplitude);
    const head = Camera.MAX_AMPLITUDE - knee;
    return knee + head * (1 - Math.exp(-(amplitude - knee) / 10));
  }

  public static shake(amplitude: number, duration: number, dirX?: number, dirY?: number) {
    const amp = Camera.compress(amplitude);
    // Shorten big shakes proportionally to how hard they were compressed (sharper, not longer).
    const dur = Math.min(Camera.MAX_DURATION, duration * (amplitude > 0 ? Math.max(0.45, amp / amplitude) : 1));
    // A weaker shake never cancels a stronger one that is still ringing.
    const remaining = Camera.shakeTimer > 0 ? Camera.shakeAmplitude * (Camera.shakeTimer / Camera.shakeDuration) : 0;
    if (remaining > amp) return;
    Camera.shakeAmplitude = amp;
    Camera.shakeDuration = dur;
    Camera.shakeTimer = dur;

    if (dirX !== undefined && dirY !== undefined) {
      const len = Math.sqrt(dirX * dirX + dirY * dirY);
      if (len > 0) {
        Camera.shakeDirX = dirX / len;
        Camera.shakeDirY = dirY / len;
        Camera.isDirectional = true;
      } else {
        Camera.isDirectional = false;
      }
    } else {
      Camera.isDirectional = false;
    }
  }

  /** Freeze the simulation for `duration` seconds. Overlapping requests keep the longest freeze. */
  public static triggerHitStop(duration: number) {
    Camera.hitStopTimer = Math.max(Camera.hitStopTimer, Math.min(0.25, duration));
  }

  // Fractional sine noise lookup to replace jerky Math.random() with coherent camera tremors
  private static noise(t: number): number {
    return Math.sin(t * 17.1) * 0.43 + Math.sin(t * 31.7) * 0.27 + Math.sin(t * 7.3) * 0.3;
  }

  public static update(dt: number) {
    // 1. Tick Hit Stop
    if (Camera.hitStopTimer > 0) {
      Camera.hitStopTimer -= dt;
    }

    this.noiseTime += dt * 45; // Coherent noise update speed

    // 2. Tick Screen Shake
    let shakeX = 0;
    let shakeY = 0;

    if (Camera.shakeTimer > 0) {
      Camera.shakeTimer -= dt;

      if (Camera.shakeTimer > 0) {
        // Squared decay (trauma^2): a hard first jolt that settles fast.
        const linear = Camera.shakeTimer / Camera.shakeDuration;
        const decay = linear * linear;
        const currentAmp = Math.min(Camera.MAX_AMPLITUDE, Camera.shakeAmplitude * decay);
        const rawX = this.noise(this.noiseTime) * currentAmp;
        const rawY = this.noise(this.noiseTime + 100) * currentAmp;

        if (Camera.isDirectional) {
          const parallel = (rawX * Camera.shakeDirX + rawY * Camera.shakeDirY) * 0.8;
          const perpendicular = (-rawX * Camera.shakeDirY + rawY * Camera.shakeDirX) * 0.2;
          shakeX = parallel * Camera.shakeDirX - perpendicular * Camera.shakeDirY;
          shakeY = parallel * Camera.shakeDirY + perpendicular * Camera.shakeDirX;
        } else {
          shakeX = rawX;
          shakeY = rawY;
        }
      }
    }

    // Cap the displacement magnitude (not just each axis) so the arena is never cropped.
    const mag = Math.sqrt(shakeX * shakeX + shakeY * shakeY);
    if (mag > Camera.MAX_AMPLITUDE) {
      const k = Camera.MAX_AMPLITUDE / mag;
      shakeX *= k;
      shakeY *= k;
    }

    // Centered camera offset only driven by screen shake
    Camera.offsetX = shakeX;
    Camera.offsetY = shakeY;
  }

  public static reset() {
    Camera.offsetX = 0;
    Camera.offsetY = 0;
    Camera.shakeTimer = 0;
    Camera.hitStopTimer = 0;
    Camera.noiseTime = 0;
    Camera.shakeDirX = 0;
    Camera.shakeDirY = 0;
    Camera.isDirectional = false;
  }
}
