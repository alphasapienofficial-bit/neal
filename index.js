import './src/theme/mode'; // light mode: must load before any screen
import { AppRegistry } from 'react-native';
import notifee, { EventType } from '@notifee/react-native';
import App from './src/App';
import { handleBackgroundAction } from './src/api/notifications';
import { name } from './app.json';

// Done and Snooze tapped on a reminder while the app is closed
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.ACTION_PRESS) await handleBackgroundAction(detail);
});

AppRegistry.registerComponent(name, () => App);
