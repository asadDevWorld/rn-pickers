import type { PickerTheme } from './types';

export const DEFAULT_THEME: Required<PickerTheme> = {
  tint: '#6C8CFF',
  track: 'rgba(128,128,128,0.35)',
  text: '#F3F4F6',
  background: 'transparent',
};

export function resolveTheme(theme?: PickerTheme): Required<PickerTheme> {
  return { ...DEFAULT_THEME, ...stripUndefined(theme ?? {}) };
}

function stripUndefined<T extends object>(obj: T): T {
  const out = {} as T;
  for (const key of Object.keys(obj) as (keyof T)[]) {
    if (obj[key] !== undefined) {
      out[key] = obj[key];
    }
  }
  return out;
}
