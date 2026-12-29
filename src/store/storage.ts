// Everything is kept on this phone with AsyncStorage, one key per part of the app.
// Two safety rules: each key is read on its own, so one bad or oversized entry cannot empty the others; and a
// key that could not be read is never written over, so a failed read never turns into lost data.
// Flash card photos are kept under keys of their own (rv-img:<card>:<side>), so the cards entry stays small.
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

const IMG = 'rv-img:';
const REF = '@img:';
const blocked = new Set<StoreKey>(); // keys that failed to load this session
const imgSaved = new Map<string, string>(); // photo key -> what is stored, to skip rewriting the same photo

type Side = { t?: string; img?: string };
type Card = { id: string; front: Side; back: Side };

async function readKey(k: StoreKey) {
  try {
    const v = await AsyncStorage.getItem(KEYS[k]);
    return v ? JSON.parse(v) : null;
  } catch (e) {
    blocked.add(k);
    return null;
  }
}

// Puts each photo back into its card.
async function withPhotos(cards: unknown) {
  if (!Array.isArray(cards)) return cards;
  const keys: string[] = [];
  cards.forEach((c: Card) => (['front', 'back'] as const).forEach((s) => { const v = c?.[s]?.img; if (typeof v === 'string' && v.startsWith(REF)) keys.push(v.slice(REF.length)); }));
  const got: Record<string, string> = {};
  for (const key of keys) {
    try { const v = await AsyncStorage.getItem(key); if (v) { got[key] = v; imgSaved.set(key, v); } } catch (e) { /* that photo is lost; the card stays */ }
  }
  return cards.map((c: Card) => {
    const out = { ...c };
    (['front', 'back'] as const).forEach((s) => {
      const v = c?.[s]?.img;
      if (typeof v === 'string' && v.startsWith(REF)) out[s] = { ...c[s], img: got[v.slice(REF.length)] || undefined };
    });
    return out;
  });
}

export async function loadAll() {
  const out = {} as Record<StoreKey, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const k of Object.keys(KEYS) as StoreKey[]) out[k] = await readKey(k);
  if (!blocked.has('cards')) out.cards = await withPhotos(out.cards);
  return out;
}

// Cards are saved with each photo moved to its own key; photos no longer used are removed.
async function saveCards(cards: Card[]) {
  const keep = new Set<string>();
  const slim = cards.map((c) => {
    const out = { ...c };
    (['front', 'back'] as const).forEach((s) => {
      const img = c[s]?.img;
      if (!img) return;
      const key = `${IMG}${c.id}:${s}`;
      keep.add(key);
      if (imgSaved.get(key) !== img) { imgSaved.set(key, img); AsyncStorage.setItem(key, img).catch(() => imgSaved.delete(key)); }
      out[s] = { ...c[s], img: REF + key };
    });
    return out;
  });
  await AsyncStorage.setItem(KEYS.cards, JSON.stringify(slim));
  const all = await AsyncStorage.getAllKeys();
  const gone = all.filter((x) => x.startsWith(IMG) && !keep.has(x));
  if (gone.length) { gone.forEach((g) => imgSaved.delete(g)); await AsyncStorage.multiRemove(gone); }
}

// Writes are batched: a burst of changes (a slider drag, quick taps) saves once, 300 ms after it stops, with the
// latest value. flushSaves writes anything waiting at once (the app going to the background).
const waiting = new Map<StoreKey, unknown>();
const timers = new Map<StoreKey, ReturnType<typeof setTimeout>>();
function write(k: StoreKey) {
  timers.delete(k);
  if (!waiting.has(k)) return;
  const value = waiting.get(k); waiting.delete(k);
  if (k === 'cards' && Array.isArray(value)) { saveCards(value as Card[]).catch(() => {}); return; }
  AsyncStorage.setItem(KEYS[k], JSON.stringify(value)).catch(() => {});
}
export function save(k: StoreKey, value: unknown) {
  if (blocked.has(k)) return; // never write over data that could not be read
  waiting.set(k, value);
  const t = timers.get(k);
  if (t) clearTimeout(t);
  timers.set(k, setTimeout(() => write(k), 300));
}
export function flushSaves() { for (const k of [...waiting.keys()]) { const t = timers.get(k); if (t) clearTimeout(t); write(k); } }

export async function exportAll() {
  flushSaves(); // include changes from the last moment
  const all = await loadAll();
  return JSON.stringify({ app: 'revybe', v: 4, at: new Date().toISOString(), ...all }, null, 1);
}

export async function wipeAll() {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear(); waiting.clear(); // nothing waiting may write back after a wipe
  blocked.clear();
  const all = await AsyncStorage.getAllKeys().catch(() => [] as readonly string[]);
  const photos = all.filter((x) => x.startsWith(IMG));
  imgSaved.clear();
  await AsyncStorage.multiRemove([...Object.values(KEYS).filter((k) => k !== KEYS.prefs), ...photos]).catch(() => {});
}
