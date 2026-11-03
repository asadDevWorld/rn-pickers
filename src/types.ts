export interface PickerTheme {
  /** Needle, thumb, filled arc, active ticks. */
  tint?: string;
  /** Inactive ticks and rings. */
  track?: string;
  /** Labels. */
  text?: string;
  /** Face or ruler background. */
  background?: string;
}

export type HapticsCallback = (event: 'tick' | 'settle') => void;

export interface PickerBaseProps {
  /** Controlled value. */
  value?: number;
  /** Starting value when uncontrolled. */
  defaultValue?: number;
  /** Fires on every step crossed while dragging. */
  onChange?: (value: number) => void;
  /** Fires once the picker settles after a drag or momentum. */
  onChangeEnd?: (value: number) => void;
  /** Hook up expo-haptics or any haptics library. */
  haptics?: HapticsCallback;
  theme?: PickerTheme;
  /** Accessibility label for the whole picker. */
  accessibilityLabel?: string;
}
