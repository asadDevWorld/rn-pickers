import { useCallback, useMemo, useState } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  Canvas,
  Group,
  LinearGradient,
  Rect,
  RoundedRect,
  Text as SkiaText,
  matchFont,
  vec,
} from '@shopify/react-native-skia';
import {
  ReduceMotion,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { PICKER_SPRING, useControlledValue } from './hooks/useControlledValue';
import { LiveText } from './LiveText';
import { resolveTheme } from './theme';
import type { PickerBaseProps } from './types';
import {
  clamp,
  countSteps,
  formatNumber,
  rubberBand,
  snap,
  withAlpha,
} from './utils/math';

export interface WheelPickerProps extends PickerBaseProps {
  min?: number;
  max?: number;
  step?: number;
  /** Every n-th tick is taller and labelled. Default 10. */
  majorEvery?: number;
  /** Shown after the live value. */
  unit?: string;
  /** Wider spacing between ticks. Default false. */
  expanded?: boolean;
  /** Custom label for the live value and the major ticks. Must be a worklet. */
  formatLabel?: (value: number) => string;
  /** Height of the ruler, px. Default 96. */
  height?: number;
  /** Hide the big live value above the ruler. Default false. */
  hideValue?: boolean;
}

const COMPACT_SPACING = 8;
const EXPANDED_SPACING = 16;
const MINOR_TICK = 14;
const MAJOR_TICK = 28;
const LABEL_SIZE = 13;

const font = matchFont({
  fontFamily: Platform.select({ ios: 'Helvetica', default: 'sans-serif' }),
  fontSize: LABEL_SIZE,
  fontWeight: 'bold',
});

export function WheelPicker({
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  majorEvery = 10,
  unit,
  expanded = false,
  formatLabel,
  height = 96,
  hideValue = false,
  onChange,
  onChangeEnd,
  haptics,
  theme,
  accessibilityLabel,
}: WheelPickerProps) {
  const colors = resolveTheme(theme);
  const [width, setWidth] = useState(0);
  const steps = countSteps(min, max, step);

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

  const spacing = useSharedValue(expanded ? EXPANDED_SPACING : COMPACT_SPACING);
  useMemo(() => {
    spacing.value = withTiming(expanded ? EXPANDED_SPACING : COMPACT_SPACING, {
      duration: 260,
      reduceMotion: ReduceMotion.System,
    });
  }, [expanded, spacing]);

  const startValue = useSharedValue(0);

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    onBegin: () => {
      'worklet';
      cancelAnimation(live);
      startValue.value = live.value;
      dragging.value = true;
    },
    onUpdate: (e) => {
      'worklet';
      const perPx = step / spacing.value;
      let next = startValue.value - e.translationX * perPx;
      if (next < min) {
        next = min - rubberBand(min - next, max - min);
      } else if (next > max) {
        next = max + rubberBand(next - max, max - min);
      }
      live.value = next;
    },
    onDeactivate: (e) => {
      'worklet';
      dragging.value = false;
      const perPx = step / spacing.value;
      const projected = live.value - e.velocityX * perPx * 0.12;
      const target = quantise(projected);
      live.value = withSpring(
        target,
        { ...PICKER_SPRING, velocity: -e.velocityX * perPx },
        (finished) => {
          if (finished) {
            settle(target);
          }
        }
      );
    },
  });

  const translateX = useDerivedValue(
    () => width / 2 - ((live.value - min) / step) * spacing.value
  );
  const transform = useDerivedValue(() => [{ translateX: translateX.value }]);

  const label = useDerivedValue(() => {
    const q = quantise(live.value);
    const text = formatLabel ? formatLabel(q) : formatNumber(q, step);
    return unit ? `${text} ${unit}` : text;
  });

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setWidth(Math.round(e.nativeEvent.layout.width));
  }, []);

  const ticks = useMemo(() => {
    const list: { i: number; major: boolean; text: string }[] = [];
    for (let i = 0; i <= steps; i++) {
      const major = i % majorEvery === 0;
      const v = min + i * step;
      list.push({
        i,
        major,
        text: major
          ? formatLabel
            ? formatLabel(v)
            : formatNumber(v, step)
          : '',
      });
    }
    return list;
  }, [steps, majorEvery, min, step, formatLabel]);

  const fadeColor =
    colors.background === 'transparent' ? '#000000' : colors.background;
  const fadeEdge = withAlpha(fadeColor, 1);
  const fadeClear = withAlpha(fadeColor, 0);
  const rulerTop = hideValue ? 0 : 44;
  const canvasHeight = rulerTop + height;

  return (
    <View
      style={styles.root}
      onLayout={onLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel ?? 'Value picker'}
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
      {!hideValue ? (
        <LiveText text={label} style={[styles.value, { color: colors.text }]} />
      ) : null}
      <GestureDetector gesture={pan}>
        <View style={{ height }}>
          {width > 0 ? (
            <Canvas style={{ width, height }}>
              <RoundedRect
                x={0}
                y={0}
                width={width}
                height={height}
                r={16}
                color={colors.background}
              />
              <Group transform={transform}>
                {ticks.map((t) => (
                  <TickMark
                    key={t.i}
                    index={t.i}
                    major={t.major}
                    text={t.text}
                    spacing={spacing}
                    height={height}
                    color={colors.track}
                    textColor={colors.text}
                  />
                ))}
              </Group>
              <Rect x={0} y={0} width={56} height={height}>
                <LinearGradient
                  start={vec(0, 0)}
                  end={vec(56, 0)}
                  colors={[fadeEdge, fadeClear]}
                />
              </Rect>
              <Rect x={width - 56} y={0} width={56} height={height}>
                <LinearGradient
                  start={vec(width - 56, 0)}
                  end={vec(width, 0)}
                  colors={[fadeClear, fadeEdge]}
                />
              </Rect>
              <RoundedRect
                x={width / 2 - 1.5}
                y={8}
                width={3}
                height={height - 34}
                r={1.5}
                color={colors.tint}
              />
            </Canvas>
          ) : null}
        </View>
      </GestureDetector>
      <View style={{ height: canvasHeight - height - rulerTop }} />
    </View>
  );
}

function TickMark({
  index,
  major,
  text,
  spacing,
  height,
  color,
  textColor,
}: {
  index: number;
  major: boolean;
  text: string;
  spacing: { value: number };
  height: number;
  color: string;
  textColor: string;
}) {
  const x = useDerivedValue(() => index * spacing.value);
  const tickHeight = major ? MAJOR_TICK : MINOR_TICK;
  const y = height / 2 - tickHeight / 2 - 6;
  const textX = useDerivedValue(() => {
    const w = font ? font.measureText(text).width : 0;
    return index * spacing.value - w / 2;
  });
  return (
    <Group>
      <Rect
        x={x}
        y={y}
        width={major ? 2 : 1}
        height={tickHeight}
        color={color}
      />
      {major && font ? (
        <SkiaText
          x={textX}
          y={height - 12}
          text={text}
          font={font}
          color={textColor}
        />
      ) : null}
    </Group>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%' },
  value: {
    fontSize: 32,
    fontWeight: '700',
    height: 44,
    fontVariant: ['tabular-nums'],
  },
});
