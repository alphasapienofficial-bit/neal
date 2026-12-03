// The worklets plugin must stay last. Reanimated (used by the keyboard library) needs it.
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-worklets/plugin'],
};
