import { describe, expect, it } from '@jest/globals';
import {
  angleDelta,
  angleFromCentre,
  clamp,
  countSteps,
  formatNumber,
  rubberBand,
  snap,
} from '../utils/math';
import { formatClock } from '../utils/time';

describe('math helpers', () => {
  it('snaps to the step grid from min', () => {
    expect(snap(72.4, 30, 1)).toBe(72);
    expect(snap(2.3, 0, 0.5)).toBe(2.5);
    expect(snap(7, 1, 3)).toBe(7);
    expect(snap(8, 1, 3)).toBe(7);
  });

  it('clamps and counts steps', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(countSteps(30, 200, 1)).toBe(170);
    expect(countSteps(0, 1, 0.1)).toBe(10);
  });

  it('measures angles from the top, clockwise', () => {
    expect(angleFromCentre(50, 0, 50, 50)).toBeCloseTo(0);
    expect(angleFromCentre(100, 50, 50, 50)).toBeCloseTo(90);
    expect(angleFromCentre(50, 100, 50, 50)).toBeCloseTo(180);
    expect(angleFromCentre(0, 50, 50, 50)).toBeCloseTo(270);
    expect(angleDelta(350, 10)).toBe(20);
    expect(angleDelta(10, 350)).toBe(-20);
  });

  it('rubber-bands with diminishing returns', () => {
    expect(rubberBand(0, 100)).toBe(0);
    expect(rubberBand(50, 100)).toBeLessThan(50);
    expect(rubberBand(10000, 100)).toBeLessThan(100);
  });

  it('formats numbers by step and clock times by mode', () => {
    expect(formatNumber(72, 1)).toBe('72');
    expect(formatNumber(2.5, 0.5)).toBe('2.5');
    expect(formatClock(9 * 60 + 5, false)).toBe('9:05 AM');
    expect(formatClock(0, false)).toBe('12:00 AM');
    expect(formatClock(13 * 60 + 30, true)).toBe('13:30');
    expect(formatClock(1500, true)).toBe('01:00');
  });
});
