// Everything is kept on this phone with AsyncStorage, one key per part of the app.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = {
  habits: 'rv-habits',
  focus: 'rv-focus',
  gym: 'rv-gym',
  food: 'rv-food',
  profile: 'rv-profile',
  recipes: 'rv-recipes',
  mood: 'rv-mood',
  desk: 'rv-desk',
  sleep: 'rv-sleep',
  calm: 'rv-calm',
  cards: 'rv-cards',
  notes: 'rv-notes',
  board: 'rv-board',
  prefs: 'rv-prefs',
} as const;
export type StoreKey = keyof typeof KEYS;

export async function loadAll() {
  const pairs = await AsyncStorage.multiGet(Object.values(KEYS)).catch(() => [] as [string, string | null][]);
  const raw: Record<string, any> = {};
  pairs.forEach(([k, v]) => {
    try { raw[k] = v ? JSON.parse(v) : null; } catch (e) { raw[k] = null; }
  });
  const out = {} as Record<StoreKey, any>;
  (Object.keys(KEYS) as StoreKey[]).forEach((k) => { out[k] = raw[KEYS[k]] ?? null; });
  return out;
}

export function save(k: StoreKey, value: unknown) {
  AsyncStorage.setItem(KEYS[k], JSON.stringify(value)).catch(() => {});
}

export async function exportAll() {
  const all = await loadAll();
  return JSON.stringify({ app: 'revybe', v: 4, at: new Date().toISOString(), ...all }, null, 1);
}

export async function wipeAll() {
  await AsyncStorage.multiRemove(Object.values(KEYS).filter((k) => k !== KEYS.prefs)).catch(() => {});
}
