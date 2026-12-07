import React, { useEffect, useState } from 'react';
import { AppRegistry, View } from 'react-native';
import notifee, { EventType } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setTheme, THEME_KEY } from './src/constants/theme';
import { name } from './app.json';

// Done and Snooze tapped on a reminder while the app is closed
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.ACTION_PRESS) await require('./src/api/notifications').handleBackgroundAction(detail);
});

// The saved theme is read first, then the app's screens load, so every style is built in that theme.
let App = null;
function Root() {
  const [ready, setReady] = useState(!!App);
  useEffect(() => {
    if (App) return;
    AsyncStorage.getItem(THEME_KEY).catch(() => null).then((t) => {
      setTheme(t);
      App = require('./src/App').default;
      setReady(true);
    });
  }, []);
  return ready ? React.createElement(App) : React.createElement(View, { style: { flex: 1, backgroundColor: '#000' } });
}

AppRegistry.registerComponent(name, () => Root);
