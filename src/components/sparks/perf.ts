// FPS sampler with hysteresis. The engine asks `shouldThrottle()` each
// frame; if frame times stay above a threshold for ~1s we recommend
// dropping particle count. We hand back to "full" only after sustained
// recovery so the count doesn't oscillate.

const TARGET_FPS = 50;
const RECOVERY_FPS = 56;
const SAMPLE_WINDOW = 60; // frames

export class FpsSampler {
  private samples: number[] = [];
  private lastT = 0;
  private throttled = false;

  tick(now: number): { fps: number; throttled: boolean } {
    if (this.lastT > 0) {
      const dt = now - this.lastT;
      if (dt > 0 && dt < 200) {
        this.samples.push(dt);
        if (this.samples.length > SAMPLE_WINDOW) this.samples.shift();
      }
    }
    this.lastT = now;

    if (this.samples.length < 20) return { fps: 60, throttled: this.throttled };

    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    const fps = 1000 / avg;

    if (!this.throttled && fps < TARGET_FPS) this.throttled = true;
    else if (this.throttled && fps > RECOVERY_FPS) this.throttled = false;

    return { fps, throttled: this.throttled };
  }

  reset() {
    this.samples = [];
    this.lastT = 0;
    this.throttled = false;
  }
}

// User has expressed "reduce motion" → respect it.
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
