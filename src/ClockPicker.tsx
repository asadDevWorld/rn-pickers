import { useCallback, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  Canvas,
  Circle,
  Group,
  Line,
  Text as SkiaText,
  matchFont,
  vec,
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
import { angleDelta, angleFromCentre, snap, toRadians } from './utils/math';
import {
  DAY_MINUTES as DAY,
  formatClock,
  toMinutes,
  toTime,
  type ClockTime,
} from './utils/time';
import { WheelPicker } from './WheelPicker';

export interface ClockPickerProps extends Omit<
  PickerBaseProps,
  'value' | 'defaultValue' | 'onChange' | 'onChangeEnd'
> {
  value?: ClockTime;
  defaultValue?: ClockTime;
  onChange?: (time: ClockTime) => void;
  onChangeEnd?: (time: ClockTime) => void;
  /** Diameter of the clock face. Default 240. */
  size?: number;
  /** Show hours as 0 to 23 in the strip. The face always has 12 numbers. Default false. */
  use24Hour?: boolean;
  /** Minute increments. Default 5. */
  minuteStep?: number;
  /** Hide the scrubbable time strip under the face. Default false. */
  hideStrip?: boolean;
}

const numberFont = matchFont({
  fontFamily: Platform.select({ ios: 'Helvetica', default: 'sans-serif' }),
  fontSize: 15,
  fontWeight: 'bold',
});

export function ClockPicker({
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  size = 240,
  use24Hour = false,
  minuteStep = 5,
  hideStrip = false,
  haptics,
  theme,
  accessibilityLabel,
}: ClockPickerProps) {
  const colors = resolveTheme(theme);
  const c = size / 2;
  const radius = c - 8;

  const quantise = useCallback(
    (raw: number) => {
      'worklet';
      return ((snap(raw, 0, minuteStep) % DAY) + DAY) % DAY;
    },
    [minuteStep]
  );

  const onChangeMinutes = useCallback(
    (m: number) => onChange?.(toTime(m)),
    [onChange]
  );
  const onChangeEndMinutes = useCallback(
    (m: number) => onChangeEnd?.(toTime(m)),
    [onChangeEnd]
  );

  const { live, dragging, setValue, settle } = useControlledValue({
    value: value ? toMinutes(value) : undefined,
    defaultValue: defaultValue ? toMinutes(defaultValue) : 9 * 60,
    onChange: onChangeMinutes,
    onChangeEnd: onChangeEndMinutes,
    haptics,
    quantise,
  });

  const activeHand = useSharedValue<'hour' | 'minute'>('minute');
  const lastAngle = useSharedValue(0);

  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      cancelAnimation(live);
      dragging.value = true;
      const angle = angleFromCentre(e.x, e.y, c, c);
      const minuteAngle = ((live.value % 60) / 60) * 360;
      const hourAngle = (((live.value % 720) / 720) * 360) % 360;
      const dist = Math.hypot(e.x - c, e.y - c);
      const nearMinute = Math.abs(angleDelta(angle, minuteAngle));
      const nearHour = Math.abs(angleDelta(angle, hourAngle));
      activeHand.value =
        nearHour < nearMinute && dist < radius * 0.6 ? 'hour' : 'minute';
      lastAngle.value = angle;
    },
    onUpdate: (e) => {
      'worklet';
      const angle = angleFromCentre(e.x, e.y, c, c);
      const delta = angleDelta(lastAngle.value, angle);
      lastAngle.value = angle;
      const perDegree = activeHand.value === 'minute' ? 60 / 360 : 720 / 360;
      live.value = (((live.value + delta * perDegree) % DAY) + DAY) % DAY;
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

  const minuteTransform = useDerivedValue(() => [
    { rotate: toRadians(((live.value % 60) / 60) * 360) },
  ]);
  const hourTransform = useDerivedValue(() => [
    { rotate: toRadians(((live.value % 720) / 720) * 360) },
  ]);
  const label = useDerivedValue(() =>
    formatClock(quantise(live.value), use24Hour)
  );

  const numbers = useMemo(() => {
    const list: { x: number; y: number; text: string }[] = [];
    for (let i = 1; i <= 12; i++) {
      const a = toRadians((i / 12) * 360 - 90);
      const text = String(i);
      const w = numberFont ? numberFont.measureText(text).width : 0;
      list.push({
        x: c + (radius - 24) * Math.cos(a) - w / 2,
        y: c + (radius - 24) * Math.sin(a) + 5,
        text,
      });
    }
    return list;
  }, [c, radius]);

  const ticks = useMemo(() => {
    const list: {
      p1: { x: number; y: number };
      p2: { x: number; y: number };
      major: boolean;
    }[] = [];
    for (let i = 0; i < 60; i++) {
      const a = toRadians((i / 60) * 360 - 90);
      const major = i % 5 === 0;
      const inner = radius - (major ? 10 : 5);
      list.push({
        p1: { x: c + inner * Math.cos(a), y: c + inner * Math.sin(a) },
        p2: { x: c + radius * Math.cos(a), y: c + radius * Math.sin(a) },
        major,
      });
    }
    return list;
  }, [c, radius]);

  const stripFormat = useCallback(
    (v: number) => {
      'worklet';
      return formatClock(v, use24Hour);
    },
    [use24Hour]
  );

  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel ?? 'Time picker'}
      accessibilityActions={[
        { name: 'increment', label: 'Later' },
        { name: 'decrement', label: 'Earlier' },
      ]}
      onAccessibilityAction={(e) => {
        const current = quantise(live.value);
        setValue(
          current +
            (e.nativeEvent.actionName === 'increment'
              ? minuteStep
              : -minuteStep)
        );
      }}
    >
      <LiveText text={label} style={[styles.value, { color: colors.text }]} />
      <GestureDetector gesture={pan}>
        <View style={{ width: size, height: size }}>
          <Canvas style={{ width: size, height: size }}>
            <Circle
              cx={c}
              cy={c}
              r={radius}
              color={
                colors.background === 'transparent'
                  ? 'rgba(128,128,128,0.12)'
                  : colors.background
              }
            />
            <Circle
              cx={c}
              cy={c}
              r={radius}
              color={colors.track}
              style="stroke"
              strokeWidth={1}
            />
            {ticks.map((t, i) => (
              <Line
                key={i}
                p1={vec(t.p1.x, t.p1.y)}
                p2={vec(t.p2.x, t.p2.y)}
                color={colors.track}
                strokeWidth={t.major ? 2 : 1}
              />
            ))}
            {numberFont
              ? numbers.map((n) => (
                  <SkiaText
                    key={n.text}
                    x={n.x}
                    y={n.y}
                    text={n.text}
                    font={numberFont}
                    color={colors.text}
                  />
                ))
              : null}
            <Group origin={vec(c, c)} transform={hourTransform}>
              <Line
                p1={vec(c, c + 10)}
                p2={vec(c, c - radius * 0.5)}
                color={colors.text}
                strokeWidth={6}
                strokeCap="round"
              />
            </Group>
            <Group origin={vec(c, c)} transform={minuteTransform}>
              <Line
                p1={vec(c, c + 12)}
                p2={vec(c, c - radius * 0.78)}
                color={colors.tint}
                strokeWidth={4}
                strokeCap="round"
              />
            </Group>
            <Circle cx={c} cy={c} r={6} color={colors.tint} />
            <Circle cx={c} cy={c} r={2.5} color="#ffffff" />
          </Canvas>
        </View>
      </GestureDetector>
      {!hideStrip ? (
        <View style={styles.strip}>
          <WheelPicker
            value={quantise(live.value)}
            min={0}
            max={DAY - minuteStep}
            step={minuteStep}
            majorEvery={Math.max(1, Math.round(60 / minuteStep))}
            formatLabel={stripFormat}
            hideValue
            height={64}
            theme={theme}
            onChange={(m) => {
              live.value = m;
              onChangeMinutes(m);
            }}
            onChangeEnd={(m) => {
              live.value = m;
              onChangeEndMinutes(m);
            }}
            accessibilityLabel="Time strip"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', width: '100%' },
  value: {
    fontSize: 34,
    fontWeight: '700',
    height: 44,
    fontVariant: ['tabular-nums'],
  },
  strip: { width: '100%', marginTop: 12 },
});
