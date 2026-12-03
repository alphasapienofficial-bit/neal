# Revybe (React Native)

Habits and to-dos, a focus timer, workouts and food, in React Native 0.81, with RevenueCat for Revybe Pro and Notifee for reminders.

- **Build:** every push to this `react-native` branch builds a debug APK on GitHub, published on the `apk-rn` branch and under Releases. Locally: `npm install` then `npm run android:apk`.
- **Release:** see [`release/RELEASE.md`](release/RELEASE.md) for RevenueCat, signing, Play Console and the checklist.
- **Keyboard:** inputs use `react-native-keyboard-controller`: sheets lift above the keyboard and scroll the focused field into view.
- **Text:** all static text is in `src/constants/content.ts`.

The `android/` folder is generated on each build by `scripts/build.mjs` from the React Native template, then `scripts/prepare-android.mjs` applies the icon, splash, permissions, fonts and signing.
