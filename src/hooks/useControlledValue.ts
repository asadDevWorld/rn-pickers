import { useCallback, useEffect, useRef } from 'react';
import {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import type { HapticsCallback } from '../types';

export const PICKER_SPRING = { damping: 30, stiffness: 320, mass: 1 };

interface Options {
  value: number | undefined;
  defaultValue: number;
  onChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  haptics?: HapticsCallback;
  /** Quantise a raw value to a legal one. Must be a worklet. */
  quantise: (raw: number) => number;
}

export interface Controlled {
  /** The live, possibly fractional, value on the UI thread. */
  live: SharedValue<number>;
  dragging: SharedValue<boolean>;
  /** Call from JS to set the value with an animation. */
  setValue: (value: number) => void;
  /** Call from a worklet when a gesture settles. */
  settle: (value: number) => void;
}

/**
 * Shared engine: holds the live value, syncs the controlled prop into it, reports step
 * crossings with onChange and haptics, and reports the final value with onChangeEnd.
 */
export function useControlledValue({
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  haptics,
  quantise,
}: Options): Controlled {
  const live = useSharedValue(value ?? defaultValue);
  const dragging = useSharedValue(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onChangeEndRef = useRef(onChangeEnd);
  onChangeEndRef.current = onChangeEnd;
  const hapticsRef = useRef(haptics);
  hapticsRef.current = haptics;

  const notifyChange = useCallback((v: number) => {
    onChangeRef.current?.(v);
    hapticsRef.current?.('tick');
  }, []);
  const notifyEnd = useCallback((v: number) => {
    onChangeEndRef.current?.(v);
    hapticsRef.current?.('settle');
  }, []);

  useEffect(() => {
    if (
      value !== undefined &&
      !dragging.value &&
      quantise(live.value) !== value
    ) {
      live.value = withSpring(value, PICKER_SPRING);
    }
  }, [value, live, dragging, quantise]);

  useAnimatedReaction(
    () => quantise(live.value),
    (current, previous) => {
      if (previous !== null && current !== previous && dragging.value) {
        runOnJS(notifyChange)(current);
      }
    }
  );

  const setValue = useCallback(
    (v: number) => {
      const q = quantise(v);
      live.value = withSpring(q, PICKER_SPRING);
      onChangeRef.current?.(q);
      onChangeEndRef.current?.(q);
    },
    [live, quantise]
  );

  const settle = useCallback(
    (v: number) => {
      'worklet';
      runOnJS(notifyEnd)(v);
    },
    [notifyEnd]
  );

  return { live, dragging, setValue, settle };
}
