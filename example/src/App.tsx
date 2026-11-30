import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  ClockPicker,
  DurationDial,
  WheelPicker,
  formatClock,
  type ClockTime,
  type HapticsCallback,
} from '@asaddevworld/pickers';

const colors = {
  bg: '#0F1115',
  card: '#181B22',
  border: '#262A33',
  text: '#F3F4F6',
  muted: '#9AA0AB',
  accent: '#6C8CFF',
};

const haptics: HapticsCallback = (event) => {
  if (event === 'tick') {
    Haptics.selectionAsync().catch(() => undefined);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined
    );
  }
};

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.hint}>{hint}</Text>
      {children}
    </View>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      style={[styles.toggle, value && styles.toggleOn]}
    >
      <Text style={[styles.toggleText, value && styles.toggleTextOn]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Home() {
  const insets = useSafeAreaInsets();
  const [weight, setWeight] = useState(72);
  const [expanded, setExpanded] = useState(false);
  const [time, setTime] = useState<ClockTime>({ hours: 9, minutes: 30 });
  const [use24, setUse24] = useState(false);
  const [hours, setHours] = useState(4);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Text style={styles.heading}>rn-pickers</Text>
      <Text style={styles.sub}>
        Three pickers, one gesture engine. Drag any of them.
      </Text>

      <Section
        title="Wheel"
        hint={`Ruler with momentum and snapping. Settled: ${weight} kg`}
      >
        <WheelPicker
          value={weight}
          min={30}
          max={200}
          step={1}
          majorEvery={10}
          unit="kg"
          expanded={expanded}
          haptics={haptics}
          onChangeEnd={setWeight}
          theme={{ background: colors.card }}
        />
        <Toggle
          label={expanded ? 'Expanded ticks' : 'Compact ticks'}
          value={expanded}
          onChange={setExpanded}
        />
      </Section>

      <Section
        title="Clock"
        hint={`Drag a hand, or scrub the strip. Settled: ${formatClock(time.hours * 60 + time.minutes, use24)}`}
      >
        <ClockPicker
          value={time}
          onChangeEnd={setTime}
          use24Hour={use24}
          haptics={haptics}
          theme={{ background: colors.card }}
        />
        <Toggle
          label={use24 ? '24-hour' : '12-hour'}
          value={use24}
          onChange={setUse24}
        />
      </Section>

      <Section title="Dial" hint={`Drag around the ring. Settled: ${hours} h`}>
        <View style={styles.centre}>
          <DurationDial
            value={hours}
            min={1}
            max={12}
            unit="h"
            haptics={haptics}
            onChangeEnd={setHours}
          />
        </View>
      </Section>
    </ScrollView>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Home />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 20, gap: 14 },
  heading: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  sub: { fontSize: 15, color: colors.muted, marginBottom: 4 },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  hint: { fontSize: 13, color: colors.muted },
  centre: { alignItems: 'center' },
  toggle: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.bg,
  },
  toggleOn: { backgroundColor: colors.accent },
  toggleText: { color: colors.muted, fontWeight: '600' },
  toggleTextOn: { color: '#fff' },
});
