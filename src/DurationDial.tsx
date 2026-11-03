import { useCallback, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  Canvas,
  Circle,
  Group,
  Path,
  Skia,
  Text as SkiaText,
  matchFont,
} from '@shopify/react-native-skia';
import {
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { PICKER_SPRING, useControlledValue } from './hooks/useControlledValue';
import { LiveText } from './LiveText';
import { resolveTheme } from './theme';
import type { PickerBaseProps } from './types';
import {
  angleDelta,
  angleFromCentre,
  clamp,
  countSteps,
  formatNumber,
  snap,
  toRadians,
} from './utils/math';

export interface DurationDialProps extends PickerBaseProps {
  min?: number;
  max?: number;
  step?: number;
  /** Diameter in px. Default 260. */
  size?: number;
  /** Shown after the centre value. */
  unit?: string;
  /** Ring thickness. Default 14. */
  thickness?: number;
  /** Custom centre label. Must be a worklet. */
  formatLabel?: (value: number) => string;
}

const labelFont = matchFont({
  fontFamily: Platform.select({ ios: 'Helvetica', default: 'sans-serif' }),
  fontSize: 12,
  fontWeight: 'bold',
});

export function DurationDial({
  value,
  defaultValue,
  min = 1,
  max = 12,
  step = 1,
  size = 260,
  unit,
  thickness = 14,
  formatLabel,
  onChange,
  onChangeEnd,
  haptics,
  theme,
  accessibilityLabel,
}: DurationDialProps) {
  const colors = resolveTheme(theme);
  const c = size / 2;
  const radius = c - thickness / 2 - 28;
  const steps = countSteps(min, max, step);
  const slots = steps + 1;

  const quantise = useCallback(
    (raw: number) => {
      'worklet';
      return snap(clamp(raw, min, max), min, step);
    },
    [min, max, step]
  );

  const { live, dragging, setValue, settle } = useControlledValue({
    value,
    defaultValue: defaultValue ?? min,
    onChange,
    onChangeEnd,
    haptics,
    quantise,
  });

  // Angle of a value: the first slot sits one slot past the top, the last slot sits at the top.
  const angleOf = useCallback(
    (v: number) => {
      'worklet';
      const slot = (v - min) / step + 1;
      return (slot / slots) * 360;
    },
    [min, step, slots]
  );

  const lastAngle = useSharedValue(0);
  const accumulated = useSharedValue(0);

  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      cancelAnimation(live);
      dragging.value = true;
      lastAngle.value = angleFromCentre(e.x, e.y, c, c);
      accumulated.value = angleOf(live.value);
    },
    onUpdate: (e) => {
      'worklet';
      const angle = angleFromCentre(e.x, e.y, c, c);
      const delta = angleDelta(lastAngle.value, angle);
      lastAngle.value = angle;
      const maxAngle = 360;
      const minAngle = 360 / slots;
      accumulated.value = clamp(
        accumulated.value + delta,
        minAngle - 20,
        maxAngle + 20
      );
      const raw =
        min +
        ((clamp(accumulated.value, minAngle, maxAngle) / 360) * slots - 1) *
          step;
      live.value = clamp(raw, min, max);
    },
    onDeactivate: () => {
      'worklet';
      dragging.value = false;
      const target = quantise(live.value);
      live.value = withSpring(target, PICKER_SPRING, (finished) => {
        if (finished) {
          settle(target);
        }
      });
    },
  });

  const arcPath = useDerivedValue(() => {
    const sweep = angleOf(live.value);
    return Skia.PathBuilder.Make()
      .arcToOval(
        { x: c - radius, y: c - radius, width: radius * 2, height: radius * 2 },
        -90,
        Math.max(0.01, Math.min(359.99, sweep)),
        true
      )
      .build();
  });

  const thumb = useDerivedValue(() => {
    const a = toRadians(angleOf(live.value) - 90);
    return { x: c + radius * Math.cos(a), y: c + radius * Math.sin(a) };
  });
  const thumbX = useDerivedValue(() => thumb.value.x);
  const thumbY = useDerivedValue(() => thumb.value.y);

  const label = useDerivedValue(() => {
    const q = quantise(live.value);
    const text = formatLabel ? formatLabel(q) : formatNumber(q, step);
    return unit ? `${text} ${unit}` : text;
  });

  const ticks = useMemo(() => {
    const list: {
      x: number;
      y: number;
      lx: number;
      ly: number;
      text: string;
    }[] = [];
    for (let i = 1; i <= slots; i++) {
      const v = min + (i - 1) * step;
      const a = toRadians((i / slots) * 360 - 90);
      const outer = c - 8;
      const text = formatLabel ? formatLabel(v) : formatNumber(v, step);
      const w = labelFont ? labelFont.measureText(text).width : 0;
      list.push({
        x: c + (radius + thickness / 2 + 6) * Math.cos(a),
        y: c + (radius + thickness / 2 + 6) * Math.sin(a),
        lx: c + outer * Math.cos(a) - w / 2,
        ly: c + outer * Math.sin(a) + 4,
        text,
      });
    }
    return list;
  }, [slots, min, step, c, radius, thickness, formatLabel]);

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel ?? 'Duration dial'}
      accessibilityActions={[
        { name: 'increment', label: 'Increase' },
        { name: 'decrement', label: 'Decrease' },
      ]}
      onAccessibilityAction={(e) => {
        const current = quantise(live.value);
        if (e.nativeEvent.actionName === 'increment') {
          setValue(Math.min(max, current + step));
        } else if (e.nativeEvent.actionName === 'decrement') {
          setValue(Math.max(min, current - step));
        }
      }}
    >
      <GestureDetector gesture={pan}>
        <View style={{ width: size, height: size }}>
          <Canvas style={{ width: size, height: size }}>
            <Circle
              cx={c}
              cy={c}
              r={radius}
              color={colors.track}
              style="stroke"
              strokeWidth={thickness}
            />
            <Path
              path={arcPath}
              color={colors.tint}
              style="stroke"
              strokeWidth={thickness}
              strokeCap="round"
            />
            <Group>
              {ticks.map((t, i) => (
                <Circle
                  key={i}
                  cx={t.x}
                  cy={t.y}
                  r={1.5}
                  color={colors.track}
                />
              ))}
              {labelFont
                ? ticks.map((t, i) => (
                    <SkiaText
                      key={`l${i}`}
                      x={t.lx}
                      y={t.ly}
                      text={t.text}
                      font={labelFont}
                      color={colors.text}
                      opacity={0.6}
                    />
                  ))
                : null}
            </Group>
            <Circle
              cx={thumbX}
              cy={thumbY}
              r={thickness / 2 + 6}
              color={colors.tint}
            />
            <Circle
              cx={thumbX}
              cy={thumbY}
              r={thickness / 2 + 1}
              color="#ffffff"
            />
          </Canvas>
          <View style={styles.centre} pointerEvents="none">
            <LiveText
              text={label}
              style={[styles.value, { color: colors.text }]}
            />
          </View>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { fontSize: 44, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
