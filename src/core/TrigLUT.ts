export class TrigLUT {
  private static readonly TABLE_SIZE = 2048;
  private static readonly INV_TABLE_SIZE = TrigLUT.TABLE_SIZE / (Math.PI * 2);
  private static readonly sinTable: Float64Array = new Float64Array(TrigLUT.TABLE_SIZE);
  private static readonly cosTable: Float64Array = new Float64Array(TrigLUT.TABLE_SIZE);



  static {
    for (let i = 0; i < TrigLUT.TABLE_SIZE; i++) {
      const angle = (i / TrigLUT.TABLE_SIZE) * Math.PI * 2;
      TrigLUT.sinTable[i] = Math.sin(angle);
      TrigLUT.cosTable[i] = Math.cos(angle);
    }
  }

  public static sin(radians: number): number {
    const idx = Math.round(radians * TrigLUT.INV_TABLE_SIZE) & (TrigLUT.TABLE_SIZE - 1);
    return TrigLUT.sinTable[idx];
  }

  public static cos(radians: number): number {
    const idx = Math.round(radians * TrigLUT.INV_TABLE_SIZE) & (TrigLUT.TABLE_SIZE - 1);
    return TrigLUT.cosTable[idx];
  }

  /**
   * Exact atan2. The former table version indexed atan(|y|/(|x|+|y|)) instead of atan(|y|/|x|)
   * (45 deg came out as 26.6 deg) and wrapped straight up/down to 0, skewing every aim built on it.
   */
  public static atan2(y: number, x: number): number {
    return Math.atan2(y, x);
  }

  private static gpPrngState: number = Date.now();
  private static visPrngState: number = Date.now() + 1;

  public static seedRandom(seed: number): void {
    TrigLUT.gpPrngState = seed | 0;
    TrigLUT.visPrngState = (seed + 1) | 0;
  }

  public static random(): number {
    return TrigLUT.randomVisual();
  }

  public static randomGameplay(): number {
    let t = (TrigLUT.gpPrngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public static randomVisual(): number {
    let t = (TrigLUT.visPrngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public static randomRange(min: number, max: number): number {
    return min + TrigLUT.randomVisual() * (max - min);
  }

  public static randomRangeGameplay(min: number, max: number): number {
    return min + TrigLUT.randomGameplay() * (max - min);
  }

  /**
   * Kept for API compatibility. Native Math.sqrt compiles to a single hardware
   * instruction; the previous Newton-Raphson loop was slower and returned n
   * unchanged for any 0 < n < 1 (e.g. fastSqrt(0.25) === 0.25).
   */
  public static fastSqrt(n: number): number {
    return n <= 0 ? 0 : Math.sqrt(n);
  }
}
