import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DurationDial, WheelPicker } from '../index';

describe('pickers', () => {
  it('wheel picker exposes adjustable actions that step the value', () => {
    const onChangeEnd = jest.fn();
    render(
      <GestureHandlerRootView>
        <WheelPicker
          value={72}
          min={30}
          max={200}
          onChangeEnd={onChangeEnd}
          accessibilityLabel="Weight"
        />
      </GestureHandlerRootView>
    );
    const picker = screen.getByLabelText('Weight');
    fireEvent(picker, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onChangeEnd).toHaveBeenLastCalledWith(73);
    fireEvent(picker, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(onChangeEnd).toHaveBeenLastCalledWith(71);
  });

  it('duration dial stays inside its range through the actions', () => {
    const onChangeEnd = jest.fn();
    render(
      <GestureHandlerRootView>
        <DurationDial
          value={12}
          min={1}
          max={12}
          onChangeEnd={onChangeEnd}
          accessibilityLabel="Hours"
        />
      </GestureHandlerRootView>
    );
    fireEvent(screen.getByLabelText('Hours'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onChangeEnd).toHaveBeenLastCalledWith(12);
  });
});
