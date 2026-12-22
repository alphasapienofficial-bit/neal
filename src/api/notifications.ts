// Everything that talks to Notifee: habit and to-do reminders, and the focus timer alert.
import notifee, { AlarmType, AndroidCategory, AndroidImportance, AndroidNotificationSetting, AndroidVisibility, AuthorizationStatus, EventDetail, TimestampTrigger, TriggerType } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { content } from '../constants/content';
import { HabitsData } from '../constants/types';
import { readHabits, toggle, upcoming } from '../helpers/habits';
import { KEYS } from '../store/storage';


const CHANNEL = 'revybe-reminders';
const FOCUS_ID = 'focus-timer';
const BUZZ = [300, 500, 300, 500];
const SNOOZE_MIN = 30;

async function createChannel() {
  await notifee.createChannel({
    id: CHANNEL,
    name: content.notify.channel,
    description: content.notify.channelDesc,
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'default',
    vibration: true,
    vibrationPattern: BUZZ,
    lights: true,
    lightColor: '#F7F7F7',
  });
}

export async function canNotify() {
  try {
    const s = await notifee.getNotificationSettings();
    return s.authorizationStatus === AuthorizationStatus.AUTHORIZED || s.authorizationStatus === AuthorizationStatus.PROVISIONAL;
  } catch (e) {
    return false;
  }
}
export async function askToNotify() {
  try {
    const s = await notifee.requestPermission();
    return s.authorizationStatus === AuthorizationStatus.AUTHORIZED;
  } catch (e) {
    return false;
  }
}
async function exactAllowed() {
  try {
    const s = await notifee.getNotificationSettings();
    return s.android.alarm === AndroidNotificationSetting.ENABLED;
  } catch (e) {
    return false;
  }
}
export const openNotificationSettings = () => notifee.openNotificationSettings().catch(() => {});
export const openExactAlarmSettings = () => notifee.openAlarmPermissionSettings().catch(() => {});

async function trigger(timestamp: number): Promise<TimestampTrigger> {
  const exact = await exactAllowed();
  return { type: TriggerType.TIMESTAMP, timestamp, alarmManager: { type: exact ? AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE : AlarmType.SET_AND_ALLOW_WHILE_IDLE } };
}
const android = (buttons: boolean) => ({
  channelId: CHANNEL,
  importance: AndroidImportance.HIGH,
  category: AndroidCategory.REMINDER,
  visibility: AndroidVisibility.PUBLIC,
  sound: 'default',
  vibrationPattern: BUZZ,
  showTimestamp: true,
  smallIcon: 'ic_stat_revybe',
  color: '#F7F7F7',
  pressAction: { id: 'default' },
  actions: buttons ? [
    { title: content.notify.done, pressAction: { id: 'done' } },
    { title: content.notify.snooze, pressAction: { id: 'snooze' } },
  ] : [],
});

// Habits and to-dos are set aside while Revybe focuses on fitness.
export const HABITS_ON = false;

// Rebuilds every habit and to-do reminder for the next two weeks. The focus alert is left alone.
export async function syncReminders(data: HabitsData) {
  try {
    if (!(await canNotify())) return;
    const ids = await notifee.getTriggerNotificationIds();
    await notifee.cancelTriggerNotifications(ids.filter((id) => id !== FOCUS_ID));
    await createChannel();
    if (!HABITS_ON) return; // habits are off in this version: clear old reminders, set none
    const list = upcoming(data, 14);
    await Promise.all(list.map(async (r) => notifee.createTriggerNotification(
      { id: r.id, title: r.title, body: content.notify.body, data: { habitId: r.habitId }, android: android(true) },
      await trigger(r.at),
    )));
  } catch (e) {
    console.warn('Reminders were not set', e);
  }
}

// One alert when the focus or break ends; cancelled when the timer is paused or reset.
export async function scheduleFocusEnd(at: number, isBreak: boolean) {
  try {
    if (!(await canNotify())) return;
    await createChannel();
    await notifee.createTriggerNotification({
      id: FOCUS_ID,
      title: isBreak ? content.focus.breakNotifyTitle : content.focus.notifyTitle,
      body: isBreak ? content.focus.breakNotifyBody : content.focus.notifyBody,
      data: { focus: '1' },
      android: android(false),
    }, await trigger(at));
  } catch (e) {}
}
export async function cancelFocusEnd() {
  try {
    await notifee.cancelTriggerNotification(FOCUS_ID);
    await notifee.cancelDisplayedNotification(FOCUS_ID);
  } catch (e) {}
}

// Done or Snooze from a notification, with or without the app open. Works on saved data.
export async function applyAction(detail: EventDetail): Promise<HabitsData | null> {
  const id = detail.notification?.data?.habitId as string | undefined, act = detail.pressAction?.id;
  if (!id || (act !== 'done' && act !== 'snooze')) return null;
  const raw = await AsyncStorage.getItem(KEYS.habits).catch(() => null);
  const data = readHabits(raw ? JSON.parse(raw) : null);
  const h = data.habits.find((x) => x.id === id);
  if (!h) return null;
  if (act === 'done') toggle(data, h);
  else data.snooze[h.id] = Date.now() + SNOOZE_MIN * 60000;
  await AsyncStorage.setItem(KEYS.habits, JSON.stringify(data));
  if (detail.notification?.id) await notifee.cancelNotification(detail.notification.id).catch(() => {});
  return data;
}
export async function handleBackgroundAction(detail: EventDetail) {
  const data = await applyAction(detail);
  if (data) await syncReminders(data);
}
