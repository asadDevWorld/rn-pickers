export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

/** Snap a value to the nearest multiple of `step` from `min`. */
export function snap(value: number, min: number, step: number): number {
  'worklet';
  return min + Math.round((value - min) / step) * step;
}

/** iOS-style resistance beyond a boundary. */
export function rubberBand(
  distance: number,
  dimension: number,
  coefficient = 0.55
): number {
  'worklet';
  if (distance <= 0 || dimension <= 0) {
    return 0;
  }
  return (1 - 1 / ((distance * coefficient) / dimension + 1)) * dimension;
}

/** Angle in degrees, 0 at the top, clockwise, for a point relative to a centre. */
export function angleFromCentre(
  x: number,
  y: number,
  cx: number,
  cy: number
): number {
  'worklet';
  const deg = (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
  return deg < 0 ? deg + 360 : deg;
}

export function toRadians(deg: number): number {
  'worklet';
  return (deg * Math.PI) / 180;
}

/** Shortest signed difference between two angles in degrees. */
export function angleDelta(from: number, to: number): number {
  'worklet';
  let d = to - from;
  while (d > 180) {
    d -= 360;
  }
  while (d < -180) {
    d += 360;
  }
  return d;
}

export function countSteps(min: number, max: number, step: number): number {
  'worklet';
  return Math.max(0, Math.floor((max - min) / step + 1e-9));
}

export function formatNumber(value: number, step: number): string {
  'worklet';
  const decimals = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step)));
  return value.toFixed(decimals);
}

/** Same colour with a different alpha. Accepts #RGB, #RRGGBB, #RRGGBBAA, rgb() and rgba(). */
export function withAlpha(color: string, alpha: number): string {
  const hex = color.trim();
  if (hex.startsWith('#')) {
    let h = hex.slice(1);
    if (h.length === 3) {
      h = h
        .split('')
        .map((c) => c + c)
        .join('');
    }
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  const match = hex.match(/rgba?\(([^)]+)\)/);
  if (match && match[1]) {
    const [r, g, b] = match[1].split(',').map((v) => v.trim());
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return color;
}
