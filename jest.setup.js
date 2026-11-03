/* global jest */
// Gesture Handler's Jest mock asks Worklets for the UI runtime, which the web build used
// under Jest does not provide. Returning undefined keeps the rest of the mock working.
jest.mock('react-native-worklets', () => {
  const actual = jest.requireActual('react-native-worklets');
  return { ...actual, getUIRuntimeHolder: () => undefined };
});
// Skia needs a native module or CanvasKit under Jest. The pickers' tests only exercise
// layout and accessibility, so a light stand-in is enough: every component renders a View,
// paths are no-ops, and the system font lookup returns null.
jest.mock('@shopify/react-native-skia', () => {
  const { View } = jest.requireActual('react-native');
  const path = () => ({
    addArc: () => path(),
    arcToOval: () => path(),
    moveTo: () => path(),
    lineTo: () => path(),
    close: () => path(),
  });
  return new Proxy(
    {
      Skia: {
        Path: { Make: path },
        PathBuilder: {
          Make: () => {
            const builder = {};
            for (const name of [
              'arcToOval',
              'addArc',
              'moveTo',
              'lineTo',
              'close',
              'addOval',
              'addRect',
            ]) {
              builder[name] = () => builder;
            }
            builder.build = path;
            builder.detach = path;
            return builder;
          },
        },
      },
      vec: (x, y) => ({ x, y }),
      matchFont: () => null,
      useFont: () => null,
    },
    { get: (target, prop) => (prop in target ? target[prop] : View) }
  );
});
require('react-native-reanimated').setUpTests();
require('react-native-gesture-handler/jestSetup');
