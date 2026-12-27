/**
 * HALL EFFECT & TMR JOYSTICK CIRCULARITY ANALYZER (StickDriftLab Standard)
 * Implements 72-sector angular binning (5° each), Rest Drift tracking, and Deadzone calculation.
 */

export class HallEffectCircularityAnalyzer {
  public sectorCount: number;
  public degreesPerSector: number;
  public outerThreshold: number;
  public bins: (number | null)[];
  public restSamples: number[];
  public minStep: number;
  private prevX: number | null = null;
  private prevY: number | null = null;

  constructor(sectorCount = 72, outerThreshold = 0.40) {
    this.sectorCount = sectorCount;
    this.degreesPerSector = 360 / sectorCount;
    this.outerThreshold = outerThreshold;
    this.bins = new Array(this.sectorCount).fill(null);
    this.restSamples = [];
    this.minStep = Infinity;
  }

  reset() {
    this.bins = new Array(this.sectorCount).fill(null);
    this.restSamples = [];
    this.minStep = Infinity;
    this.prevX = null;
    this.prevY = null;
  }

  processSample(x: number, y: number): { r: number; angle: number } {
    const r = Math.hypot(x, y);

    // Track minimum quantization step
    if (this.prevX !== null && this.prevY !== null) {
      const dx = Math.abs(x - this.prevX);
      const dy = Math.abs(y - this.prevY);
      if (dx > 0 && dx < this.minStep) this.minStep = dx;
      if (dy > 0 && dy < this.minStep) this.minStep = dy;
    }
    this.prevX = x;
    this.prevY = y;

    // Resting center sample
    if (r < 0.20) {
      this.restSamples.push(r);
    }

    // Outer radius tracking
    const angle = (Math.atan2(y, x) * (180 / Math.PI) + 360) % 360;
    if (r >= this.outerThreshold) {
      const binIdx = Math.floor(angle / this.degreesPerSector) % this.sectorCount;
      if (this.bins[binIdx] === null || r > (this.bins[binIdx] as number)) {
        this.bins[binIdx] = r;
      }
    }

    return { r, angle };
  }

  computeReport(): {
    circularityErrorPercent: number | null;
    restDriftPercent: number | null;
    recommendedDeadzonePercent: number | null;
    grade: 'A' | 'B' | 'C' | 'F' | null;
    sectorPoints: number[];
    sampledBins: number;
  } {
    let sampledBins = 0;
    let sumError = 0.0;
    const sectorPoints: number[] = [];

    for (let i = 0; i < this.sectorCount; i++) {
      const rMax = this.bins[i];
      if (rMax !== null) {
        sampledBins++;
        sumError += Math.abs(rMax - 1.0);
        sectorPoints.push(Number(rMax.toFixed(3)));
      } else {
        sectorPoints.push(1.0);
      }
    }

    const avgErrorPercent = sampledBins > 0 ? (sumError / sampledBins) * 100 : null;
    
    // Grading (null when no outer samples have been recorded yet)
    let grade: 'A' | 'B' | 'C' | 'F' | null = null;
    if (avgErrorPercent !== null) {
      if (avgErrorPercent < 2.5) grade = 'A';
      else if (avgErrorPercent <= 6.5) grade = 'B';
      else if (avgErrorPercent <= 12.0) grade = 'C';
      else grade = 'F';
    }

    // Rest drift calculation (null when no resting samples have been recorded yet)
    let restDriftPercent: number | null = null;
    let recommendedDeadzone: number | null = null;
    if (this.restSamples.length > 0) {
      const avgRest = this.restSamples.reduce((a, b) => a + b, 0) / this.restSamples.length;
      restDriftPercent = Number((avgRest * 100).toFixed(2));
      recommendedDeadzone = restDriftPercent <= 0.6 ? 0 : Math.floor(restDriftPercent) + 1;
    }

    return {
      circularityErrorPercent: avgErrorPercent !== null ? Number(avgErrorPercent.toFixed(2)) : null,
      restDriftPercent,
      recommendedDeadzonePercent: recommendedDeadzone,
      grade,
      sectorPoints,
      sampledBins
    };
  }
}
