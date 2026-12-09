/**
 * Authoritative camera mathematics for the playbook canvas.
 *
 * One coordinate model shared by desktop (KnowledgeCanvas + page) and mobile
 * (MobileShell radial map): the camera is { x, y, zoom } where (x, y) is the
 * WORLD point rendered at the viewport centre and `zoom` is world→screen
 * scale. Screen transform (see KnowledgeCanvas worldTransform):
 *   screen = viewportCentre + (world - camera) * zoom
 *   world  = camera + (screen - viewportCentre) / zoom
 *
 * Pure functions only — no React, no DOM — so every input path (wheel,
 * pinch, buttons, keyboard, programmatic focus) goes through the same
 * limits, anchoring and interpolation, and the math is unit-testable.
 */

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface ViewportSize {
  w: number;
  h: number;
}

export function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Desktop zoom limits relative to the current fit zoom. Single source of truth. */
export function zoomRange(fitZoom: number): { min: number; max: number } {
  return {
    min: Math.max(0.22, fitZoom * 0.55),
    max: Math.max(2.6, fitZoom * 3.8),
  };
}

/** Clamp a focus ("fly to") zoom: fit-relative multiplier, never beyond manual limits. */
export function focusZoom(fitZoom: number, multiplier: number): number {
  const { min, max } = zoomRange(fitZoom);
  return clampNum(fitZoom * multiplier, min, max);
}

/**
 * Convert a wheel deltaY to a multiplicative zoom factor.
 * Magnitude-proportional (exponential), so the total zoom depends on total
 * scroll distance, not event count — precision wheels, notched wheels,
 * trackpads and ctrl+wheel trackpad pinch all behave consistently.
 * deltaMode: 0 = pixels, 1 = lines, 2 = pages (DOM WheelEvent convention).
 */
const WHEEL_K = 0.0012;
export function wheelFactor(deltaY: number, deltaMode: number): number {
  const scale = deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1;
  return Math.exp(-deltaY * scale * WHEEL_K);
}

/**
 * Zoom by `factor` while keeping the world point under `anchor` (screen px
 * relative to the viewport top-left) fixed on screen. Shared by wheel
 * (anchor = cursor) and pinch (anchor = finger midpoint).
 */
export function zoomAtPoint(
  cam: CameraState,
  anchor: { x: number; y: number },
  size: ViewportSize,
  factor: number,
  range: { min: number; max: number },
): CameraState {
  const nextZoom = clampNum(cam.zoom * factor, range.min, range.max);
  const offX = anchor.x - size.w / 2;
  const offY = anchor.y - size.h / 2;
  const wx = cam.x + offX / cam.zoom;
  const wy = cam.y + offY / cam.zoom;
  return {
    x: wx - offX / nextZoom,
    y: wy - offY / nextZoom,
    zoom: nextZoom,
  };
}

/** Pan by a screen-space pixel delta (content follows the pointer). */
export function panBy(
  cam: CameraState,
  dxPx: number,
  dyPx: number,
  bounds?: { minX: number; maxX: number; minY: number; maxY: number },
): CameraState {
  const x = cam.x - dxPx / cam.zoom;
  const y = cam.y - dyPx / cam.zoom;
  if (!bounds) return { x, y, zoom: cam.zoom };
  return {
    x: clampNum(x, bounds.minX, bounds.maxX),
    y: clampNum(y, bounds.minY, bounds.maxY),
    zoom: cam.zoom,
  };
}

/**
 * Interpolate between two camera states at eased t in [0, 1].
 * Zoom interpolates geometrically (log-space) so scale changes feel uniform
 * and match multiplicative gestures; x/y interpolate linearly. Zoom and
 * translation are therefore always animated together as one transition.
 */
export function interpolateCamera(a: CameraState, b: CameraState, t: number): CameraState {
  const tt = clampNum(t, 0, 1);
  const zoom = Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * tt);
  return {
    x: a.x + (b.x - a.x) * tt,
    y: a.y + (b.y - a.y) * tt,
    zoom,
  };
}

export interface WheelZoomIntent {
  anchor: { x: number; y: number };
  size: ViewportSize;
  factor: number;
}

/**
 * Frame-rate independent damping factor for glide-to-target motion
 * (wheel/button zoom): each frame closes (1 - e^(-dt/tau)) of the remaining
 * distance — exponential approach, critically damped feel, continuous under
 * interruptions because it always retargets from the current pose.
 */
export function dampFactor(dtMs: number, tauMs = 90): number {
  const dt = Math.min(Math.max(dtMs, 0), 100);
  return 1 - Math.exp(-dt / tauMs);
}

/** Polar angle (clockwise from 12 o'clock, matching geometry.ts) of a world point around the hub. */
export function angleOfPoint(x: number, y: number): number {
  return Math.atan2(x, -y);
}

/** Shortest signed angular delta from `from` to `to`, in (-π, π]. */
export function normAngleDelta(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/** True when two camera states are visually indistinguishable (skip animation). */
export function cameraNear(a: CameraState, b: CameraState): boolean {
  return (
    Math.abs(a.x - b.x) < 24 &&
    Math.abs(a.y - b.y) < 24 &&
    Math.abs(a.zoom - b.zoom) / Math.max(a.zoom, 0.0001) < 0.04
  );
}
