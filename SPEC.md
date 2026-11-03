# rn-pickers: behaviour spec

Written from the behaviour of three earlier demos (a ruler-style wheel picker, an analog clock time picker,
a circular duration dial) and from what production pickers need. Built from this document.

## Goal

Three pickers that share one gesture and snapping engine:

1. `WheelPicker`: a horizontal ruler. Drag to move the ruler under a fixed centre needle; the value
   animates as you drag and snaps to the nearest tick on release. Ticks every `step`, taller ticks every
   `majorEvery`. Supports min, max, step, unit label, haptic tick, and a compact/expanded tick spacing.
2. `ClockPicker`: an analog clock face drawn with Skia. Drag the minute or hour hand to set the time, or
   scrub a horizontal time strip under the clock. 12 or 24 hour display. Returns a `Date` or `{hours,
   minutes}`.
3. `DurationDial`: a circular dial. Drag around the ring to set a value from `min` to `max` (default 1 to
   12), with a thumb, a filled arc, tick marks and a big centre label. Supports steps and wrapping off.

All three: controlled (`value`, `onChange`) and uncontrolled (`defaultValue`, `onChangeEnd`), haptic tick
callback on each step, reduced motion, accessibility (adjustable role with increment / decrement
actions), theming via props.

## Public API

```tsx
<WheelPicker value={72} min={30} max={200} step={1} majorEvery={10} unit="kg"
  onChange={(v) => ...} onChangeEnd={(v) => ...} haptics={fn} width={320} expanded={false} />

<ClockPicker value={{ hours: 9, minutes: 30 }} onChange={...} size={240} use24Hour={false}
  minuteStep={5} haptics={fn} />

<DurationDial value={4} min={1} max={12} step={1} onChange={...} size={260} unit="h" haptics={fn} />
```

Theme props on each: `tint`, `track`, `text`, `background`.

## Behaviour

Wheel: tick spacing 8 px (compact) or 16 px (expanded), animated when `expanded` changes. Drag follows the
finger 1:1; release snaps to the nearest tick with a spring and momentum (velocity projects the target).
Edges rubber-band. The centre value label shows the live value during the drag (rounded to `step`).

Clock: hands are Skia paths. Dragging near the minute hand moves it in `minuteStep` increments and rolls
the hour hand with it. Dragging near the hour hand moves hours. The strip under the clock lists times in
`minuteStep` increments; scrubbing it animates the hands to the time under the centre.

Dial: the thumb follows the finger's angle around the centre; the arc fills from the start angle to the
thumb; the value is quantised to `step`. The dial does not wrap past max or below min: it rubber-bands.

Haptic: the `haptics` callback fires once per step crossed.

## Example app

One screen with the three pickers, each showing its live value, and toggles for expanded (wheel) and
24-hour (clock).
