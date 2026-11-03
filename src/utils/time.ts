export const DAY_MINUTES = 24 * 60;

export interface ClockTime {
  hours: number;
  minutes: number;
}

export function toMinutes(t: ClockTime): number {
  return (
    (((t.hours * 60 + t.minutes) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES
  );
}

export function toTime(total: number): ClockTime {
  const m = ((Math.round(total) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return { hours: Math.floor(m / 60), minutes: m % 60 };
}

/** Format minutes since midnight as "9:05 AM" or "09:05". */
export function formatClock(total: number, use24Hour: boolean): string {
  'worklet';
  const m = ((Math.round(total) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const pad = mm < 10 ? `0${mm}` : `${mm}`;
  if (use24Hour) {
    return `${h24 < 10 ? '0' : ''}${h24}:${pad}`;
  }
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${pad} ${h24 < 12 ? 'AM' : 'PM'}`;
}
