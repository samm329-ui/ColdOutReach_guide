/**
 * Centralized motion configuration for Cold Calling Playbook.
 * Every duration, easing curve, and camera interpolation curve lives here
 * so desktop and mobile share one coherent, restrained motion language.
 */

export const MOTION = {
  duration: {
    buttonMs: 180,
    iconMs: 220,
    cardEnterMs: 300,
    cardExitMs: 340,
    sheetSnapMs: 420,
    cameraNavMs: 800,
    cameraFocusMs: 700,
    cameraRegionMs: 650,
    cameraZoomMs: 400,
    connectionDrawMs: 600,
    drawerMs: 320,
    ambientOrbitSec: 140,
    ambientBreathSec: 12,
  },
  easing: {
    out: "cubic-bezier(0.25, 0.1, 0.25, 1)",
    inOut: "cubic-bezier(0.45, 0, 0.2, 1)",
    sheet: "cubic-bezier(0.25, 0.1, 0.25, 1)",
  },
} as const;

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

/**
 * Smootherstep (quintic) ease-in-out for camera flights: zero velocity AND
 * zero acceleration at both ends, peak velocity ~1.9x average (vs ~4x for
 * quartic) — long flights accelerate/decelerate gently instead of rushing
 * mid-flight, which reads as a discrete lurch.
 */
export function easeInOutSmoother(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}
